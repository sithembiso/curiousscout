// Performance overlay. Press F3 (or open the page with ?perf in the URL) to show it.
// It shows frame rate, where each frame's time goes (by named section), what the GPU is
// asked to draw, and the worst recent frame. "Copy" puts a text report on the clipboard.
// Clicks pass through the panel to the game, except on its buttons.
//
// Instrumenting code:  pb('sim.fx') … pe('sim.fx')  times a section (names with a dot are
// shown indented under their parent). pc('particles', n) shows a counter.
// When the overlay is off every call returns at once, so the hooks cost next to nothing.

export const PERF = { on: false, holdRes: false };

// ---- switches: turn a feature off for the 3D render only, to measure what it costs ----
// The game registers them with pexp([{ id, n: label, objs: R => [[object, property, offValue], …] }]).
const EXP = [], saved = [];
export function pexp(list) { EXP.push(...list.map(e => ({ ...e, off: false }))); if (box) chips() }
export function expOff(R) {
  if (!PERF.on) return;
  for (const e of EXP) if (e.off) for (const [o, k, v] of e.objs(R)) if (o) { saved.push([o, k, o[k]]); o[k] = v }
}
export function expOn() { while (saved.length) { const [o, k, v] = saved.pop(); o[k] = v } }

const now = () => performance.now();
const sec = {};            // name -> { s: start, a: this frame, sum, max }
const cnt = {};            // name -> latest value
const RING = 400;          // frames kept for the graph, the worst frame and the 1% low (last 5 s)
const ringI = new Float32Array(RING), ringJ = new Float32Array(RING), ringT = new Float64Array(RING);
let ri = 0, rn = 0;
let fBeg = 0, fPrev = 0, frames = 0, winBeg = 0;
let sumI = 0, sumJ = 0, maxI = 0;
let lastRen = null, ren = { calls: 0, tris: 0, pts: 0, lines: 0, geo: 0, tex: 0, prog: 0 };
let scn = { all: 0, vis: 0 };
let spike = null;           // worst frame in the last few seconds
const rens = new Set();

