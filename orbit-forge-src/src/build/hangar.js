// The hangar: parts palette, drag and drop, the 3D bay and the build screen UI
import { LI } from '../three-setup.js';
import * as THREE from 'three';
import { GS } from '../state.js';
import { $, PI, clamp, store } from '../util.js';
import { BODIES, T } from '../world/bodies.js';
import { PARTS, PRESETS, defSide, regSide, sideId } from '../parts/parts.js';
import { CATS, CHEAT, MISSIONS, SAVES, TECH, hgt, saveCareer, techOf, toSt, unlocked } from '../parts/career.js';
import { analyze, segs } from '../parts/analyze.js';
import { SUNK, cyl, mat, texs } from '../gfx/materials.js';
import { animDep, disposeG, partMesh, rocketGroup, truss } from '../gfx/partMesh.js';
import { setupR, studioEnv } from '../gfx/env.js';
import { apNeed } from '../flight/autopilot.js';
import { gpuBeg, gpuEnd } from '../perf.js';
import { envK } from '../gfx/draw.js';

let ICON=null;
function prev(cv,id){if(!THREE)return;if(!ICON){const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});setupR(r);r.shadowMap.enabled=false;const sc=new THREE.Scene();sc.environment=studioEnv(r);
  const d=new THREE.DirectionalLight('#ffffff',2.2*LI);d.position.set(3,4,5);sc.add(d,new THREE.AmbientLight('#ffffff',.25*LI));ICON={r,sc,cam:new THREE.OrthographicCamera(-1,1,1,-1,-50,50)}}
 const P=PARTS[id],m=partMesh(id);animDep({userData:{anim:(()=>{const a=[];m.traverse(o=>{if(o.userData.dep)a.push(o)});return a})()}},1,1,false);m.rotation.y=.55;m.rotation.x=.18;ICON.sc.add(m);m.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(m),bc=bx.getCenter(new THREE.Vector3()),bs=bx.getSize(new THREE.Vector3()),asp=cv.width/cv.height,ext=Math.max(bs.x/asp,bs.y)*.56,cam=ICON.cam;
 cam.left=-ext*asp;cam.right=ext*asp;cam.top=ext;cam.bottom=-ext;cam.position.set(bc.x,bc.y,10);cam.updateProjectionMatrix();ICON.r.setSize(cv.width,cv.height,false);ICON.r.setClearColor(0,0);ICON.r.render(ICON.sc,cam);
 const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.drawImage(ICON.r.domElement,0,0,cv.width,cv.height);ICON.sc.remove(m);disposeG(m)}
export function fit(cv){const d=devicePixelRatio||1,r=cv.getBoundingClientRect();if(cv.width!==Math.round(r.width*d)||cv.height!==Math.round(r.height*d)){cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d)}const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);return[c,r.width,r.height]}
let bayHit=null;
const bay3={};
export const bayRenderer=()=>bay3.r,bayScene=()=>bay3.sc;
const TILT=.13;
export function initBay3(){const r=new THREE.WebGLRenderer({canvas:$('#bay3'),antialias:true});setupR(r);r.setClearColor('#0b0d10');const sc=new THREE.Scene();sc.environment=studioEnv(r);
 const T_=texs(),conc=T_.concrete.clone();conc.needsUpdate=true;conc.repeat.set(30,30);conc.colorSpace=THREE.SRGBColorSpace;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(240,240),new THREE.MeshStandardMaterial({map:conc,roughness:.85,metalness:0}));floor.rotation.x=-PI/2;floor.receiveShadow=true;
 const wallT=T_.facade.clone();wallT.needsUpdate=true;wallT.repeat.set(6,2);wallT.colorSpace=THREE.SRGBColorSpace;const wall=new THREE.Mesh(new THREE.PlaneGeometry(240,90),new THREE.MeshStandardMaterial({map:wallT,color:'#55585e',roughness:.8}));wall.position.set(0,45,-45);wall.receiveShadow=true;
 const pad=new THREE.Group(),deck=new THREE.Mesh(new THREE.BoxGeometry(12,1.2,9),mat('#3a3d42',{metalness:.6,roughness:.5}));deck.position.y=-.6;deck.receiveShadow=deck.castShadow=true;pad.add(deck);
 for(const[x,z]of[[-5,-3.5],[5,-3.5],[-5,3.5],[5,3.5]]){const l=new THREE.Mesh(cyl(.25,.25,2.2,12),mat('#2b2e33',{metalness:.7}));l.position.set(x,-1.7,z);l.castShadow=true;pad.add(l)}
 const key=new THREE.SpotLight('#fff1dc',3.2*LI,0,.55,.6,0);key.position.set(18,40,30);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.03;
 const fill=new THREE.SpotLight('#c9dcff',.35*LI,0,.7,.8,0);fill.position.set(-26,18,22);const rim=new THREE.SpotLight('#ffffff',2.2*LI,0,.5,.6,0);rim.position.set(-6,30,-30);
 sc.add(floor,wall,pad,key,key.target,fill,fill.target,rim,rim.target,new THREE.HemisphereLight('#9aa4b4','#2a2622',.25*LI));
 const cam=new THREE.OrthographicCamera(-1,1,1,-1,-400,400);Object.assign(bay3,{r,sc,cam,floor,wall,pad,key,fill,rim,tower:null,th:0,rk:null,sig:'',spin:.6,s:30,H:0,gy:400})}
