// Keyboard, mouse and flight buttons, the parts menu, fullscreen and maneuvers
import * as THREE from 'three';
import { GS } from '../state.js';
import { $, PI, clamp, store } from '../util.js';
import { BODIES, T, bpos } from '../world/bodies.js';
import { PARTS } from '../parts/parts.js';
import { cycleCam } from '../gfx/partMesh.js';
import { renderBuild, rmSel } from '../build/hangar.js';
import { S, WARPS, chute, decouple, engOn, hold, ignBurst, jettison, launch, mode, openFair, recover, science, segRanges, sideSep, stage, toHangar, toast, toggleLegs, toggleSolar } from '../flight/ship.js';
import { apOff, apOn, thrNow } from '../flight/autopilot.js';
import { burnTime, nu2M, orbitNow, stateAt, wrap2 } from '../flight/orbit.js';
import { toggleIVA } from '../crew/cabin.js';
import { eva, evaClick, evaToggle } from '../surface/eva.js';
import { abortLES, dropLES, lesIdx } from '../flight/les.js';
import { rovA, rovAct, rovToggle } from '../surface/rover.js';
import { initComms } from '../crew/voice.js';
import { AUD, audioOn } from '../audio.js';
import { R3 } from '../gfx/scene.js';
import { ts } from '../gfx/draw.js';
import { curPitch, mapFit, pickBody, pitUI, setPitch, setTgt, sync, toggleMap } from './hud.js';

const zoom=f=>{if(rovA&&!GS.map&&S&&S.rov){S.rov.cd=clamp(S.rov.cd/f,5,80);return}if(GS.iva&&!GS.map)return;if(GS.map)GS.mapD=clamp(GS.mapD/f,2e4,1.2e12);else GS.camD=clamp(GS.camD/f,4,3e7)};
addEventListener('keydown',e=>{if(mode==='build'){if((e.key==='Delete'||e.key==='Backspace')&&GS.sel>=0&&e.target===document.body){e.preventDefault();rmSel()}return}
 if(e.target.matches&&e.target.matches('input,textarea,select'))return;GS.keys[e.code]=1;const c=e.code;if(e.target.tagName==='BUTTON'&&c==='Space'){e.target.blur()}if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(c))e.preventDefault();if(e.repeat)return;
 if(rovA&&(c==='KeyE'||c==='Space')){if(c==='KeyE')rovAct();return}if(c==='Backspace'){e.preventDefault();abortLES();return}if(c==='KeyI'){rovToggle();return}
 if(c==='Space')stage();else if(c==='KeyZ'){S.thr=1;sync()}else if(c==='KeyX'){S.thr=0;sync()}else if(c==='KeyM')toggleMap();else if(c==='KeyT')S.sasM=S.sasM==='off'?'hold':'off';else if(c==='KeyE')science();else if(c==='KeyN'&&S.node)S.sasM='node';else if(c==='KeyP')chute();
 else if(c==='Period'){S.warpTo=null;GS.warp=Math.min(WARPS.length-1,GS.warp+1)}else if(c==='Comma'){S.warpTo=null;GS.warp=Math.max(0,GS.warp-1)}else if(c==='KeyR')toggleRcs();else if(c==='KeyF')fs();else if(c==='KeyV')toggleIVA();else if(c==='KeyO')apToggle();else if(c==='KeyG')toggleLegs();else if(c==='KeyK')toggleSolar();else if(c==='KeyY')jettison();else if(c==='BracketLeft')setPitch((S.sasM==='pitch'?S.pitchT:curPitch())-5);else if(c==='BracketRight')setPitch((S.sasM==='pitch'?S.pitchT:curPitch())+5);else if(c==='KeyB')$('#bParts').click();else if(c==='KeyU')cycleCam();else if(c==='KeyQ')evaToggle();else if(c==='KeyC'){e.preventDefault();$('#bComms').click()}});
addEventListener('keyup',e=>{GS.keys[e.code]=0});
addEventListener('blur',()=>{GS.keys={}});
export const fc=$('#fc');
fc.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.15:1/1.15)},{passive:false});
let drag=null;
let dmv=0;
fc.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];dmv=0;fc.setPointerCapture(e.pointerId)});
addEventListener('pointerup',e=>{if(drag&&dmv<6&&GS.map&&!pickBody(e))placeNode(e);else if(drag&&dmv<6&&!GS.map&&eva)evaClick(e);else if(drag&&dmv<6&&!GS.map&&!GS.iva&&!rovA)pickPart(e);drag=null});
function placeNode(e){if(!S||S.dead||S.landed)return;const o=orbitNow();if(!o)return toast('Maneuvers need a closed orbit');const r=fc.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,bb=bpos(S.body,GS.t);
 let best=1e9,bn=0;for(let i=0;i<720;i++){const nu=i/720*2*PI,st=stateAt(o.el,S.body.mu,nu),q=ts(bb[0]+st[0],bb[1]+st[1]),d=Math.hypot(q[0]-mx,q[1]-my);if(d<best){best=d;bn=nu}}
 if(best>20)return;setNodeNu(bn,o)}
