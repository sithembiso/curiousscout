// The crew and the cabin view
import { LI } from '../three-setup.js';
import * as THREE from 'three';
import { GS } from '../state.js';
import { $, PI } from '../util.js';
import { PARTS } from '../parts/parts.js';
import { segs } from '../parts/analyze.js';
import { cyl, mat } from '../gfx/materials.js';
import { S, elems, eng, toast } from '../flight/ship.js';
import { eva } from '../surface/eva.js';
import { rovA } from '../surface/rover.js';
import { needs } from './people.js';
import { SUN } from '../gfx/scene.js';

export const CREW=[{id:'quinn',name:'Mara Quinn',role:'pilot',voice:'airy',x:-.9,pitch:1.15,look:{skin:'#b97c58',hair:'#33200f',lip:'#94504a',iris:'#4b6a3c',style:'bun'}},{id:'okafor',name:'Dev Okafor',role:'flight engineer',voice:'rounded',x:.9,pitch:.85,look:{skin:'#3d2216',hair:'#0d0a08',lip:'#2e1812',iris:'#2b1a10',style:'short',beard:1}}];
export let IVA=null;
GS.iva=false;
GS.ivaY=0;
GS.ivaP=0;
function cabinTex(){const W2=1024,H2=512,col=document.createElement('canvas'),al=document.createElement('canvas');col.width=al.width=W2;col.height=al.height=H2;const c=col.getContext('2d'),a=al.getContext('2d');
 c.fillStyle='#b9b5ab';c.fillRect(0,0,W2,H2);const id=c.getImageData(0,0,W2,H2),d=id.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*14;d[i]+=n;d[i+1]+=n;d[i+2]+=n}c.putImageData(id,0,0);
 for(let x=0;x<W2;x+=64)for(let y=0;y<H2;y+=64){const g=c.createLinearGradient(x,y,x+64,y+64);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(0,0,0,.14)');c.fillStyle=g;c.fillRect(x+2,y+2,60,60);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x,y,64,2);c.fillRect(x,y,2,64)}
 c.fillStyle='#6f6b63';for(let i=0;i<40;i++){c.fillRect(Math.random()*W2,Math.random()*H2,26+Math.random()*30,8)}// velcro strips
 c.fillStyle='#3a3b3f';for(let i=0;i<14;i++){const x=Math.random()*W2,y=H2*.2+Math.random()*H2*.6;c.fillRect(x,y,60,36);c.fillStyle='#d9d6cf';c.fillRect(x+6,y+6,48,4);c.fillStyle='#3a3b3f'}// stowage lockers
 a.fillStyle='#fff';a.fillRect(0,0,W2,H2);
 const win=(u,v,w,h)=>{const x=u*W2,y=(1-v)*H2;c.fillStyle='#202226';c.beginPath();c.roundRect(x-w/2-14,y-h/2-14,w+28,h+28,22);c.fill();c.fillStyle='#55585e';c.beginPath();c.roundRect(x-w/2-6,y-h/2-6,w+12,h+12,18);c.fill();a.fillStyle='#000';a.beginPath();a.roundRect(x-w/2,y-h/2,w,h,14);a.fill()};
 win(.5-.07,.72,62,74);win(.5+.07,.72,62,74);win(0,.52,90,90);win(1,.52,90,90);win(.25,.4,70,60);win(.75,.4,70,60);
 const m=new THREE.CanvasTexture(col),am=new THREE.CanvasTexture(al);m.colorSpace=THREE.SRGBColorSpace;m.anisotropy=8;return[m,am]}