export function drawBay(){const[c,w,h]=fit($('#bay'));c.clearRect(0,0,w,h);const st=toSt(GS.bp),H=hgt(st),gy=h-72;bay3.gy=gy;bay3.H=H;
 if(!st.length){c.fillStyle='#9aa3b2';c.font='17px "Barlow Semi Condensed",sans-serif';c.textAlign='center';c.fillText(dg&&dg.on?'Drop the part here':'Pick or drag parts on the left to start a rocket.',w/2,h/2);bayHit=null;
  if(bay3.rk){bay3.sc.remove(bay3.rk);disposeG(bay3.rk);bay3.rk=null;bay3.sig=''}return}
 const s=clamp((h-170)/H,4,46),top=gy-H*s;bay3.s=s;let y=top;const sg=segs(st);c.font='13px "Barlow Semi Condensed",sans-serif';c.textAlign='left';
 sg.forEach((g2,i)=>{const hh=hgt(g2)*s,x=w/2+1.6*s+20;c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=1;c.beginPath();c.moveTo(x-6,y+2);c.lineTo(x,y+2);c.lineTo(x,y+hh-2);c.lineTo(x-6,y+hh-2);c.stroke();c.fillStyle='rgba(230,234,240,.8)';c.fillText('Stage '+(sg.length-i),x+7,y+hh/2+4);y+=hh});
 if(dg&&dg.on&&dg.ins!=null){let a=0;for(let i=0;i<dg.ins;i++)a+=PARTS[GS.bp[i]].h;const ly=top+a*s;c.strokeStyle='#7cc7ff';c.lineWidth=3;c.beginPath();c.moveTo(w/2-1.4*s,ly);c.lineTo(w/2+1.4*s,ly);c.stroke()}
 if(GS.NAME){c.fillStyle='rgba(238,240,244,.9)';c.font='600 17px "Barlow Semi Condensed",sans-serif';c.textAlign='center';c.fillText(GS.NAME,w/2,84)}
 bayHit={s,top,cx:w/2};const sig=GS.bp.join()+'|'+GS.sel+'|'+GS.PAINT.b+GS.PAINT.s;
 if(bay3.r&&sig!==bay3.sig){if(bay3.rk){bay3.sc.remove(bay3.rk);disposeG(bay3.rk)}bay3.rk=rocketGroup(st,GS.sel,true);bay3.sc.add(bay3.rk);bay3.sig=sig}}
