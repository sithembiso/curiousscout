// Launch escape system
import { GS } from '../state.js';
import { PARTS, fairUp } from '../parts/parts.js';
import { hgt } from '../parts/career.js';
import { S, WARPS, boom, chute, mode, toast } from './ship.js';
import { IVA, toggleIVA } from '../crew/cabin.js';
import { eva, evaEnd } from '../surface/eva.js';
import { rovA, rovExit } from '../surface/rover.js';
import { CM, crewSay, saveCM } from '../crew/people.js';
import { sync } from '../ui/hud.js';

export function lesIdx(){if(!S||!GS.stack)return null;const li=GS.stack.findIndex(q=>q.id==='les'),pi=GS.stack.findIndex(q=>q.id==='pod');return li>=0&&pi>li?[li,pi]:null}
export function abortLES(){if(!S||S.dead||mode!=='flight'||S.les)return;if(!lesIdx())return toast(GS.stack.some(q=>q.id==='les')?'The escape tower must sit above the crew pod':'No launch escape tower on board');fireLES(false)}
export function fireLES(imp){if(!S||S.dead||S.les)return false;const ix=lesIdx();if(!ix)return false;let cut=ix[1]+1;if(GS.stack[cut]&&GS.stack[cut].id==='shield')cut++;
 if(eva)evaEnd(2);if(rovA)rovExit(2);if(GS.iva)toggleIVA();GS.rcam=0;
 const B=S.body,sp=B.spin||0,cx=Math.cos(S.ang),cy=Math.sin(S.ang),up=GS.stack.slice(0,cut),lo=GS.stack.slice(cut),Hu=hgt(up),Hl=hgt(lo),Ho=S.H,r=Math.hypot(S.rx,S.ry),ux=S.rx/r,uy=S.ry/r;
 if(lo.length){const bx=S.rx-cx*(Ho-Hl)/2,by=S.ry-cy*(Ho-Hl)/2;boom(B,bx,by,S.vx,S.vy,130);for(let k=0;k<Math.min(3,lo.length);k++){const q=lo[Math.floor(Math.random()*lo.length)],id=q.id.split('|')[0],a=Math.random()*7,s=6+Math.random()*14;GS.debris.push({st:[{id,f:0}],body:B,rx:bx,ry:by,vx:S.vx+Math.cos(a)*s+ux*6,vy:S.vy+Math.sin(a)*s+uy*6,ang:S.ang+Math.random()*3,av:(Math.random()-.5)*3,H:PARTS[id].h,age:0})}}
 S.rx+=cx*(Ho-Hu)/2;S.ry+=cy*(Ho-Hu)/2;GS.stack=up;fairUp(GS.stack);S.H=Hu;
 let dx=ux,dy=uy;if(cx*ux+cy*uy>.3){dx+=cx*.7;dy+=cy*.7;const l=Math.hypot(dx,dy);dx/=l;dy/=l}
 if(imp){const h0=B.R+Hu/2+1.5;S.rx=ux*h0;S.ry=uy*h0;const svx=-sp*S.ry,svy=sp*S.rx,qx=S.vx-svx,qy=S.vy-svy,vr=qx*ux+qy*uy;S.vx=svx+(qx-vr*ux)*.3+ux*20;S.vy=svy+(qy-vr*uy)*.3+uy*20;dx=ux;dy=uy}
 else{S.vx+=dx*10;S.vy+=dy*10}
 S.les={t:0,burn:2.8,acc:34,dx,dy,ph:'burn'};S.ang=Math.atan2(dy,dx);S.av=0;S.thr=0;S.th=false;S.ign=true;S.landed=false;S.heat=Math.min(S.heat,.45);S.node=null;S.warpTo=null;if(S.ap)S.ap=null;GS.warp=0;S.sasM='hold';
 sync();GS.camD=Math.max(14,Hu*5);GS.pred=null;CM.aborts=(CM.aborts||0)+1;saveCM();if(IVA)IVA.jolt=1;
 toast('ABORT! Launch escape system fired');crewSay(["q:ABORT! ABORT!|o:Tower's lit! Hang on!","o:She's breaking up! Abort!|q:Tower fired! Pulling us clear!","q:Abort, abort, abort!|o:Escape motor's burning. Hold on to something."]);
 return true}
