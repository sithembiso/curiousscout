// Rovers: driving, rock samples and salvaging wrecks
import * as THREE from 'three';
import { GS } from '../state.js';
import { $, PI, clamp } from '../util.js';
import { T, bpos } from '../world/bodies.js';
import { PARTS, fairUp } from '../parts/parts.js';
import { hgt, saveCareer } from '../parts/career.js';
import { cyl, lathe, mat } from '../gfx/materials.js';
import { disposeG } from '../gfx/partMesh.js';
import { S, WARPS, covered, mode, recover, toast } from '../flight/ship.js';
import { CREW, _m4, toggleIVA } from '../crew/cabin.js';
import { SURF, eva, evaSuit, wrapA } from './eva.js';
import { NOW, crewSay } from '../crew/people.js';
import { fd } from '../gfx/draw.js';
import { toggleMap } from '../ui/hud.js';

export let rovA=false;
let rovCells=new Map();
let rovRef=null;
let rovHt=0;
let rovRockG=null;
const RCELL=70;
const hsh=(a,b,s)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(s|0,1442695041);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
export const rovTh=v=>v.lon+(v.B.spin||0)*GS.t;
const shipLon=()=>Math.atan2(S.ry,S.rx)-(S.body.spin||0)*GS.t;
const wLon=d=>Math.atan2(d.ry,d.rx)-(d.body.spin||0)*GS.t;
const hexRGB=h=>[1,3,5].map(i=>Math.min(255,parseInt(h.slice(i,i+2),16)*1.25));
function rovAbs(v){const B=v.B,th=rovTh(v),cp=Math.cos(v.ps),b=bpos(B,GS.t);return[b[0]+B.R*Math.cos(th)*cp,b[1]+B.R*Math.sin(th)*cp,B.R*Math.sin(v.ps)]}
function rovOff(v,lon,ps){const dl=wrapA(lon-v.lon);return[dl*v.B.R*Math.cos((ps+v.ps)/2),(ps-v.ps)*v.B.R]}
const rovDist=(v,lon,ps)=>{const o=rovOff(v,lon,ps);return Math.hypot(o[0],o[1])};
export function rovToggle(){if(!S||S.dead||mode!=='flight')return;if(rovA)return rovExit();if(eva)return toast('The crew is outside on foot. Press Q to go back in first');const B=S.body,sp=B.spin||0;
 const landed=S.landed&&Math.hypot(S.vx+sp*S.ry,S.vy-sp*S.rx)<=1;
 if(S.rov&&S.rov.B===B&&!GS.stack.some(q=>q.id==='rover')){if(!landed)return toast('Land first: the rover is parked on the surface');if(S.th)return toast('Shut the engine down first');return rovEnter()}
 const i=GS.stack.findIndex(q=>q.id==='rover');if(i<0)return toast(S.rov?'The rover was left on '+S.rov.B.name:'No rover on board');if(B.gas||B.star)return toast('Nowhere to drive here');
 if(!landed)return toast('Land first, then deploy the rover');if(S.th)return toast('Shut the engine down first');if(covered(i))return toast('The rover is inside the fairing. Jettison it first (Y)');
 if(S.rov&&S.rov.B===B)return rovEnter();
 const cx=Math.cos(S.ang),cy=Math.sin(S.ang),bx=S.rx-cx*S.H/2,by=S.ry-cy*S.H/2;GS.stack.splice(i,1);fairUp(GS.stack);S.H=hgt(GS.stack);S.rx=bx+cx*S.H/2;S.ry=by+cy*S.H/2;
 const rad=Math.max(...GS.stack.map(q=>PARTS[q.id].w))/2+(GS.stack.some(q=>q.id==='legs')?2.4:.8);
 S.rov={B,lon:shipLon()-(rad+4)/B.R,ps:0,hd:PI/2,ch:PI/2,v:0,st:0,odo:0,sam:[],junk:0,got:{},tgt:null,cy:0,cp:.36,cd:13,rad,bump:0,near:null};toast('Rover deployed',1);rovEnter(true)}
