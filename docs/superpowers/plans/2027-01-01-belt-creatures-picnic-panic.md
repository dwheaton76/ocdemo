# Belt Creatures “Picnic Panic” Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a playable web/mobile (iPhone/iPad Safari + desktop) 3D-look side-view physics puzzle game where belt creatures are flung at Grumpy belt creatures across a 6-level “Picnic Panic” pack.

**Architecture:** A Vite + TypeScript single-page app. `three` renders a fixed side-view 3D scene; `@dimforge/rapier3d-compat` simulates 2D-in-3D physics (bodies move on X/Y, Z fixed). Pure game rules (belt config, scoring, storage, level data) are separated from rendering/physics for unit tests (Vitest).

**Tech Stack:** Vite, TypeScript, three, @dimforge/rapier3d-compat, vitest, localStorage, CSS.

**Spec:** `docs/superpowers/specs/2027-01-01-belt-creatures-design.md`

## Global Constraints

- Platform: web, must run on iPhone/iPad Safari + desktop browsers; one codebase.
- 3D chunky look, but side-view play (Option A): no full 3D camera orbit/aiming.
- Input: touch drag (primary) and mouse drag; responsive layout.
- Belt is both visual and gameplay: horizontal vs vertical squeeze changes movement; difference must be noticeable.
- No accounts, no online multiplayer, no backend. No level editor, no in-app purchases, no ads.
- Persist best scores locally on device (`localStorage`).
- Performance: keep scenes small/light (few objects, simple shapes/materials) for mobile.
- v1 scope: 1 adventure pack “Picnic Panic” = ~6 short levels + local best score/stars (“beat your best”). v1 must work silently (sound optional/later).

## Review Focus

- Touch slingshot on iPhone/iPad Safari: drag doesn’t scroll the page, release launches once, and coordinates map correctly at different canvas sizes (expected: playable aim/launch).
- Horizontal vs vertical belt: a player can tell by behavior (horizontal skids/wobbles, less roll; vertical rolls/tumbles more) and by look (visible belt squeeze).
- Mobile Safari performance/load: WASM physics loads, no crash on load, steady frame on small scenes (expected: game starts and runs).
- Reset/retry: after win/lose/restart no stuck bodies, no doubled listeners, score/progress state is consistent (expected: clean replay).
- localStorage missing/blocked (private mode/quota): game still plays; best-score save fails gracefully (expected: no uncaught exception).

---

## File Structure

- Create: `package.json`, `tsconfig.json`, `index.html`, `vite.config.ts` — project scaffold/build.
- Create: `src/style.css` — full-screen layout, HUD/overlay buttons, touch-safe (`touch-action: none` on canvas).
- Create: `src/main.ts` — bootstrap, create `Game`, wire UI.
- Create: `src/game/types.ts` — shared types/constants (shapes, belt orientation, level schema, tuning constants).
- Create: `src/game/belt.ts` — pure belt/creature config (random orientation, physics modifiers, display labels).
- Create: `src/game/levels.ts` — “Picnic Panic” 6-level data.
- Create: `src/game/scoring.ts` — stars/score calculation.
- Create: `src/game/storage.ts` — localStorage best-score read/write (safe).
- Create: `src/game/scene.ts` — Three.js renderer/scene/camera/lights/resize.
- Create: `src/game/physics.ts` — Rapier world init, fixed-step, body helpers.
- Create: `src/game/creatures.ts` — build creature mesh + Rapier body (shape + belt visual + face).
- Create: `src/game/slingshot.ts` — drag/aim/launch input (pointer events).
- Create: `src/game/game.ts` — orchestrates level load, turns, win/lose, HUD callbacks.
- Create: `src/game/ui.ts` — DOM HUD/map/overlays.
- Test: `src/game/belt.test.ts`, `src/game/scoring.test.ts`, `src/game/storage.test.ts`, `src/game/levels.test.ts`.

### Task 1: Scaffold project

**Files:**
- Create: `package.json`, `tsconfig.json`, `index.html`, `vite.config.ts`, `src/main.ts`, `src/style.css`

