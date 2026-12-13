// Flight state, the vessel, engines, staging, crashes and science
import { GS } from '../state.js';
import { $, PI, store } from '../util.js';
import { ADR, M, T, ZIN, bpos, bvel, rpos } from '../world/bodies.js';
import { PARTS, SIDEOFF, fairUp, ispOf, orbK, shellR } from '../parts/parts.js';
import { MISSIONS, cheat, hgt, saveCareer, toSt } from '../parts/career.js';
import { camList } from '../gfx/partMesh.js';
import { renderBuild } from '../build/hangar.js';
import { IVA } from '../crew/cabin.js';
import { COMMS } from '../crew/comms.js';
import { eva, evaEnd } from '../surface/eva.js';
import { dropLES, fireLES } from './les.js';
import { rovA, rovExit } from '../surface/rover.js';
import { CM, crewGreet, crewSay, needs, saveCM } from '../crew/people.js';
import { AUD, audioOn } from '../audio.js';
import { sync } from '../ui/hud.js';

export const WARPS=[1,2,4,10,50,100,1000,1e4,1e5,1e6,1e7];
GS.nodePred=null;
export let S=null;
GS.stack=[];
GS.debris=[];
GS.fx=[];
GS.t=0;
GS.warp=0;
GS.map=false;
let fScale=9;
let mScale=1e-4;
let pan=[0,0];
GS.keys={};
export let hold={l:0,r:0};
GS.pred=null;
GS.predAge=0;
GS.overT=0;
export let mode='build';
let cam={x:0,y:0,rot:0,s:1};
GS.W=0;
GS.H=0;
GS.ctx=undefined;
export function inertia(st=GS.stack){let m=0,mz=0,y=0;const L=[];for(const q of st){const P=PARTS[q.id],mm=P.m+q.f+(q.sm||0);L.push([mm,y+P.h/2,P.h]);m+=mm;mz+=mm*(y+P.h/2);y+=P.h}
 const com=mz/m;let I=0;for(const[mm,c,h]of L)I+=mm*((c-com)**2+h*h/12);return{m,com,I:Math.max(I,.3),H:y}}
export const CDL={fair:.2,nose:.25,pod:.45,probe:.6,chute:.5,shield:1.2,eng:.8};
export const ecCap=(st=GS.stack)=>st.reduce((s,q)=>{const P=PARTS[q.id];return s+(P.cap||0)+(q.id==='pod'?60:q.id==='probe'?30:0)},0);
export const covered=i=>GS.stack.some(q=>q.id==='fbase'&&!q.open&&i>=q.c0&&i<=q.c1);
export const topShell=()=>GS.stack.some(q=>q.id==='fbase'&&!q.open&&q.c0===0&&q.sm>0);
export const mass=()=>GS.stack.reduce((s,q)=>s+PARTS[q.id].m+q.f+(q.sm||0),0);
export const ctrl=()=>GS.stack.reduce((s,q)=>s+(PARTS[q.id].tq||0),0);
export const lastDec=()=>{for(let i=GS.stack.length-1;i>0;i--)if(PARTS[GS.stack[i].id].k==='dec')return i;return -1};
export function segRanges(){const r=[];let a=0;for(let i=1;i<GS.stack.length;i++)if(PARTS[GS.stack[i].id].k==='dec'){r.push([a,i-1]);a=i}r.push([a,GS.stack.length-1]);return r}
export function engOn(i,asIgn){const q=GS.stack[i];if(q.on===true)return true;if(q.on===false)return false;return !!((S&&S.ign)||asIgn)&&i>=Math.max(0,lastDec())}
export function eng(asIgn){const i0=Math.max(0,lastDec()),pw=!S||S.ec>0||cheat('ec');let thr=0,fs=0,fv=0,fuel=0,cap=0,srbF=0,srb=[],side=[],ec=0,orb=0,any=false;const sg=[];let bf=0,bc=0;
 for(const[a,b]of segRanges()){const ok=orbK(GS.stack.slice(a,b+1)),g={a,b,thr:0,fs:0,fv:0,fuel:0,cap:0,ec:0};let act=false;
  for(let i=a;i<=b;i++){const P=PARTS[GS.stack[i].id];if(P.k==='side'){if(P.sthr&&GS.stack[i].f>0&&engOn(i,asIgn)){side.push(i);srbF+=GS.stack[i].f}continue}const on=(P.k==='eng'||P.k==='srb')&&engOn(i,asIgn);if(P.k==='eng'&&on){act=true;if(!P.ec||pw){const[iS,iV]=ispOf(P,ok);g.thr+=P.thr;g.fs+=P.thr/iS;g.fv+=P.thr/iV;g.ec+=P.ec||0;if(P.orb)orb=1}}
   if(P.k==='srb'){if(on){srb.push(i);srbF+=GS.stack[i].f}}else if(P.k!=='mono'){g.fuel+=GS.stack[i].f;g.cap+=P.f||0}}
  if(a===i0){bf=g.fuel;bc=g.cap}if(act){any=true;sg.push(g);thr+=g.thr;fs+=g.fs;fv+=g.fv;ec+=g.ec;fuel+=g.fuel;cap+=g.cap}}
 if(!any){fuel=bf;cap=bc}return{thr,ispS:thr?thr/fs:0,ispV:thr?thr/fv:0,fuel,cap,i0,srb,side,srbF,ec,orb,sg}}
