FROM node:24-bookworm-slim AS packages
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils && rm -rf /var/lib/apt/lists/* && install -d -m 700 -o node -g node /beta && touch /beta/.dustwave
WORKDIR /app
COPY --from=packages /app/node_modules ./node_modules
COPY *.mjs rules.txt ridge.svg ./
COPY ui4 ./ui4
COPY ui5 ./ui5
ENV TABLE_DATA=/beta TABLE_PORT=14788 TABLE_SETUP=1 TABLE_PDF=1 TABLE_CONTAINER=1
USER node
HEALTHCHECK --interval=15s --timeout=4s --start-period=15s CMD ["node","-e","fetch('http://127.0.0.1:14788/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server.mjs"]