function panelCanvas(){const c=document.createElement('canvas');c.width=1024;c.height=400;return c}
function drawPanel(pc,lines){const c=pc.getContext('2d'),W2=pc.width,H2=pc.height;c.setTransform(-1,0,0,1,W2,0);c.fillStyle='#2b2d31';c.fillRect(0,0,W2,H2);c.fillStyle='rgba(255,255,255,.04)';for(let x=0;x<W2;x+=8)c.fillRect(x,0,1,H2);
 for(let r=0;r<3;r++)for(let i=0;i<22;i++){const x=24+i*44,y=r===0?22:r===1?318:360;c.fillStyle='#1a1b1e';c.fillRect(x,y,28,22);c.fillStyle=(i*7+r*3)%5===0?'#b33':'#c8c8c4';c.fillRect(x+10,y+3,8,12)}
 const scr=(x,y,w,h,title,rows,colr)=>{c.fillStyle='#08090b';c.fillRect(x-6,y-6,w+12,h+12);c.fillStyle='#050d08';c.fillRect(x,y,w,h);c.fillStyle=colr;c.font='600 22px monospace';c.fillText(title,x+12,y+30);c.font='20px monospace';rows.forEach((r,i)=>c.fillText(r,x+12,y+62+i*28));c.fillStyle='rgba(255,255,255,.04)';for(let yy=y;yy<y+h;yy+=3)c.fillRect(x,yy,w,1)};
 scr(30,62,300,236,'FLIGHT',lines[0],'#7cff9a');scr(362,62,300,236,'ORBIT',lines[1],'#7cff9a');scr(694,62,300,236,'SYSTEMS',lines[2],'#ffd27c')}
function astronaut(suit,lk){lk=lk||{skin:'#c99a78',hair:'#222',lip:'#8a5048',iris:'#333'};const g=new THREE.Group(),S_=mat(suit,{roughness:.88,metalness:0}),dk=mat('#2a2c30',{roughness:.6,metalness:.3}),cap=(r,l,m)=>{const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,l,6,14),m);o.castShadow=o.receiveShadow=true;return o};
 const torso=cap(.19,.42,S_);torso.rotation.x=PI/2;torso.position.set(0,.62,-.05);g.add(torso);const pack=new THREE.Mesh(new THREE.BoxGeometry(.3,.05,.34),dk);pack.position.set(0,.66,-.05);g.add(pack);
 // the head: helmet with a mirrored gold visor (no face shown)
 const head=new THREE.Group();head.position.set(0,.66,-.42);g.add(head);const hel=new THREE.Mesh(new THREE.SphereGeometry(.16,32,20),mat('#e9e7e2',{roughness:.35,metalness:.1}));hel.castShadow=true;head.add(hel);
 const vis=new THREE.Mesh(new THREE.SphereGeometry(.163,32,16,0,PI*2,0,1.1),mat('#3a2a10',{roughness:.06,metalness:1}));vis.rotation.x=-.25;head.add(vis);const eyes=[],lids=[],brows=[],mouth=new THREE.Object3D();
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.13,.025,10,28),mat('#7d8188',{metalness:.9,roughness:.3}));ring.position.set(0,.62,-.3);g.add(ring);
 for(const sd of[-1,1]){const th=cap(.085,.3,S_);th.position.set(sd*.11,.78,.28);th.rotation.x=PI/2-.75;g.add(th);const sh=cap(.075,.3,S_);sh.position.set(sd*.11,.82,.58);sh.rotation.x=PI/2+.85;g.add(sh);
  const bt=new THREE.Mesh(new THREE.BoxGeometry(.11,.22,.13),dk);bt.position.set(sd*.11,.66,.76);g.add(bt);
  const sho=new THREE.Group();sho.position.set(sd*.24,.66,-.22);g.add(sho);const ua=cap(.065,.22,S_);ua.position.set(0,-.02,.16);ua.rotation.x=PI/2;sho.add(ua);
  const el=new THREE.Group();el.position.set(0,-.02,.3);sho.add(el);const fa=cap(.058,.2,S_);fa.rotation.z=-sd*1.1;fa.position.set(-sd*.1,.05,.02);el.add(fa);const gl=new THREE.Mesh(new THREE.SphereGeometry(.055,12,8),dk);gl.scale.set(1,.7,1.3);gl.position.set(-sd*.22,.1,.04);el.add(gl);const tb=new THREE.Mesh(new THREE.CapsuleGeometry(.016,.03,4,8),dk);tb.position.set(-sd*.19,.14,.02);tb.rotation.z=sd*.8;el.add(tb);if(sd>0)g.userData.arm=el;else g.userData.arm2=el}
 const patch=new THREE.Mesh(new THREE.PlaneGeometry(.09,.06),mat('#1f4f9a',{roughness:.7}));patch.position.set(-.12,.82,-.16);patch.rotation.x=-PI/2;g.add(patch);Object.assign(g.userData,{head,eyes,lids,brows,mouth,blink:0,nextBlink:2+Math.random()*3});return g}
