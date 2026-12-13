# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**CuriousScout** — a static site (no build system) hosting a collection of browser games. The root `index.html` is an arcade/neon-themed landing page (byline "By Lunga Khumalo", Buy Me a Coffee support at buymeacoffee.com/curiousscout) that links to each game.

There is **no root package.json, bundler, test runner, linter, or CI**. (Orbit Forge is the one exception, with its own Vite build in `orbit-forge-src/` — see below.) Everything is hand-written HTML/CSS/JS opened directly in a browser.

## Layout

- `index.html` — the landing page. Contains a `<main>` of game cards.
- `<game name>/index.html` — each game is **one fully self-contained file** (all CSS and JS inline) in its own directory: `astronomia/`, `balloon pop/`, `claudecraft/`, `cluckdown/`, `football rivals/`, `football rivals 3d/`, `geo-jump/`, `math mine/`, `orbit-forge/` (built — see below), `startube/`, `toon studio/`. Directory names may contain spaces.

- `startube/` is a YouTube-style video app. Its built-in videos are canvas animations drawn from the playback clock (each video's `draw(ctx, t)` is a pure function of time, so seeking is instant); uploads, likes, comments and playlists live in the viewer's browser (IndexedDB / localStorage). Kids (ages 3–10) can also **share** a video with everyone via `startube-server/` — but only through a strict path: a grown-up gate on the device, made-up channel names (never typed), no comments (emoji cheers only), one report hides a video, and **nothing is public until the site owner approves it** in the hidden review room at `startube/#/review`. Sharing is switched off while the `SERVER` constant in `startube/index.html` is empty. Keep these safeguards when editing.

- `orbit-forge/` is the **one built game**: its `index.html` is generated, not hand-written. The source is ES modules in `orbit-forge-src/`, built with Vite (+ `vite-plugin-singlefile`) into one self-contained page, with three.js bundled from npm. Edit the source, run `npm run build` inside `orbit-forge-src/`, and commit both the source and the rebuilt `orbit-forge/index.html` — the deploy has no build step. Its `package.json` stays inside `orbit-forge-src/`, never at the repo root, so the deploy still sees a plain static site. Details in `orbit-forge-src/README.md`.

- `startube-server/` — the one backend in the repo: a separate Cloudflare Worker (R2 bucket for video files, D1 database, `ADMIN_KEY` secret) that is **not** part of the static site deploy. Setup steps are in its `README.md`.

- `analytics.js` — the one shared local script in the repo, loaded by the landing page and every game. See **Analytics** below.

The only external runtime dependencies in the entire repo are CDN `<script>`/`<link>` tags: the landing page loads Google Fonts (Orbitron, Press Start 2P), and `claudecraft/`, `astronomia/` and `toon studio/` load three.js from cdnjs. (Orbit Forge bundles its own three.js 0.149 instead.) Note the cdnjs path uses `r128`, **not** `0.128.0` — the latter 404s. Games are otherwise dependency-free — there is no local `node_modules` to install outside `orbit-forge-src/`, and any that appears elsewhere is stray and should not be committed (see `.gitignore`).

## Running / verifying

No install or build. Either open a game file directly:

```bash
open "claudecraft/index.html"      # macOS; opens in default browser
```

…or serve the root to exercise the landing page and its links together:

```bash
python3 -m http.server 8000        # then visit http://localhost:8000
```

## Publishing

Convention: **commit straight to `main` and push — no PRs.** The site deploys automatically via **Cloudflare Workers** whenever changes land on `main` at `origin` (github.com:sithembiso/curiousscout.git), so pushing `main` is the publish step. (GitHub Pages is not used.)

## Analytics

`analytics.js` (repo root) is loaded by the landing page and by every game via
`<script defer src="../analytics.js"></script>` just before `</head>`. It is the
**one shared local script** in the repo — a deliberate exception to the
"self-contained file" rule, so the PostHog key and event logic live in one place
instead of being duplicated across ten files.

It sends four events, all carrying a `game` property taken from the directory
name (so a **new game needs no edit to `analytics.js`** — just the script tag):

| Event | Meaning |
| --- | --- |
| `game_card_clicked` | A card was clicked on the landing page (interest) |
| `game_opened` | A game page actually loaded (opens) |
| `game_engaged` | Still there after 30s of *visible* time (real play) |
| `game_closed` | Best-effort on exit, carries `seconds` |

`game_opened` → `game_engaged` is the pair worth watching: opens alone can't
distinguish a game people love from one they bounced off immediately.

Deliberate settings, because the audience is children: `autocapture: false`,
`disable_session_recording: true`, `disable_surveys: true`,
`person_profiles: 'identified_only'`, `respect_dnt: true`. Only the four events
above are sent, and nothing identifies a visitor. `respect_dnt` does cost some
data — flip it to `false` to count Do-Not-Track visitors.

Local development (`file://` or localhost) **logs events to the console instead
of sending them**, so testing never pollutes the numbers. To deliberately test
the real pipeline from localhost, append `?analytics=live` to the URL.

### Play counter

`analytics.js` also keeps a public play counter, separate from PostHog. The site
is plain files with no database, so the counts are kept by **Abacus**
(`abacus.jasoncameron.dev`), a free public counter service that needs no
account: one counter per game, `curiousscout/plays-<game>` (spaces become `-`).
Once a game has been visible for 10 seconds (`PLAY_AFTER`) it hits
`/hit/curiousscout/plays-<game>`; the landing page reads `/get/…` for each card
and adds "N plays" beside its PLAY, plus a "N games played" total under the
byline (a game with no plays yet shows nothing). Only the game name is sent.
Local dev only logs instead of counting unless `?analytics=live`. Set
`PLAYS_SERVER` to `''` in `analytics.js` to switch the counter off.

Games can add their own events with the global `track()`:
`track('level_cleared', { level: 3 })`.

## Adding or updating a game

1. Put the game at `<game name>/index.html`, fully self-contained.
2. Add `<script defer src="../analytics.js"></script>` before `</head>` (see **Analytics**).
3. Add a card to the top of `<main>` in the root `index.html` (newest games are listed first). Follow the existing card pattern exactly:

```html
<a class="card" href="<dir>/" style="--accent:#HEX;">
  <div class="icon"><svg viewBox="0 0 64 64" ...>…inline SVG icon…</svg></div>
  <h2>Game Name <span class="ver">1.0</span></h2>
  <p>Short blurb.</p>
  <div class="play">PLAY &#9654;</div>
</a>
```

Conventions to preserve:
- **URL-encode spaces** in the `href` (e.g. `football%20rivals/`, `math%20mine/`).
- Each card sets a per-game accent color via the inline `--accent` custom property and carries a hand-drawn inline `<svg>` icon.
- The `<span class="ver">` badge holds the version label — free-form (e.g. `1.0`, `WC`, `0.6`). ClaudeCraft uses a `0.x` lineage (0.0 Classic — a building-only sandbox added later as the "where it began" mode → 0.1 Aether → 0.2 Underworld → 0.3 Milk & Honey → 0.4 Swords → 0.5 Pets → 0.6 Demons & Angels → 0.7 Biomes of Darkness → 0.7.1 Topped Up → 0.8 Water & Wonders; the game opens as 0.7 — `CURRENT_VERSION` — and 0.7.1/0.8 are optional in its Settings version picker, so the card shows 0.7), which supersedes any older `5.0`-style number.
- Games namespace their DOM ids with a short prefix (`cc-` ClaudeCraft, `mtc-` math mine, `round-` balloon pop, `ts-` Toon Studio, `st-` StarTube). Since each game is its own page this is stylistic scoping, not a hard requirement — but match the game's existing prefix when editing one.
