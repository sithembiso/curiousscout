// Surface walks with the crew
import * as THREE from 'three';
import { GS } from '../state.js';
import { $, PI } from '../util.js';
import { T } from '../world/bodies.js';
import { PARTS } from '../parts/parts.js';
import { mat } from '../gfx/materials.js';
import { disposeG } from '../gfx/partMesh.js';
import { S, bank, mode, toast } from '../flight/ship.js';
import { CREW, _m4, toggleIVA } from '../crew/cabin.js';
import { pick } from '../crew/language.js';
import { rovA } from './rover.js';
import { NOW, crewSay } from '../crew/people.js';
import { R3 } from '../gfx/scene.js';
import { toggleMap } from '../ui/hud.js';
import { _ray, fc } from '../ui/input.js';

export let eva=null;
GS.TALKI=-1;
export const TU={};
export const SURF={
 Terra:{rock:'#8a8580',dust:0,hello:["q:Fresh air. Well, suit air.|o:Legs feel heavy after flying.","o:Solid ground. Never thought I'd miss it.|q:Same."],feats:[
  {n:'Granite boulder',k:'rock',c:'#8f8a84',L:["o:Granite. See the speckles? Quartz, feldspar, bit of mica.|q:Cooled slowly, deep underground.|o:Taking a chip.","q:Big lump of granite.|o:Older than anything we've ever built. Bagging a piece."]},
  {n:'Wildflowers',k:'plant',c:'#4f8a37',L:["q:Wildflowers. Right next to a rocket.|o:Tough little things. One for the lab?|q:Just a photo. Leave them.","o:Pollen all over my glove. Bees have been here.|q:Nice to see something alive."]},
  {n:'Topsoil',k:'soil',c:'#5e4128',L:["o:Dark soil, full of roots. A handful has more microbes than there are people.|q:Into the bag."]},
  {n:'Quartz pebbles',k:'soil',c:'#d8d2c4',L:["q:White pebbles. Quartz?|o:Yep. Rounded. A river ran through here once."]},
  {n:'Mossy log',k:'log',c:'#5a4030',L:["o:Fallen log, all mossed over.|q:Smells like rain, I bet. Wish I could take the helmet off."]}]},
 Selene:{rock:'#6e6e76',dust:1,hello:["q:Look at that. Grey to the horizon, and a black sky at noon.|o:Hop, don't walk. Trust me.","o:Boots on Selene.|q:...Give me a second. I just want to look."],feats:[
  {n:'Basalt boulder',k:'rock',c:'#55555c',L:["o:Dark basalt. Old lava, billions of years old.|q:Tiny pits all over it. Micrometeorites.","q:This boulder rolled here from somewhere.|o:See the track behind it? Could be a million years old."]},
  {n:'Small crater',k:'crater',c:'#4a4a50',L:["q:Fresh crater. Look how bright the rim is.|o:Something the size of a fist did that. Twenty kilometres a second."]},
  {n:'Regolith',k:'soil',c:'#9a9aa2',L:["o:Regolith. Fine as flour, sharp as glass. It's going to get into everything.|q:Already in my boots."]},
  {n:'Orange glass beads',k:'soil',c:'#c27a3a',L:["q:Orange? Out here?|o:Volcanic glass beads. Fire fountains, ages ago. Quinn, this is a real find."]},
  {n:'Ice in the shadows',k:'ice',c:'#dfe9f5',L:["o:Is that frost? In the shadow of the rock.|q:Ice. Never sees the sun. That's water. That's fuel."]}]},
 Zin:{rock:'#6e4a2c',dust:1,hello:["o:Suit says four hundred and sixty degrees out here. Let's be quick.|q:And stay close. I can barely see.","q:Thick, yellow, and hot. Lovely.|o:Coolers are flat out. We've got a while. Not long."],feats:[
  {n:'Scorched rock',k:'rock',c:'#5a3a22',L:["q:Rock's cracked all over from the heat.|o:Basalt. This whole world is volcanic."]},
  {n:'Sulphur crust',k:'soil',c:'#d9c24a',L:["o:Yellow crust everywhere. Sulphur from the clouds.|q:Glad I can't smell it."]},
  {n:'Lava channel',k:'vent',c:'#3a2414',L:["o:Lava channel. Still glowing underneath.|q:Don't step in it. I mean it."]},
  {n:'Pancake dome',k:'crater',c:'#8a6a40',L:["q:That mound, flat on top. Look.|o:Pancake dome. Lava too thick to flow. Never seen one up close."]}]},
 Adrian:{rock:'#6b6250',dust:0,hello:["q:Blue sky, green hills. Are we sure we left home?|o:Air's not breathable. Helmet stays on.","o:Feels heavy. Gravity's stronger than home.|q:My knees noticed."],feats:[
  {n:'Mossy stone',k:'rock',c:'#56684a',L:["q:Something's growing on this rock.|o:Moss? Lichen? ...Quinn. That's life.|q:Bag it. Gently. Very gently."]},
  {n:'Blue-green grass',k:'grass',c:'#3f8f74',L:["o:Like grass, but the blades are hollow.|q:We're the first people ever to touch this."]},
  {n:'Crystal cluster',k:'crystal',c:'#8fe0ff',L:["q:Crystals. Big ones.|o:Grew slowly, in water probably. Beautiful."]},
  {n:'Stream pebbles',k:'soil',c:'#8a7350',L:["o:Rounded pebbles. Water did this. Lots of it.|q:So there's a river somewhere near."]},
  {n:'Strange burrow',k:'crater',c:'#5a4a36',L:["q:There's a hole. Neat edges.|o:...Something dug that.|q:Let's not stick a hand in."]}]},
 _:{rock:'#777',dust:1,hello:["q:Out we go. Careful on the steps."],feats:[{n:'Rock sample',k:'rock',c:'#777',L:["o:Grey rock. Bagging it."]},{n:'Surface dust',k:'soil',c:'#888',L:["q:Fine dust. Sample's in."]}]}};