function setNodeNu(nu,o=orbitNow()){if(!o)return;const dtn=wrap2(nu2M(nu,o.el.e)-o.M0)/o.n;S.node={t:GS.t+Math.max(dtn,1),pro:S.node?S.node.pro:0,rad:S.node?S.node.rad:0,lock:false};GS.predAge=99}
fc.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];dmv+=Math.abs(dx)+Math.abs(dy);if(GS.map){GS.mapY-=dx*.006;GS.mapP=clamp(GS.mapP+dy*.006,.05,1.55)}else if(rovA&&S.rov){S.rov.cy-=dx*.006;S.rov.cp=clamp(S.rov.cp+dy*.006,.05,1.4)}else if(eva){eva.yaw-=dx*.005;eva.pitch=clamp(eva.pitch-dy*.005,-1.3,1.3)}else if(GS.iva){GS.ivaY=clamp(GS.ivaY-dx*.004,-1.9,1.9);GS.ivaP=clamp(GS.ivaP-dy*.004,-1.3,1.3)}else{GS.camY-=dx*.006;GS.camP=clamp(GS.camP+dy*.006,-1.45,1.5)}drag=[e.clientX,e.clientY]});
for(const[id,k]of[['#rL','l'],['#rR','r']]){const b=$(id);b.onpointerdown=e=>{hold[k]=1;b.setPointerCapture(e.pointerId)};b.onpointerup=b.onpointercancel=()=>hold[k]=0}
$('#thr').oninput=e=>{if(S){S.thr=e.target.value/100;sync()}};
$('#sasM').onchange=e=>{S.sasM=e.target.value;if(S.sasM==='pitch')S.pitchT=clamp(curPitch(),0,180);e.target.blur();pitUI()};
$('#pit').oninput=e=>setPitch(+e.target.value);
export function toggleRcs(){if(!S||S.dead)return;if(!GS.stack.some(q=>q.id==='rcs'))return toast('No RCS thrusters on board');S.rcs=!S.rcs;if(S.rcs&&!GS.stack.some(q=>q.id==='mono'&&q.f>0))toast('RCS on, but there is no monopropellant');else toast(S.rcs?'RCS on: H/N forward/back, J/L left/right':'RCS off')}
document.querySelectorAll('#rcsPad button').forEach(b=>{const k=b.dataset.h;b.onpointerdown=e=>{hold[k]=1;b.setPointerCapture(e.pointerId)};b.onpointerup=b.onpointercancel=()=>hold[k]=0});
$('#tgt').onchange=e=>{setTgt(BODIES.find(b=>b.name===e.target.value)||null);e.target.blur()};
$('#fT').onclick=()=>{if(!GS.TGT)return toast('Pick a target first');GS.MAPF=GS.TGT;GS.mapD=Math.max(GS.TGT.R*14,Math.min(GS.TGT.soi,GS.TGT.R*40))};
$('#fS').onclick=()=>{GS.MAPF=null;mapFit()};
function apToggle(){if(!S||S.dead)return;if(S.ap){apOff('Autopilot off');return}if(!GS.TGT){if(!GS.map)toggleMap();return toast('Pick a destination: click a world on the map, then press Autopilot again')}apOn(GS.TGT)}
GS.PM=null;
let pmLast='';
export const _ray=THREE?new THREE.Raycaster():null;
function pickPart(e){if(!S||S.dead||!R3||!R3.rk)return;const r=fc.getBoundingClientRect(),v=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);_ray.setFromCamera(v,R3.cam);
 const parts=R3.rk.children.slice(0,GS.stack.length),hit=_ray.intersectObjects(parts,true)[0];if(!hit){if(GS.PM!==-1){GS.PM=null;pmUI()}return}let o=hit.object;while(o.parent&&o.parent!==R3.rk)o=o.parent;const i=parts.indexOf(o);if(i<0)return;GS.PM=i;pmUI()}
