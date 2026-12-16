# syntax=docker/dockerfile:1
# Deux images : « web » (le site) et « runner » (exécution isolée du code des élèves).

FROM node:24-trixie-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN BUILD_STANDALONE=1 npm run build

FROM node:24-trixie-slim AS web
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 DATA_DIR=/data
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Pour scripts/admin.ts (gestion des comptes).
COPY --from=build /app/scripts/admin.ts ./scripts/admin.ts
COPY --from=build /app/src/lib ./src/lib
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3000
CMD ["node", "server.js"]

FROM node:24-trixie-slim AS runner
RUN apt-get update \
  && apt-get install -y --no-install-recommends openjdk-21-jdk-headless python3 \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
COPY runner ./runner
COPY src/lib ./src/lib
COPY public/py ./public/py
CMD ["node", "runner/server.ts"]
