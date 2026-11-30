FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=5177 \
    TZ=Asia/Shanghai \
    YOUCHAT_API_BASE=http://host.docker.internal:18080/api

WORKDIR /app

# Install CJK fonts so @napi-rs/canvas renders crisp Chinese diagnostic cards inside Linux Docker.
RUN set -eux; \
    (sed -i 's|deb.debian.org|mirrors.aliyun.com|g' /etc/apt/sources.list.d/debian.sources 2>/dev/null || true); \
    apt-get update || (sed -i 's|mirrors.aliyun.com|deb.debian.org|g' /etc/apt/sources.list.d/debian.sources 2>/dev/null || true; apt-get update); \
    apt-get install -y --no-install-recommends fontconfig fonts-wqy-zenhei ca-certificates; \
    fc-cache -fv || true; \
    rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --omit=dev --registry=https://registry.npmmirror.com || npm ci --omit=dev

COPY server.js capture-log.js contact-list.js ./
COPY lib ./lib
COPY public ./public

RUN mkdir -p /app/logs /app/data /app/config

EXPOSE 5177

CMD ["node", "server.js"]
