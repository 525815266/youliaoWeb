const DEFAULT_LEASE_TTL_MS = 120000;
const HEARTBEAT_INTERVAL_MS = 20000;

function createSessionHub({ leaseTtlMs = DEFAULT_LEASE_TTL_MS, now = Date.now } = {}) {
  const leasesByHub = new Map();
  const sseByHub = new Map();
  const regLocks = new Map();

  function getLeaseMap(hubKey, create = false) {
    let map = leasesByHub.get(hubKey);
    if (!map && create) {
      map = new Map();
      leasesByHub.set(hubKey, map);
    }
    return map || null;
  }

  function getSseMap(hubKey, create = false) {
    let map = sseByHub.get(hubKey);
    if (!map && create) {
      map = new Map();
      sseByHub.set(hubKey, map);
    }
    return map || null;
  }

  function pruneExpired(hubKey) {
    const map = leasesByHub.get(hubKey);
    if (!map) return false;
    const sseMap = sseByHub.get(hubKey);
    const cutoff = now() - leaseTtlMs;
    let changed = false;
    for (const [clientId, lease] of map.entries()) {
      if (sseMap?.has(clientId)) continue;
      if (Number(lease.lastSeenAt || 0) < cutoff) {
        map.delete(clientId);
        changed = true;
      }
    }
    if (!map.size) leasesByHub.delete(hubKey);
    return changed;
  }

  function formatDevice(lease) {
    return {
      clientId: lease.clientId,
      deviceLabel: lease.deviceLabel,
      connectedAt: new Date(lease.connectedAt).toISOString(),
      lastSeenAt: new Date(lease.lastSeenAt).toISOString()
    };
  }

  function listDevices(hubKey) {
    pruneExpired(hubKey);
    const map = leasesByHub.get(hubKey);
    if (!map) return [];
    return [...map.values()]
      .sort((a, b) => a.connectedAt - b.connectedAt)
      .map(formatDevice);
  }

  function getClientCount(hubKey) {
    return listDevices(hubKey).length;
  }

  function writeSseEvent(res, eventName, data) {
    if (!res || res.writableEnded || res.destroyed) return false;
    try {
      res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
      return true;
    } catch {
      return false;
    }
  }

  function broadcast(hubKey, eventName, data) {
    const map = sseByHub.get(hubKey);
    if (!map || !map.size) return 0;
    let delivered = 0;
    for (const [clientId, stream] of [...map.entries()]) {
      if (writeSseEvent(stream.res, eventName, data)) {
        delivered += 1;
      } else {
        if (stream.heartbeat) clearInterval(stream.heartbeat);
        map.delete(clientId);
      }
    }
    if (!map.size) sseByHub.delete(hubKey);
    return delivered;
  }

  function broadcastAll(eventName, data) {
    let delivered = 0;
    for (const hubKey of [...sseByHub.keys()]) {
      delivered += broadcast(hubKey, eventName, data);
    }
    return delivered;
  }

  function touchLease(hubKey, info = {}) {
    const clientId = String(info.clientId || "").trim() || `anon-${now()}`;
    const deviceLabel = String(info.deviceLabel || "Web 工作台").trim().slice(0, 64) || "Web 工作台";
    pruneExpired(hubKey);
    const map = getLeaseMap(hubKey, true);
    const existing = map.get(clientId);
    const ts = now();
    const changed = !existing || existing.deviceLabel !== deviceLabel;
    map.set(clientId, {
      clientId,
      deviceLabel,
      accountId: String(info.accountId || existing?.accountId || ""),
      signalRBase: String(info.signalRBase || existing?.signalRBase || ""),
      connectedAt: existing?.connectedAt || ts,
      lastSeenAt: ts
    });
    const devices = listDevices(hubKey);
    if (changed) {
      broadcast(hubKey, "session_devices", {
        activeClients: devices.length,
        devices
      });
    }
    return {
      changed,
      clientId,
      activeClients: devices.length,
      devices
    };
  }

  function removeLease(hubKey, clientId) {
    const normalizedId = String(clientId || "").trim();
    pruneExpired(hubKey);
    const map = leasesByHub.get(hubKey);
    let removed = false;
    if (map && normalizedId && map.has(normalizedId)) {
      map.delete(normalizedId);
      removed = true;
      if (!map.size) leasesByHub.delete(hubKey);
    }
    const sseMap = sseByHub.get(hubKey);
    if (sseMap && normalizedId && sseMap.has(normalizedId)) {
      const stream = sseMap.get(normalizedId);
      if (stream?.heartbeat) clearInterval(stream.heartbeat);
      try {
        stream?.res?.end?.();
      } catch {
        // Ignore already-closed stream.
      }
      sseMap.delete(normalizedId);
      if (!sseMap.size) sseByHub.delete(hubKey);
    }
    const devices = listDevices(hubKey);
    if (removed) {
      broadcast(hubKey, "session_devices", {
        activeClients: devices.length,
        devices
      });
    }
    return {
      removed,
      remainingClients: devices.length,
      devices
    };
  }

  function clearHubLeases(hubKey) {
    const sseMap = sseByHub.get(hubKey);
    if (sseMap) {
      for (const stream of sseMap.values()) {
        if (stream?.heartbeat) clearInterval(stream.heartbeat);
        try {
          stream?.res?.end?.();
        } catch {
          // Ignore already-closed stream.
        }
      }
      sseByHub.delete(hubKey);
    }
    leasesByHub.delete(hubKey);
  }

  function attachSse(hubKey, req, res, info = {}) {
    const clientId = String(info.clientId || "").trim() || `sse-${now()}-${Math.random().toString(36).slice(2, 7)}`;
    const deviceLabel = String(info.deviceLabel || "Web 工作台").trim().slice(0, 64) || "Web 工作台";

    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });
    if (typeof res.flushHeaders === "function") res.flushHeaders();

    const sseMap = getSseMap(hubKey, true);
    const previous = sseMap.get(clientId);
    if (previous) {
      if (previous.heartbeat) clearInterval(previous.heartbeat);
      try {
        previous.res.end();
      } catch {
        // Ignore previous stream close failure.
      }
      sseMap.delete(clientId);
    }

    const heartbeat = setInterval(() => {
      if (res.writableEnded || res.destroyed) {
        clearInterval(heartbeat);
        return;
      }
      const leaseMap = leasesByHub.get(hubKey);
      const lease = leaseMap?.get(clientId);
      if (lease) lease.lastSeenAt = now();
      try {
        res.write(`: ping ${now()}\n\n`);
      } catch {
        clearInterval(heartbeat);
      }
    }, HEARTBEAT_INTERVAL_MS);
    if (typeof heartbeat.unref === "function") heartbeat.unref();

    const streamRecord = { res, deviceLabel, connectedAt: now(), heartbeat };
    sseMap.set(clientId, streamRecord);

    const leaseResult = touchLease(hubKey, { ...info, clientId, deviceLabel });
    writeSseEvent(res, "connected", {
      clientId,
      activeClients: leaseResult.activeClients,
      devices: leaseResult.devices
    });

    req.on("close", () => {
      clearInterval(heartbeat);
      const currentMap = sseByHub.get(hubKey);
      if (currentMap?.get(clientId) === streamRecord) {
        currentMap.delete(clientId);
        if (!currentMap.size) sseByHub.delete(hubKey);
      }
    });

    return clientId;
  }

  async function runLockedRegistration(hubKey, fn) {
    if (regLocks.has(hubKey)) {
      return regLocks.get(hubKey);
    }
    const promise = Promise.resolve().then(() => fn()).finally(() => {
      if (regLocks.get(hubKey) === promise) {
        regLocks.delete(hubKey);
      }
    });
    regLocks.set(hubKey, promise);
    return promise;
  }

  function closeAll() {
    for (const hubKey of [...sseByHub.keys()]) {
      clearHubLeases(hubKey);
    }
    leasesByHub.clear();
    regLocks.clear();
  }

  return {
    touchLease,
    removeLease,
    clearHubLeases,
    listDevices,
    getClientCount,
    attachSse,
    broadcast,
    broadcastAll,
    runLockedRegistration,
    closeAll
  };
}

module.exports = { createSessionHub, DEFAULT_LEASE_TTL_MS };