export function ensureIVA(){if(!IVA)initIVA();return IVA}
function initIVA(){const sc=new THREE.Scene(),[cm,am]=cabinTex(),R0=1.95;
 const wall=new THREE.Mesh(new THREE.LatheGeometry([[R0,0],[R0*.99,.35],[R0*.8,.95],[R0*.6,1.55],[R0*.44,2.1],[.78,2.55]].map(([r,y])=>new THREE.Vector2(r,y)),64),new THREE.MeshStandardMaterial({map:cm,alphaMap:am,alphaTest:.5,side:THREE.BackSide,roughness:.85}));wall.castShadow=wall.receiveShadow=true;sc.add(wall);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(R0,48),mat('#4a4c50',{roughness:.9}));floor.rotation.x=-PI/2;floor.position.y=.02;floor.receiveShadow=true;sc.add(floor);
 const roof=new THREE.Mesh(new THREE.CircleGeometry(.8,32),mat('#2c2e32',{roughness:.7,metalness:.4}));roof.rotation.x=PI/2;roof.position.y=2.54;sc.add(roof);
 const pc=panelCanvas(),pt=new THREE.CanvasTexture(pc);pt.colorSpace=THREE.SRGBColorSpace;const pm=new THREE.MeshStandardMaterial({map:pt,emissiveMap:pt,emissive:'#ffffff',emissiveIntensity:.55,roughness:.55,metalness:.2}),pb=mat('#26282c',{roughness:.6,metalness:.4});
 const panel=new THREE.Mesh(new THREE.BoxGeometry(2.5,.07,.98),[pb,pb,pb,pm,pb,pb]);panel.position.set(0,1.62,.12);panel.rotation.x=-.35;panel.castShadow=panel.receiveShadow=true;sc.add(panel);
 const strut=(x,z)=>{const s=new THREE.Mesh(cyl(.03,.03,1.5,8),mat('#5d6168',{metalness:.8,roughness:.4}));s.position.set(x,.8,z);sc.add(s)};strut(-1.15,.5);strut(1.15,.5);
 const crew=CREW.map((c,i)=>{const a=astronaut(i?'#d6d2c8':'#d9d5cc',c.look);a.position.x=c.x;sc.add(a);return a});const me=astronaut('#d4d0c6');me.userData.head.visible=false;sc.add(me);
 for(const x of[-.9,0,.9]){const cu=new THREE.Mesh(new THREE.BoxGeometry(.6,.1,1.5),mat('#3b3d42',{roughness:.8}));cu.position.set(x,.44,.1);cu.receiveShadow=true;sc.add(cu);const fr=new THREE.Mesh(new THREE.BoxGeometry(.66,.05,1.6),mat('#6b6f76',{metalness:.8,roughness:.4}));fr.position.set(x,.37,.1);sc.add(fr)}
 const sun=new THREE.DirectionalLight('#ffffff',2.1*LI);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,near:.1,far:12});sun.shadow.bias=-.001;sun.shadow.normalBias=.02;sc.add(sun,sun.target);
 // three 0.155+ lamps fade as 1/d^decay inside their range, not (1-d/range)^decay: decay 1 at about 0.56x strength matches the old cabin brightness
 const flood=new THREE.PointLight('#ffe2b8',.62*LI,6,1);flood.position.set(0,2.2,-.4);const flood2=new THREE.PointLight('#dfe8ff',.28*LI,5,1);flood2.position.set(0,1.2,1.2);sc.add(flood,flood2,new THREE.HemisphereLight('#8ea6c8','#2b2a28',.12*LI));
 const cam=new THREE.PerspectiveCamera(72,1,.03,40);IVA={sc,cam,sun,crew,me,panel,pc,pt,pAge:0,talk:-1,talkT:0,look:CREW.map(()=>({y:0,p:0,ty:0,tp:0,t:0}))}}
