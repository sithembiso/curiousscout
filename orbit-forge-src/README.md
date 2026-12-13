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
| `src/perf.js` | The performance overlay (F3), see below |
| `src/three-setup.js` | Runs first: keeps three.js's old colour handling, and `LI`, the light-unit factor (see below) |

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

## Performance overlay

Press **F3** in the game, or open it with `?perf` in the URL (`orbit-forge/?perf`), to show
the profiler from `src/perf.js`. It stays on across reloads until you close it.

- **Top line:** frames per second and average frame time, plus the worst frame and the
  1% low over the last 5 seconds. In the graph, green bars are frames under 17 ms, yellow
  under 33 ms and red slower. The blue part of each bar is time spent in our JavaScript.
- **JS / GPU:** JavaScript time per frame and, where the browser exposes
  `EXT_disjoint_timer_query_webgl2` (many desktop browsers hide it), GPU time. If frames are
  slow but JS time is short, the panel says *waiting on GPU?*.
- **Sections:** average and peak milliseconds for each timed section of the frame
  (`sim`, `draw`, `hud`…), with sub-sections indented. *other* is untimed JS.
- **Renderer:** draw calls, triangles, points, geometries, textures, shader programs, and
  visible/total scene objects, all counted for the whole frame including shadow passes.
- **Counters:** particles, debris, physics steps, time warp, pixel ratio. **spike** is the
  worst frame of the last few seconds and the section that took longest in it.
- **Copy** puts a text report (browser, screen, GPU name, all of the above) on the clipboard.
  **Move** cycles the panel's corner; clicking **PERF** collapses it to the top two lines.
  Clicks pass through the panel to the game.

To time new code: `import { pb, pe, pc } from './perf.js'`, then `pb('draw.thing')` …
`pe('draw.thing')`; a name with a dot shows under its parent. `pc('name', value)` adds a
counter. When the panel is closed these calls return at once.

Browsers round `performance.now()` to about 0.1 ms, so sections under that read as 0.

## three.js version notes

Orbit Forge uses three.js 0.187 (upgraded from 0.149). The look was tuned on 0.149, so:

- `THREE.ColorManagement.enabled = false` (in `src/three-setup.js`): hex colours are used
  as-is, as before. Shaders that want linear colours call `convertSRGBToLinear()` themselves.
- Lights use the new physical units. Create every light as `LI * <old intensity>`
  (`LI = Math.PI`, from `src/three-setup.js`), including intensities set each frame.
  Lamps (point and spot lights) also fade differently now; see the notes in `src/crew/cabin.js`.
- The flight sky map lights things more than it used to (three now filters it with GGX),
  so `scene.environmentIntensity` is 0.75 and the Terra and Selene globes get none.
- `renderer.clear()` and the shadow pass don't turn depth writes back on. Set
  `renderer.state.buffers.depth.setMask(true)` before clearing depth by hand.
- three now skips off-screen `InstancedMesh`es itself, using their instances.