export function evaSuit(stripe){const g=new THREE.Group(),W_=mat('#e8e6e0',{roughness:.85,metalness:0}),dk=mat('#3a3c40',{roughness:.6,metalness:.3}),st=mat(stripe,{roughness:.7,metalness:0}),cap=(r,l,m)=>{const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,l,5,12),m);o.castShadow=true;return o};
 const body=new THREE.Group();g.add(body);const torso=cap(.22,.35,W_);torso.position.y=1.28;body.add(torso);
 const pack=new THREE.Mesh(new THREE.BoxGeometry(.46,.62,.24),W_);pack.position.set(0,1.32,-.26);pack.castShadow=true;body.add(pack);
 const hg=new THREE.Group();hg.position.y=1.72;body.add(hg);const hel=new THREE.Mesh(new THREE.SphereGeometry(.17,24,16),W_);hel.castShadow=true;hg.add(hel);
 const vis=new THREE.Mesh(new THREE.SphereGeometry(.174,24,12,0,PI*2,0,1.05),mat('#3a2a10',{roughness:.06,metalness:1}));vis.rotation.x=PI/2;hg.add(vis);
 const lamp=new THREE.Mesh(new THREE.BoxGeometry(.06,.05,.08),dk);lamp.position.set(.15,.08,.04);hg.add(lamp);
 const arms=[],legs=[];for(const sd of[-1,1]){const sh=new THREE.Group();sh.position.set(sd*.3,1.5,0);body.add(sh);const ua=cap(.075,.25,W_);ua.position.y=-.17;sh.add(ua);const band=new THREE.Mesh(new THREE.CylinderGeometry(.083,.083,.06,12),st);band.position.y=-.1;sh.add(band);
  const el=new THREE.Group();el.position.y=-.36;el.rotation.x=-.3;sh.add(el);const fa=cap(.066,.22,W_);fa.position.y=-.15;el.add(fa);const gl=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),dk);gl.position.y=-.32;el.add(gl);arms.push({sh,el});
  const hip=new THREE.Group();hip.position.set(sd*.12,.98,0);body.add(hip);const th=cap(.09,.32,W_);th.position.y=-.22;hip.add(th);const lb=new THREE.Mesh(new THREE.CylinderGeometry(.097,.097,.07,12),st);lb.position.y=-.14;hip.add(lb);
  const kn=new THREE.Group();kn.position.y=-.45;hip.add(kn);const sn=cap(.08,.3,W_);sn.position.y=-.2;kn.add(sn);const bt=new THREE.Mesh(new THREE.BoxGeometry(.14,.12,.26),dk);bt.position.set(0,-.46,.04);bt.castShadow=true;kn.add(bt);legs.push({hip,kn})}
 Object.assign(g.userData,{body,hg,arms,legs});return g}
