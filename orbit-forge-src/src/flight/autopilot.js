// Autopilot: launch to orbit, transfers and landings
import { GS } from '../state.js';
import { $, PI, clamp } from '../util.js';
import { T, kep, rpos } from '../world/bodies.js';
import { PARTS } from '../parts/parts.js';
import { analyze } from '../parts/analyze.js';
import { S, elems, eng, jettison, lastDec, mass, stage, toast } from './ship.js';
import { burnTime, orbitNow, predict, wrap2 } from './orbit.js';
import { fd } from '../gfx/draw.js';
import { fdur, sync } from '../ui/hud.js';

const parkAlt=B=>B.atm?B.atm.top*1.25+15000:Math.max(10000,B.R*.08);
const wantPe=G=>G.R+(G.atm?G.atm.top*1.3+15000:Math.max(15000,G.R*.15));
export function apOff(m){if(!S)return;S.ap=null;S.thr=0;S.warpTo=null;if(S.node&&S.node.lock)S.node=null;sync();if(m)toast(m)}
export function apOn(G){if(!S||S.dead)return;if(G===S.body&&!S.landed)return toast('Already at '+G.name);S.ap={G,ph:S.landed?'launch':'plan',lastB:S.body,cc:0};GS.TGT=G||GS.TGT;if(G)$('#tgt').value=G.name;
 const need=apNeed(G),have=analyze(GS.stack).reduce((a,x)=>a+x.dv,0);toast(`Autopilot engaged${G?': flying to '+G.name:': flying to orbit'}`);if(have<need*.95)toast(`Warning: about ${Math.round(need).toLocaleString()} m/s needed, this rocket has ${Math.round(have).toLocaleString()} m/s`)}
export function apNeed(G,B=S?S.body:T){const asc=Math.sqrt(B.mu/(B.R+parkAlt(B)))+(B.atm?450:120);if(!G||G===B)return asc;const P=G.par,r1=B.par===P?B.a:B.R+parkAlt(B),vi=Math.abs(Math.sqrt(P.mu/r1)*(Math.sqrt(2*G.a/(r1+G.a))-1)),rp=B.R+parkAlt(B);
 const ej=B.par===P?Math.sqrt(vi*vi+2*B.mu/rp)-Math.sqrt(B.mu/rp):vi,va=Math.abs(Math.sqrt(P.mu/G.a)*(1-Math.sqrt(2*r1/(r1+G.a)))),gp=wantPe(G),cap=Math.sqrt(va*va+2*G.mu/gp)-Math.sqrt(G.mu*(2/gp-2/(gp+Math.min(G.soi*.3,gp*3))));return asc+ej+Math.max(0,cap)+60}
function xfer(G){const B=S.body,P=G.par;let O=null,r1,a1;if(B.par===P){O=B;r1=B.a;const q=rpos(B,GS.t);a1=Math.atan2(q[1],q[0])}else if(B===P){const el=elems(S.rx,S.ry,S.vx,S.vy,B.mu);r1=el.e<1?el.p/(1-el.e*el.e):Math.hypot(S.rx,S.ry);a1=Math.atan2(S.ry,S.rx)}else return null;
 const mu=P.mu,r2=G.a,th=PI*Math.sqrt(((r1+r2)/2)**3/mu),q2=rpos(G,GS.t),sg=Math.sign(G.n)||-1,a2=Math.atan2(q2[1],q2[0]),req=PI-Math.abs(G.n)*th,cur=Math.atan2(Math.sin((a2-a1)*sg),Math.cos((a2-a1)*sg)),n1=O?Math.abs(O.n):Math.sqrt(mu/r1**3),dw=Math.abs(G.n)-n1,syn=2*PI/Math.max(1e-12,Math.abs(dw));
 let wait=dw>0?wrap2(req-cur)/dw:wrap2(cur-req)/-dw;if(wait>syn*.98)wait=0;const vi=Math.abs(Math.sqrt(mu/r1)*(Math.sqrt(2*r2/(r1+r2))-1));let dv=vi;if(O){const rp=Math.hypot(S.rx,S.ry);dv=Math.sqrt(vi*vi+2*O.mu/rp)-Math.sqrt(O.mu/rp)}return{wait,dv,syn,th,O}}