- [ ] **Step 1: Create Vite TS project files**
  - `package.json` scripts: `"dev":"vite"`, `"build":"tsc && vite build"`, `"preview":"vite preview --host"`, `"test":"vitest run"`.
  - deps: `three`, `@dimforge/rapier3d-compat`. devDeps: `typescript`, `vite`, `vitest`, `@types/three`.
- [ ] **Step 2: Create `index.html`** with `<div id="app"><canvas id="game"></canvas><div id="ui"></div></div>` and `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">`.
- [ ] **Step 3: Create minimal `src/main.ts` / `src/style.css`** (full-screen canvas, no scroll, `canvas { touch-action: none; }`).
- [ ] **Step 4: Install and verify**

Run: `npm install`
Expected: installs cleanly.

Run: `npm run build`
Expected: PASS (tsc + vite build).

- [ ] **Step 5: Commit**

```bash
git init
git add .
git commit -m "chore: scaffold belt creatures web game"
```

### Task 2: Types + belt logic (pure, tested)

**Files:**
- Create: `src/game/types.ts`, `src/game/belt.ts`
- Test: `src/game/belt.test.ts`

**Interfaces:**
- Produces: `type Shape = 'circle'|'square'|'triangle'`; `type Belt = 'horizontal'|'vertical'`; `type CreatureSpec = { id:string; shape:Shape; belt:Belt; color:number; role:'crew'|'grumpy' }`.
- Produces: `pickBelt(random: () => number): Belt` (pure, injectable RNG).
- Produces: `beltPhysics(belt: Belt): { friction:number; restitution:number; linearDamping:number; angularDamping:number; rollBoost:number }` with noticeable horizontal-vs-vertical difference.
- Produces: `shapePhysics(shape: Shape): { density:number; restitution:number }`.

- [ ] **Step 1: Write failing tests (`src/game/belt.test.ts`)**
  - `pickBelt(() => 0.1)` returns `'horizontal'`; `pickBelt(() => 0.9)` returns `'vertical'`.
  - `beltPhysics('horizontal').angularDamping` > `beltPhysics('vertical').angularDamping` (less roll).
  - `beltPhysics('vertical').rollBoost` > `beltPhysics('horizontal').rollBoost`.
  - `shapePhysics` returns defined density/restitution for all 3 shapes.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/game/belt.test.ts`
Expected: FAIL (module/functions missing).

- [ ] **Step 3: Implement `types.ts` and `belt.ts`** to satisfy tests. Keep tuning constants named/exported (`HORIZONTAL_BELT`, `VERTICAL_BELT`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/game/belt.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/game/types.ts src/game/belt.ts src/game/belt.test.ts
git commit -m "feat: add creature and belt gameplay config"
```

### Task 3: Scoring + storage + levels (pure, tested)

**Files:**
- Create: `src/game/scoring.ts`, `src/game/storage.ts`, `src/game/levels.ts`
- Test: `src/game/scoring.test.ts`, `src/game/storage.test.ts`, `src/game/levels.test.ts`

**Interfaces:**
- Produces: `calcStars(creaturesUsed:number, par:number): 1|2|3`.
- Produces: `loadBest(levelId:string): {stars:number; score:number} | null`, `saveBest(levelId:string, result:{stars:number; score:number}): void` (safe on storage errors).
- Produces: `PICNIC_PANIC: LevelDef[]` (6 levels). `LevelDef` includes `id,name,crew:[{shape,belt?}], grumpies:[{shape,belt?,x,y}], blocks:[{kind,x,y,w,h,angle?}]`.

- [ ] **Step 1: Write failing tests**
  - scoring: uses <= par => 3 stars, par+1 => 2, else 1 (exact par set in test).
  - storage: round-trips best; keeps higher stars/score; does not throw when `localStorage` throws (mock).
  - levels: `PICNIC_PANIC` has 6 levels, unique ids, each has >=1 crew and >=1 grumpy and valid shapes/belts.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/game/scoring.test.ts src/game/storage.test.ts src/game/levels.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement scoring/storage/levels**

