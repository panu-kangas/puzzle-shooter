# Thornpath *(codename; final title still open)*

> **Plan the escort like a puzzle, then fight for it yourself.**
> Every level is a route-planning puzzle with a real-time action phase on top: you plot the
> path and loadout for a vulnerable vehicle, then ride along and blast everything that tries to stop it.

**Status:** 🧪 Prototyping · **Platform:** Web, **mobile-first** (phone browser / installable web app; PC supported) · **Scope:** Solo project

---

## Core loop

```
Level select ──► Briefing ──► PLANNING ──► EXECUTION ──► Success? ──yes──► Stars (1–5) ──► next level
                                  ▲                          │
                                  └──────────── no ──────────┘   (the plan is kept, so you tweak it)
```

1. **Level select:** Angry Birds-style map of levels. Each shows the stars you've earned.
2. **Briefing:** view the layout and restrictions: budget, obstacles, known threats.
3. **Planning phase** (paused, puzzle-like):
   - Plot the **escort's route** (waypoints / path).
   - Pre-schedule **timed actions**, such as detonating hidden bombs or deploying extra vehicles/systems from the escort.
   - Spend a **limited budget** on player weapons, escort upgrades, and supply drops along the route (ammo, fuel).
4. **Execution phase** (real-time action):
   - The escort follows the plan automatically, and the level reacts with towers, enemy units and traps.
   - The **player moves freely and shoots** to protect it.
   - Goal: the escort reaches the exit intact (plus any level-specific criteria).
5. **Fail:** back to planning with the previous plan intact, so you can adjust route, gear and timing.
6. **Success:** earn 1–5 stars based on performance.

## Key mechanics

| Mechanic | Notes |
|---|---|
| **Escort vehicle** | The thing you protect: battleship/tank (sci-fi) or king's wagon (fantasy). It has HP and follows the planned route. |
| **Route planning** | The puzzle layer. Route choice sets which threats you face and when. |
| **Scheduled actions** | Triggers tied to route position or time: detonations, deployments, gates. |
| **Budget** | Per-level currency. It's a tradeoff between player firepower and escort survivability. |
| **Player avatar** | Free movement plus a weapon. It's the action layer. |
| **Star rating** | 1–5 stars. Possible criteria: escort HP left, budget left, time, objectives. |
| **Progression** | Total stars unlock new weapons and gear. Stronger gear makes old levels easier to 5-star, which rewards replays. |

## Design pillars

1. **Plan, then prove it.** Planning and action must both matter. Neither should be solvable without the other.
2. **Failure is information.** A failed run should clearly show *why* it failed, so the next plan is better.
3. **Replay value through progression.** Stars → unlocks → better scores on old levels.
4. **Made for thumbs.** Every interaction is designed for a phone first. PC gets mouse/keyboard on top, never the other way around.

## Mobile-first design constraints

The planning phase suits touch naturally (calm, paused, tap-driven). The **action phase is the main risk**, so these constraints shape the design from day one:

| Pain point | Design response |
|---|---|
| **No precise aiming** with thumbs | Start with **move + auto-aim/auto-fire + 1–2 ability buttons**. Skill comes from positioning and timing, not aim. Twin-stick and tap-to-target are alternatives to test. |
| **Fat fingers in planning** | Waypoints **snap to a grid or node graph**. Undo, zoom and pan are required. |
| **Thumbs cover the screen** | UI lives at the screen edges. Escort HP and threats stay readable around the hands. |
| **Orientation** | **Landscape only** (top-down level + two thumbs). Portrait shows a "rotate your phone" screen. |
| **Watching two things at once** | Small levels, a camera that keeps player and escort in view, edge indicators for off-screen threats. |
| **Short, interrupted sessions** | Levels of **~1–3 minutes**. Auto-pause when the app loses focus. The current plan is saved. |
| **Phone performance & battery** | Modest entity/particle counts. Test on a real mid-range phone, not only desktop. |
| **Mobile browser quirks** (iOS Safari especially) | No real fullscreen outside an installed web app (PWA), audio unlocks on first tap, block swipe-back/pull-to-refresh, handle address-bar resizing. |

## Setting (open)

| Option | Escort | Player | Pros |
|---|---|---|---|
| **A: Futuristic mech** | Battleship / tank | Mech pilot | Weapons, lasers, drops and "deployable systems" fit naturally |
| **B: Medieval fantasy** ⭐ *(personal favourite)* | King's wagon | Wizard | More charm and character. Spells map well onto weapons; potions/caravans map onto supply drops |

The mechanics are setting-agnostic, so build the prototype with **grey boxes** and decide the theme once the core feels fun.

## Future ideas (not in v1)

- **Co-op levels:** 2+ players defend together, with harder levels built for teams.
- **Roles:** tank / healer / DPS-style loadouts in co-op.
- **Light monetization** (stretch goal): cosmetics or similar. Never pay-to-win stars.

## Open questions

- How does the escort move: a grid or a node graph? (Mobile rules out fully free paths. Which one affects how puzzle-like the planning feels.)
- Can the player change the plan mid-execution, or is it locked in?
- Are enemies deterministic (same every run)? That's good for puzzles: failure is learnable.
- Perspective: top-down 2D is the obvious fit. Confirm in the prototype.
- **Action-phase controls on a phone** (the biggest unknown): move + auto-aim vs twin-stick vs tap-to-target. Answer by playtesting on a real phone in M1.
- Final name. *Thornpath* is the codename until then.

## Goals

1. **v1:** a polished, working game with a handful of levels, great to play on a phone (browser or home-screen install), shareable with friends via a link.
2. **v2:** ship publicly (itch.io, web portals, maybe app stores), with much more polish and more levels.
3. **Stretch:** publish with light monetization and see how it performs.

See [ROADMAP.md](ROADMAP.md) for the milestones.