// ---- GPU timer (only where the browser exposes EXT_disjoint_timer_query_webgl2) ----
const gpu = { gl: null, ext: null, cur: null, q: [], sum: 0, n: 0, last: 0, ok: null };
export function gpuBeg(r) {
  if (!PERF.on) return;
  const gl = r.getContext();
  if (gpu.gl !== gl) { gpu.q.forEach(q => gpu.gl && gpu.gl.deleteQuery(q)); gpu.q = []; gpu.gl = gl; gpu.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); gpu.ok = !!gpu.ext }
  if (!gpu.ext || gpu.cur || gpu.q.length > 6) return;
  gpu.cur = gl.createQuery(); gl.beginQuery(gpu.ext.TIME_ELAPSED_EXT, gpu.cur);
}
export function gpuEnd() {
  if (!gpu.cur) return;
  gpu.gl.endQuery(gpu.ext.TIME_ELAPSED_EXT); gpu.q.push(gpu.cur); gpu.cur = null;
}
function gpuPoll() {
  const gl = gpu.gl; if (!gl || !gpu.ext) return;
  while (gpu.q.length) {
    const q = gpu.q[0];
    if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
    if (!gl.getParameter(gpu.ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gpu.sum += ms; gpu.n++; gpu.last = ms }
    gl.deleteQuery(q); gpu.q.shift();
  }
}

// ---- sections and counters ----
export function pb(n) { if (PERF.on) { const o = sec[n] || (sec[n] = { s: 0, a: 0, sum: 0, max: 0, hit: 0 }); o.hit = 1; o.s = now() } }
export function pe(n) { if (PERF.on) { const o = sec[n]; if (o) o.a += now() - o.s } }
export function pc(n, v) { if (PERF.on) cnt[n] = v }

// ---- frame boundaries, called by the main loop ----
export function frameBeg(t) {
  if (!PERF.on) return;
  fBeg = now();
  if (fPrev) {
    const iv = t - fPrev; ringI[ri] = iv; ringT[ri] = t; sumI += iv; if (iv > maxI) maxI = iv;
  }
  fPrev = t;
}
export function frameEnd(r, scene) {
  if (!PERF.on) return;
  const js = now() - fBeg; ringJ[ri] = js; sumJ += js; ri = (ri + 1) % RING; rn = Math.min(RING, rn + 1); frames++;
  const iv = ringI[(ri + RING - 1) % RING];
  let top = null, topMs = 0;
  for (const k in sec) { const o = sec[k]; o.sum += o.a; if (o.a > o.max) o.max = o.a; if (!k.includes('.') && o.a > topMs) { top = k; topMs = o.a } o.a = 0 }
  if ((iv > 50 || js > 30) && (!spike || iv > spike.iv || now() - spike.at > 5000)) spike = { iv, js, top, topMs, at: now() };
  if (r) {
    if (!rens.has(r)) { rens.add(r); r.info.autoReset = false }
    const i = r.info; ren = { calls: i.render.calls, tris: i.render.triangles, pts: i.render.points, lines: i.render.lines, geo: i.memory.geometries, tex: i.memory.textures, prog: (i.programs || []).length };
    i.reset(); lastRen = r;
  }
  gpuPoll();
  if (frames % 4 === 0) graph();
  if (now() - winBeg > 500) { if (scene) { let a = 0, v = 0; scene.traverse(() => a++); scene.traverseVisible(() => v++); scn = { all: a, vis: v } } text(); winBeg = now() }
}

// ---- the overlay ----
let box, txt, cv, pos = 0, small = false, full = '';
const POS = ['left:calc(50% - 165px);top:8px', 'left:8px;bottom:8px', 'right:8px;bottom:8px', 'left:8px;top:8px', 'right:8px;top:8px'];
const BTN = 'all:unset;pointer-events:auto;font:inherit;background:#1d222b;color:#d8dde6;border:1px solid #39404c;border-radius:3px;padding:1px 6px;cursor:pointer';
function place() { box.style.cssText = BASE + POS[pos]; cv.style.display = small ? 'none' : 'block'; box.querySelector('[data-x]').style.display = small ? 'none' : 'flex'; if (full) txt.textContent = small ? full.split('\n').slice(0, 2).join('\n') : full }
const BASE = 'all:initial;display:block;position:fixed;z-index:50;width:330px;box-sizing:border-box;background:rgba(8,10,14,.88);border:1px solid #2a2f38;border-radius:6px;color:#d8dde6;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;padding:6px 8px;pointer-events:none;';
function build() {
  box = document.createElement('div'); box.id = 'perf';
  box.innerHTML = '<div style="display:flex;gap:6px;align-items:center;margin-bottom:4px"><b data-a="small" title="Show or hide the details" style="flex:1;color:#e8892f;cursor:pointer;pointer-events:auto">PERF</b>' +
    '<button data-a="copy" title="Copy a text report">Copy</button><button data-a="reset" title="Clear the numbers">Reset</button><button data-a="move" title="Move to another corner">Move</button><button data-a="x" title="Close (F3)">×</button></div>' +
    '<canvas width="314" height="54" style="all:unset;width:314px;height:54px;display:block;background:#0d1015"></canvas><div data-x style="all:unset;display:flex;flex-wrap:wrap;gap:3px;margin-top:5px"></div>' +
    '<pre style="all:unset;display:block;margin:5px 0 0;white-space:pre;font:inherit"></pre>';
  box.querySelectorAll('[data-a]').forEach(b => { if (b.tagName === 'BUTTON') b.style.cssText = BTN; b.onclick = e => { e.stopPropagation(); act(b.dataset.a) } });
  box.addEventListener('pointerdown', e => e.stopPropagation());
  box.addEventListener('wheel', e => e.stopPropagation());
  cv = box.querySelector('canvas'); txt = box.querySelector('pre');
  try { [pos, small] = JSON.parse(localStorage.getItem('of-perf-ui')) || [0, false] } catch (e) {}
  chips(); place(); document.body.appendChild(box);
}
function chips() {
  const x = box.querySelector('[data-x]'), all = [{ id: 'hold', n: 'Hold resolution', hold: 1 }, ...EXP];
  x.innerHTML = '<span style="all:unset;width:100%;color:#8b93a1">Switch off, then compare GPU ms:</span>';
  for (const e of all) {
    const b = document.createElement('button'), paint = () => { const v = e.hold ? PERF.holdRes : e.off; b.style.cssText = BTN + (v ? ';background:#5a2620;border-color:#a8483a;color:#ffd9d2' : '') };
    b.textContent = e.n; b.title = e.hold ? 'Stop the game changing its resolution while you compare' : 'Hide this from the 3D render';
    b.onclick = ev => { ev.stopPropagation(); if (e.hold) PERF.holdRes = !PERF.holdRes; else e.off = !e.off; paint(); reset() };
    paint(); x.appendChild(b);
  }
}
function act(a) {
  if (a === 'x') toggle(false);
  else if (a === 'reset') reset();
  else if (a === 'move' || a === 'small') { if (a === 'move') pos = (pos + 1) % POS.length; else small = !small; place(); try { localStorage.setItem('of-perf-ui', JSON.stringify([pos, small])) } catch (e) {} }
  else if (a === 'copy') { const s = report(); (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).catch(() => console.log(s)); }
}
function reset() { for (const k in sec) delete sec[k]; spike = null; rn = 0; ri = 0; ringT.fill(0); frames = 0; sumI = sumJ = maxI = 0; gpu.sum = gpu.n = 0; winBeg = now() }
function graph() {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, sc = H / 50; c.clearRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, H - 16.7 * sc, W, 1); c.fillRect(0, H - 33.3 * sc, W, 1);
  const n = Math.min(rn, W);
  for (let k = 0; k < n; k++) {
    const i = (ri - n + k + RING * 2) % RING, iv = ringI[i], js = ringJ[i], x = W - n + k;
    c.fillStyle = iv > 33.4 ? '#d85a4a' : iv > 17.5 ? '#d8b84a' : '#3f8f5a'; c.fillRect(x, H - Math.min(H, iv * sc), 1, Math.min(H, iv * sc));
    c.fillStyle = 'rgba(111,168,255,.9)'; c.fillRect(x, H - Math.min(H, js * sc), 1, Math.min(H, js * sc));
  }
}
const f1 = v => v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v) + '';
const big = v => v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : v + '';
function stats() {
  const f = Math.max(1, frames), avgI = sumI / f, avgJ = sumJ / f, t0 = performance.now() - 5000, arr = [];
  for (let i = 0; i < rn; i++) if (ringT[i] > t0) arr.push(ringI[i]);
  arr.sort((a, b) => b - a);
  const worst = arr.length ? arr[0] : maxI, low = arr.length ? arr[Math.max(0, Math.ceil(arr.length * .01) - 1)] : 0;
  return { fps: avgI ? 1000 / avgI : 0, avgI, avgJ, worst, low };
}
function lines() {
  const s = stats(), f = Math.max(1, frames), L = [];
  L.push(`${s.fps.toFixed(0).padStart(3)} fps ${f1(s.avgI)} ms  · last 5 s: worst ${f1(s.worst)} 1% ${f1(s.low)}`);
  const g = gpu.ok == null ? '–' : gpu.ok ? (gpu.n ? f1(gpu.sum / gpu.n) + ' ms' : '…') : 'n/a';
  L.push(`JS ${f1(s.avgJ)} ms   GPU ${g}${s.avgI > 18 && s.avgI > s.avgJ + 6 ? '   (waiting on GPU?)' : ''}`);
  const keys = Object.keys(sec).sort((a, b) => { const pa = a.split('.')[0], pb2 = b.split('.')[0]; const sa = sec[pa] ? sec[pa].sum : 0, sb = sec[pb2] ? sec[pb2].sum : 0; return pa === pb2 ? (a.includes('.') ? 1 : 0) - (b.includes('.') ? 1 : 0) || (sec[b].sum - sec[a].sum) : sb - sa });
  let named = 0;
  for (const k of keys) { const o = sec[k]; if (!o.hit) continue; const sub = k.includes('.'); if (!sub) named += o.sum / f; const nm = sub ? '  ' + k.slice(k.indexOf('.') + 1) : k;
    L.push(`${nm.padEnd(14)}${f1(o.sum / f).padStart(6)} ms  max ${f1(o.max).padStart(5)}`) }
  L.push(`${'other'.padEnd(14)}${f1(Math.max(0, s.avgJ - named)).padStart(6)} ms`);
  L.push(`draws ${ren.calls}  tris ${big(ren.tris)}  pts ${big(ren.pts)}  lines ${ren.lines}`);
  L.push(`geo ${ren.geo}  tex ${ren.tex}  shaders ${ren.prog}  objects ${scn.vis}/${scn.all}`);
  const c = Object.entries(cnt).map(([k, v]) => `${k} ${typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(2)) : v}`);
  for (let i = 0; i < c.length; i += 3) L.push(c.slice(i, i + 3).join('  '));
  if (performance.memory) L.push(`JS heap ${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB`);
  const offs = EXP.filter(e => e.off).map(e => e.n); if (offs.length || PERF.holdRes) L.push(`switched off: ${offs.join(', ') || 'nothing'}${PERF.holdRes ? ' (resolution held)' : ''}`);
  if (spike) L.push(`spike ${f1(spike.iv)} ms (JS ${f1(spike.js)}${spike.top ? ', ' + spike.top + ' ' + f1(spike.topMs) : ''}) ${((now() - spike.at) / 1000).toFixed(0)}s ago`);
  return L;
}
function text() {
  const L = lines(); full = L.join('\n'); txt.textContent = small ? L.slice(0, 2).join('\n') : full;
  for (const k in sec) { sec[k].sum = 0; sec[k].max = 0; sec[k].hit = 0 } sumI = sumJ = maxI = 0; frames = 0; gpu.sum = gpu.n = 0;
}
export function report() {
  const c = lastRen && lastRen.domElement;
  return ['Orbit Forge performance', new Date().toISOString(), navigator.userAgent,
    `screen ${innerWidth}×${innerHeight} @${devicePixelRatio}  canvas ${c ? c.width + '×' + c.height : '?'}`,
    gpuName(), 'timer resolution ' + timerRes() + ' ms', ...full.split('\n')].join('\n');
}
function timerRes() { let a = now(), b; while ((b = now()) === a); return +(b - a).toFixed(3) }
function gpuName() {
  const gl = lastRen && lastRen.getContext(); if (!gl) return '';
  const d = gl.getExtension('WEBGL_debug_renderer_info');
  return 'GPU ' + (d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
}

export function toggle(on = !PERF.on) {
  PERF.on = on;
  if (on) { if (!box) build(); box.hidden = false; reset(); fPrev = 0 }
  else { if (box) box.hidden = true; for (const r of rens) { r.info.autoReset = true } rens.clear(); if (gpu.cur) gpuEnd() }
  try { localStorage.setItem('of-perf', on ? '1' : '') } catch (e) {}
}

addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); toggle() } });
// for tests and for reading numbers from the console
window.ofPerf = { toggle, report, get on() { return PERF.on } };
let want = /[?&]perf\b/.test(location.search);
try { want = want || localStorage.getItem('of-perf') === '1' } catch (e) {}
if (want) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => toggle(true)); else toggle(true) }
