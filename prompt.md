# prompt.md — Paste this into Claude Code to start autonomous build

Read CLAUDE.md in this directory. It is the complete specification for the project "ClayFlow" — a Clay.com clone.

Build the entire application following the phases in CLAUDE.md. Execute each phase fully before moving to the next. Do not ask me any questions — every decision is documented in CLAUDE.md.

Start with Phase 1 (Scaffold). After each phase, commit with `git add -A && git commit -m "feat(phase-N): description"`. Then immediately proceed to the next phase.

Key reminders:
- All tech choices are locked in CLAUDE.md. Do not substitute alternatives.
- Run typecheck after each phase to catch issues early.
- The database schema, API routes, component specs, and seed data are all in CLAUDE.md.
- For the enrichment engine, the Claude AI Research provider is the highest priority. Get that working first.
- The spreadsheet UI must use TanStack Table v8 + TanStack Virtual v3 with CSS Grid layout.
- Use Zustand for state, not React context or Redux.

Begin now. Phase 1: Scaffold the monorepo.
