# Process improvements

Changes to the development workflow, its agents, skills and gates, with the evidence that led to each. Added by the manager after a retrospective (`/sdlc retro`, [workflow §10](workflow.md#10-continuous-improvement)). Review each entry's "Check" at the next retro.

Format: **IMP-nnn Title** · date · trigger · change · files · check.

---

### IMP-001 Initial SDLC environment
2026-12-21 · Baran's request to make an SDLC workflow the standard process

- **Change**: manager playbook (`sdlc` skill); six agents, three of them improved from the existing ones (architect now also plans; reviewer adds security and compliance; developer gets plan, scope and handoff rules) and three new (requirements-analyst, qa-engineer, docs-release-engineer). The project block copied into three agents moved to the shared `sdlc-handoff` skill. Task folders, quality gates G1–G8, git-guard and path-guard hooks, and evidence from `run-gates.ts`.
- **Files**: `.claude/`, `docs/sdlc/`, `docs/knowledge/`, AGENTS.md, `tests/sdlc-tooling.test.ts`.
- **Check**: at the first retro, look at whether tasks reach ready-for-review without the manager redoing an agent's work, and how many agent calls a track M task takes. Compare with the simulation baseline (IMP-002).