export function dropLES(quiet){const P=PARTS.les,cx=Math.cos(S.ang),cy=Math.sin(S.ang),Ho=S.H,q=GS.stack.shift();fairUp(GS.stack);GS.debris.push({st:[q],body:S.body,rx:S.rx+cx*(Ho-P.h)/2,ry:S.ry+cy*(Ho-P.h)/2,vx:S.vx+cx*6-cy*3,vy:S.vy+cy*6+cx*3,ang:S.ang,av:S.av+.6,H:P.h,age:0});S.H=hgt(GS.stack);S.rx-=cx*P.h/2;S.ry-=cy*P.h/2;if(!quiet)toast('Escape tower jettisoned')}
function lesFlame(h){const cx=Math.cos(S.ang),cy=Math.sin(S.ang),o=S.H/2-1.36,bx=S.rx+cx*o,by=S.ry+cy*o,B=S.body,n=Math.ceil(36*Math.min(1,h*60));
 for(let i=0;i<n;i++){const k=i%4,px=k===0?-1:k===1?1:0,pz=k===2?1:k===3?-1:0,s=60+Math.random()*50,dx=-cx*.78-cy*px*.62,dy=-cy*.78+cx*px*.62,dz=pz*.62,j=(Math.random()-.5)*8,u=Math.random();
  GS.fx.push({b:B,x:bx-cy*px*.18,y:by+cx*px*.18,z:pz*.18,vx:S.vx+dx*s+j,vy:S.vy+dy*s+j,vz:dz*s+j,life:0,max:.3+Math.random()*.25,sz:.55,gr:2.6,a:.75,c:u<.4?[255,245,215]:[255,160,60],add:1,fl:1,ro:Math.random()*7});
  if(Math.random()<.3)GS.fx.push({b:B,x:bx,y:by,z:0,vx:S.vx+dx*s*.35,vy:S.vy+dy*s*.35,vz:dz*s*.35,life:0,max:3+Math.random()*2,sz:.8,gr:4,a:.5,c:[225,225,222],air:B.atm?1:0,dr:1.2,ro:Math.random()*7})}}
export function lesTick(h){const L=S.les;if(!L||S.dead)return;L.t+=h;const B=S.body,r=Math.hypot(S.rx,S.ry),alt=r-B.R,sp=B.spin||0,qx=S.vx+sp*S.ry,qy=S.vy-sp*S.rx,vr=(qx*S.rx+qy*S.ry)/r,v=Math.hypot(qx,qy);
 if(L.ph==='burn'){if(WARPS[GS.warp]<=4)lesFlame(h);if(L.burn<=0){L.ph='coast';L.tc=L.t}}
 else if(L.ph==='coast'){if(L.t-L.tc>1.2){if(GS.stack[0]&&GS.stack[0].id==='les'&&GS.stack.length>1)dropLES();L.ph='chute';crewSay(["o:Tower's gone. We're clear.|q:Everyone okay?|o:Ears ringing. I'm okay.","q:Escape tower jettisoned.|o:My stomach is still back on the pad."])}}
 else{if(S.landed){S.les=null;return}if(!GS.stack.some(q=>q.id==='chute')){S.les=null;crewSay(["o:No parachute on this capsule!|q:Then brace. Brace!"]);return}
  if(S.chute!=='packed'||!B.atm){S.les=null;return}if(alt<B.atm.top&&vr<0&&v<300){chute();S.les=null;setTimeout(()=>crewSay(["q:Chute's open. We're okay. We're actually okay.|o:Remind me to buy whoever built that tower a drink.","o:Good chute! Good chute!|q:...That was way too close."]),2200)}}}
