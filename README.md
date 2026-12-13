# Thornpath *(codename)*

> Plan the escort like a puzzle, then fight for it yourself.

A mobile-first, landscape web game built with TypeScript, Vite and Phaser.
Concept: [docs/DESIGN.md](docs/DESIGN.md) · Milestones: [docs/ROADMAP.md](docs/ROADMAP.md) · Agent notes: [CLAUDE.md](CLAUDE.md)

## Run it

```bash
npm ci
npm run dev
```

Open the printed **Network** URL on your phone (same Wi-Fi) and turn it sideways.

## Check everything

```bash
npx playwright install chromium   # first time only
npm run check
```

## Branches

| Branch | Deploys to |
|---|---|
| PR branches | Vercel preview link on each PR |
| `main` | Dev build (may be broken) |
| `release` | Production build for friends |