function featMesh(F,rnd,rockC){const g=new THREE.Group(),m=mat(F.c,{roughness:.95,metalness:0}),add=(geo,mm,x,y,z)=>{const o=new THREE.Mesh(geo,mm);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};let r=1;
 if(F.k==='rock'){const geo=new THREE.DodecahedronGeometry(1,2),p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.18*Math.sin(x*5.1+y*3.7)*Math.cos(z*4.3+x*2.2)+.08*Math.sin(y*9+z*7);p.setXYZ(i,x*k,y*k,z*k)}geo.computeVertexNormals();const sc=.55+rnd()*.6;const o=add(geo,m,0,sc*.35,0);o.scale.set(sc*(1+rnd()*.5),sc*.75,sc);o.rotation.y=rnd()*6;r=sc*1.3}
 else if(F.k==='crater'){const o=add(new THREE.TorusGeometry(1.9,.4,8,32),m,0,0,0);o.rotation.x=PI/2;o.scale.z=.25;const d=add(new THREE.CircleGeometry(1.75,32),mat(F.c,{roughness:1,metalness:0,color:new THREE.Color(F.c).multiplyScalar(.4)}),0,.02,0);d.rotation.x=-PI/2;r=2.3}
 else if(F.k==='soil'){const d=add(new THREE.CircleGeometry(1.1,28),m,0,.02,0);d.rotation.x=-PI/2;for(let i=0;i<9;i++){const a=rnd()*6.3,q=rnd()*.9,o=add(new THREE.DodecahedronGeometry(.05+rnd()*.07,0),m,Math.cos(a)*q,.04,Math.sin(a)*q);o.rotation.set(rnd()*3,rnd()*3,0)}r=1.2}
 else if(F.k==='plant'||F.k==='grass'){const stem=mat(F.c,{roughness:.8,metalness:0}),fl=['#f2d34a','#c86bd8','#f5f5f0','#e8704a'];for(let i=0;i<(F.k==='grass'?60:26);i++){const a=rnd()*6.3,q=Math.sqrt(rnd())*1,h=F.k==='grass'?.3+rnd()*.35:.18+rnd()*.25,o=add(new THREE.ConeGeometry(F.k==='grass'?.025:.012,h,4),stem,Math.cos(a)*q,h/2,Math.sin(a)*q);o.rotation.set((rnd()-.5)*.4,0,(rnd()-.5)*.4);if(F.k==='plant'&&i%2)add(new THREE.SphereGeometry(.035,8,6),mat(fl[i%4],{roughness:.6,metalness:0}),o.position.x,h,o.position.z)}r=1.1}
 else if(F.k==='crystal'){const cm=mat(F.c,{roughness:.1,metalness:.1,emissive:F.c,emissiveIntensity:.25,transparent:true,opacity:.85});add(new THREE.DodecahedronGeometry(.35,0),mat(rockC,{roughness:.95,metalness:0}),0,.15,0);for(let i=0;i<7;i++){const h=.4+rnd()*.7,o=add(new THREE.ConeGeometry(.07+rnd()*.06,h,6),cm,(rnd()-.5)*.5,h/2,(rnd()-.5)*.5);o.rotation.set((rnd()-.5)*1,0,(rnd()-.5)*1)}r=.9}
 else if(F.k==='ice'){for(let i=0;i<5;i++){const o=add(new THREE.IcosahedronGeometry(.25+rnd()*.3,0),mat(F.c,{roughness:.15,metalness:.05}),(rnd()-.5)*1.4,.05,(rnd()-.5)*1.4);o.scale.y=.3}const b=add(new THREE.DodecahedronGeometry(.6,1),mat(rockC,{roughness:.95,metalness:0}),-.9,.35,-.6);b.scale.y=.8;r=1.3}
 else if(F.k==='vent'){const o=add(new THREE.SphereGeometry(1.2,24,10,0,PI*2,0,PI/2),m,0,0,0);o.scale.y=.3;const c=add(new THREE.BoxGeometry(2.2,.04,.18),mat('#ff7a2a',{emissive:'#ff5a10',emissiveIntensity:2.5,roughness:.6}),0,.33,0);c.rotation.y=rnd()*3;r=1.4}
 else if(F.k==='log'){const o=add(new THREE.CylinderGeometry(.22,.26,2.6,12),mat('#5a4030',{roughness:1,metalness:0}),0,.22,0);o.rotation.z=PI/2;o.rotation.y=rnd()*3;const mo=add(new THREE.CylinderGeometry(.235,.27,1.4,12,1,false,0,PI),mat('#4f7a33',{roughness:1,metalness:0}),0,.23,0);mo.rotation.copy(o.rotation);r=1.5}
 const ring=new THREE.Mesh(new THREE.RingGeometry(r+.25,r+.33,48),new THREE.MeshBasicMaterial({color:'#ffd27c',transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-PI/2;ring.position.y=.03;g.add(ring);
 return{g,r,ring}}
export function evaToggle(){if(eva)return evaEnd();if(rovA)return toast('Park the rover first (I)');if(!S||S.dead||mode!=='flight')return;const B=S.body,sp=B.spin||0;
 if(!GS.stack.some(q=>q.id==='pod'))return toast('Surface walks need a crew pod');if(B.gas||B.star)return toast('Nowhere to stand here');
 if(!S.landed||Math.hypot(S.vx+sp*S.ry,S.vy-sp*S.rx)>1)return toast('Land first, then step outside');if(S.th)return toast('Shut the engine down first');
 if(GS.iva)toggleIVA();if(GS.map)toggleMap();GS.rcam=0;GS.warp=0;const R=R3;if(!R)return;if(R.evaG){R.sc.remove(R.evaG);disposeG(R.evaG)}R.evaG=new THREE.Group();R.sc.add(R.evaG);
 const D=SURF[B.name]||SURF._;let sd=[...B.name].reduce((a,c)=>a*31+c.charCodeAt(0),7)%99991+Math.round(Math.abs(Math.atan2(S.ry,S.rx))*1e4)+1;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
 const rad=Math.max(...GS.stack.map(q=>PARTS[q.id].w))/2+(GS.stack.some(q=>q.id==='legs')?2.2:.6),G=R.evaG,gr=B.mu/B.R**2/(T.mu/T.R**2);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshBasicMaterial({visible:false}));ground.rotation.x=-PI/2;G.add(ground);
 const rockM=mat(D.rock,{roughness:.95,metalness:0}),pg=new THREE.DodecahedronGeometry(1,0);for(let i=0;i<70;i++){const a=rnd()*6.3,q=rad+2+Math.pow(rnd(),.7)*55,s_=.04+Math.pow(rnd(),3)*.5,o=new THREE.Mesh(pg,rockM);o.position.set(Math.cos(a)*q,s_*.3,Math.sin(a)*q);o.scale.set(s_*(1+rnd()*.6),s_*.7,s_);o.rotation.y=rnd()*6;o.castShadow=o.receiveShadow=true;G.add(o)}
 const defs=D.feats.slice().sort(()=>rnd()-.5),feats=defs.map((F,i)=>{const a=i*2*PI/defs.length+rnd()*.7,q=rad+7+rnd()*16,fm=featMesh(F,rnd,D.rock);fm.g.position.set(Math.cos(a)*q,0,Math.sin(a)*q);G.add(fm.g);return{...F,id:i,x:fm.g.position.x,z:fm.g.position.z,r:fm.r,g:fm.g,ring:fm.ring,done:!!(GS.SCID[B.name+', '+F.n]||S.data[B.name+', '+F.n])}});
 feats.forEach(F=>{if(F.done)F.ring.visible=false});
 const crew=CREW.map((c,i)=>{const g=evaSuit(i?'#2f6fd0':'#c8352b');g.position.set((i?1:-1)*2.8,0,rad+1);G.add(g);return{g,x:g.position.x,z:g.position.z,yaw:0,ph:0,mv:0,go:0,cr:0}});
 const fpM=mat('#000000',{transparent:true,opacity:.3,depthWrite:false,roughness:1}),fpG=new THREE.CircleGeometry(.075,10);
 eva={B,D,rad,gr,G,x:0,z:rad+3.2,yaw:0,pitch:-.12,tgt:null,ph:0,bob:0,feats,crew,exam:null,fp:[],fpM,fpG,lp:{},ground,t0:NOW()};
 $('#bEva').setAttribute('aria-pressed','true');evaHud(true);
 const gt=gr<.25?'barely anything':gr<.45?'about a third of home':gr<.75?'about half of home':gr<1.2?'same as home':gr<1.5?'a good bit heavier than home':'way heavier than home';
 crewSay(pick(D.hello)+(B!==T?`|o:Gravity's ${gt}.${gr<.45?' Big steps.':gr>1.2?' Pace yourself.':''}`:''),'evahi',1);
 setTimeout(()=>{if(eva)toast('Walk with W A S D or click the ground. Drag to look. Walk up to a glowing ring to examine it with the crew.')},1200)}
export function evaEnd(forced){if(!eva)return;const R=R3;if(R&&R.evaG){R.sc.remove(R.evaG);disposeG(R.evaG);R.evaG=null}eva=null;$('#bEva').setAttribute('aria-pressed','false');evaHud(false);
 if(forced!==2)crewSay(forced?["q:Everyone back in, now!|o:Hatch closed. Go, go."]:["q:Everyone in. Hatch closed.","o:Back inside. Boots are filthy.|q:Don't track it on my seat.","q:Inside. That was something.|o:Yeah. It was."])}
function evaHud(on){let h=$('#evaHud');if(!on){if(h)h.remove();return}if(!h){h=document.createElement('div');h.id='evaHud';h.style.cssText='position:fixed;left:50%;bottom:92px;transform:translateX(-50%);background:rgba(12,14,18,.78);color:#e8e6e0;padding:8px 14px;border-radius:8px;font:500 14px "Barlow Semi Condensed",sans-serif;z-index:20;display:flex;gap:12px;align-items:center;border:1px solid rgba(255,255,255,.12)';
 h.innerHTML='<span id="evaTxt"></span><button id="evaNext" style="padding:4px 10px">Next spot</button><button id="evaBack" style="padding:4px 10px">Back inside</button>';document.body.append(h);$('#evaBack').onclick=()=>evaEnd();
 $('#evaNext').onclick=()=>{if(!eva)return;const L=eva.feats.filter(F=>!F.done).sort((a,b)=>Math.hypot(a.x-eva.x,a.z-eva.z)-Math.hypot(b.x-eva.x,b.z-eva.z));const F=L[0];if(!F)return toast('Everything here has been examined');eva.tgt={f:F,x:F.x,z:F.z};eva.yaw=Math.atan2(F.x-eva.x,F.z-eva.z)}}evaTxt()}
function evaTxt(){const e=$('#evaTxt');if(!e||!eva)return;const n=eva.feats.filter(F=>F.done).length;e.textContent=`On the surface of ${eva.B.name} · examined ${n} of ${eva.feats.length}`}
function evaSci(F){const B=eva.B,key=B.name+', '+F.n;if(GS.SCID[key]||S.data[key])return;const v=Math.round(4*(B.sci||1));
 if(GS.stack.some(q=>q.id==='antenna')){bank(Math.round(v/2),key);toast(`Examined ${F.n}: +${Math.round(v/2)} science sent home`,1)}else{S.data[key]=v;toast(`Examined ${F.n}: ${v} science. Bring it home to Terra.`,1)}}
function evaExam(F){const now=NOW();if(eva.exam&&eva.exam.f===F)return;eva.exam={f:F,t:now};if(F.done)crewSay(["q:Already sampled this one.","o:We've got this one. Next?"],'exd'+F.id,20);else crewSay(F.L,'ex'+F.id,1e9)}
export const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function evaTick(dt){const E=eva;if(!E)return;if(S.dead)return evaEnd(2);if(!S.landed||S.th)return evaEnd(true);
 const now=NOW(),gr=E.gr,low=gr<.5,spd=(low?1.7:1.4)*(GS.keys.ShiftLeft||GS.keys.ShiftRight?1.8:1)*(gr>1.2?.8:1),f=[Math.sin(E.yaw),Math.cos(E.yaw)],rt=[-f[1],f[0]];
 const mx=(GS.keys.KeyD||GS.keys.ArrowRight?1:0)-(GS.keys.KeyA||GS.keys.ArrowLeft?1:0),mz=(GS.keys.KeyW||GS.keys.ArrowUp?1:0)-(GS.keys.KeyS||GS.keys.ArrowDown?1:0);let vx=0,vz=0;
 if(mx||mz){E.tgt=null;const l=Math.hypot(mx,mz);vx=(f[0]*mz+rt[0]*mx)/l*spd;vz=(f[1]*mz+rt[1]*mx)/l*spd}
 else if(E.tgt){const dx=E.tgt.x-E.x,dz=E.tgt.z-E.z,d=Math.hypot(dx,dz),stop=E.tgt.f?E.tgt.f.r+1.3:.2;if(d<=stop){if(E.tgt.f)evaExam(E.tgt.f);E.tgt=null}else{const k=Math.min(spd,(d-stop)*2+.3)/d;vx=dx*k;vz=dz*k;E.yaw=wrapA(E.yaw+wrapA(Math.atan2(dx,dz)-E.yaw)*Math.min(1,dt*3))}}
 const mv=Math.hypot(vx,vz)>.05?1:0;E.x+=vx*dt;E.z+=vz*dt;{const d=Math.hypot(E.x,E.z);if(d<E.rad){E.x*=E.rad/d;E.z*=E.rad/d}}
 for(const F of E.feats){const d=Math.hypot(F.x-E.x,F.z-E.z);if(d<F.r+.6){const k=(F.r+.6)/d;E.x=F.x+(E.x-F.x)*k;E.z=F.z+(E.z-F.z)*k}if(mv&&!E.tgt&&d<F.r+1.5&&!F.done)evaExam(F)}
 if(E.exam){const F=E.exam.f;if(Math.hypot(F.x-E.x,F.z-E.z)>F.r+5)E.exam=null;else if(!F.done&&now-E.exam.t>5){F.done=true;F.ring.visible=false;evaSci(F);evaTxt();if(E.feats.every(q=>q.done))setTimeout(()=>crewSay(["q:That's everything around here.|o:Good haul. Let's head in when you're ready."],'evaall',1e9),4000)}}
 E.ph+=dt*mv*(low?3.2:6.4);E.bob=low?Math.abs(Math.sin(E.ph))*.3*mv:Math.abs(Math.sin(E.ph))*.035*mv;
 const step=(o,x,z,yaw,side)=>{if(!E.B.dust&&!E.D.dust)return;const L=E.lp[o]||(E.lp[o]=[x,z,0]);if(Math.hypot(x-L[0],z-L[1])<(low?1.1:.7))return;L[0]=x;L[1]=z;L[2]^=1;const m=new THREE.Mesh(E.fpG,E.fpM),sx=Math.cos(yaw)*(L[2]?.14:-.14),sz=-Math.sin(yaw)*(L[2]?.14:-.14);m.position.set(x+sx,.012,z+sz);m.rotation.set(-PI/2,0,yaw);m.scale.set(1,1.9,1);E.G.add(m);E.fp.push(m);if(E.fp.length>500)E.G.remove(E.fp.shift())};
 if(mv)step('me',E.x,E.z,E.yaw);
 E.crew.forEach((c,i)=>{const U=c.g.userData,sd=i?1:-1,id=CREW[i].id,talk=GS.TALKI===i||(TU[id]||0)>now;let tx,tz,face=null;
  if(E.exam){const F=E.exam.f,a=Math.atan2(E.x-F.x,E.z-F.z)+sd*1.7;tx=F.x+Math.sin(a)*(F.r+1.1);tz=F.z+Math.cos(a)*(F.r+1.1);face=[F.x,F.z]}else{tx=E.x+rt[0]*sd*3-f[0]*2.4;tz=E.z+rt[1]*sd*3-f[1]*2.4}
  const dx=tx-c.x,dz=tz-c.z,d=Math.hypot(dx,dz);if(d>(mv?1:2.5))c.go=1;else if(d<.4)c.go=0;
  let cm=0;if(c.go&&d>.01){const v=Math.min(spd*1.15,d*1.6+.4)*dt;c.x+=dx/d*Math.min(d,v);c.z+=dz/d*Math.min(d,v);cm=1}
  {const px=c.x-E.x,pz=c.z-E.z,pd=Math.hypot(px,pz)||1e-3;if(pd<2.2){const k=Math.min(2.2-pd,dt*3);c.x+=px/pd*k;c.z+=pz/pd*k}const o=E.crew[1-i],qx=c.x-o.x,qz=c.z-o.z,qd=Math.hypot(qx,qz)||1e-3;if(qd<1.6){const k=Math.min(1.6-qd,dt*2)/2;c.x+=qx/qd*k;c.z+=qz/qd*k}}
  {const r0=Math.hypot(c.x,c.z);if(r0<E.rad){c.x*=E.rad/r0;c.z*=E.rad/r0}}c.mv+=(cm-c.mv)*Math.min(1,dt*6);
  const ty=cm?Math.atan2(dx,dz):talk?Math.atan2(E.x-c.x,E.z-c.z):face?Math.atan2(face[0]-c.x,face[1]-c.z):Math.atan2(E.x-c.x,E.z-c.z);c.yaw=wrapA(c.yaw+wrapA(ty-c.yaw)*Math.min(1,dt*(cm?6:2.5)));
  c.ph+=dt*c.mv*(low?3:6);const hop=low?Math.abs(Math.sin(c.ph))*.28*c.mv:Math.abs(Math.sin(c.ph))*.03*c.mv,crT=E.exam&&!E.exam.f.done&&i===1&&!cm&&now-E.exam.t>1.2?1:0;c.cr+=(crT-c.cr)*Math.min(1,dt*3);
  if(cm)step(id,c.x,c.z,c.yaw);c.g.position.set(c.x,0,c.z);c.g.rotation.y=c.yaw;
  const sw=Math.sin(c.ph)*.55*c.mv,tt=now;U.legs[0].hip.rotation.x=sw-c.cr*1.1;U.legs[1].hip.rotation.x=-sw-c.cr*1.1;U.legs[0].kn.rotation.x=Math.max(0,-Math.sin(c.ph))*.7*c.mv+c.cr*1.9;U.legs[1].kn.rotation.x=Math.max(0,Math.sin(c.ph))*.7*c.mv+c.cr*1.9;
  U.body.position.y=hop-c.cr*.42+Math.sin(tt*1.7+i)*.006;U.body.rotation.x=c.cr*.35;U.hg.rotation.x=(face&&!cm?.45:0)+c.cr*.2;U.hg.rotation.y=Math.sin(tt*.3+i*2)*.15*(1-c.mv);
  U.arms[0].sh.rotation.x=-sw*.7-(c.cr*.9);U.arms[1].sh.rotation.x=talk?-1.25+Math.sin(tt*5+i)*.25:E.exam&&i===0&&!cm?-1.1:sw*.7-c.cr*.9;U.arms[0].sh.rotation.z=-.08;U.arms[1].sh.rotation.z=.08});
 const pul=.35+.3*Math.sin(now*3);E.feats.forEach(F=>{if(!F.done)F.ring.material.opacity=pul})}
export function evaCam(R,w,h,ux,uy,rr){const E=eva,B=S.body,G=R.evaG,U=new THREE.Vector3(ux,uy,0);G.visible=true;G.position.copy(U).multiplyScalar(B.R-rr);G.quaternion.setFromRotationMatrix(_m4.makeBasis(new THREE.Vector3(uy,-ux,0),U,new THREE.Vector3(0,0,1)));G.updateMatrixWorld();
 const cam=R.cam;cam.fov=70;cam.near=.05;const eye=new THREE.Vector3(E.x,1.62+E.bob,E.z).applyMatrix4(G.matrixWorld),cp=Math.cos(E.pitch),d=new THREE.Vector3(Math.sin(E.yaw)*cp,Math.sin(E.pitch),Math.cos(E.yaw)*cp).applyQuaternion(G.quaternion);
 cam.position.copy(eye);cam.up.copy(U);cam.lookAt(eye.clone().add(d));cam.updateProjectionMatrix()}
export function evaClick(e){if(!eva||!R3)return;const r=fc.getBoundingClientRect(),v=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);_ray.setFromCamera(v,R3.cam);
 const hits=_ray.intersectObjects([...eva.feats.map(F=>F.g),eva.ground],true);if(!hits.length)return;const h=hits[0];const F=eva.feats.find(F=>{let o=h.object;while(o){if(o===F.g)return true;o=o.parent}return false});
 if(F){eva.tgt={f:F,x:F.x,z:F.z};return}const p=eva.G.worldToLocal(h.point.clone());if(Math.hypot(p.x-eva.x,p.z-eva.z)<80)eva.tgt={x:p.x,z:p.z}}
