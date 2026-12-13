// The main loop
import * as THREE from 'three';
import { GS } from './state.js';
import { $, clamp } from './util.js';
import { bayRenderer, bayScene, drawBay, initBay3, renderBay, renderBuild } from './build/hangar.js';
import { S, hold, mode } from './flight/ship.js';
import { sim } from './flight/physics.js';
import { eva, evaTick } from './surface/eva.js';
import { rovA, rovTick } from './surface/rover.js';
import { audioUpd } from './audio.js';
import { R3, initFlight3 } from './gfx/scene.js';
import { draw } from './gfx/draw.js';
import { curPitch, hud, sync } from './ui/hud.js';
import { PERF, frameBeg, frameEnd, pb, pe, pc } from './perf.js';

let last=performance.now();
let fr=0;
let ftA=16;
let dprT=0;
let DPR=Math.min(2,devicePixelRatio||1);
function loop(now){const fms=now-last,dt=Math.min(.25,fms/1000);last=now;ftA=ftA*.92+Math.min(fms,200)*.08;frameBeg(now);try{
 if(mode==='flight'&&R3&&!PERF.holdRes&&(dprT+=fms)>1200){dprT=0;const mx=Math.min(2,devicePixelRatio||1);let d=DPR;if(ftA>38)d=Math.max(.5,DPR*.8);else if(ftA<20)d=Math.min(mx,DPR*1.1);if(Math.abs(d-DPR)>.02){DPR=d;R3.r.setPixelRatio(DPR)}}
  if(mode==='flight'&&S&&(eva||rovA)){S.tin=[0,0];S.inp=0;pb('tick');if(eva)evaTick(dt);else rovTick(dt);pe('tick');pb('sim');sim(dt);pe('sim');pb('draw');if(R3)draw();pe('draw');if(fr++%4===0){pb('hud');hud();pe('hud')}}else if(mode==='flight'&&S){S.tin=[(GS.keys.KeyH||hold.f?1:0)-(GS.keys.KeyN||hold.b?1:0),(GS.keys.KeyJ||hold.lt?1:0)-(GS.keys.KeyL||hold.rt?1:0)];S.inp=(GS.keys.KeyA||GS.keys.ArrowLeft||hold.l?1:0)-(GS.keys.KeyD||GS.keys.ArrowRight||hold.r?1:0);if(S.inp&&S.sasM==='pitch')S.pitchT=clamp(curPitch(),0,180);
  if(GS.keys.KeyW||GS.keys.ShiftLeft||GS.keys.ArrowUp){S.thr=Math.min(1,S.thr+dt*.8);sync()}if(GS.keys.KeyS||GS.keys.ControlLeft||GS.keys.ArrowDown){S.thr=Math.max(0,S.thr-dt*.8);sync()}
  pb('sim');sim(dt);pe('sim');pb('draw');if(R3)draw();pe('draw');if(fr++%4===0){pb('hud');hud();pe('hud')}}else if(mode==='build'){pb('bay');renderBay(dt);pe('bay')}pb('audio');audioUpd();pe('audio');
  if(PERF.on){pc('mode',mode);pc('dpr',mode==='flight'?DPR:devicePixelRatio);if(S&&mode==='flight'){pc('particles',GS.fx.length);pc('debris',GS.debris.length);pc('warp',GS.warp)}frameEnd(mode==='flight'?R3&&R3.r:bayRenderer(),mode==='flight'?R3&&R3.sc:bayScene())}}catch(err){console.error(err)}requestAnimationFrame(loop)}
new ResizeObserver(()=>{if(mode==='build')drawBay()}).observe($('#bay'));

// start-up work that touches other modules: run in order by main.js
export function init(){
if(THREE){initBay3();initFlight3()}
renderBuild();
requestAnimationFrame(loop);
}