export const shipAbs=()=>{const b=bpos(S.body,GS.t);return[b[0]+S.rx,b[1]+S.ry]};
export function elems(rx,ry,vx,vy,mu){const r=Math.hypot(rx,ry),v2=vx*vx+vy*vy,h=rx*vy-ry*vx,rv=rx*vx+ry*vy,ex=((v2-mu/r)*rx-rv*vx)/mu,ey=((v2-mu/r)*ry-rv*vy)/mu,e=Math.hypot(ex,ey),p=h*h/mu;return{e,p,h,rp:p/(1+e),ra:e<1?p/(1-e):Infinity,w:Math.atan2(ey,ex)}}
export function launch(){GS.stack=toSt(GS.bp);if(!GS.stack.length)return;if(eva)evaEnd(2);if(rovA)rovExit(2);
 S={body:T,rx:0,ry:T.R+hgt(GS.stack)/2,vx:-T.spin*(T.R+hgt(GS.stack)/2),vy:0,ang:PI/2,av:T.spin,thr:1,heat:0,flux:0,g:0,mach:0,q:0,ign:false,chute:'packed',ck:0,landed:true,air:0,dead:false,visited:false,maxAlt:0,H:hgt(GS.stack),sasM:'hold',pitchT:90,inp:0,th:false,ec:ecCap(GS.stack),legs:false,legT:0,sol:false,solT:0,solBrk:false,sunK:1,sunAge:9,data:{},node:null,rcs:false,tin:[0,0],rcsFire:false,warpTo:null};
 GS.debris=[];GS.fx=[];GS.PM=null;GS.rcam=0;COMMS.cd={};COMMS.lastTalk=0;COMMS.gap=0;COMMS.hush=0;GS.t=0;GS.warp=0;GS.map=false;GS.iva=false;if($('#bIva')){$('#bIva').setAttribute('aria-pressed','false');$('#bIva').firstChild.textContent='Cabin'}GS.camY=0;GS.camP=.12;GS.camD=Math.max(25,hgt(GS.stack)*2.6);GS.pred=null;GS.overT=0;$('#over').hidden=true;$('#build').hidden=true;$('#flight').hidden=false;mode='flight';$('#thr').value=100;sync();crewGreet()}
