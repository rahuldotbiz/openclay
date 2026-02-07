# PARALLEL AGENT STRATEGY
# ========================
# Agent 1 (current terminal): Backend (API + DB + Enrichment Engine)
# Agent 2 (new terminal):     Frontend (React + Spreadsheet UI)
#
# They work on separate branches, merge at the end.
#
# SETUP:
# ------
# In your project root (where CLAUDE.md is):
#
#   git worktree add ../clayflow-frontend frontend
#   cp CLAUDE.md ../clayflow-frontend/
#   cp .env ../clayflow-frontend/
#
# Terminal 1 (backend): Stay in current directory
#   claude --dangerously-skip-permissions -p "$(cat prompt-agent1-backend.md)"
#
# Terminal 2 (frontend): cd ../clayflow-frontend
#   claude --dangerously-skip-permissions -p "$(cat prompt-agent2-frontend.md)"
#
# AFTER BOTH FINISH:
# ------------------
#   cd /path/to/clayflow
#   git merge frontend
#   npm install
#   npm run dev
