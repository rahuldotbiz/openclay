#!/bin/bash
# ===========================================
# ClayFlow — Quick Start Script
# ===========================================
# This script sets up the project folder and
# launches Claude Code in autonomous mode.
#
# Prerequisites:
#   - Node.js 20+ installed
#   - Docker installed and running
#   - Claude Code CLI installed (npm i -g @anthropic-ai/claude-code)
#   - ANTHROPIC_API_KEY set in environment
#
# Usage:
#   chmod +x kickstart.sh
#   ./kickstart.sh
# ===========================================

set -e

echo "🚀 ClayFlow — Autonomous Build Kickstart"
echo "========================================="
echo ""

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required. Install from https://nodejs.org"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "❌ Docker is required. Install from https://docker.com"; exit 1; }
command -v claude >/dev/null 2>&1 || { echo "❌ Claude Code CLI is required. Run: npm i -g @anthropic-ai/claude-code"; exit 1; }

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
  echo "❌ Node.js 20+ required. Current: $(node -v)"
  exit 1
fi

echo "✅ Prerequisites check passed"
echo ""

# Create project directory
PROJECT_DIR="clayflow"
if [ -d "$PROJECT_DIR" ]; then
  echo "⚠️  Directory '$PROJECT_DIR' already exists."
  read -p "Delete and recreate? (y/N) " -n 1 -r
  echo
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    rm -rf "$PROJECT_DIR"
  else
    echo "Exiting. Remove the directory manually or rename it."
    exit 1
  fi
fi

mkdir -p "$PROJECT_DIR"
cd "$PROJECT_DIR"

# Initialize git
git init
echo "node_modules/\n.env\ndist/\n.turbo/" > .gitignore

# Copy spec files into the project
cp ../CLAUDE.md ./CLAUDE.md 2>/dev/null || echo "⚠️  Copy CLAUDE.md manually into the clayflow/ directory"
cp ../prompt.md ./prompt.md 2>/dev/null || echo "⚠️  Copy prompt.md manually into the clayflow/ directory"

# Create .env from example
cat > .env << 'EOF'
DATABASE_URL=postgresql://clayflow:clayflow@localhost:5432/clayflow
REDIS_URL=redis://localhost:6379
AUTH_SECRET=clayflow-dev-secret-change-in-prod-32ch
BETTER_AUTH_URL=http://localhost:3001
ANTHROPIC_API_KEY=your-api-key-here
API_PORT=3001
WEB_PORT=5173
CORS_ORIGIN=http://localhost:5173
EOF

echo ""
echo "📝 IMPORTANT: Edit .env and add your ANTHROPIC_API_KEY"
echo ""

# Create docker-compose.yml
cat > docker-compose.yml << 'EOF'
version: "3.8"
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: clayflow
      POSTGRES_PASSWORD: clayflow
      POSTGRES_DB: clayflow
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U clayflow"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  pgdata:
  redisdata:
EOF

# Start Docker services
echo "🐳 Starting Postgres + Redis..."
docker compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to be healthy..."
sleep 5

# Initial commit
git add -A
git commit -m "chore: initial project setup with CLAUDE.md spec"

echo ""
echo "========================================="
echo "✅ Project initialized!"
echo ""
echo "Next steps:"
echo ""
echo "  1. Edit .env and add your ANTHROPIC_API_KEY"
echo ""
echo "  2. Start Claude Code in autonomous mode:"
echo ""
echo "     Option A — Interactive (recommended first time):"
echo "       cd clayflow"
echo "       claude"
echo "       # Then paste the contents of prompt.md"
echo ""
echo "     Option B — Fully autonomous (YOLO mode):"
echo "       cd clayflow"
echo "       claude --dangerously-skip-permissions -p \"$(cat prompt.md)\""
echo ""
echo "     Option C — Sandbox mode (safer autonomous):"
echo "       cd clayflow"
echo "       claude"
echo "       # Type /sandbox to enable sandbox mode"
echo "       # Then paste prompt.md"
echo ""
echo "  3. Sit back and watch it build. ☕"
echo ""
echo "========================================="
