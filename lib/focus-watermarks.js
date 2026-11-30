const fs = require("fs");
const path = require("path");

const DEFAULT_MAX_CONTACTS_PER_ACCOUNT = 500;
const DEFAULT_MAX_SEEN_KEYS = 40;
const DEFAULT_MAX_ACCOUNTS = 20;
const DEFAULT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_BATCH_ITEMS = 200;

function normalizeAccountKey(accountId) {
  const text = String(accountId ?? "").trim();
  if (!text) return "default";
  return text.slice(0, 64);
}

function normalizeContactId(contactId) {
  const text = String(contactId ?? "").trim();
  if (!text) return "";
  return text.slice(0, 128);
}

function toFiniteNonNeg(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num;
}

function sanitizeSeenKeys(keys, maxSeenKeys = DEFAULT_MAX_SEEN_KEYS) {
  if (!Array.isArray(keys) || !keys.length) return [];
  const cap = Math.max(1, Number(maxSeenKeys) || DEFAULT_MAX_SEEN_KEYS);
  const seen = new Set();
  const out = [];
  for (const raw of keys) {
    const key = String(raw ?? "").trim().slice(0, 180);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
    if (out.length >= cap) break;
  }
  return out;
}

function mergeWatermarkRecord(existing, incoming, options = {}) {
  const maxSeenKeys = Math.max(1, Number(options.maxSeenKeys) || DEFAULT_MAX_SEEN_KEYS);
  const nowFn = typeof options.now === "function" ? options.now : Date.now;

  const prevTime = toFiniteNonNeg(existing?.handledBeforeTime);
  const inTime = toFiniteNonNeg(incoming?.handledBeforeTime);
  const nextTime = Math.max(prevTime, inTime);

  const prevKeys = sanitizeSeenKeys(existing?.seenKeys, maxSeenKeys);
  const inKeys = sanitizeSeenKeys(incoming?.seenKeys, maxSeenKeys);
  const prevKeySet = new Set(prevKeys);
  const hasNewKey = inKeys.some((k) => !prevKeySet.has(k));
  const nextKeys = hasNewKey || !existing
    ? sanitizeSeenKeys([...inKeys, ...prevKeys], maxSeenKeys)
    : prevKeys;

  const hasContent = nextTime > 0 || nextKeys.length > 0;
  const changed = Boolean(
    nextTime > prevTime
    || hasNewKey
    || (!existing && hasContent)
  );

  if (existing && !changed) {
    return {
      changed: false,
      watermark: cloneWatermark(existing)
    };
  }

  const baseUpdatedAt = Math.max(
    toFiniteNonNeg(existing?.updatedAt),
    toFiniteNonNeg(incoming?.updatedAt)
  );
  const nextUpdatedAt = changed
    ? Math.max(baseUpdatedAt, toFiniteNonNeg(nowFn()))
    : baseUpdatedAt;

  return {
    changed,
    watermark: {
      handledBeforeTime: nextTime,
      seenKeys: nextKeys,
      updatedAt: nextUpdatedAt
    }
  };
}

function cloneWatermark(record) {
  return {
    handledBeforeTime: toFiniteNonNeg(record?.handledBeforeTime),
    seenKeys: Array.isArray(record?.seenKeys) ? [...record.seenKeys] : [],
    updatedAt: toFiniteNonNeg(record?.updatedAt)
  };
}

