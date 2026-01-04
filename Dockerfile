FROM oven/bun:1 AS base
WORKDIR /app

# Install dependencies
FROM base AS deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Install web dependencies
FROM base AS web-deps
WORKDIR /app/web
COPY web/package.json web/bun.lock ./
RUN bun install --frozen-lockfile

# Build frontend
FROM web-deps AS web-builder
WORKDIR /app/web
COPY web/ ./
RUN bun run build

# Production
FROM base AS runner
WORKDIR /app

# Copy dependencies
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY tsconfig.json ./

# Copy source code
COPY src/ ./src/
COPY prisma/ ./prisma/

# Copy built frontend
COPY --from=web-builder /app/web/dist ./web/dist

# Copy logo
COPY logo.png ./logo.png

# Generate Prisma client
RUN bunx prisma generate

# Create directories
RUN mkdir -p uploads

ENV NODE_ENV=production
ENV PORT=7171

EXPOSE 7171

# Run migrations and start server
CMD ["sh", "-c", "bunx prisma migrate deploy && bun run src/main.ts"]
