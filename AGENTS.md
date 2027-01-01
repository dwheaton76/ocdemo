# AGENTS.md

- Web game repo (Vite + TypeScript + Three.js + `@dimforge/rapier3d-compat`). Source in `src/`; pure game logic in `src/game/` (`belt.ts`, `scoring.ts`, `storage.ts`, `levels.ts`).
- Commands: `npm install`, `npm run dev`, `npm run test` (Vitest), `npm run build` (`tsc && vite build`), `npm run preview -- --host`.
- Tests cover pure logic only (`src/game/*.test.ts`); rendering/physics/input have no automated tests—verify with `npm run build` and a manual browser smoke (`npm run dev`).
- GitHub Pages deploy is configured via `.github/workflows/deploy-pages.yml` and `vite.config.ts` `base: '/ocdemo/'` (keep base in sync with repo name).
- Keep changes scoped; do not add backend/accounts/online multiplayer/level editor/IAP/ads/full 3D camera (v1 non-goals).