function rovEnter(first){if(GS.iva)toggleIVA();if(GS.map)toggleMap();GS.rcam=0;GS.warp=0;rovA=true;$('#bRov').setAttribute('aria-pressed','true');rovHud(true);rovNear(S.rov);
 crewSay(first?["o:Rover's down and unfolded. Wheels look good.|q:I'm driving.|o:You always drive.|q:Because I'm good at it.","q:Rover deployed. Climb on.|o:Six wheels and the top speed of a fast bicycle. Living the dream."]:["q:Back on the rover.|o:Seat's still warm.","o:Hop on.|q:Where to, Commander?"],'rovin',6);
 setTimeout(()=>{if(rovA)toast('Drive with W A S D (Shift for speed). E collects a rock or salvages a wreck. Drag to look around. I parks the rover.')},1400)}
export function rovExit(forced){if(!rovA)return;rovA=false;if(S&&S.rov){S.rov.v=0;S.rov.tgt=null}$('#bRov').setAttribute('aria-pressed','false');rovHud(false);for(const c of rovCells.values()){if(c.g.parent)c.g.parent.remove(c.g);disposeG(c.g)}rovCells.clear();
 if(forced!==2)crewSay(["q:Parking it here.|o:Handbrake on.","o:Rover parked.|q:Leave the keys in it. Who's going to steal it?"],'rovout',8)}
export function rovTick(dt){const v=S.rov;if(!v||S.dead)return rovExit(2);if(!S.landed){rovExit(2);return toast('The ship lifted off. The rover stays parked where it is')}
 if(WARPS[GS.warp]>10){GS.warp=3;toast('Time warp is limited to 10× while driving')}
 const H_=dt*WARPS[GS.warp],B=v.B,R_=B.R,fast=GS.keys.ShiftLeft||GS.keys.ShiftRight,VMAX=fast?24:15,man=(GS.keys.KeyW||GS.keys.ArrowUp?1:0)-(GS.keys.KeyS||GS.keys.ArrowDown?1:0),str=(GS.keys.KeyA||GS.keys.ArrowLeft?1:0)-(GS.keys.KeyD||GS.keys.ArrowRight?1:0);
 if(man||str)v.tgt=null;const ns=Math.min(400,Math.ceil(H_/.04)),h=H_/ns;
 for(let n=0;n<ns;n++){let thr=man,steer=str;
  if(v.tgt){const o=rovOff(v,v.tgt.lon,v.tgt.ps),d=Math.hypot(o[0],o[1]);if(d<v.tgt.stop&&Math.abs(v.v)<1.5){const k=v.tgt.k;v.tgt=null;thr=0;rovArrive(k)}else{const er=wrapA(Math.atan2(o[1],o[0])-v.hd);steer=clamp(er*2.5,-1,1);const vt=d<v.tgt.stop?0:Math.min(fast?24:18,Math.max(1.5,(d-v.tgt.stop)*.3))*Math.max(.15,Math.cos(Math.min(PI/2,Math.abs(er))));thr=clamp((vt-v.v)*.8,-1,1)}}
  if(thr>0)v.v+=thr*(v.v<0?6:2.6)*h;else if(thr<0)v.v+=thr*(v.v>0?6:2)*h;else v.v-=Math.sign(v.v)*Math.min(Math.abs(v.v),1.5*h);
  v.v=clamp(v.v,-5,v.tgt?24:Math.max(VMAX,v.v-4*h));
  v.st+=(steer-v.st)*Math.min(1,h*4);v.hd=wrapA(v.hd+v.st*Math.min(1,Math.abs(v.v)/3)*Math.sign(v.v)*.8*h/(1+Math.abs(v.v)/12));
  const d=v.v*h;v.lon+=d*Math.cos(v.hd)/(R_*Math.cos(v.ps));v.ps=clamp(v.ps+d*Math.sin(v.hd)/R_,-1.4,1.4);v.odo+=Math.abs(d);v.bump+=Math.abs(d);
  {const o=rovOff(v,shipLon(),0),dd=Math.hypot(o[0],o[1]),m=v.rad+1.8;if(dd<m){const k=(m-dd)/Math.max(dd,.01);v.lon-=o[0]*k/(R_*Math.cos(v.ps));v.ps-=o[1]*k/R_;v.v*=.5}}}
 v.ch=wrapA(v.ch+wrapA(v.hd-v.ch)*Math.min(1,dt*2.5));
 if(Math.abs(v.v)>3&&WARPS[GS.warp]<=4)rovDust(v,dt);
 rovCellsUpd(v);rovNear(v);if((rovHt+=dt)>.2){rovHt=0;rovTxt()}rovChat(v)}