export function toHangar(){if(eva)evaEnd(2);if(rovA)rovExit(2);mode='build';$('#flight').hidden=true;$('#build').hidden=false;renderBuild()}
let toastQ=[];
export function toast(m,ok){const d=document.createElement('div');d.textContent=m;if(ok)d.className='m';$('#toasts').append(d);setTimeout(()=>d.remove(),3800);while($('#toasts').children.length>3)$('#toasts').firstChild.remove()}
export function chk(id,c){if(c&&!GS.done[id]){GS.done[id]=Date.now();store.set('of-done',GS.done);toast('Mission complete: '+MISSIONS.find(m=>m[0]===id)[1],1)}}
function sw(nb){S.node=null;S.warpTo=null;const o=bpos(S.body,GS.t),ov=bvel(S.body,GS.t),n=bpos(nb,GS.t),nv=bvel(nb,GS.t);S.rx+=o[0]-n[0];S.ry+=o[1]-n[1];S.vx+=ov[0]-nv[0];S.vy+=ov[1]-nv[1];S.body=nb;GS.pred=null;if(nb===M)S.visited=true;S.seen=S.seen||{};S.seen[nb.name]=1;toast(nb.par&&nb.par.kids.includes(nb)&&S.from!==nb?'Entering '+nb.name+"'s sphere of influence":nb.star?'Escaped into orbit around Tau Ceti':'Back in '+nb.name+"'s sphere of influence");crewSay(nb.star?"o:We've left Terra behind. Orbiting Tau Ceti now.|q:Long way from home.":nb===T?"q:Back in home territory.":`o:Crossing into ${nb.name}'s sphere of influence.`)}
export function soiCheck(){const B=S.body;if(B.par&&S.rx**2+S.ry**2>B.soi**2){S.from=B;sw(B.par);S.from=null;return true}for(const k of B.kids){const q=rpos(k,GS.t),dx=S.rx-q[0],dy=S.ry-q[1];if(dx*dx+dy*dy<k.soi**2){sw(k);return true}}return false}
export function spawnFlame(n,fill,bs){if(!S||S.dead||!GS.stack.length)return;const cx=Math.cos(S.ang),cy=Math.sin(S.ang),bt=PARTS[GS.stack[GS.stack.length-1].id],nw=bs?bs[2]:bt.w*.42,bx=bs?bs[0]:S.rx-cx*(S.H/2+.15),by=bs?bs[1]:S.ry-cy*(S.H/2+.15),B=S.body,alt=Math.hypot(S.rx,S.ry)-B.R,pr=B.atm?Math.exp(-Math.max(0,alt)/B.atm.H):0,sp=.07+(1-pr)*.35,fl=S.srbOn?1:Math.max(.25,S.thr||1);
 for(let i=0;i<n;i++){const s=(110+Math.random()*90)*(.55+.45*fl),j=(Math.random()-.5)*2*sp*s,jz=(Math.random()-.5)*2*sp*s,u=Math.random(),max=.18+Math.random()*.2,life=fill?Math.random()*max:0,
  rvx=-cx*s-cy*j,rvy=-cy*s+cx*j,c=u<.35?[255,248,220]:u<.8?[255,175,60]:[255,105,25];
  GS.fx.push({b:B,x:bx+(Math.random()-.5)*nw+rvx*life,y:by+(Math.random()-.5)*nw+rvy*life,z:(Math.random()-.5)*nw+jz*life,vx:S.vx+rvx,vy:S.vy+rvy,vz:jz,life,max,sz:nw*(.45+Math.random()*.55),gr:nw*1.3,a:.55,c,add:1,fl:1,ro:Math.random()*7})}
 if(GS.fx.length>7000)GS.fx.splice(0,GS.fx.length-7000)}
