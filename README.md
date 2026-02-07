# ClayFlow — Autonomous Build Kit

## What's in this folder

| File | Purpose |
|------|---------|
| **CLAUDE.md** | The complete spec. 500+ lines covering every database table, API route, component, provider, and UI detail. Claude Code reads this and builds everything. |
| **prompt.md** | The kickoff prompt. Paste this into Claude Code to start the autonomous build. |
| **kickstart.sh** | Shell script that initializes the project, starts Docker, and tells you what to do next. |
| **plan.md** | High-level architecture overview (for humans to read). |
| **todo.md** | Granular task checklist (for tracking progress). |

## How to use

### Step 1: Prerequisites
- Node.js 20+
- Docker Desktop (running)
- Claude Code CLI: `npm i -g @anthropic-ai/claude-code`
- Anthropic API key (for enrichment features)

### Step 2: Run the kickstart script
```bash
chmod +x kickstart.sh
./kickstart.sh
```

### Step 3: Add your API key
```bash
cd clayflow
nano .env  # Add your ANTHROPIC_API_KEY
```

### Step 4: Launch Claude Code
```bash
# Option A: Interactive (you watch and approve)
claude

# Option B: Full autonomous (it just runs)
claude --dangerously-skip-permissions -p "$(cat prompt.md)"

# Option C: Sandbox (autonomous but safer)
claude
# Then type: /sandbox
# Then paste prompt.md contents
```

### Step 5: Wait
Claude Code will read CLAUDE.md and build the entire app phase by phase. Depending on model speed and complexity, expect 2-4 hours for the full build.

### Step 6: Run the app
```bash
npm run dev
# Frontend: http://localhost:5173
# Backend:  http://localhost:3001
```

## Why CLAUDE.md is structured this way

After researching Claude Code best practices, here's what makes this spec effective for autonomous builds:

1. **Every decision is pre-made** — no ambiguity means no questions
2. **Concrete code snippets** — not just descriptions, but actual interfaces and examples
3. **Phased with acceptance criteria** — Claude knows when a phase is "done"
4. **Gotchas section** — prevents known failure modes (TanStack Virtual + CSS Grid, JSONB updates, etc.)
5. **Exact seed data** — Claude can verify the app works with real data
6. **Locked tech stack** — prevents Claude from substituting alternatives mid-build

## Tips for best results

- **Use Sonnet 4.5 or Opus** for the build — Haiku may struggle with the complexity
- **If it gets stuck**, run `/clear` and paste a more specific prompt like: "Read CLAUDE.md. Complete Phase 3 only. The previous phases are already done."
- **Check git log** after each session to see what was built
- **The enrichment engine (Phase 5) is the hardest part** — if you need to split sessions, do Phases 1-4 in one session and Phase 5+ in another
- **If context fills up**, start a new session and tell Claude which phase to resume from
