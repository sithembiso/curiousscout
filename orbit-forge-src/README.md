# Orbit Forge (source)

This folder is the source for **`../orbit-forge/index.html`**, the page the site serves.
Every other game on CuriousScout is one hand-written file; Orbit Forge is written as
ES modules and built into that same kind of single self-contained page with
[Vite](https://vite.dev) and `vite-plugin-singlefile`. three.js comes from npm and is
bundled in, so the built page needs nothing from a CDN except the Google font.

**Don't edit `../orbit-forge/index.html` by hand.** Edit the files here and rebuild.

## Working on it

```bash
cd orbit-forge-src
npm install        # once
npm run dev        # live-reloading dev server
npm run build      # writes ../orbit-forge/index.html, then commit that file too
```

The site has no build step on deploy: Cloudflare serves the committed files as they are.
So after changing anything here, run `npm run build` and commit the rebuilt
`../orbit-forge/index.html` together with the source. `package.json` lives in this
folder on purpose, not at the repo root, so the deploy keeps treating the repo as plain
static files.

## Layout

`index.html` holds the page markup; `src/main.js` imports every module in load order and
runs their start-up code.

| Folder | What's in it |
| --- | --- |
| `src/util.js`, `src/state.js` | Shared helpers, and `GS`: the game state several modules change |
| `src/world/` | The Tau Ceti system and orbital mechanics |
| `src/parts/` | Rocket parts, career mode and tech tree, stage analysis |
| `src/build/` | The hangar (build screen) |
| `src/flight/` | The vessel, physics, autopilot, orbit maths, launch escape system |
| `src/surface/` | Surface walks and rovers |
| `src/crew/` | The two astronauts: language, conversations, orders, voices, cabin |
| `src/gfx/` | three.js scenes, materials, shaders, part models, per-frame drawing |
| `src/ui/` | HUD, map, keyboard and mouse |
| `src/audio.js`, `src/loop.js` | Engine sound, and the main loop |

### Shared state

ES modules can read each other's variables but can't assign to them. Variables that more
than one module changes (the parts stack `GS.stack`, time `GS.t`, time warp `GS.warp`,
the camera, career progress and so on) live on the `GS` object in `src/state.js`.
A variable only one module changes stays in that module and is exported read-only.

### Start-up order

Modules mostly just declare things. Start-up work that touches other modules (wiring
buttons, first render) sits in an exported `init()` in each module, and `main.js` calls
those in order once everything has loaded. Keep new start-up code there rather than at
a module's top level, so modules never use each other before they've loaded.
