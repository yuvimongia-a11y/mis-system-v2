# ---------- Dependencies ----------
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache openssl
COPY package*.json ./
RUN npm install

# ---------- Build ----------
FROM node:20-alpine AS build
WORKDIR /app
RUN apk add --no-cache openssl
COPY --from=deps /app/node_modules ./node_modules

COPY tsconfig.json package*.json ./
COPY prisma ./prisma
COPY src ./src

# Checkpoint 1: verify the source actually arrived in the build context with
# real file contents (not an empty placeholder directory — Docker's COPY of
# an existing-but-empty dir succeeds silently and copies nothing, which is
# indistinguishable from success unless we check file counts explicitly).
RUN echo "== source file counts ==" && \
    find src -name "*.ts" | wc -l && \
    test -f src/config/env.ts || (echo "FATAL: src/config/env.ts missing from build context — source did not reach Docker (check host filesystem sync, e.g. OneDrive)." && exit 1) && \
    test -s src/config/env.ts || (echo "FATAL: src/config/env.ts exists but is EMPTY (0 bytes) — host file not fully synced/hydrated." && exit 1)

RUN npx prisma generate
RUN npm run build

# Checkpoint 2: verify tsc actually emitted every expected output directory,
# not just app.js. Fails the BUILD (not the container start) if anything
# didn't compile.
RUN echo "== dist contents ==" && find dist -maxdepth 1 && \
    for d in config dto repositories services controllers routes middleware utils jobs; do \
      test -d "dist/$d" || (echo "FATAL: dist/$d missing after tsc build." && exit 1); \
    done && \
    test -f dist/config/env.js || (echo "FATAL: dist/config/env.js missing after tsc build." && exit 1) && \
    test -f dist/app.js || (echo "FATAL: dist/app.js missing after tsc build." && exit 1)

# ---------- Production ----------
FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm install --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma

# Checkpoint 3: verify the cross-stage COPY --from=build didn't drop anything
# either. This is the final gate before the image is tagged.
RUN test -f dist/config/env.js || (echo "FATAL: dist/config/env.js missing after copying into production stage." && exit 1)

RUN mkdir -p uploads/receipts uploads/documents logs

EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]