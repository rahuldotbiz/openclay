# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY apps/web/package*.json ./apps/web/
COPY packages/shared/package*.json ./packages/shared/

# Install dependencies
RUN npm ci --workspace=@clayflow/shared --workspace=@clayflow/web

# Copy source files
COPY tsconfig.json ./
COPY turbo.json ./
COPY apps/web ./apps/web
COPY packages/shared ./packages/shared

# Build
RUN npm run build --workspace=@clayflow/shared
RUN npm run build --workspace=@clayflow/web

# Production stage
FROM nginx:alpine AS production

# Copy built files
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

# Copy nginx config
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
