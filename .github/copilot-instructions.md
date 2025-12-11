# Repo guidance for AI coding agents

This small Phaser + Vite project is a single-page game. The instructions below capture the minimal, discoverable conventions an agent should follow to be productive.

## Big picture
- **Entry point:** `index.html` loads `src/main.js` as an ES module.
- **Game bootstrap:** `src/main.js` creates the Phaser `Game` with a `config` object (see `scene: [HomeScene]`).
- **Scenes:** All scene classes live in `src/scenes/` and use `export default class X extends Phaser.Scene`.
- **Main scenes to inspect:** `src/scenes/HomeScene.js` (game start/default) and `src/scenes/HelloScene.js` (example/debug scene).

## Project-specific conventions & patterns
- Scenes are default-exported ES modules. The `super(...)` string (e.g. `super('HomeScene')`) is used as the scene key — keep it consistent between class and any references.
- `preload()`, `create()`, `update()` are implemented per-Phaser conventions. Example: `HomeScene` loads external images via `this.load.image('player', 'https://...')` and sets up `this.player` in `create()`.
- Input handling: cursor keys are created with `this.input.keyboard.createCursorKeys()` and read in `update()`.
- Physics: the project uses Arcade physics (`physics.default: 'arcade'`) with `gravity: { y: 0 }` in `src/main.js`.
- Visuals: `pixelArt: true` and `backgroundColor` are set in the global Phaser `config` in `src/main.js`.
- Logging: scenes use `console.log()` (see `HelloScene`) — use browser DevTools console for lightweight debugging.

## Build / dev workflow (documented from `package.json`)
- Install dependencies: `npm install`
- Start dev server (Vite): `npm run dev` — `package.json` defines `"dev": "vite"`.
- The project does not include a `build` script in `package.json`; if adding a build step, prefer `vite build`.
- Open the app at the port Vite prints (commonly `http://localhost:5173`) and use browser DevTools for canvas/console debugging.

## Files to change for common tasks
- Add a new scene: create `src/scenes/NewScene.js` exporting a default class; import it in `src/main.js` and add to `config.scene` array.
- Add local assets: prefer `src/assets/` and reference them via relative paths in `preload()` (e.g. `this.load.image('key', '/src/assets/img.png')`). Current scenes use remote assets — be consistent with existing patterns.
- Keep scene class name and the `super('SceneKey')` string in sync.

## Dependencies & integration points
- Phaser version: defined in `package.json` (`phaser` dependency). Use Phaser 3 API patterns as shown in `src/main.js` and scenes.
- Dev server: `vite` (devDependency) — ES module import syntax and `type` in `package.json` may not match; rely on Vite's ESM handling when running dev server.

## What agents should not assume
- There are no test scripts or CI config files to rely on.
- No existing `.github` guidance files were found to merge — create or update the file with care and reference the files above.

## Examples (copyable)
- Run dev server:
```powershell
npm install
npm run dev
```
- Minimal new scene scaffold:
```javascript
export default class NewScene extends Phaser.Scene {
  constructor(){ super('NewScene'); }
  preload(){}
  create(){}
  update(){}
}
```

If anything above is unclear or you want additional automated checks (lint, build script, or a local asset pipeline), tell me which area to expand and I will iterate.
