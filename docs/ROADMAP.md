# Roadmap: Puzzle-Shooter

The biggest risk is **whether planning + real-time defending is fun together, played with thumbs on a phone**.
Everything before Milestone 2 exists to answer that question as cheaply as possible, with grey boxes and no art,
playtested on a real phone.

Development runs through the agent pipeline (`panu-kangas/agent-pipeline`): features are written as
GitHub issues, an agent implements them as PRs, and each PR is playtested from its preview link on the phone.

## Recommended tech stack

| Choice | Why |
|---|---|
| **TypeScript + Vite** | Fast dev loop, type safety as the codebase grows, static build output |
| **Phaser 4** | Mature 2D web framework: scenes, touch input, screen scaling, arcade physics, good on mobile browsers |
| **Game logic in plain TypeScript (`sim/`)** | No Phaser inside it, so it can be tested headless and stays deterministic |
| **Vitest** | Unit tests for game logic; the agent runs them before every PR |
| **Playwright smoke test** | Loads the built game in a headless phone-sized browser and fails on errors or a blank screen |
| **JSON level files** | Levels are data, not code, so they're easy to iterate on and a level editor can come later |
| **`localStorage` saves behind a `SaveStore` interface** | Enough for v1; a backend can replace it later without touching game code |
| **Installable web app (PWA)** *(from M4)* | Home-screen install gives real fullscreen on phones. Not earlier: its caching can show stale builds during development |

**Architecture rule from day one:** keep the **game simulation** (escort, enemies, plan execution)
separate from **rendering and input**, and run it on a fixed timestep. That gives you:
- deterministic runs (failures are learnable, so the puzzle stays fair)
- easy replays ("watch why you failed")
- automated tests the agent can run without a browser
- a realistic path to co-op netcode later
- a clean port to Godot if it ever comes to that (the logic is what matters)

**Input rule from day one:** input goes through an action layer (`move`, `ability`, `placeWaypoint`, …).
Touch is the primary source; mouse/keyboard map onto the same actions. That lets control schemes be swapped and compared.

## Hosting & environments

| Environment | Git branch | URL | Purpose |
|---|---|---|---|
| **PR preview** | each PR branch | unique Vercel link, posted on the PR | Playtest a single feature from the phone before merging |
| **Dev** | `main` | stable Vercel branch URL | Latest merged work; may be broken |
| **Production** | `release` | the shareable URL for friends | Updated in batches by fast-forwarding `release` to a good `main` |

- **Vercel** (Hobby plan): static Vite build, GitHub integration, automatic preview deployments.
  Previews require a Vercel login by default (fine for you); friends only get the production URL.
  Hobby is non-commercial: move to a paid plan or another host (e.g. itch.io) if monetization happens.
- **No backend in v1.** Add one when a feature needs it: cross-device saves, friend leaderboards, co-op.
  Then use **Render** (Node API + Postgres), which can also run the WebSocket server co-op needs.
- **CI (GitHub Actions)** on every PR: typecheck, lint, Vitest, build, Playwright smoke test.

## Milestones

### M0: Project setup *(an evening, done by hand, not through the pipeline)*
- [x] Create the code repo `puzzle-shooter` (separate from this idea repo), with Vite + TS + Phaser scaffold
- [x] Folder layout: `sim/`, `render/`, `levels/` (`input/`, `ui/` get added with the first code that needs them)
- [x] Landscape-only canvas that scales to the phone screen, with a "rotate your phone" screen in portrait; block pull-to-refresh / swipe gestures; auto-pause on focus loss
- [x] Vitest + one sim test, Playwright smoke test, CI workflow
- [x] `CLAUDE.md` with game notes, conventions and commands (for the agent pipeline)
- [ ] Connect Vercel: `release` as production branch, check a PR preview opens on the phone
- [ ] Connect the agent pipeline (pipeline M0–M1)

### M1: Grey-box core loop on a phone *(the fun test)*
One hand-built level of ~1–3 minutes, rectangles and circles only.
- [ ] Planning phase: tap to place waypoints that **snap to a grid or node graph**, undo, then "Go"
- [ ] Escort follows the route and has HP
- [ ] 2 enemy types: a static tower and a chasing unit
- [ ] Player avatar with **move + auto-aim/auto-fire** (virtual joystick on the left) + one ability button
- [ ] Camera keeps player and escort in view; edge indicator when the escort is attacked off-screen
- [ ] Win (escort reaches the exit) / lose (escort destroyed), then back to planning **with the plan kept**
- [ ] **Control-scheme experiment:** also try twin-stick and tap-to-target (one issue/PR each) and compare on the phone
- [ ] **Playtest checkpoint (on a real phone):** Is it fun? Do route choices matter? Which controls feel best? Iterate here before moving on.

### M2: Planning depth
- [ ] Budget + shop: 2–3 player weapons, 1–2 escort upgrades, supply drops on the route
- [ ] Scheduled actions: bomb detonation, deploying a vehicle/system from the escort
- [ ] Star rating (1–5) with clear criteria shown at the end of the run
- [ ] 3–5 levels that each teach one idea
- [ ] Zoom/pan in planning if levels outgrow one screen

### M3: Game structure
- [ ] Level select map with stars (touch-friendly)
- [ ] Star-based weapon unlocks + save progress (`SaveStore` on localStorage), including the half-finished plan
- [ ] Levels loaded from JSON
- [ ] PC pass: mouse + keyboard mapped onto the same input actions

### M4: v1 polish (Goal 1)
- [ ] **Decide the setting** (mech vs fantasy) and the final name
- [ ] Placeholder → simple consistent art (asset packs are fine), SFX (unlock audio on first tap), screen shake, juice
- [ ] 10–15 levels, a tutorial flow
- [ ] Make it an installable web app (PWA): icon, fullscreen, offline
- [ ] Performance check on a mid-range phone
- [ ] First production release; playtests with friends via the shared link

### Later (Goals 2–3)
- Publish on itch.io / web portals, maybe wrap for app stores (Capacitor)
- Level editor (also useful for making content faster)
- Backend on Render: cross-device saves, friend leaderboards
- Co-op (WebSockets on Render; the deterministic sim helps here)
- Light monetization experiments

## First session checklist

When you sit down to start:
1. Create the code repo and scaffold (M0), and check the dev URL opens on your phone.
2. Get a rectangle to follow waypoints you tap on a grid.
3. Add one tower shooting at it, and a player you move with a thumb joystick who auto-fires at the tower.
4. Play it on your phone. Ask yourself whether this is already a little bit fun.
