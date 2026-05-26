# ---- Этап сборки клиента ----
FROM node:20-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm i
COPY client/ ./
RUN npm run build

# ---- Этап сборки сервера и финальный образ ----
FROM node:20-alpine
WORKDIR /app/server

COPY server/package*.json ./
RUN npm i

COPY server/src ./src

COPY --from=client-builder /app/client/dist ./public

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# su-exec для переключения с root на node в entrypoint
RUN apk add --no-cache su-exec && \
    mkdir -p /app/data && chown node:node /app/data

EXPOSE 3001

ENTRYPOINT ["/entrypoint.sh"]
