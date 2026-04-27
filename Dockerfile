# HERMES Production Dockerfile
FROM node:25-alpine AS builder

# Build dependencies (some npm packages compile native modules)
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy manifests + Prisma schema first so dependency install can be cached.
COPY package*.json ./
COPY prisma ./prisma/

# Install ALL deps (dev included) — TypeScript compiler + Vite are required
# at build time. The runtime stage below installs only production deps.
RUN npm ci --legacy-peer-deps

# Copy application source
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build the SPA (dist/) and the server (dist-server/).
RUN npm run build && npm run build:server

# Production stage
FROM node:25-alpine

RUN apk add --no-cache dumb-init curl

WORKDIR /app

# Install only production deps (no tsx, vite, typescript) for the runtime image.
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci --omit=dev --legacy-peer-deps && \
    npx prisma generate && \
    npm cache clean --force

# Copy the build artifacts from the builder stage
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-server ./dist-server

# Drop privileges
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

USER nodejs

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1

# dumb-init forwards signals so SIGTERM reaches the Node process and the
# graceful-shutdown handler in server/index.ts runs.
ENTRYPOINT ["dumb-init", "--"]

# Run the compiled JS — no tsx loader in production.
CMD ["node", "dist-server/server/index.js"]
