# Koura Live 2 — Xtream HLS proxy (portable container)
# Works on Render, Northflank, Railway, Fly.io, or any host that runs a
# container and sets PORT + the three XTREAM_* env vars (never in the repo).
FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js worker.js allowed-ids.json ./
EXPOSE 8787
CMD ["node", "server.js"]
