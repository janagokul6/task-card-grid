
FROM node:20-alpine AS client-build

WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json ./client/
COPY server/package.json ./server/

RUN npm ci -w client --include-workspace-root=false

COPY client/ ./client/

RUN npm run build -w client


FROM node:20-alpine AS server-deps

WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json ./client/
COPY server/package.json ./server/

RUN npm ci -w server --omit=dev --include-workspace-root=false


FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV STATIC_DIR=/app/client/dist

COPY --from=server-deps /app/node_modules ./node_modules
COPY --from=server-deps /app/server/node_modules ./server/node_modules
COPY server/ ./server/
COPY --from=client-build /app/client/dist ./client/dist

EXPOSE 8080

WORKDIR /app/server

CMD ["node", "index.js"]