export const ignBurst=()=>spawnFlame(1000,true);
export function stage(){if(!S||S.dead)return;if(eva)return toast('The crew is outside. Press Q to go back in first.');if(rovA)return toast('Park the rover first (I)');audioOn();if(AUD.ctx&&AUD.ctx.state==='suspended')AUD.ctx.resume();const e=eng(true);if(!S.ign&&(e.thr>0||e.srbF>0)){S.ign=true;if(!S.thr)S.thr=1;$('#thr').value=S.thr*100;sync();ignBurst();toast('Ignition: main engine running');return}{const si=sideActive();if(si>=0&&S.ign){sideSep(si);return}}if(lastDec()>0){decouple();S.ign=true;return}chute()}
export const sideActive=()=>{const d=Math.max(0,lastDec());for(let i=GS.stack.length-1;i>=d;i--){const P=PARTS[GS.stack[i].id];if(P.k==='side'&&P.side&&P.side.length)return i}return -1};
export const sideY=i=>{let y=S.H/2;for(let j=0;j<i;j++)y-=PARTS[GS.stack[j].id].h;return y};
export function sideSep(i){const q=GS.stack[i],P=PARTS[q.id];if(!P.side||!P.side.length)return;const cx=Math.cos(S.ang),cy=Math.sin(S.ang),yc=sideY(i)-P.sH/2,off=SIDEOFF(P),fr=P.f?q.f/P.f:0;
 for(const sd of[-1,1]){const st=toSt(P.side);st.forEach(p=>p.f*=fr);GS.debris.push({st,body:S.body,rx:S.rx+cx*yc+cy*sd*off,ry:S.ry+cy*yc-cx*sd*off,vx:S.vx+cy*sd*2.4-cx*.6,vy:S.vy-cx*sd*2.4-cy*.6,ang:S.ang,av:S.av-sd*.35,H:P.sH,age:0})}
 GS.stack[i]={id:'sidesep',f:0};S.ign=true;toast('Side boosters separated');if(IVA)IVA.jolt=.6;crewSay(["o:Boosters away. Clean separation.","q:Side boosters gone. Lighter already.","o:Booster sep confirmed."])}
export function sideFlames(dt){const e=eng();if(!e.side.length)return;const cx=Math.cos(S.ang),cy=Math.sin(S.ang);for(const i of e.side){const q=GS.stack[i],P=PARTS[q.id];if(q.f<=0||(!P.solid&&!S.thr))continue;const yb=sideY(i)-P.sH-.15,off=SIDEOFF(P);for(const sd of[-1,1])spawnFlame(Math.min(70,Math.ceil(500*dt/.28)),false,[S.rx+cx*yb+cy*sd*off,S.ry+cy*yb-cx*sd*off,(P.sW||1.5)*.4])}}
export function chute(){if(!S||S.dead)return;if(!GS.stack.some(q=>q.id==='chute'))return toast('No parachute on board');if(S.chute!=='packed')return;const B=S.body,alt=Math.hypot(S.rx,S.ry)-B.R;
 if(!B.atm||alt>B.atm.top)return toast('No air here: a parachute needs atmosphere');if(Math.hypot(S.vx+B.spin*S.ry,S.vy-B.spin*S.rx)>350)return toast('Too fast for the chute: slow below 350 m/s');S.chute='open';S.ck=0;toast('Parachute deployed');crewSay(["q:Chute's out. Hold on, big tug coming.","o:Canopy's open. Good chute."])}
export function decouple(at){const i=at??lastDec();if(i<1)return;const wasDec=GS.rcam>0&&(camList()[GS.rcam]||{}).dec;const up=GS.stack.slice(0,i),lo=GS.stack.slice(i),Hu=hgt(up),Hl=hgt(lo),Ho=Hu+Hl,cx=Math.cos(S.ang),cy=Math.sin(S.ang);
 GS.debris.push({st:fairUp(lo),body:S.body,rx:S.rx-cx*(Ho-Hl)/2,ry:S.ry-cy*(Ho-Hl)/2,vx:S.vx-cx*1.5,vy:S.vy-cy*1.5,ang:S.ang,av:S.av+(Math.random()-.5)*.3,H:Hl,age:0});
 S.rx+=cx*(Ho-Hu)/2;S.ry+=cy*(Ho-Hu)/2;S.vx+=cx*.6;S.vy+=cy*.6;GS.stack=up;S.H=Hu;toast('Stage separated');if(IVA)IVA.jolt=1;crewSay(["o:Separation confirmed. Clean.","q:Felt that. Good sep.","o:Stage is away."]);if(wasDec){GS.rcam=camList().length-1;toast('Camera: watching the stage fall away')}}