export function renderBay(dt){if(!bay3.r)return;SUNK.value.setRGB(1,1,1);envK(.45);const cv=$('#bay3'),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;bay3.r.setSize(w,h,false);const s=bay3.s,H=bay3.H,cam=bay3.cam,ca=Math.cos(TILT),cy=-H/2+(bay3.gy-h/2)/s;
 cam.left=-w/2/s;cam.right=w/2/s;cam.top=h*ca/2/s;cam.bottom=-h*ca/2/s;cam.position.set(0,cy+Math.sin(TILT)*100,Math.cos(TILT)*100);cam.lookAt(0,cy,0);cam.updateProjectionMatrix();
 const base=-H/2-1.2;bay3.floor.position.y=base-2.2;bay3.wall.position.y=base+43;bay3.pad.position.y=-H/2;
 const th=Math.ceil(H+1);if(th!==bay3.th){if(bay3.tower){bay3.sc.remove(bay3.tower);disposeG(bay3.tower)}bay3.tower=truss(th,2.2,'#8a6a45');bay3.sc.add(bay3.tower);bay3.th=th}bay3.tower.position.set(-4.6,base-2.2,-1.5);
 bay3.key.target.position.set(0,0,0);bay3.key.position.set(30,H/2+22,14);bay3.fill.target.position.set(0,0,0);bay3.rim.target.position.set(0,0,0);bay3.key.shadow.camera.far=200;
 if(bay3.rk){bay3.spin+=dt*.35;bay3.rk.rotation.y=bay3.spin}gpuBeg(bay3.r);bay3.r.render(bay3.sc,cam);gpuEnd()}
