FROM node:24-bookworm-slim AS dependencies

WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-bookworm-slim AS runtime

ENV NODE_ENV=production
WORKDIR /app/backend

COPY --from=dependencies /app/backend/node_modules ./node_modules
COPY backend/package.json ./
COPY backend/src ./src
COPY specs/schema.sql /app/specs/schema.sql

RUN mkdir -p /data/logs \
    && ln -s /data/database.sqlite /app/backend/database.sqlite \
    && ln -s /data/logs /app/backend/logs \
    && chown -R node:node /app/backend /data

USER node
EXPOSE 3000

CMD ["node", "src/server.js"]
