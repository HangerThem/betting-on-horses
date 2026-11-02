# Betting on Horses

A browser take on the Czech board game _Dostihy a sázky_.

## Stack

- **Bun**: package manager and script runner
- **Vite + TypeScript**: dev server and build
- **React 19**: UI. The game board itself is plain 2D DOM
- **@react-three/fiber + drei (Three.js)**: 3D dice rolls only, lazily loaded as a transparent overlay
- **motion** (`motion/react`, formerly framer-motion): DOM/HUD animations
- **Tailwind CSS v4**: styling via `@tailwindcss/vite`; the theme lives in `src/index.css`
- **@react-three/rapier**: physics for the dice throw
- **React Router**: pages (`/` setup, `/game` board, `/how-to-play` guide, `/kit` UI kit reference), declarative mode
- **zustand**: game state store, read by the DOM UI and the dice overlay
- **Vitest**: unit tests for game rules
- **oxlint**: linting · **oxfmt**: formatting, including Tailwind class sorting

## Layout

| Path                               | Purpose                                                                                       |
| ---------------------------------- | --------------------------------------------------------------------------------------------- |
| `src/game/`                        | Pure TS rules and turn state machine. No React or Three imports, so it's easy to unit-test.   |
| `src/game/bot*.ts`                 | Bot players: `bot.ts` picks moves, `botValue.ts` values spaces and risk, `botTrade.ts` deals. |
| `src/data/`                        | Static definitions: board fields, horses, stables, cards.                                     |
| `src/store/`                       | zustand store wrapping `game/`.                                                               |
| `src/dice/`                        | 3D dice: `DiceOverlay` (lazy Canvas) and `DiceScene`. The only place that imports three/r3f.  |
| `src/pages/`                       | Routed pages; `App.tsx` holds the routes and the shared layout.                               |
| `src/ui/`                          | DOM game UI: board, tokens, player panels, dialogs, cards. `phone/` is the layout under `md`. |
| `src/i18n/`                        | English and Czech UI messages and language helpers.                                           |
| `src/scripts/`                     | Bot simulations for stress-testing (`autoplay`) and balance tuning (`tune`).                  |
| `public/models`, `public/textures` | Dice models and textures.                                                                     |

Seats set to Bot in setup are played by `src/hooks/useBotDriver.ts`, which runs the same bot policy as the simulator through the normal dice and store. `src/game/log.ts` turns each move into a table log line.

Import from `src` with the `@/` alias, e.g. `import { Board } from '@/ui/Board'`.

## Scripts

```sh
bun install
bun run dev          # dev server
bun run build        # typecheck + production build
bun run typecheck
bun run lint         # oxlint (lint:fix to autofix)
bun run format       # oxfmt (format:check in CI)
bun run test
bun run autoplay     # simulate bot games and report stats
```