function rovCellsUpd(v){const B=v.B,R_=B.R,L=wrapA(v.lon),ix0=Math.floor(L*R_/RCELL),iz0=Math.floor(v.ps*R_/RCELL),want=new Set(),sd=[...B.name].reduce((a,c)=>a*31+c.charCodeAt(0),7)%9973;
 for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const ix=ix0+a,iz=iz0+b,k=ix+':'+iz;want.add(k);if(!rovCells.has(k))rovCells.set(k,rovCell(B,ix,iz,sd))}
 for(const[k,c]of rovCells)if(!want.has(k)){if(c.g.parent)c.g.parent.remove(c.g);disposeG(c.g);rovCells.delete(k)}}
function rovCell(B,ix,iz,sd){const g=new THREE.Group(),D=SURF[B.name]||SURF._,rm=mat(D.rock,{roughness:.95,metalness:0}),lon=ix*RCELL/B.R,ps=iz*RCELL/B.R,c={g,lon,ps,sam:null},geo=rovRockG||(rovRockG=new THREE.DodecahedronGeometry(1,0));
 const n=2+Math.floor(hsh(ix,iz,sd)*4);for(let i=0;i<n;i++){const x=hsh(ix,iz,sd+i*7+1)*RCELL,z=hsh(ix,iz,sd+i*7+2)*RCELL,s=.15+Math.pow(hsh(ix,iz,sd+i*7+3),3)*1.1,o=new THREE.Mesh(geo,rm);o.position.set(x,s*.25,-z);o.scale.set(s*(1+hsh(ix,iz,sd+i*7+4)*.6),s*.7,s);o.rotation.y=hsh(ix,iz,sd+i*7+5)*6;o.castShadow=o.receiveShadow=true;g.add(o)}
 const key=`${B.name}, rock sample ${ix}:${iz}`;if(hsh(ix,iz,sd+99)<.2&&!(S.rov&&S.rov.got[key])&&!GS.SCID[key]&&!S.data[key]){const x=RCELL*(.2+.6*hsh(ix,iz,sd+97)),z=RCELL*(.2+.6*hsh(ix,iz,sd+98)),fr=(D.feats||[]).find(f=>f.k==='rock'),col=fr?fr.c:D.rock;
  const sg=new THREE.Group();sg.position.set(x,0,-z);const o=new THREE.Mesh(geo,mat(col,{roughness:.8,metalness:.05}));o.scale.set(.45,.32,.38);o.position.y=.12;o.castShadow=true;sg.add(o);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.1,1.35,32),new THREE.MeshBasicMaterial({color:'#7fe0ff',transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-PI/2;ring.position.y=.04;sg.add(ring);g.add(sg);
  c.sam={key,g:sg,ring,lon:lon+x/(B.R*Math.cos(ps)),ps:ps+z/B.R}}
 return c}
function rovNear(v){if(!v)return;let bs=null,bd=1e9;for(const c of rovCells.values())if(c.sam&&!c.sam.done){const d=rovDist(v,c.sam.lon,c.sam.ps);if(d<bd){bd=d;bs=c.sam}}
 let bw=null,bwd=1e15;for(const d of GS.debris)if(d.landed&&!d.gone&&d.body===v.B){const dd=rovDist(v,wLon(d),0);if(dd<bwd){bwd=dd;bw=d}}
 v.near={sam:bs,sd:bd,wr:bw,wd:bwd,ship:rovDist(v,shipLon(),0)}}
const ROVSAM=["o:Got it. Into the bin.|q:Nice one.","q:Bag it.|o:Bagged. Heavy for its size.","o:This one's got little crystals in it.|q:Label it and bin it.","q:Grab that one.|o:Arm out... got it."];
const ROVSALV=["o:Hooking the cable on... winching it up.|q:Somebody threw away a perfectly good engine.","q:That's our old stage.|o:Bent, but the engine bell's fine. Strapping it on the back.","o:Recovered hardware. Every part we bring back is one we don't have to build again."];
export function rovAct(){const v=S&&S.rov;if(!rovA||!v)return;rovNear(v);const N=v.near;
 if(N.sam&&N.sd<5.5){if(v.sam.length>=8)return crewSay(["o:Sample bin's full. Eight bags. We need to unload at the ship.","q:No room. Drop these off at the ship first."],'rovfull',6);if(Math.abs(v.v)>2)return toast('Stop the rover first');
  N.sam.done=1;v.got[N.sam.key]=1;N.sam.g.visible=false;v.sam.push(N.sam.key);toast(`Rock sample collected (${v.sam.length}/8)`,1);crewSay(ROVSAM);rovTxt();return}
 if(N.wr&&N.wd<22){if(Math.abs(v.v)>2)return toast('Stop the rover first');const n=N.wr.st.length;N.wr.gone=1;v.junk+=n;toast(`Salvaged a spent stage: ${n} part${n>1?'s':''} loaded`,1);crewSay(ROVSALV);rovNear(v);rovTxt();return}
 if(N.ship<v.rad+40){if(!v.sam.length&&!v.junk)return toast('Nothing to unload');return rovUnload()}
 toast('Nothing in reach. Drive up to a glowing rock or a fallen stage')}
function rovUnload(){const v=S.rov,B=v.B;let sv=0,n=0;const have=Object.keys(GS.SCID).concat(Object.keys(S.data)).filter(k=>k.startsWith(B.name+', rock sample')).length;
 v.sam.forEach(k=>{if(GS.SCID[k]||S.data[k])return;const val=Math.max(1,Math.round(3*(B.sci||1)*Math.pow(.85,have+n)));S.data[k]=val;sv+=val;n++});v.sam=[];
 let jv=0;if(v.junk){jv=v.junk*(B===T?1:3);GS.SCI+=jv;saveCareer();v.junk=0}
 toast(`Unloaded at the ship${n?`: ${n} rock sample${n>1?'s':''} (${sv} science${B===T?'':', bring them home to Terra'})`:''}${jv?`${n?' and':':'} salvaged hardware (+${jv} science)`:''}`,1);if(B===T)recover();
 crewSay(["o:Samples are in the hold. Hardware's strapped down.|q:Not bad for an afternoon drive.","q:All unloaded.|o:The engineers back home are going to love taking those engines apart."]);rovTxt()}
function rovGo(k){const v=S&&S.rov;if(!v||!rovA)return;rovNear(v);const N=v.near;
 if(k==='sam'){if(!N.sam)return toast('No rocks worth sampling nearby. Drive on and look for a glowing ring');v.tgt={lon:N.sam.lon,ps:N.sam.ps,stop:3,k}}
 else if(k==='wr'){if(!N.wr)return toast('No fallen stages on '+v.B.name);v.tgt={lon:wLon(N.wr),ps:0,stop:12,k};if(N.wd>1500)toast(`Driving ${fd(N.wd)} to the wreck. Speed up time with + to get there faster.`)}
 else v.tgt={lon:shipLon(),ps:0,stop:v.rad+12,k}}
function rovArrive(k){crewSay(k==='sam'?["q:Here's the rock.|o:Hit E and I'll grab it."]:k==='wr'?["o:There she is. Our old stage.|q:Hit E and we'll winch it on."]:["q:Home sweet home.|o:Hit E to unload."],'rovarr'+k,4)}
function rovChat(v){const N=v.near;if(!N)return;
 if(N.ship>3000)crewSay(["q:Three kilometres out. The ship's a speck back there.|o:Long walk home if this thing breaks.|q:So don't break it."],'rov3k',1e9,1);
 if(N.ship>10000)crewSay(["o:Ten kilometres. Furthest anyone's driven out here.|q:Put it in the logbook."],'rov10k',1e9,1);
 if(Math.abs(v.v)>18)crewSay(["o:Easy! Easy on the bumps!|q:Relax, it's got six wheels.","o:We are going way too fast for a science vehicle.|q:Science is about pushing limits."],'rovfast',90,1);
 if(N.wr&&N.wd<250&&!N.wr.seen){N.wr.seen=1;crewSay(["o:Wreck ahead! That's one of our old stages.|q:I see it. Let's go pick it up.","q:Metal glinting up ahead. One of ours."],null,0,1)}
 if(N.sam&&N.sd<40&&!N.sam.seen){N.sam.seen=1;crewSay(["o:Interesting rock up ahead. It's ringed on your display.","q:Sample candidate ahead.|o:Pull up next to it."],'rovsamseen',30,1)}}
function rovDust(v,dt){const B=v.B,D=SURF[B.name]||SURF._;if(!(B.dust||D.dust||B.atm))return;const th=rovTh(v),cp=Math.cos(v.ps),sn=Math.sin(v.ps),U=[Math.cos(th)*cp,Math.sin(th)*cp,sn],E=[-Math.sin(th),Math.cos(th),0],Nn=[-Math.cos(th)*sn,-Math.sin(th)*sn,cp],F=[0,1,2].map(i=>Math.cos(v.hd)*E[i]+Math.sin(v.hd)*Nn[i]),sp=B.spin||0,n=Math.ceil(40*dt*Math.min(1,Math.abs(v.v)/12)),col=hexRGB(D.rock),sg=Math.sign(v.v),up=B.atm?1:.3;
 for(let i=0;i<n;i++){const Rr=B.R+.3,lat=(Math.random()-.5)*2,px=U[0]*Rr-F[0]*1.7*sg+Nn[0]*lat,py=U[1]*Rr-F[1]*1.7*sg+Nn[1]*lat,pz=U[2]*Rr-F[2]*1.7*sg+Nn[2]*lat,s=(1+Math.random()*2.5)*up;
  GS.fx.push({b:B,x:px,y:py,z:pz,vx:-sp*py+U[0]*s+(Math.random()-.5)*2,vy:sp*px+U[1]*s+(Math.random()-.5)*2,vz:U[2]*s+(Math.random()-.5)*2,life:0,max:1.2+Math.random()*.8,sz:.35,gr:1.3,a:.2,c:col,air:B.atm?1:0,dr:1.5,ro:Math.random()*7})}}
function rovMesh(){const g=new THREE.Group(),M=(c,o)=>mat(c,Object.assign({roughness:.6,metalness:.2},o||{})),box=(x,y,z,w,h,d,c,o)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c,o));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m};
 box(0,.8,0,3.1,.26,1.7,'#e6e4dd');box(0,.95,0,2.9,.05,1.5,'#b8913a',{metalness:.8,roughness:.35});
 box(-1.2,1.24,0,.66,.52,1.36,'#d8d6cf');box(-1.2,1.24,0,.68,.08,1.38,'#d0602a');{const sp=box(-1.2,1.58,0,.9,.04,1.6,'#16244f',{metalness:.6,roughness:.25,emissive:'#020615'});sp.rotation.z=.12}
 box(1.12,1.17,0,.26,.36,1.0,'#3a3c40');box(1.0,1.37,0,.04,.16,.5,'#0c2a3a',{emissive:'#1b6f8f',roughness:.2});
 for(const z of[-.42,.42]){box(.42,1.04,z,.52,.12,.5,'#3a3c40');box(.16,1.32,z,.08,.52,.5,'#3a3c40')}
 for(const z of[-.58,.58])box(1.56,.86,z,.05,.09,.2,'#fff6d0',{emissive:'#fff2c0'});
 const mast=new THREE.Mesh(cyl(.035,.035,1.5,8),M('#9aa0a8',{metalness:.8}));mast.position.set(-.75,1.7,.66);g.add(mast);box(-.75,2.5,.66,.24,.17,.32,'#3a3c40');box(-.62,2.5,.6,.03,.07,.07,'#0a0c10',{emissive:'#2a5a8a'});
 const dp=new THREE.Mesh(cyl(.025,.025,1.1,6),M('#9aa0a8',{metalness:.8}));dp.position.set(-.75,1.5,-.66);g.add(dp);const dish=new THREE.Mesh(lathe([[0,0],[.18,.05],[.3,.13]]),M('#e8e6e0',{side:THREE.DoubleSide}));dish.position.set(-.75,2.05,-.66);dish.rotation.z=.7;g.add(dish);
 const arm=new THREE.Group();arm.position.set(1.5,.9,0);g.add(arm);{const a1=new THREE.Mesh(new THREE.BoxGeometry(.6,.06,.06),M('#9aa0a8',{metalness:.8}));a1.position.x=.25;a1.rotation.z=-.5;arm.add(a1);const sc=new THREE.Mesh(new THREE.BoxGeometry(.14,.1,.16),M('#3a3c40'));sc.position.set(.5,-.15,0);arm.add(sc)}
 const wheels=[];for(const x of[-1.15,0,1.15])for(const z of[-1,1]){const pv=new THREE.Group();pv.position.set(x,.45,z*1.02);const wm=new THREE.Mesh(cyl(.45,.45,.32,20),M('#2a2b2e',{roughness:.95,metalness:0}));wm.rotation.x=PI/2;wm.castShadow=true;pv.add(wm);
  const sk=new THREE.Mesh(new THREE.BoxGeometry(.62,.34,.1),M('#8d9299',{metalness:.7}));wm.add(sk);const sk2=sk.clone();sk2.rotation.y=PI/2;wm.add(sk2);g.add(pv);wheels.push({pv,wm,x});
  const sus=new THREE.Mesh(new THREE.BoxGeometry(.12,.1,.42),M('#9aa0a8',{metalness:.8}));sus.position.set(x,.66,z*.8);sus.castShadow=true;g.add(sus)}
 const crew=CREW.map((c,i)=>{const s=evaSuit(i?'#2f6fd0':'#c8352b'),U=s.userData;s.position.set(.42,.12,(i?-1:1)*.42);s.rotation.y=PI/2;if(U&&U.legs){U.legs.forEach(l=>{l.hip.rotation.x=-1.45;l.kn.rotation.x=1.2});U.arms[0].sh.rotation.x=-.9;U.arms[1].sh.rotation.x=-.9}g.add(s);return s});
 g.userData={wheels,crew,arm};return g}