function segFuel(i){for(const[a,b]of segRanges())if(i>=a&&i<=b){let f=0;for(let j=a;j<=b;j++){const k=PARTS[GS.stack[j].id].k;if(k!=='srb'&&k!=='mono'&&k!=='side')f+=GS.stack[j].f}return f}return 0}
function partRow(i){const q=GS.stack[i],P=PARTS[q.id],k=P.k;let s=(P.m+q.f+(q.sm||0)).toFixed(2)+' t',b='';
 if(k==='eng'){const on=engOn(i),f=segFuel(i);s=(on?(f<=0?'On, no fuel in its stage':S.thr>0?'Running':'On, throttle at 0'):'Off')+' · '+Math.round(f*1000).toLocaleString()+' kg fuel';b=on?`<button data-a="off" data-i="${i}">Shut down</button>`:`<button class="go" data-a="on" data-i="${i}">Activate engine</button>`}
 else if(k==='srb'){const on=engOn(i);s=(q.f<=0?'Burnt out':on?'Burning':'Ready')+' · '+Math.round(q.f*1000).toLocaleString()+' kg';b=on||q.f<=0?'':`<button class="go" data-a="on" data-i="${i}">Ignite</button>`}
 else if(k==='dec'){if(i>0){s='Drops the '+(GS.stack.length-i-1)+' parts below it';b=`<button class="go" data-a="dec" data-i="${i}">Decouple</button>`}else s='Nothing above it to separate from'}
 else if(k==='side'){s=P.side&&P.side.length?(q.f>0?Math.round(q.f*1000).toLocaleString()+' kg fuel left':'Empty'):'Boosters gone';b=P.side&&P.side.length?`<button class="go" data-a="side" data-i="${i}">Separate boosters</button>`:''}
 else if(k==='chute'){s='Parachute '+S.chute;b=S.chute==='packed'?`<button data-a="chute" data-i="${i}">Deploy</button>`:''}
 else if(k==='legs'){s=S.legs?'Deployed':'Stowed';b=`<button data-a="legs" data-i="${i}">${S.legs?'Retract':'Deploy'}</button>`}
 else if(k==='solar'){s=S.solBrk?'Torn off':S.sol?'Extended':'Retracted';b=S.solBrk?'':`<button data-a="solar" data-i="${i}">${S.sol?'Retract':'Extend'}</button>`}
 else if(k==='les'){const a=lesIdx();s=S.les?'Firing':a?'Armed':'Must sit above the crew pod';b=a&&!S.les?`<button class="go" data-a="abort" data-i="${i}">Abort</button>`+(i===0&&GS.stack.length>1?`<button data-a="dropl" data-i="${i}">Jettison</button>`:''):''}
 else if(k==='rover'){s='Folded for flight';b=`<button class="go" data-a="rover" data-i="${i}">Deploy</button>`}
 else if(k==='fbase'){const c=!q.open&&q.sm>0;s=c?'Closed':'Open';b=c?`<button data-a="fair" data-i="${i}">Jettison</button>`:''}
 return`<div class="pr"><span>${P.n}<small>${s}</small></span>${b}</div>`}
export function pmUI(){const el=$('#pm');if(GS.PM==null||!S||S.dead||mode!=='flight'){el.hidden=true;pmLast='';$('#bParts').setAttribute('aria-pressed','false');return}
 let html;if(GS.PM===-1){const rows=GS.stack.map((q,i)=>/^(eng|srb|dec|chute|legs|solar|fbase|les|rover)$/.test(PARTS[q.id].k)?partRow(i):'').join('');html='<h3>Parts<button data-a="x" aria-label="Close">×</button></h3>'+(rows||'<p class="note">Nothing to switch on this vessel.</p>')}
 else{if(!GS.stack[GS.PM]){GS.PM=null;return pmUI()}html='<h3>Part<button data-a="x" aria-label="Close">×</button></h3>'+partRow(GS.PM)}
 if(html!==pmLast){el.innerHTML=html;pmLast=html}el.hidden=false;$('#bParts').setAttribute('aria-pressed',GS.PM===-1)}
function partAct(i,a){if(!S||S.dead)return;const q=GS.stack[i];if(!q)return;audioOn();if(AUD.ctx&&AUD.ctx.state==='suspended')AUD.ctx.resume();const n=PARTS[q.id].n;
 if(a==='on'){const was=thrNow()>0;q.on=true;if(!S.thr){S.thr=1;$('#thr').value=100;sync()}if(!was)ignBurst();toast(n+(PARTS[q.id].k==='srb'?' ignited':' activated'))}
 else if(a==='off'){q.on=false;toast(n+' shut down')}
 else if(a==='dec'){decouple(i);if(GS.PM!==-1)GS.PM=null}
 else if(a==='side'){sideSep(i);if(GS.PM!==-1)GS.PM=null}
 else if(a==='chute')chute();else if(a==='legs')toggleLegs();else if(a==='solar')toggleSolar();else if(a==='fair'&&!q.open&&q.sm>0)openFair(i);else if(a==='abort')abortLES();else if(a==='dropl'&&i===0&&GS.stack.length>1)dropLES();else if(a==='rover'){GS.PM=null;rovToggle()}}
