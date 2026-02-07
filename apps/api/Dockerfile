# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/
COPY packages/shared/package*.json ./packages/shared/
COPY packages/db/package*.json ./packages/db/

# Install dependencies
RUN npm ci --workspace=@clayflow/shared --workspace=@clayflow/db --workspace=@clayflow/api

# Copy source files
COPY tsconfig.json ./
COPY turbo.json ./
COPY apps/api ./apps/api
COPY packages/shared ./packages/shared
COPY packages/db ./packages/db

# Build
RUN npm run build --workspace=@clayflow/shared
RUN npm run build --workspace=@clayflow/db
RUN npm run build --workspace=@clayflow/api

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/
COPY packages/shared/package*.json ./packages/shared/
COPY packages/db/package*.json ./packages/db/

# Install production dependencies only
RUN npm ci --omit=dev --workspace=@clayflow/shared --workspace=@clayflow/db --workspace=@clayflow/api

# Copy built files
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/db/dist ./packages/db/dist
COPY --from=builder /app/packages/db/drizzle ./packages/db/drizzle

ENV NODE_ENV=production
ENV API_PORT=3001

EXPOSE 3001

CMD ["node", "apps/api/dist/index.js"]