export function rovDraw(R){const v=S&&S.rov;if(!v||v.B!==S.body||S.dead){if(R.rovG)R.rovG.visible=false;return}
 if(rovRef!==v||!R.rovG){if(R.rovG){R.sc.remove(R.rovG);disposeG(R.rovG)}R.rovG=new THREE.Group();R.sc.add(R.rovG);R.rovM=rovMesh();R.rovG.add(R.rovM);rovRef=v}
 const G=R.rovG,B=v.B,a=rovAbs(v),th=rovTh(v),cp=Math.cos(v.ps),sn=Math.sin(v.ps),U=new THREE.Vector3(Math.cos(th)*cp,Math.sin(th)*cp,sn),E=new THREE.Vector3(-Math.sin(th),Math.cos(th),0),Z=new THREE.Vector3().crossVectors(E,U);
 G.position.set(a[0]-GS.SA[0],a[1]-GS.SA[1],a[2]);G.quaternion.setFromRotationMatrix(_m4.makeBasis(E,U,Z));G.visible=rovA||GS.map||rovDist(v,shipLon(),0)<8000;if(!G.visible)return;
 const M_=R.rovM,ud=M_.userData,k=Math.min(1,Math.abs(v.v)/6);M_.rotation.set(Math.sin(v.bump*.9)*.02*k,v.hd,Math.sin(v.bump*1.7)*.025*k,'YXZ');M_.position.y=Math.abs(Math.sin(v.bump*2.3))*.03*k;
 ud.wheels.forEach(w=>{w.wm.rotation.y=-v.odo/.45;w.pv.rotation.y=w.x>.5?v.st*.35:w.x<-.5?-v.st*.35:0});ud.crew.forEach(c=>c.visible=rovA);
 if(rovA){const pul=.35+.3*Math.sin(NOW()*3);for(const c of rovCells.values()){if(c.g.parent!==G)G.add(c.g);const o=rovOff(v,c.lon,c.ps);c.g.position.set(o[0],-(o[0]*o[0]+o[1]*o[1])/(2*B.R),-o[1]);if(c.sam&&!c.sam.done)c.sam.ring.material.opacity=pul}}}
