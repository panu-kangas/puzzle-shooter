# Puzzle-Shooter: notes for agents

This file is read automatically by Claude Code, both in the agent pipeline and in local sessions.
Keep it short and current: update it when a feature adds a system or a convention future work must know.

## The game in one paragraph

A **mobile-first, landscape-only** 2D top-down web game. Each level is a route-planning puzzle followed by
real-time action: in the **planning phase** (paused) the player sets the escort's route, timed actions and
loadout within a budget; in the **execution phase** the escort follows the plan while the player moves and
fights to protect it. Fail → back to planning with the plan kept. Success → 1–5 stars.
Full concept: [docs/DESIGN.md](docs/DESIGN.md). Milestones and what's next: [docs/ROADMAP.md](docs/ROADMAP.md).
Agent pipeline (how issues become PRs): [docs/PIPELINE_PLAN.md](docs/PIPELINE_PLAN.md).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server (also reachable from a phone on the same Wi-Fi) |
| `npm test` | Vitest unit tests (game logic) |
| `npm run typecheck` / `npm run lint` | TypeScript / ESLint |
| `npm run build` | Typecheck + production build into `dist/` |
| `npm run test:smoke` | Playwright: boots the built game on a landscape phone viewport, fails on errors |
| `npm run check` | All of the above, in CI order. **Run before opening a PR.** |

First time on a machine: `npm ci && npx playwright install chromium`.

## Architecture

```
src/
├── sim/        Game rules and state. Plain TypeScript, deterministic, fixed timestep.
├── render/     Phaser scenes: draw sim state, run the fixed-timestep loop.
├── levels/     Level data as JSON (grid coordinates).
├── main.ts     Phaser game config (landscape 16:9, scale FIT).
└── env.d.ts    Globals (__BUILD_ID__, smoke-test hook).
e2e/            Playwright smoke test.
docs/           Design and roadmap.
```

**Hard rules (enforced by ESLint for `src/sim/`):**
- `sim/` never imports Phaser, `render/`, `input/` or `ui/`, and never touches `window`/`document`/`performance`.
- No `Math.random()` in `sim/`. Randomness, when needed, comes from a seeded RNG stored in the world.
- The sim advances only via `step(world)` at `FIXED_DT` (60 ticks/s). Never pass frame delta into the sim.
- Same level + same plan + same inputs ⇒ identical run. Tests rely on this.

**Coordinates:** the sim works in **grid cells** (`Vec2` in cells, speeds in cells/second).
`render/` converts to pixels (`CELL = 80` px; a 16×9 level = 1280×720).

**Input (planned):** input goes through an action layer in `src/input/` (`move`, `ability`, `placeWaypoint`, …).
Touch is the primary source; mouse/keyboard map onto the same actions. Don't read Phaser pointer events
directly in game logic.

## Conventions

- **Mobile first.** Design and test every interaction for thumbs on a landscape phone (≈ 844×390 CSS px).
  Tap targets ≥ 44 px on screen. UI sits at the screen edges, not under the thumbs' play area.
- **Levels are short** (~1–3 minutes).
- New game rules go in `sim/` with Vitest tests next to the code (`foo.ts` + `foo.test.ts`).
- Visuals, feel and controls that can't be tested automatically: list them as a manual test checklist in the PR.
- Grey boxes only until the setting is decided (M4): rectangles, circles, flat colours.
- Keep PRs small and focused. No drive-by refactors.

## Design rules (ask before changing)

- Landscape only. Portrait shows the "rotate your phone" screen (`index.html`).
- Failing a level returns to planning **with the previous plan intact**.
- Waypoints snap to a grid or node graph (no free-drawn paths).
- Enemies and levels are deterministic, so failure is learnable.

## Deployment

- Vercel builds every PR (preview link on the PR), `main` (dev) and `release` (production for friends).
- The build ID in the bottom-right corner is the commit SHA, so you can tell which build a phone is running.

## Known gaps

- The scene currently plays a hard-coded demo route on loop; the planning phase doesn't exist yet (M1).
- No `input/` or `ui/` folders yet; create them with the first code that needs them.
