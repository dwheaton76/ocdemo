# Belt Creatures — “Picnic Panic” (v1) Design

## Intent & why
A colorful, silly 3D-feeling web game you can play on desktop or iPhone/iPad. The fun comes from flinging cute “belt creatures” at wobbly structures to bonk mischievous Grumpies, with the belt making each creature look funny and behave a bit differently.

## Goals
- Playable in a browser on desktop and Safari on iPhone/iPad (touch + mouse).
- 3D chunky look, but side-view play (Option A): easy to aim on touch screens.
- Core loop feels like Angry Birds: aim slingshot → launch → physics chaos → clear Grumpies → 1–3 stars.
- Belt creatures are the whole cast (your crew and the Grumpy targets) with visible personality (eyes/ears/nose/mouth, reactions).
- Belt is both visual and gameplay: horizontal vs vertical squeeze changes movement.
- First release slice: 1 adventure pack (“Picnic Panic”, ~6 short levels) + local best scores (competition = beat your best).

## Non-goals (v1)
- No accounts, no online multiplayer, no backend.
- No level editor, no in-app purchases, no ads.
- No full 3D camera orbit/aiming (kept to side-view play).
- No complex story beyond light theme/level names.

## Anti-goals (would be a failure even if it “works”)
- Hard to control on a phone (tiny targets, camera/aim fights the player).
- Belt is invisible or has no noticeable effect.
- Levels feel slow/heavy or confusing on mobile Safari.

## Constraints
- Platform: web, must run on iPhone/iPad Safari + desktop browsers; one codebase.
- Input: touch drag (primary) and mouse drag; responsive layout.
- Performance: keep scenes small/light (few objects, simple shapes/materials) for mobile.
- No backend; persist best scores locally on device (localStorage).

## Approaches considered
- **A1 — Three.js (3D render) + Rapier (physics) + Vite/TypeScript web app (PICKED).** Best match for 3D look + side-view physics + web/mobile. *Tradeoff:* wire pieces together ourselves.
- **A2 — Godot web export.** Good editor/tools. *Tradeoff:* heavier toolchain and riskier/heavier mobile-web export.
- **A3 — 2D physics with fake-3D art.** Simpler. *Tradeoff:* fights the 3D request.

Picked A1 because it fits the chosen platform/look and keeps delivery “just a web page.”

## The design (decided / proposed)

### Core play
- Side view of a 3D scene. Left side: slingshot + crew queue. Right side: structure + Grumpies.
- Drag to pull back/aim, release to launch. Show a simple aim guide/power.
- Level ends when all Grumpies are cleared (win) or crew is used up (retry). Score/stars based on creatures remaining.

### Belt creatures (crew & Grumpies)
- **Shapes (gameplay):** circle = light/bouncy; square = medium/steady; triangle = a bit heavier/pointy “poker”. (Tuning left to builder.)
- **Look:** bright colors, two eyes, ears, nose, mouth; simple reactions (idle, nervous-on-sling, hit/dizzy, cheer).
- **Belt (visual + gameplay):** a belt squeezed tight around the body, placed **randomly horizontal or vertical** per creature.
  - *Horizontal belt (“pancake”):* wider contact / more skid and wobble, less rolling.
  - *Vertical belt (“hourglass”):* rolls/tumbles forward more, punches through easier.
  (Exact physics values are tuning; the difference must be noticeable.)
- Grumpies are belt creatures too (same visual language), perched on structures.

### Structure & modes
- **Adventure:** a small map with 1 pack, “Picnic Panic” = ~6 levels (picnic-table/food-box forts).
- **Competition (v1):** local best score/stars per level shown on the map/level card (“beat your best”). No online leaderboard.

### UI / feel
- Big colorful buttons, minimal text. Works portrait or landscape on iPad/iPhone (landscape preferred for side view).
- Quick restart/next-level. Fun bouncy sounds/music can be added later; v1 must work silently.

### Technical shape
- Vite + TypeScript app. `three` for rendering, `@dimforge/rapier3d-compat` for physics.
- Simple level data (TS) defining structure pieces, Grumpy placements, crew lineup.
- LocalStorage for progress/best scores.
- No backend.

## Left to the builder (tuning/details)
- Exact physics numbers, star thresholds, and level layouts.
- Final color palette, character faces/animations, and sound.
- Whether landscape is locked on phones (recommended) vs supporting both.
- Precise belt-randomization rule (per spawn/level) as long as it’s visible and fair.