Storage key: `belt-creatures:v1:best:<levelId>`. Wrap get/set in try/catch (Review Focus).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/game/scoring.test.ts src/game/storage.test.ts src/game/levels.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/game/scoring.ts src/game/storage.ts src/game/levels.ts src/game/*.test.ts
git commit -m "feat: add levels scoring and safe local progress"
```

### Task 4: Three.js scene shell

**Files:**
- Create: `src/game/scene.ts`
- Modify: `src/main.ts`, `src/style.css`

**Interfaces:**
- Produces: `createScene(canvas: HTMLCanvasElement): { scene, camera, renderer, resize():void, render():void }`.
- Fixed side-view camera (orthographic or perspective with fixed z); colorful sky/ground backdrop; lights.

- [ ] **Step 1: Implement `scene.ts`** (renderer with `antialias: true`, `setPixelRatio(Math.min(devicePixelRatio, 2))`; resize to container; camera frames play area).
- [ ] **Step 2: Wire `main.ts`** to init scene and run `requestAnimationFrame` loop calling `render()`.
- [ ] **Step 3: Verify build and manual smoke**

Run: `npm run build`
Expected: PASS.

Manual: `npm run dev` shows colored 3D scene, resizes with window, no console error.

- [ ] **Step 4: Commit**

```bash
git add src/game/scene.ts src/main.ts src/style.css
git commit -m "feat: add three.js side-view scene shell"
```

### Task 5: Rapier physics world

**Files:**
- Create: `src/game/physics.ts`

**Interfaces:**
- Produces: `initPhysics(): Promise<{ world: RAPIER.World; RAPIER: typeof import('@dimforge/rapier3d-compat') }>` (calls `RAPIER.init()`).
- Produces: `stepWorld(world, dt)` with fixed timestep accumulator (stable on mobile).
- Produces helpers: `makeGround(world, RAPIER)`, `makeBox(world,RAPIER,opts)`, `makeBall(world,RAPIER,opts)`.

- [ ] **Step 1: Implement `physics.ts`** with fixed timestep (e.g. 1/60), gravity `(0,-9.81,0)`.
- [ ] **Step 2: Wire a temporary ground + falling box in `main.ts`** to confirm sync.
- [ ] **Step 3: Verify**

Run: `npm run build`
Expected: PASS.

Manual: dev server shows box falling/landing (physics works in browser).

- [ ] **Step 4: Commit**

```bash
git add src/game/physics.ts src/main.ts
git commit -m "feat: add rapier physics world"
```

### Task 6: Creature builder (look + belt)

**Files:**
- Create: `src/game/creatures.ts`
- Modify: `src/game/game.ts` or `src/main.ts` (temp spawn)

**Interfaces:**
- Consumes: `CreatureSpec`, `shapePhysics`, `beltPhysics`.
- Produces: `createCreature({spec, position, RAPIER, world, scene}): { mesh:THREE.Group; body:RAPIER.RigidBody; spec }` and `removeCreature(...)`.
- Visual: body shape (sphere/box/triangular prism or cone-like), belt mesh squeezed horizontal/vertical, simple face (eyes/nose/mouth as small meshes). Keep cheap materials.

- [ ] **Step 1: Implement `createCreature`** mapping belt to scale/squash visual and to physics (friction/angularDamping/rollBoost). Apply rollBoost as small torque/angvel on launch (used by slingshot).
- [ ] **Step 2: Manual verify**

Run: `npm run build`
Expected: PASS.

Manual: spawn one horizontal and one vertical belt creature; belt is visibly squeezed; they bounce/roll differently when dropped.

- [ ] **Step 3: Commit**

```bash
git add src/game/creatures.ts
git commit -m "feat: add belt creature meshes and physics bodies"
```

### Task 7: Slingshot + pointer input

**Files:**
- Create: `src/game/slingshot.ts`
- Modify: `src/game/game.ts`

**Interfaces:**
- Produces: `attachSlingshot({canvas, camera, getCurrentBody, onLaunch, maxPull})` returning `dispose()`.
- Uses Pointer Events (`pointerdown/move/up/cancel`); prevents page scroll; converts pointer to world coords; clamps pull.

- [ ] **Step 1: Implement slingshot drag/aim/launch** (rubber-band line optional but nice). On release apply impulse/velocity; apply `rollBoost` sign by belt type.
- [ ] **Step 2: Manual verify**

Run: `npm run build`
Expected: PASS.

Manual desktop: mouse drag launches. Manual/touch emulation: pointer drag launches once, no page scroll.

- [ ] **Step 3: Commit**

```bash
git add src/game/slingshot.ts src/game/game.ts
git commit -m "feat: add slingshot drag and launch controls"
```

### Task 8: Level loading + win/lose

**Files:**
- Modify: `src/game/game.ts`, `src/game/levels.ts` (tune blocks if needed)

**Interfaces:**
- Produces: `Game` methods: `loadLevel(levelId)`, `restart()`, `nextLevel()`, `update(dt)`.
- Loads crew queue, spawns structures/Grumpies from `LevelDef`. Tracks remaining Grumpies (fallen below threshold / hit hard) and remaining crew. Emits/calls UI callbacks for state.

- [ ] **Step 1: Implement level load/reset** (clear old bodies/meshes safely). Randomize belt per creature when level def omits belt (uses `pickBelt(Math.random)`).
- [ ] **Step 2: Implement win/lose detection** and star calculation via `calcStars`.
- [ ] **Step 3: Verify**

Run: `npm run test`
Expected: PASS (pure tests still pass).

Manual: can complete a level, can fail/retry, no stuck state.

- [ ] **Step 4: Commit**

```bash
git add src/game/game.ts src/game/levels.ts
git commit -m "feat: load picnic panic levels with win lose flow"
```

### Task 9: UI/HUD + map + best scores

**Files:**
- Create: `src/game/ui.ts`
- Modify: `src/main.ts`, `src/style.css`, `src/game/game.ts`

**Interfaces:**
- Produces: `createUI(root, handlers)` showing level map (6 Picnic Panic cards with stars/best), in-game HUD (level name, crew remaining, score/stars), win/lose overlay (restart/next/map).
- Consumes: `loadBest`/`saveBest`.

- [ ] **Step 1: Implement map/HUD/overlay DOM** (big colorful buttons, touch-friendly).
- [ ] **Step 2: Wire `saveBest` on win; show best on map**. Handle storage errors (no throw).
- [ ] **Step 3: Verify**

Run: `npm run build && npm run test`
Expected: PASS.

Manual: best score persists after reload; game still works if storage blocked (simulate by try/catch path).

- [ ] **Step 4: Commit**

```bash
git add src/game/ui.ts src/main.ts src/style.css src/game/game.ts
git commit -m "feat: add picnic panic map hud and local best scores"
```

### Task 10: Mobile polish + smoke

**Files:**
- Modify: `src/style.css`, `src/game/scene.ts`, `src/game/slingshot.ts` (as needed)

- [ ] **Step 1: Mobile polish** — `touch-action:none` on canvas, prevent default on pointer move, safe viewport sizing (`100dvh`), landscape-friendly layout, cap pixel ratio to 2.
- [ ] **Step 2: Add README run notes**

Create: `README.md` with exact commands: `npm install`, `npm run dev`, `npm run test`, `npm run build`, `npm run preview`.

- [ ] **Step 3: Final verification**

Run: `npm run test`
Expected: PASS.

Run: `npm run build`
Expected: PASS.

Manual smoke: desktop Chrome + iPhone/iPad Safari (or responsive emulator) — can load map, play level, launch by touch drag, see belt difference, win/lose/restart, best score shown.

- [ ] **Step 4: Commit**

```bash
git add src/style.css src/game/scene.ts src/game/slingshot.ts README.md
git commit -m "chore: polish mobile controls and add run notes"
```

## Notes for Executor
- Keep Non-goals in mind (no backend/accounts/online multiplayer/level editor/IAP/ads/full 3D camera).
- If Rapier WASM load is awkward under Vite, use `@dimforge/rapier3d-compat` default init and confirm `vite.config.ts` handles wasm asset bundling.
- Prefer simple meshes/materials; avoid heavy shadows/postprocessing on mobile.
- Tuning (physics/star thresholds) is expected; keep constants centralized in `types.ts`/`belt.ts`.