$('#pm').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='x')GS.PM=null;else partAct(+b.dataset.i,b.dataset.a);pmUI()};
$('#bParts').onclick=()=>{GS.PM=GS.PM===-1?null:-1;pmUI()};
$('#wUp').onclick=()=>{S.warpTo=null;GS.warp=Math.min(WARPS.length-1,GS.warp+1)};
$('#wDn').onclick=()=>{S.warpTo=null;GS.warp=Math.max(0,GS.warp-1)};
$('#zIn').onclick=()=>zoom(1.5);
$('#zOut').onclick=()=>zoom(1/1.5);
$('#bHang').onclick=()=>{if(S&&!S.dead&&S.landed&&S.body===T)recover();toHangar()};
$('#launch').onclick=()=>{const v=$('#apT').value;launch();if(S&&v){apOn(v==='orbit'?null:BODIES.find(b=>b.name===v))}};
$('#apT').value=store.get('of-ap','');
$('#apT').onchange=e=>{store.set('of-ap',e.target.value);renderBuild()};
const fsFail=m=>{toast(m);if(mode==='build')$('#bFs2').textContent='Blocked here: open in its own tab'};
function fs(){const d=document,el=d.documentElement;try{if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{const r=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);if(r&&r.catch)r.catch(()=>fsFail('Full screen was blocked here. Open the artifact in its own tab and try again.'))}}catch(e){fsFail('Full screen is not available in this view.')}}
const fsLbl=()=>{const on=!!(document.fullscreenElement||document.webkitFullscreenElement);$('#bFs').firstChild.textContent=on?'Exit full':'Full screen';$('#bFs2').textContent=on?'Exit full screen':'Full screen'};
document.addEventListener('fullscreenchange',fsLbl);
document.addEventListener('webkitfullscreenchange',fsLbl);
export function mnvUI(){const box=$('#mnv');box.hidden=!(GS.map&&S&&S.node&&!S.dead);if(box.hidden)return;const N=S.node,dv=N.lock?Math.hypot(...N.rem):Math.hypot(N.pro,N.rad),bt=burnTime(dv),tl=N.t-GS.t,f=x=>{x=Math.max(0,Math.round(x));return x>=3600?Math.floor(x/3600)+'h '+String(Math.floor(x/60)%60).padStart(2,'0')+'m':Math.floor(x/60)+'m '+String(x%60).padStart(2,'0')+'s'};
 $('#mnvH').innerHTML=`Maneuver <b>${dv.toFixed(1)} m/s</b> · burn ${isFinite(bt)?f(bt):'no engine'} · ${tl>0?'in '+f(tl):'now'}<br>Prograde ${N.pro} · Radial ${N.rad}${N.lock?' · locked, burn now':''}`}
$('#mnv').onclick=e=>{const b=e.target.closest('button');if(!b||!S||!S.node)return;const N=S.node,k=b.dataset.k,v=+b.dataset.v;
 if(b.id==='mDel'){S.node=null;S.warpTo=null}else if(b.id==='mWarp'){S.warpTo=N.t-burnTime(Math.hypot(N.pro,N.rad))/2-15;if(S.warpTo<=GS.t)S.warpTo=null}
 else if(b.id==='mAp')setNodeNu(PI);else if(b.id==='mPe')setNodeNu(0);else if(N.lock)return;else if(k==='t'){const o=orbitNow();N.t=Math.max(GS.t+1,N.t+v);if(o&&N.t-GS.t>o.per)N.t-=o.per}else N[k]+=v;GS.predAge=99;mnvUI()};

// start-up work that touches other modules: run in order by main.js
export function init(){
$('#bStage').onclick=stage;
$('#bMap').onclick=toggleMap;
$('#bSci').onclick=science;
$('#bRcs').onclick=toggleRcs;
$('#tgt').innerHTML='<option value="">None</option>'+BODIES.filter(b=>!b.star).map(b=>`<option>${b.name}</option>`).join('');
$('#bAp').onclick=apToggle;
$('#bCam').onclick=cycleCam;
$('#bChute').onclick=chute;
$('#bLegs').onclick=toggleLegs;
$('#bSolar').onclick=toggleSolar;
$('#bFair').onclick=jettison;
$('#bIva').onclick=toggleIVA;
$('#bEva').onclick=evaToggle;
$('#bRov').onclick=rovToggle;
$('#bAbort').onclick=abortLES;
initComms();
$('#bRev').onclick=$('#oRev').onclick=launch;
$('#oHang').onclick=toHangar;
$('#bFs').onclick=fs;
$('#bFs2').onclick=fs;
}