export function boom(b,x,y,vx,vy,n){const air=b.atm&&Math.hypot(x,y)-b.R<b.atm.top;for(let i=0;i<n;i++){const a=Math.random()*7,s=4+Math.random()*30;GS.fx.push({b,x,y,z:(Math.random()-.5)*6,vz:(Math.random()-.5)*s,vx:vx+Math.cos(a)*s,vy:vy+Math.sin(a)*s,life:0,max:.6+Math.random()*1.4,sz:2+Math.random()*4,gr:6,a:1,c:Math.random()<.5?[255,200,120]:[255,120,50],add:1,ro:Math.random()*7});if(air&&i%2==0){const g=40+Math.random()*50;GS.fx.push({b,x,y,z:(Math.random()-.5)*8,vz:(Math.random()-.5)*8,vx:vx+Math.cos(a)*s*.4,vy:vy+Math.sin(a)*s*.4,life:0,max:10+Math.random()*8,sz:4,gr:8,a:.8,c:[g,g*.95,g*.9],air:1,dr:.8,ro:Math.random()*7})}}}
export function crash(sp,msg){if(cheat('brk'))return;if(!/Tau Ceti|Urial/.test(msg||'')&&fireLES(!msg))return;if(GS.stack.some(q=>q.id==='pod')){CM.crashes++;CM.last='crash';saveCM()}S.dead=true;boom(S.body,S.rx,S.ry,0,0,90);GS.overT=1.6;GS.warp=0;$('#overMsg').textContent=msg||(sp?`Hit ${S.body.name} at ${Math.round(sp)} m/s. Touch down below ${legsOut()?20:12} m/s, upright${GS.stack.some(q=>q.id==='legs')&&!S.legs?' (Landing legs were stowed: press G.)':''}.`:'The rocket was destroyed.')}
export const legsOut=()=>S.legs&&GS.stack.some(q=>q.id==='legs');
export function toggleLegs(){if(!S||S.dead)return;if(!GS.stack.some(q=>q.id==='legs'))return toast('No landing legs on board');if(GS.stack.every((q,i)=>q.id!=='legs'||covered(i)))return toast('The landing legs are inside the fairing. Jettison it first (Y)');S.legs=!S.legs;toast(S.legs?'Landing legs deployed':'Landing legs stowed')}
export function toggleSolar(){if(!S||S.dead)return;if(!GS.stack.some(q=>q.id==='solar'))return toast('No solar panels on board');if(S.solBrk)return toast('The solar panels were torn off');if(GS.stack.every((q,i)=>q.id!=='solar'||covered(i)))return toast('The solar panels are inside the fairing. Jettison it first (Y)');S.sol=!S.sol;toast(S.sol?'Solar panels extending':'Solar panels retracting')}
export function openFair(i){const q=GS.stack[i],cx=Math.cos(S.ang),cy=Math.sin(S.ang);let top=0;for(let j=0;j<q.c0;j++)top+=PARTS[GS.stack[j].id].h;let h=0;for(let j=q.c0;j<i;j++)h+=PARTS[GS.stack[j].id].h;const mid=S.H/2-top-h/2,r=shellR(GS.stack,q),nose=q.c0===0;q.open=1;q.sm=0;
 for(const sd of[-1,1]){const px=-cy*sd,py=cx*sd;GS.debris.push({st:[{id:'nose',f:0}],shell:{h,r,sd,nose},body:S.body,rx:S.rx+cx*mid,ry:S.ry+cy*mid,vx:S.vx+px*4+cx*.5,vy:S.vy+py*4+cy*.5,ang:S.ang,av:S.av+sd*.6,H:h,age:0})}toast('Fairing jettisoned')}