function createFocusWatermarkStore(options = {}) {
  const filePath = String(options.filePath || "").trim();
  if (!filePath) {
    throw new Error("createFocusWatermarkStore requires options.filePath");
  }
  const maxContactsPerAccount = Math.max(1, Number(options.maxContactsPerAccount) || DEFAULT_MAX_CONTACTS_PER_ACCOUNT);
  const maxSeenKeys = Math.max(1, Number(options.maxSeenKeys) || DEFAULT_MAX_SEEN_KEYS);
  const maxAccounts = Math.max(1, Number(options.maxAccounts) || DEFAULT_MAX_ACCOUNTS);
  const ttlMs = Math.max(1, Number(options.ttlMs) || DEFAULT_TTL_MS);
  const nowFn = typeof options.now === "function" ? options.now : Date.now;

  let loaded = false;
  let state = {
    version: 1,
    updatedAt: new Date(toFiniteNonNeg(nowFn())).toISOString(),
    accounts: {}
  };

  function emptyState() {
    return {
      version: 1,
      updatedAt: new Date(toFiniteNonNeg(nowFn())).toISOString(),
      accounts: {}
    };
  }

  function normalizeLoadedStore(raw) {
    const base = emptyState();
    if (!raw || typeof raw !== "object" || !raw.accounts || typeof raw.accounts !== "object") {
      return base;
    }
    base.updatedAt = typeof raw.updatedAt === "string" && raw.updatedAt ? raw.updatedAt : base.updatedAt;
    for (const [rawAccKey, accVal] of Object.entries(raw.accounts)) {
      const accKey = normalizeAccountKey(rawAccKey);
      if (!accVal || typeof accVal !== "object" || !accVal.contacts || typeof accVal.contacts !== "object") {
        continue;
      }
      const normalizedContacts = {};
      for (const [rawCid, record] of Object.entries(accVal.contacts)) {
        const cid = normalizeContactId(rawCid);
        if (!cid || !record || typeof record !== "object") continue;
        const merged = mergeWatermarkRecord(null, record, { maxSeenKeys, now: () => toFiniteNonNeg(record.updatedAt) });
        if (merged.watermark.handledBeforeTime > 0 || merged.watermark.seenKeys.length > 0) {
          normalizedContacts[cid] = {
            ...merged.watermark,
            updatedAt: toFiniteNonNeg(record.updatedAt) || merged.watermark.updatedAt
          };
        }
      }
      if (Object.keys(normalizedContacts).length > 0) {
        base.accounts[accKey] = {
          updatedAt: toFiniteNonNeg(accVal.updatedAt),
          contacts: normalizedContacts
        };
      }
    }
    return base;
  }

  function ensureLoaded() {
    if (loaded) return;
    loaded = true;
    if (!fs.existsSync(filePath)) {
      state = emptyState();
      return;
    }
    try {
      const text = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(text);
      state = normalizeLoadedStore(parsed);
    } catch (error) {
      try {
        const backup = `${filePath}.${toFiniteNonNeg(nowFn()) || Date.now()}.broken`;
        fs.copyFileSync(filePath, backup);
      } catch {
        // Ignore backup failure on read recovery.
      }
      state = emptyState();
    }
  }

  function pruneStore() {
    const nowMs = toFiniteNonNeg(nowFn());
    const nextAccounts = {};
    const accEntries = [];

    for (const [accKey, accObj] of Object.entries(state.accounts || {})) {
      const rawContacts = accObj?.contacts || {};
      const validContacts = [];
      for (const [cid, record] of Object.entries(rawContacts)) {
        const updatedAt = toFiniteNonNeg(record?.updatedAt);
        if (nowMs - updatedAt > ttlMs) continue;
        if (!record?.handledBeforeTime && (!record?.seenKeys || !record.seenKeys.length)) continue;
        validContacts.push([cid, cloneWatermark(record)]);
      }
      if (!validContacts.length) continue;
      validContacts.sort((a, b) => toFiniteNonNeg(b[1].updatedAt) - toFiniteNonNeg(a[1].updatedAt));
      const keptContacts = validContacts.slice(0, maxContactsPerAccount);
      const maxContactUpdated = keptContacts.reduce(
        (maxVal, [, rec]) => Math.max(maxVal, toFiniteNonNeg(rec.updatedAt)),
        toFiniteNonNeg(accObj?.updatedAt)
      );
      accEntries.push([
        accKey,
        {
          updatedAt: maxContactUpdated,
          contacts: Object.fromEntries(keptContacts)
        }
      ]);
    }

    accEntries.sort((a, b) => toFiniteNonNeg(b[1].updatedAt) - toFiniteNonNeg(a[1].updatedAt));
    for (const [accKey, accVal] of accEntries.slice(0, maxAccounts)) {
      nextAccounts[accKey] = accVal;
    }
    state.accounts = nextAccounts;
  }

  function persist() {
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    state.updatedAt = new Date(toFiniteNonNeg(nowFn())).toISOString();
    const tmpFile = `${filePath}.${process.pid}.${Math.random().toString(36).slice(2, 8)}.tmp`;
    try {
      fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), "utf8");
      fs.renameSync(tmpFile, filePath);
    } catch (error) {
      try {
        if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
      } catch {
        // Ignore cleanup failure.
      }
      throw error;
    }
  }

  function getAccountState(accountId) {
    ensureLoaded();
    pruneStore();
    const accKey = normalizeAccountKey(accountId);
    const acc = state.accounts[accKey];
    const clonedContacts = {};
    if (acc && acc.contacts) {
      for (const [cid, record] of Object.entries(acc.contacts)) {
        clonedContacts[cid] = cloneWatermark(record);
      }
    }
    return {
      accountId: accKey,
      updatedAt: toFiniteNonNeg(acc?.updatedAt),
      contacts: clonedContacts
    };
  }

  function mergeOneContact(accKey, contactId, incoming) {
    const cid = normalizeContactId(contactId);
    if (!cid) {
      return {
        changed: false,
        accountId: accKey,
        contactId: "",
        watermark: { handledBeforeTime: 0, seenKeys: [], updatedAt: 0 }
      };
    }
    let acc = state.accounts[accKey];
    if (!acc) {
      acc = { updatedAt: 0, contacts: {} };
      state.accounts[accKey] = acc;
    }
    const existing = acc.contacts[cid] || null;
    const merged = mergeWatermarkRecord(existing, incoming, { maxSeenKeys, now: nowFn });
    if (merged.changed) {
      acc.contacts[cid] = merged.watermark;
      acc.updatedAt = Math.max(toFiniteNonNeg(acc.updatedAt), toFiniteNonNeg(merged.watermark.updatedAt));
    }
    return {
      changed: merged.changed,
      accountId: accKey,
      contactId: cid,
      watermark: cloneWatermark(merged.watermark)
    };
  }

  function ackContact(accountId, contactId, incoming = {}) {
    ensureLoaded();
    pruneStore();
    const accKey = normalizeAccountKey(accountId);
    const result = mergeOneContact(accKey, contactId, incoming);
    if (result.changed) {
      pruneStore();
      persist();
    }
    return result;
  }

  function ackBatch(accountId, items = []) {
    ensureLoaded();
    pruneStore();
    const accKey = normalizeAccountKey(accountId);
    const list = Array.isArray(items) ? items.slice(0, MAX_BATCH_ITEMS) : [];
    const results = [];
    let changedCount = 0;
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const cid = normalizeContactId(item.contactId);
      if (!cid) continue;
      const res = mergeOneContact(accKey, cid, {
        handledBeforeTime: item.handledBeforeTime,
        seenKeys: item.seenKeys,
        updatedAt: item.updatedAt
      });
      if (res.changed) changedCount += 1;
      results.push(res);
    }
    if (changedCount > 0) {
      pruneStore();
      persist();
    }
    return {
      accountId: accKey,
      changedCount,
      results
    };
  }

  return {
    getAccountState,
    ackContact,
    ackBatch,
    pruneStore
  };
}

module.exports = {
  normalizeAccountKey,
  normalizeContactId,
  sanitizeSeenKeys,
  mergeWatermarkRecord,
  createFocusWatermarkStore
};