let cat=store.get('of-cat','cmd');
export function renderBuild(){const st=toSt(GS.bp),A=analyze(st),dv=A.reduce((s,a)=>s+a.dv,0);
 $('#stg').innerHTML=A.map((a,i)=>`<tr><td>${i+1}</td><td>${Math.round(a.dv).toLocaleString()} m/s</td><td>${a.th?a.twr.toFixed(2):'–'}</td><td>${a.th?Math.round(a.burn)+' s':'–'}</td><td>${a.m0.toFixed(1)} t</td></tr>`).join('');
 $('#tiles').innerHTML=[['Total Δv',Math.round(dv).toLocaleString()+' m/s'],['Lift-off TWR',A.length&&A[0].th?A[0].twr.toFixed(2):'–'],['Mass',(A.length?A[0].m0:0).toFixed(1)+' t'],['Height',hgt(st).toFixed(1)+' m']].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('');
 const P=GS.sel>=0&&PARTS[GS.bp[GS.sel]];$('#selc').innerHTML=P?`<p>${P.n}<small>${(P.m+(P.f||0)).toFixed(2)} t</small></p><button id="mUp">Up</button><button id="mDn">Down</button><button id="rm">Remove</button>`:`<p><small>Click a part on the rocket to select it. Drag parts to reorder, or off the bay to remove.</small></p>`;
 if(P){$('#mUp').onclick=()=>mv(-1);$('#mDn').onclick=()=>mv(1);$('#rm').onclick=rmSel}
 if(P&&P.k==='side'){const side=(P.side||[]).slice(),opts=['nose','fins','tankS','tankM','tankL','tankXL','srb','spark','kolibri','hawk','titan','valiant','peregrine','frontier'].filter(i=>PARTS[i]);
  $('#selc').insertAdjacentHTML('beforeend',`<div class="sidecfg"><p><small>Each booster, top to bottom: ${side.length?side.map((i,k)=>`<button data-srm="${k}" title="Remove this part">${PARTS[i].n} ✕</button>`).join(' '):'empty'}</small></p><p><small>Add to both boosters:</small></p><div class="sideadd">${opts.map(i=>`<button data-sadd="${i}" ${unlocked(i)?'':'disabled'}>${PARTS[i].n.replace(/ engine$/,'').replace('Tank, ','Tank ')}</button>`).join('')}</div></div>`);
  $('#selc').querySelectorAll('[data-sadd]').forEach(b=>b.onclick=()=>{side.push(b.dataset.sadd);GS.bp[GS.sel]=sideId(side);renderBuild()});
  $('#selc').querySelectorAll('[data-srm]').forEach(b=>b.onclick=()=>{side.splice(+b.dataset.srm,1);GS.bp[GS.sel]=sideId(side);renderBuild()})}
 const car=GS.MODE==='career';document.querySelectorAll('#mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===GS.MODE));$('#sciH').textContent=car?'Science '+GS.SCI:'';$('#tCheat').hidden=car;if(car&&$('#tCheat').getAttribute('aria-selected')==='true')$('#itabs button').click();
 document.querySelectorAll('.part').forEach(b=>{const id=b.dataset.id,P=PARTS[id],u=unlocked(id);b.disabled=!u;b.querySelector('small').textContent=u?`${(P.m+(P.f||0)).toFixed(2)} t · ${P.d}`:'Locked · research '+techOf(id).n});
 $('#sciL').textContent=car?`You have ${GS.SCI} science. Earn more in flight with the Science button (E) in new places: on the ground, low and high in the air, low and high in space, around Terra and Selene.`:'Sandbox mode: every part is unlocked. Switch to Career to research parts with science.';
 $('#tech').innerHTML=TECH.map(n=>{const have=GS.MODE==='sandbox'||GS.TECHD[n.id],can=!have&&GS.TECHD[n.req]&&GS.SCI>=n.cost;return`<div class="tn"><div>${n.n}<small>${n.p.map(i=>PARTS[i].n).join(', ')}</small></div>${have?'<span class="have">Researched</span>':`<button data-tech="${n.id}" ${can?'':'disabled'}>${GS.TECHD[n.req]?n.cost+' science':'Needs '+TECH.find(x=>x.id===n.req).n}</button>`}</div>`}).join('');
 $('#cats').innerHTML=CATS.map(([k,n])=>`<button role="tab" data-c="${k}" aria-selected="${k===cat}">${n}</button>`).join('');document.querySelectorAll('.part').forEach(b=>b.hidden=PARTS[b.dataset.id].c!==cat);document.querySelectorAll('.pgrp').forEach(h=>h.hidden=h.dataset.c!==cat);
 const w=[];if(!st.length)w.push('Add some parts first.');else{if(!st.some(q=>PARTS[q.id].tq))w.push('No pod or probe: the rocket cannot steer.');if(!A[0].th)w.push('Stage 1 has no engine.');else if(A[0].twr<1)w.push('Stage 1 TWR is under 1: it will not lift off.');if(!st.some(q=>q.id==='chute'))w.push('No parachute: landing on Terra needs engines.');if(!st.some(q=>q.id==='fins'))w.push('No fins: the rocket may flip over in thick air.');if(!st.some(q=>q.id==='shield'))w.push('No heat shield: fast re-entries will burn up.')}
 {let a=0;const H_=hgt(st);st.forEach(q=>{const P=PARTS[q.id];if(P.k==='side'){if(!P.side.length)w.push('A side separator has no boosters: select it and add parts.');else{if(!P.sthr)w.push('The side boosters have no engine.');if(a+P.sH>H_+.01)w.push('The side boosters hang below the bottom of the rocket: move the separator up or shorten them.')}}a+=P.h})}
 if(GS.bp.includes('rcs')&&!GS.bp.includes('mono'))w.push('RCS thrusters need a monoprop tank.');if(GS.bp[0]==='fbase')w.push('The fairing base has nothing above it to cover.');
 const lk=[...new Set(GS.bp.filter(id=>!unlocked(id)))];if(lk.length)w.unshift('Locked parts: '+lk.map(i=>PARTS[i].n).join(', ')+'. Research them in the Tech tab, or remove them.');
 $('#warns').innerHTML=w.length?w.map(x=>`<p class="warn">${x}</p>`).join(''):'<p class="ok">All checks passed.</p>';$('#launch').disabled=!st.length||GS.bp.some(id=>!unlocked(id));{const v=$('#apT')?$('#apT').value:'';$('#launch').textContent=v?'Launch to '+(v==='orbit'?'orbit':v):'Launch';if(v&&st.length){const G=v==='orbit'?null:BODIES.find(b=>b.name===v),need=apNeed(G,T);if(dv<need*.95)$('#warns').insertAdjacentHTML('afterbegin',`<p class="warn">The autopilot trip to ${v==='orbit'?'orbit':v} needs about ${Math.round(need).toLocaleString()} m/s. This rocket has ${Math.round(dv).toLocaleString()} m/s.</p>`)}}
 $('#ms').innerHTML=MISSIONS.map(([id,t])=>`<li class="${GS.done[id]?'d':''}">${t}</li>`).join('');store.set('of-bp',GS.bp);drawBay()}
const drawPal=()=>document.querySelectorAll('.part').forEach(b=>prev(b.querySelector('canvas'),b.dataset.id));
let dg=null;
let suppress=false;
const ghost=$('#ghost');
function insAt(e){const r=$('#bay').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return null;if(!bayHit)return 0;
 const y=(e.clientY-r.top-bayHit.top)/bayHit.s;let a=0;for(let i=0;i<GS.bp.length;i++){const h=PARTS[GS.bp[i]].h;if(y<a+h/2)return i;a+=h}return GS.bp.length}
addEventListener('pointermove',e=>{if(!dg)return;if(!dg.on&&Math.hypot(e.clientX-dg.x0,e.clientY-dg.y0)>6){dg.on=true;prev(ghost,dg.id);ghost.hidden=false;if(dg.from>=0){GS.bp.splice(dg.from,1);GS.sel=-1}}
 if(dg.on){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';dg.ins=insAt(e);drawBay()}});
addEventListener('pointerup',e=>{if(!dg)return;const d=dg;dg=null;ghost.hidden=true;if(!d.on)return;suppress=true;setTimeout(()=>suppress=false,50);const i=insAt(e);if(i!=null){GS.bp.splice(i,0,d.id==='sidesep'?sideId(defSide()):d.id);GS.sel=i}renderBuild()});
addEventListener('pointercancel',()=>{if(dg&&dg.on&&dg.from>=0)GS.bp.splice(dg.from,0,dg.id);dg=null;ghost.hidden=true;renderBuild()});
document.querySelectorAll('.part').forEach(b=>{b.onpointerdown=e=>{if(e.pointerType==='mouse')dg={id:b.dataset.id,from:-1,x0:e.clientX,y0:e.clientY,on:false}};
 b.onclick=()=>{if(suppress)return;const i=GS.sel>=0?GS.sel+1:GS.bp.length;GS.bp.splice(i,0,b.dataset.id==='sidesep'?sideId(defSide()):b.dataset.id);GS.sel=i;renderBuild()}});
$('#bay').onpointerdown=e=>{if(!bayHit)return;const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=(e.clientY-r.top-bayHit.top)/bayHit.s;if(Math.abs(x-bayHit.cx)>1.2*bayHit.s)return;
 let a=0;GS.bp.forEach((id,i)=>{if(y>=a&&y<a+PARTS[id].h)dg={id,from:i,x0:e.clientX,y0:e.clientY,on:false};a+=PARTS[id].h})};
const SWB=['#f4f6fa','#2b2f3a','#c9d3e0','#c0392b','#1f6fd1','#e8c547','#3fa36b'];
const SWS=['#ff9440','#e0442f','#1f6fd1','#f5c518','#202020','#7a4bd1','#ffffff'];
function renderSw(){for(const[id,arr,k]of[['#swB',SWB,'b'],['#swS',SWS,'s']])$(id).innerHTML=arr.map(c=>`<button data-c="${c}" data-k="${k}" style="background:${c}" aria-label="Colour ${c}" aria-pressed="${GS.PAINT[k]===c}"></button>`).join('')}
for(const id of['#swB','#swS'])$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;GS.PAINT[b.dataset.k]=b.dataset.c;store.set('of-paint',GS.PAINT);renderSw();drawPal();drawBay()};
$('#nm').oninput=e=>{GS.NAME=e.target.value;store.set('of-name',GS.NAME);drawBay()};
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function preUI(){$('#pre').innerHTML='<option value="">Load…</option><optgroup label="Templates">'+PRESETS.map((p,i)=>`<option value="${i}">${p.n}</option>`).join('')+'</optgroup>'+(SAVES.length?'<optgroup label="My rockets">'+SAVES.map((p,i)=>`<option value="s${i}">${esc(p.n)}</option>`).join('')+'</optgroup>':'');
 $('#svL').innerHTML=SAVES.length?SAVES.map((p,i)=>`<li><span>${esc(p.n)}<small>${p.p.length} parts · ${Math.round(analyze(toSt(p.p.filter(id=>PARTS[id]))).reduce((s,a)=>s+a.dv,0)).toLocaleString()} m/s Δv</small></span><button data-ld="${i}">Load</button><button data-dl="${i}">Delete</button></li>`).join(''):'<li><small>No saved designs yet. Name the rocket on the pad and press Save design.</small></li>'}
const loadSave=i=>{const d=SAVES[i];if(!d)return;GS.bp=d.p.filter(id=>PARTS[regSide(id)]);if(d.paint){GS.PAINT=d.paint;store.set('of-paint',GS.PAINT)}GS.sel=-1;renderBuild()};
$('#pre').onchange=e=>{const i=e.target.value;if(i.startsWith('s'))loadSave(+i.slice(1));else if(i!==''){GS.bp=PRESETS[i].p.slice();GS.sel=-1;renderBuild()}e.target.value=''};
$('#svF').onsubmit=e=>{e.preventDefault();if(!GS.bp.length)return;const n=($('#svN').value.trim()||GS.NAME||'Rocket '+(SAVES.length+1)).slice(0,30),d={n,p:GS.bp.slice(),paint:Object.assign({},GS.PAINT),ts:Date.now()},j=SAVES.findIndex(x=>x.n===n);if(j>=0)SAVES[j]=d;else SAVES.unshift(d);store.set('of-saves',SAVES);$('#svN').value='';preUI();$('#svB').textContent='Saved';setTimeout(()=>$('#svB').textContent='Save design',1200)};
$('#svL').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ld!=null)loadSave(+b.dataset.ld);else if(b.dataset.dl!=null){SAVES.splice(+b.dataset.dl,1);store.set('of-saves',SAVES);preUI()}};
document.querySelectorAll('[data-ch]').forEach(c=>{c.checked=!!CHEAT[c.dataset.ch];c.onchange=()=>{CHEAT[c.dataset.ch]=c.checked;store.set('of-cheat',CHEAT)}});
$('#cats').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.c;store.set('of-cat',cat);renderBuild()}};
$('#itabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;document.querySelectorAll('#itabs button').forEach(x=>x.setAttribute('aria-selected',x===b));document.querySelectorAll('[data-p]').forEach(x=>x.hidden=x.dataset.p!==b.dataset.t)};
$('#rst').onclick=()=>{GS.done={};GS.SCI=0;GS.TECHD={start:1};GS.SCID={};saveCareer();store.set('of-done',GS.done);renderBuild()};
$('#mode').onclick=e=>{const b=e.target.closest('button');if(b){GS.MODE=b.dataset.m;saveCareer();renderBuild()}};
$('#tech').onclick=e=>{const b=e.target.closest('button[data-tech]');if(!b)return;const n=TECH.find(x=>x.id===b.dataset.tech);if(GS.SCI>=n.cost&&GS.TECHD[n.req]){GS.SCI-=n.cost;GS.TECHD[n.id]=1;saveCareer();renderBuild()}};
$('#bay').onclick=e=>{if(!bayHit||suppress)return;const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=(e.clientY-r.top-bayHit.top)/bayHit.s;GS.sel=-1;
 if(Math.abs(x-bayHit.cx)<1.2*bayHit.s){let a=0;GS.bp.forEach((id,i)=>{if(y>=a&&y<a+PARTS[id].h)GS.sel=i;a+=PARTS[id].h})}renderBuild()};
const mv=d=>{const j=GS.sel+d;if(GS.sel<0||j<0||j>=GS.bp.length)return;[GS.bp[GS.sel],GS.bp[j]]=[GS.bp[j],GS.bp[GS.sel]];GS.sel=j;renderBuild()};
export const rmSel=()=>{if(GS.sel<0)return;GS.bp.splice(GS.sel,1);GS.sel=Math.min(GS.sel,GS.bp.length-1);renderBuild()};
$('#clr').onclick=()=>{GS.bp=[];GS.sel=-1;renderBuild()};

// start-up work that touches other modules: run in order by main.js
export function init(){
{const E_=Object.entries(PARTS).filter(([,P])=>!P.hid),B_=([id,P])=>`<button class="part" data-id="${id}"><canvas width="68" height="104"></canvas><span>${P.n}<small>${(P.m+(P.f||0)).toFixed(2)} t · ${P.d}</small></span></button>`;
 $('#parts').innerHTML=E_.filter(e=>e[1].c!=='eng').map(B_).join('')+'<h3 class="pgrp" data-c="eng">Core engines</h3>'+E_.filter(e=>e[1].c==='eng'&&e[1].g!=='dlc').map(B_).join('')+'<h3 class="pgrp" data-c="eng">DLC engines</h3>'+E_.filter(e=>e[1].c==='eng'&&e[1].g==='dlc').map(B_).join('')}
drawPal();
renderSw();
$('#nm').value=GS.NAME;
preUI();
}