export function jettison(){if(!S||S.dead)return;const fi=GS.stack.findIndex(q=>q.id==='fbase'&&!q.open&&q.sm>0);if(fi>=0)return openFair(fi);if(GS.stack[0].id==='les'&&GS.stack.length>1&&!S.les)return dropLES();if(GS.stack[0].id!=='fair'||GS.stack.length<2)return toast('No fairing to jettison');const P=PARTS.fair,cx=Math.cos(S.ang),cy=Math.sin(S.ang),Ho=S.H;
 GS.debris.push({st:[GS.stack[0]],body:S.body,rx:S.rx+cx*(Ho-P.h)/2,ry:S.ry+cy*(Ho-P.h)/2,vx:S.vx+cx*2-cy*2.5,vy:S.vy+cy*2+cx*2.5,ang:S.ang,av:S.av+.8,H:P.h,age:0});
 GS.stack.shift();fairUp(GS.stack);S.H=hgt(GS.stack);S.rx-=cx*P.h/2;S.ry-=cy*P.h/2;toast('Fairing jettisoned')}
const SV={landed:5,'low air':8,'high air':10,'low space':12,'high space':15};
export function situ(){const B=S.body,alt=Math.hypot(S.rx,S.ry)-B.R;if(S.landed)return'landed';if(B.atm&&alt<B.atm.top)return alt<10000?'low air':'high air';return alt<(B.star?B.R*20:B.R*.5)?'low space':'high space'}
export function bank(v,key){GS.SCI+=v;GS.SCID[key]=1;saveCareer()}
export function science(){if(!S||S.dead)return;if(!GS.stack.some(q=>q.id==='pod'||q.id==='probe'))return toast('Science needs a crew pod or probe core');
 const key=S.body.name+', '+situ();if(GS.SCID[key]||S.data[key])return toast('Already studied: '+key);
 const v=SV[situ()]*(S.body.sci||1)*(1+GS.stack.filter(q=>q.id==='sensor').length);
 if(GS.stack.some(q=>q.id==='antenna')){bank(Math.round(v/2),key);toast(`Transmitted ${key}: +${Math.round(v/2)} science`,1)}else{S.data[key]=v;toast(`Recorded ${key}: ${v} science. Land on Terra to bank it.`,1)}}
export function recover(){const keys=Object.keys(S.data);if(keys.length){let tot=0;for(const k of keys){if(!GS.SCID[k]){bank(S.data[k],k);tot+=S.data[k]}}S.data={};if(tot)toast(`Recovered: +${tot} science`,1);return tot}return 0}
export function onLand(sp){const B=S.body;if(S.air<4)return;S.air=0;if(B===T)recover();const crew=GS.stack.some(q=>q.id==='pod'||q.id==='probe');
 toast(`Touchdown on ${B.name} at ${sp.toFixed(1)} m/s`,1);if(IVA)IVA.jolt=Math.min(1,sp/8);if(GS.stack.some(q=>q.id==='pod')){CM.lands[B.name]=(CM.lands[B.name]||0)+1;if(sp>8)CM.hard++;else if(sp<3)CM.smooth++;CM.last=B===M?'Selene':sp>8?'hard':sp<3?'smooth':'land';saveCM()}const scared=needs().quinn.s>.55||needs().okafor.s>.55;crewSay(scared?["q:...Okay. We're alive. We're alive.|o:Hands are shaking. Give me a minute.","o:I'm not going to lie, I thought that was it.|q:Me too. Me too."]:B===M?["q:We're down. Selene.|o:...Wow.","o:Contact. We're on Selene.|q:Look outside. Just look."]:sp>8?["o:Ow. That was firm. Everyone okay?|q:Teeth still in."]:sp<3?["q:Contact. Gentle as you like.","o:Touchdown. Barely felt it."]:["q:We're down.|o:Good landing.","o:Contact. Engines safe."]);if(B===M&&crew)chk('sland',1);if(B===ZIN&&crew)chk('zland',1);if(B===ADR&&crew)chk('aland',1);if(B===T&&S.visited&&GS.stack.some(q=>q.id==='pod'))chk('home',1)}