function tTurn(want){const B=S.body,rvAt=d=>{const n=kep(S.rx,S.ry,S.vx,S.vy,B.mu,d);return n[0]*n[2]+n[1]*n[3]},s0=S.rx*S.vx+S.ry*S.vy;if(want>0?s0>=0:s0<=0)return 0;let lo=0,hi=20;while((want>0?rvAt(hi)<0:rvAt(hi)>0)&&hi<4e9){lo=hi;hi*=2}if(hi>=4e9)return Infinity;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(want>0?rvAt(m)<0:rvAt(m)>0)lo=m;else hi=m}return hi}
export const thrNow=()=>{const e=eng();return e.thr+e.srb.reduce((a,i)=>a+(GS.stack[i].f>0?PARTS[GS.stack[i].id].thr:0),0)};
function lockBurn(dvx,dvy,tn=GS.t){S.node={t:tn,pro:0,rad:0,lock:true,rem:[dvx,dvy],dv0:[dvx,dvy]}}
function burnCtl(){const N=S.node;if(!N||!N.rem){S.thr=0;return}S.sasM='node';const rm=Math.hypot(N.rem[0],N.rem[1]),tg=Math.atan2(N.rem[1],N.rem[0]),err=Math.abs(Math.atan2(Math.sin(tg-S.ang),Math.cos(tg-S.ang))),F=thrNow(),acc=F/mass(),bt=burnTime(rm);
 if(!N.lock||N.t-GS.t>bt/2){S.thr=0;if(!N.lock&&N.t-bt/2-GS.t>45&&!S.warpTo)S.warpTo=N.t-bt/2-30;return}S.warpTo=null;GS.warp=0;S.thr=err<.12?clamp(rm/(Math.max(acc,1e-3)*1.5),.03,1):0}
function apStage(){const A=S.ap,e=eng();if(!S.ign||S.thr<=0)return false;if(A.stT&&GS.t-A.stT<1.2)return false;
 if(!S.th&&e.fuel<=0&&e.srbF<=0){if(lastDec()>0){stage();A.stT=GS.t;return true}apOff('Autopilot: out of fuel. '+(S.body.atm?'Use the parachute if you are coming down.':''));return true}
 if(e.srb.length&&e.srbF<=0&&e.thr===0&&lastDec()>0){stage();A.stT=GS.t;return true}return false}
function score(P,G,want){if(!P)return 1e15;if(P.enc){if(P.enc.body!==G)return 1e14;const e2=elems(P.enc.rx,P.enc.ry,P.enc.vx,P.enc.vy,G.mu);return Math.abs(e2.rp-want)}return 1e12+P.min}
function gold(f,a,b,n=12){const g=.618034;let c=b-g*(b-a),d=a+g*(b-a),fc=f(c),fd=f(d);for(let i=0;i<n;i++){if(fc<fd){b=d;d=c;fd=fc;c=b-g*(b-a);fc=f(c)}else{a=c;c=d;fc=fd;d=a+g*(b-a);fd=f(d)}}return fc<fd?[c,fc]:[d,fd]}
function burnState(tn,pro,rad){const B=S.body,st=kep(S.rx,S.ry,S.vx,S.vy,B.mu,tn-GS.t),v=Math.hypot(st[2],st[3]),fx=st[2]/v,fy=st[3]/v;let px=-fy,py=fx;if(px*st[0]+py*st[1]<0){px=-px;py=-py}return[st[0],st[1],st[2]+pro*fx+rad*px,st[3]+pro*fy+rad*py,pro*fx+rad*px,pro*fy+rad*py]}
function planEject(G){const B=S.body,o=orbitNow(),X=xfer(G),want=wantPe(G);if(!o||!X)return null;const sc=(tn,dv)=>{const b=burnState(tn,dv,0);return score(predict(b[0],b[1],b[2],b[3],tn,G),G,want)};
 const t0=GS.t+90,N=40;let bt=t0,bs=Infinity;for(let i=0;i<N;i++){const tn=t0+o.per*i/N,v=sc(tn,X.dv);if(v<bs){bs=v;bt=tn}}
 let[dv]=gold(d=>sc(bt,d),X.dv*.8,X.dv*1.3);[bt]=gold(q=>sc(q,dv),Math.max(t0-o.per/N,GS.t+60),bt+o.per/N);let r;[dv,r]=gold(d=>sc(bt,d),dv*.95,dv*1.05,10);return{tn:bt,dv,s:r}}