export function rovCam(R){const v=S.rov,G=R.rovG,cam=R.cam;G.updateMatrixWorld();cam.fov=60;const a=v.ch+v.cy+PI,cp=Math.cos(v.cp),loc=new THREE.Vector3(Math.cos(a)*cp*v.cd,Math.sin(v.cp)*v.cd+1.2,-Math.sin(a)*cp*v.cd),tg=new THREE.Vector3(0,1.3,0);
 cam.position.copy(loc.applyMatrix4(G.matrixWorld));cam.up.set(0,1,0).applyQuaternion(G.quaternion);cam.lookAt(tg.applyMatrix4(G.matrixWorld));cam.updateProjectionMatrix()}
function rovHud(on){let h=$('#rovHud');if(!on){if(h)h.remove();return}if(!h){h=document.createElement('div');h.id='rovHud';h.style.cssText='position:fixed;left:50%;bottom:92px;transform:translateX(-50%);background:rgba(12,14,18,.78);color:#e8e6e0;padding:8px 14px;border-radius:8px;font:500 14px "Barlow Semi Condensed",sans-serif;z-index:20;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 10px;align-items:center;max-width:94vw;border:1px solid rgba(255,255,255,.12)';
 h.innerHTML='<span id="rovTxt" style="flex-basis:100%;text-align:center"></span><button id="rvAct" style="padding:4px 10px">Collect<kbd>E</kbd></button><button id="rvSam" style="padding:4px 10px">Nearest rock</button><button id="rvWr" style="padding:4px 10px">Nearest wreck</button><button id="rvShip" style="padding:4px 10px">Drive to ship</button><button id="rvPark" style="padding:4px 10px">Park<kbd>I</kbd></button>';document.body.append(h);
 $('#rvAct').onclick=rovAct;$('#rvPark').onclick=()=>rovExit();$('#rvSam').onclick=()=>rovGo('sam');$('#rvWr').onclick=()=>rovGo('wr');$('#rvShip').onclick=()=>rovGo('ship')}rovTxt()}
function rovTxt(){const e=$('#rovTxt'),v=S&&S.rov;if(!e||!v)return;const N=v.near||{},dir=(lon,ps)=>{const o=rovOff(v,lon,ps);return['east','north-east','north','north-west','west','south-west','south','south-east'][((Math.round(Math.atan2(o[1],o[0])/(PI/4))%8)+8)%8]};
 e.textContent=`Rover on ${v.B.name} · ${Math.round(Math.abs(v.v)*3.6)} km/h · ship ${fd(N.ship||0)}${N.ship>30?' '+dir(shipLon(),0):''} · bin ${v.sam.length}/8${v.junk?` · ${v.junk} salvaged part${v.junk>1?'s':''}`:''}${N.wr?` · nearest wreck ${fd(N.wd)} ${dir(wLon(N.wr),0)}`:''} · driven ${fd(v.odo)}`;
 const b=$('#rvAct');if(b){const lab=N.sam&&N.sd<5.5?'Collect rock':N.wr&&N.wd<22?'Salvage wreck':N.ship<v.rad+40&&(v.sam.length||v.junk)?'Unload':'Collect';b.firstChild.textContent=lab;b.disabled=lab==='Collect'}}