const _q=new THREE.Quaternion();
const _q2=new THREE.Quaternion();
const _e=new THREE.Euler();
export const _m4=new THREE.Matrix4();
const IVA_BASE=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1,0,0),new THREE.Vector3(0,0,-1),new THREE.Vector3(0,-1,0)));
function podOffset(){let y=S.H/2;for(const q of GS.stack){const P=PARTS[q.id];if(q.id==='pod')return y-P.h/2;y-=P.h}return null}
export function toggleIVA(){if(!S||S.dead)return;if(rovA)return toast('Park the rover first (I)');if(eva)return toast('The crew is outside. Press Q to go back in.');if(!GS.iva&&podOffset()==null)return toast('No crew pod on this vessel');if(!IVA)initIVA();GS.iva=!GS.iva;if(GS.iva){GS.map=false;GS.ivaY=0;GS.ivaP=0}$('#bIva').setAttribute('aria-pressed',GS.iva);$('#bIva').firstChild.textContent=GS.iva?'Outside':'Cabin'}
export function ivaCams(R,w,h,shipSun,skyK){const po=podOffset();if(po==null){GS.iva=false;return}const a=S.ang-PI/2,ca=Math.cos(a),sa=Math.sin(a);
 const shake=(S.th?.0025*(S.srbOn?2:1)*(.5+S.thr):0)+Math.min(.01,S.q/2e7),jx=(Math.random()-.5)*shake,jy=(Math.random()-.5)*shake;
 _q.copy(IVA_BASE).multiply(_q2.setFromEuler(_e.set(GS.ivaP+jy,GS.ivaY+jx,0,'YXZ')));const C=IVA.cam;C.quaternion.copy(_q);C.position.set(0,.86,-.48);C.aspect=w/h;C.updateProjectionMatrix();
 R.cam.fov=72;R.cam.position.set(-sa*po,ca*po,0);R.cam.quaternion.copy(_q2.setFromAxisAngle(new THREE.Vector3(0,0,1),a)).multiply(_q);R.cam.updateProjectionMatrix();
 const sl=new THREE.Vector3(SUN.x*ca+SUN.y*sa,-SUN.x*sa+SUN.y*ca,SUN.z);IVA.sun.position.copy(sl).multiplyScalar(6);IVA.sun.color.setRGB(shipSun[0],shipSun[1],shipSun[2]);
 IVA.sc.children.find(o=>o.isHemisphereLight).intensity=(.08+.3*skyK)*LI;
 const tt=performance.now()/1000,NE=needs();IVA.crew.forEach((g,i)=>{const L=IVA.look[i],U=g.userData,id=CREW[i].id,c=NE[id],sd=Math.sign(CREW[i].x),zz=c.z,eat=c.eat>tt,talk=IVA.talk===i||(IVA.tu&&IVA.tu[id]>tt),att=talk||(IVA.attn||0)>tt;
  if(tt>L.t){L.t=tt+(c.s>.5?.6:2)+Math.random()*(c.s>.5?1:4);L.ty=(Math.random()-.5)*.9;L.tp=(Math.random()-.5)*.4;L.ey=(Math.random()-.5)*.5;L.ep=(Math.random()-.5)*.3}
  if(att){L.ty=sd*.75;L.tp=.12;L.ey=sd*.45;L.ep=.1}if(zz){L.ty=sd*.35;L.tp=-.15}
  const gl=S.th?Math.min(.45,S.g*.09):0,air=S.body.atm&&Math.hypot(S.rx,S.ry)-S.body.R<S.body.atm.top,zg=!S.th&&!S.landed&&!air,jo=IVA.jolt||0;
  L.y+=(L.ty-L.y)*(zz?.01:.05);L.p+=(L.tp-L.p)*.05;U.head.rotation.set(L.p-gl+jo*.35*Math.sin(tt*40+i),(zg?Math.sin(tt*.3+i*2)*.08:0)+(zz?.25*sd:0),L.y+jo*.2*Math.sin(tt*33+i));
  U.eyes.forEach(e=>{e.rotation.z+=((L.ey||0)-e.rotation.z)*.35;e.rotation.x+=((L.ep||0)-e.rotation.x)*.35});
  if(tt>U.nextBlink){U.blink=tt;U.nextBlink=tt+(c.e<.3?1.2:2.5)+Math.random()*(c.s>.5?1:4)}const bk=tt-U.blink<(c.e<.3?.25:.13)?1:0,wide=c.s>.5||jo>.3;
  const shut=zz?1:Math.max(bk,c.e<.3?.45:c.e<.5?.2:0)*(wide?.6:1);U.lids.forEach(l=>l.rotation.x=-PI*.75+(PI*.75-PI/6)*shut-(wide&&!zz?.25:0));
  U.brows.forEach(b=>b.position.z=-.041-(wide?.007:0)+(c.s>.3&&!wide?.003:0));
  const mo=talk?.25+Math.abs(Math.sin(tt*13+i)*Math.sin(tt*7.3))*1.1:eat?.2+Math.abs(Math.sin(tt*6))*.6:zz?.25:jo>.4?.9:0;U.mouth.scale.z+=(.32+mo*.9-U.mouth.scale.z)*.5;
  const br=zz?.35:c.s>.5?2.6:1.6;g.position.y=Math.sin(tt*br+i*1.3)*(zz?.007:.004)+(zg?.02+Math.sin(tt*.4+i)*.015:0);
  const arm=U.arm;arm.rotation.x=eat?-1.05+Math.sin(tt*2)*.12:talk?-.4+Math.sin(tt*5)*.25:zz&&zg?-1.1+Math.sin(tt*.3+i)*.1:zg?-.55+Math.sin(tt*.5+i)*.25:gl?gl*.6:Math.sin(tt*.7+i)*.03;
  U.arm2.rotation.x=zz&&zg?-1.1+Math.sin(tt*.3+i+1)*.1:c.s>.6&&!gl?-.3+Math.sin(tt*9)*.04:gl?gl*.6:Math.sin(tt*.6+i+2)*.03});IVA.jolt=Math.max(0,(IVA.jolt||0)-1/40);
 if((IVA.pAge-=1/60)<=0){IVA.pAge=.25;const B=S.body,r=Math.hypot(S.rx,S.ry),el=elems(S.rx,S.ry,S.vx,S.vy,B.mu),e=eng(),f=x=>x.toFixed(0).padStart(7)
  drawPanel(IVA.pc,[[`ALT ${f(r-B.R)} M`,`VEL ${f(Math.hypot(S.vx,S.vy))} M/S`,`VS  ${f((S.rx*S.vx+S.ry*S.vy)/r)} M/S`,`G   ${S.g.toFixed(2).padStart(7)}`,`THR ${f(S.thr*100)} %`,`Q   ${f(S.q/1000)} KPA`],
   [`BODY ${B.name.toUpperCase()}`,`AP ${el.e<1?f((el.ra-B.R)/1000)+' KM':'  ESCAPE'}`,`PE ${f((el.rp-B.R)/1000)} KM`,`ECC ${el.e.toFixed(3).padStart(6)}`,`MET ${f(GS.t)} S`,`FUEL ${f(e.fuel*1000)} KG`],[`STAGES ${String(segs(GS.stack).length).padStart(4)}`,`ENGINE ${S.ign?(S.th?' BURN':' IGN'):'  SAFE'}`,`HEAT ${f(S.heat*100)} %`,`CHUTE ${S.chute.toUpperCase().padStart(6)}`,`RCS  ${S.rcs?'    ON':'   OFF'}`,`SAS  ${S.sasM.toUpperCase().padStart(6)}`]]);IVA.pt.needsUpdate=true}}