function planFix(G){const tn=GS.t+60,want=wantPe(G),sc=(p,q)=>{const b=burnState(tn,p,q);return score(predict(b[0],b[1],b[2],b[3],tn,G),G,want)},L=Math.min(400,Math.max(40,Math.hypot(S.vx,S.vy)*.08));
 let[p]=gold(x=>sc(x,0),-L,L),[q]=gold(y=>sc(p,y),-L,L),r;[p]=gold(x=>sc(x,q),p-L/3,p+L/3);[q,r]=gold(y=>sc(p,y),q-L/3,q+L/3);const b=burnState(tn,p,q);return{tn,dvx:b[4],dvy:b[5],s:r,mag:Math.hypot(p,q)}}
export function apTick(){const A=S.ap;if(!A)return;const B=S.body,G=A.G,r=Math.hypot(S.rx,S.ry),alt=r-B.R,el=elems(S.rx,S.ry,S.vx,S.vy,B.mu),hp=parkAlt(B),air=B.atm?B.atm.top:0,mu=B.mu;
 if(A.lastB!==B){A.lastB=B;GS.warp=0;S.warpTo=null;if(A.ph==='cruise'||A.ph==='corr')A.ph=B===G?'arrive':'cruise';A.ct=GS.t}
 const say=m=>{A.msg=m};apStage();if(!S.ap)return;if(B.atm&&alt>air&&GS.stack.some(q=>q.id==='fbase'&&!q.open&&q.sm>0))jettison();
 switch(A.ph){
 case'launch':{if(B.gas||B.star)return apOff('Autopilot cannot launch from here');if(!S.ign){S.thr=1;sync();stage();}S.sasM='pitch';const f=clamp((alt-600)/(B.atm?air*1.5:hp*.7),0,1);S.pitchT=90-87*Math.pow(f,.6);S.thr=1;
  if(el.e<1&&el.ra-B.R>=hp||el.e>=1){S.thr=0;A.ph='coast'}say(`Ascent: tilting east, apoapsis ${fd(Math.max(0,el.ra-B.R))} of ${fd(hp)}`);break}
 case'coast':{S.sasM='pro';if(alt<air&&el.ra-B.R<hp*.97){S.thr=.6;say('Topping up apoapsis');break}S.thr=0;if(el.rp-B.R>air+2000){A.ph='plan';break}
  const ta=tTurn(-1),ra=Math.hypot(...kep(S.rx,S.ry,S.vx,S.vy,mu,ta).slice(0,2)),vc=Math.sqrt(mu/ra),bt=burnTime(Math.max(0,vc-Math.sqrt(mu*(2/ra-1/(el.p/(1-el.e*el.e))))));
  if(ta<=bt/2+1){const sg=Math.sign(el.h)||-1,ux=S.rx/r,uy=S.ry/r,tx=-sg*uy,ty=sg*ux,vc2=Math.sqrt(mu/r);lockBurn(tx*vc2-S.vx,ty*vc2-S.vy);A.ph='circ'}else if(alt>air&&ta-bt/2>40&&!S.warpTo)S.warpTo=GS.t+ta-bt/2-20;say(`Coasting to apoapsis: circularise in ${fdur(ta-bt/2)}`);break}
 case'circ':burnCtl();if(!S.node||(el.rp-B.R>hp*.93&&el.e<.05)){S.node=null;S.thr=0;A.ph='plan';toast(`In orbit around ${B.name}`,1)}say(`Circularising orbit`);break;
 case'plan':{S.thr=0;if(!G){apOff();toast(`Autopilot: in orbit around ${B.name}. Done.`,1);break}if(B===G){A.ph='arrive';break}
  if(B.par!==G.par&&B!==G.par)return apOff(B.par&&B.par.par===G.par?`Autopilot: leave ${B.name} first, then try again from ${B.par.name} orbit`:'Autopilot cannot plan this trip from here');
  const o=orbitNow();if(!o)return apOff('Autopilot needs a closed orbit to plan from');const X=xfer(G);
  if(!A.until){A.until=X.wait>o.per*1.3?GS.t+X.wait-o.per*.6:GS.t;}if(GS.t<A.until-1){if(!S.warpTo)S.warpTo=A.until;S.sasM='pro';say(`Waiting for the ${G.name} transfer window: ${fdur(A.until-GS.t)}`);break}
  const pl=planEject(G);A.until=0;if(!pl)return apOff('Autopilot could not find a transfer');S.node={t:pl.tn,pro:pl.dv,rad:0,lock:false};GS.predAge=99;A.ph='eject';toast(pl.s<1e12?`Transfer found: ${Math.round(pl.dv)} m/s burn for a ${G.name} encounter`:`Best transfer: ${Math.round(pl.dv)} m/s, a correction will follow`,1);break}
 case'eject':burnCtl();if(!S.node){A.ph='cruise';A.ct=GS.t;S.thr=0}else say(`Transfer burn in ${fdur(Math.max(0,S.node.t-GS.t-burnTime(Math.hypot(...(S.node.rem||[0,0])))/2))}`);break;
 case'corr':burnCtl();if(!S.node){A.ph='cruise';A.ct=GS.t;S.thr=0}else say('Course correction');break;
 case'cruise':{S.thr=0;S.sasM='pro';if(B===G){A.ph='arrive';break}const E=GS.pred&&GS.pred.enc;
  if(E&&E.body===G){const e2=elems(E.rx,E.ry,E.vx,E.vy,G.mu),want=wantPe(G);if(Math.abs(e2.rp-want)<want*.6||A.cc>=3){if(!S.warpTo)S.warpTo=E.tt+1;say(`Coasting to ${G.name}: arrival in ${fdur(E.tt-GS.t)}`);break}}
  if(B===G.par&&A.cc<3&&GS.t-A.ct>30&&GS.predAge<12){const f=planFix(G);A.cc++;if(f.mag>1&&f.s<score(GS.pred,G,wantPe(G))){lockBurn(f.dvx,f.dvy,f.tn);A.ph='corr';toast(`Course correction: ${Math.round(f.mag)} m/s`)}else A.ct=GS.t;break}
  if(B!==G.par){if(!S.warpTo)S.warpTo=GS.t+5e8;say(`Leaving ${B.name}'s sphere of influence`);break}
  if(!S.warpTo)S.warpTo=GS.t+Math.max(3600,(xfer(G)||{th:1e6}).th*.25);say(`Cruising toward ${G.name}`);break}
 case'arrive':{S.thr=0;const want=wantPe(G);
  if(!A.fixed&&(el.rp<G.R+air*1.1+3000||el.rp>want*2.5)&&r>G.R*4){A.fixed=true;const f=(()=>{const tn=GS.t+40,sgn=el.rp<want?1:-1,ux=S.rx/r,uy=S.ry/r,v=Math.hypot(S.vx,S.vy);let px=-S.vy/v,py=S.vx/v;if(px*ux+py*uy<0){px=-px;py=-py}px*=sgn;py*=sgn;let lo=0,hi=Math.min(1500,v);
    for(let i=0;i<40;i++){const m=(lo+hi)/2,e3=elems(S.rx,S.ry,S.vx+px*m,S.vy+py*m,mu),rs=e3.rp*Math.sign(e3.h*el.h);if(sgn>0?rs<want:rs>want)lo=m;else hi=m}return[px*hi,py*hi,tn]})();lockBurn(f[0],f[1],f[2]);A.ph='fix';break}
  const tp=tTurn(1),st=kep(S.rx,S.ry,S.vx,S.vy,mu,tp),rp=Math.hypot(st[0],st[1]),vp=Math.hypot(st[2],st[3]),ra=Math.min(G.soi*.3,rp*3),vt=Math.sqrt(mu*(2/rp-2/(rp+ra))),bt=burnTime(Math.max(0,vp-vt));
  if(vp<=vt*1.01&&el.e<1){apOff();toast(`Autopilot: in orbit around ${G.name}. You have arrived.`,1);break}
  if(tp<=bt/2+1){const v=Math.hypot(S.vx,S.vy),vt2=Math.sqrt(mu*(2/r-2/(r+ra)));lockBurn(-S.vx/v*(v-vt2),-S.vy/v*(v-vt2));A.ph='cap'}else if(tp-bt/2>50&&!S.warpTo)S.warpTo=GS.t+tp-bt/2-30;S.sasM='retro';say(`Approaching ${G.name}: orbit insertion in ${fdur(tp-bt/2)}`);break}
 case'fix':burnCtl();if(!S.node){A.ph='arrive';S.thr=0}else say(`Adjusting periapsis at ${G.name}`);break;
 case'cap':burnCtl();if(!S.node){S.thr=0;apOff();toast(el.e<1?`Autopilot: captured into orbit around ${G.name}. You have arrived.`:`Autopilot: could not finish the capture at ${G.name}`,1)}else say(`Orbit insertion burn at ${G.name}`);break}
 sync()}
