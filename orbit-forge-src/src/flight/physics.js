// The physics step, falling stages and wrecks, time warp on rails
import { GS } from '../state.js';
import { $, G0, PI, clamp } from '../util.js';
import { ADR, M, T, URI, ZIN, kep, rpos } from '../world/bodies.js';
import { PARTS } from '../parts/parts.js';
import { cheat } from '../parts/career.js';
import { CDL, S, WARPS, boom, chk, crash, ctrl, ecCap, elems, eng, inertia, legsOut, onLand, shipAbs, sideFlames, soiCheck, spawnFlame, toast, topShell } from './ship.js';
import { apOff, apTick } from './autopilot.js';
import { burnTime, nodeInfo, predict } from './orbit.js';
import { dropLES, lesTick } from './les.js';
import { crewSay } from '../crew/people.js';
import { crewWatch } from '../crew/conversations.js';
import { sunAt } from '../gfx/draw.js';
import { sync } from '../ui/hud.js';
import { pb, pc, pe } from '../perf.js';

function step(h){
 if(cheat('fuel'))for(const q of GS.stack){const F=PARTS[q.id].f;if(F&&q.f<F)q.f=F}
 soiCheck();
 const B=S.body,r=Math.hypot(S.rx,S.ry),ux=S.rx/r,uy=S.ry/r,alt=r-B.R,In=inertia(),m=In.m,cx=Math.cos(S.ang),cy=Math.sin(S.ang),sp0=B.spin||0,svx=-sp0*S.ry,svy=sp0*S.rx;
 let fx=0,fy=0,tqA=0,gim=0;S.th=false;const e=eng(),ecM=ecCap();
 S.legT=clamp(S.legT+(S.legs?1:-1)*h/1.6,0,1);S.solT=clamp(S.solT+(S.sol&&!S.solBrk?1:-1)*h/3,0,1);
 if(S.solT>0&&!S.solBrk){if((S.sunAge+=h)>.5){S.sunAge=0;const a=shipAbs(),l=sunAt(a[0],a[1],0);S.sunK=(l[0]+l[1]+l[2])/3*solFlux(a)}S.ec+=GS.stack.reduce((s,q)=>s+(PARTS[q.id].sol||0),0)*S.solT*S.sunK*h}
 const air=B.atm&&alt<B.atm.top,rho=air?B.atm.rho0*Math.exp(-alt/B.atm.H):0,pr=B.atm?rho/B.atm.rho0:0;
 if(S.thr>0)for(const g of e.sg){if(g.thr<=0||g.fuel<=0)continue;// constant mass flow per stage: thrust falls with back-pressure
  const iV=g.thr/g.fv,iS=g.thr/g.fs,isp=iV+(iS-iV)*pr,dm=g.thr*S.thr/(iV*G0)*h,k=Math.min(1,g.fuel/dm),F=dm/h*isp*G0*k;
  for(let i=g.a;i<=g.b;i++)if(GS.stack[i].f>0&&PARTS[GS.stack[i].id].k!=='srb'&&PARTS[GS.stack[i].id].k!=='mono'&&PARTS[GS.stack[i].id].k!=='side')GS.stack[i].f=Math.max(0,GS.stack[i].f-dm*k*GS.stack[i].f/g.fuel);fx+=F*cx;fy+=F*cy;S.th=true;gim+=F*.09*(In.H-In.com);S.ec-=g.ec*S.thr*h}
 S.srbOn=false;for(const i of e.srb){const P=PARTS[GS.stack[i].id],q=GS.stack[i];if(q.f<=0)continue;const isp=P.ispV+(P.ispS-P.ispV)*pr,dm=Math.min(q.f,P.thr/(P.ispV*G0)*h),F=dm/h*isp*G0;q.f-=dm;fx+=F*cx;fy+=F*cy;S.th=true;S.srbOn=true;gim+=F*.05*(In.H-In.com)}
 for(const i of e.side){const q=GS.stack[i],P=PARTS[q.id],k=P.solid?1:S.thr;if(q.f<=0||k<=0)continue;const isp=P.sispV+(P.sispS-P.sispV)*pr,dm=Math.min(q.f,P.sthr*k/(P.sispV*G0)*h),F=dm/h*isp*G0;q.f-=dm;fx+=F*cx;fy+=F*cy;S.th=true;if(P.solid)S.srbOn=true}
 let rcsTq=0;S.rcsFire=false;if(S.rcs){let nR=0,lev=0,y=0;const tk=[];GS.stack.forEach(q=>{const P=PARTS[q.id];if(P.k==='rcs'){nR++;lev+=Math.max(1.5,Math.abs(y+P.h/2-In.com))}if(P.k==='mono'&&q.f>0)tk.push(q);y+=P.h});
  const mp=tk.reduce((a,q)=>a+q.f,0),isp=240-140*pr,drain=dm=>{for(const q of tk)q.f=Math.max(0,q.f-dm*q.f/mp)};
  if(nR&&mp>0){rcsTq=4*lev;const[f0,l0]=S.tin;if(f0||l0){const ex=cx*f0-cy*l0,ey=cy*f0+cx*l0,mg=Math.hypot(ex,ey);fx+=2*nR*ex/mg;fy+=2*nR*ey/mg;drain(2*nR/(isp*G0)*h);S.rcsFire=true}if(S.inp)drain(2*nR/(isp*G0)*h*.5)}}
 if(S.node&&S.node.lock&&(S.th||S.rcsFire)){S.node.rem[0]-=fx/m*h;S.node.rem[1]-=fy/m*h}
 const avx=S.vx-svx,avy=S.vy-svy,v=Math.hypot(avx,avy);S.mach=v/340;S.q=.5*rho*v*v;S.flux=0;
 if(rho>0&&v>.1){const nx=avx/v,ny=avy/v,co=nx*cx+ny*cy,aoa=Math.atan2(nx*cy-ny*cx,co),sn=Math.sin(aoa),Mn=S.mach;
  const cdm=1+1.2*Math.exp(-(((Mn-1.05)/.3)**2))+(Mn>1.05?.25:0),lead=co>=0?GS.stack[0]:GS.stack[GS.stack.length-1],cdl=co>=0&&topShell()? 0.2 :CDL[lead.id]??CDL[PARTS[lead.id].k]??.9;
  const CdA=cdl*1.77*cdm*co*co+1.1*In.H*1.5*sn*sn;let Fd=S.q*CdA/1000;
  if(S.chute==='open'){S.ck=Math.min(1,S.ck+h/3);Fd+=Math.min(S.q*500*S.ck/1000,40*m)}fx-=Fd*nx;fy-=Fd*ny;
  const fins=GS.stack.filter(q=>q.id==='fins').length,stab=S.chute==='open'?6:fins*5+(GS.stack[0].id==='nose'||GS.stack[0].id==='fair'||topShell()? 0.6 :0)-1.5;
  tqA=-S.q/1000*stab*sn-S.q/1000*In.H*In.H*.02*(S.av-sp0);
  const shield=lead.id==='shield'&&co<-.85;S.flux=1.2e-10*Math.sqrt(rho)*v*v*v*(shield?.15:1)}
 if(S.solT>.3&&!S.solBrk&&S.q>4000&&!cheat('brk')){S.solBrk=true;S.sol=false;toast('The solar panels snapped off in the airflow')}
 S.heat=Math.max(0,S.heat+(S.flux>.05?S.flux-.05:-.03)*h);if(cheat('heat'))S.heat=0;if(S.heat>=1&&!cheat('brk'))return crash(0,`Burned up in ${B.name}'s atmosphere at ${Math.round(v)} m/s. Enter shallower, or lead with a heat shield.`);
 const pwr=S.ec>0||cheat('ec'),wh=pwr?ctrl():0,avail=wh+gim+rcsTq;let tq=tqA;
 if(S.inp)tq+=S.inp*avail;else if(S.sasM!=='off'){let tg=null;const surf=B.atm&&alt<B.atm.top*.7,wx=surf?avx:S.vx,wy=surf?avy:S.vy;
  if((S.sasM==='pro'||S.sasM==='retro')&&Math.hypot(wx,wy)>2)tg=Math.atan2(wy,wx)+(S.sasM==='retro'?PI:0);
  if(S.sasM==='node'&&S.node&&S.node.rem)tg=Math.atan2(S.node.rem[1],S.node.rem[0]);
  if(S.sasM==='pitch')tg=Math.atan2(S.ry,S.rx)+((S.pitchT??90)-90)*PI/180;
  if(S.sasM==='radout'||S.sasM==='radin')tg=Math.atan2(S.ry,S.rx)+(S.sasM==='radin'?PI:0);
  if(tg!=null){const er=Math.atan2(Math.sin(tg-S.ang),Math.cos(tg-S.ang)),want=clamp(er*1.5,-.8,.8);tq+=clamp((want-S.av)*In.I*6,-avail,avail)}else tq+=clamp(-S.av*In.I*6,-avail,avail)}
 if(wh){const used=Math.min(Math.abs(tq-tqA),wh);S.ec-=(used*.02+.01)*h}
 S.ec=cheat('ec')?ecM:clamp(S.ec,0,ecM);if(S.ec<=0&&!S.ecWarn&&ecM>0){S.ecWarn=true;toast('Out of power: reaction wheels and ion engines are offline. Deploy solar panels (K)')}if(S.ec>ecM*.1)S.ecWarn=false;
 S.av=clamp(S.av+tq/In.I*h,-3,3);if(S.landed&&!S.th)S.av=sp0;
 if(S.les&&S.les.burn>0){fx+=S.les.acc*m*S.les.dx;fy+=S.les.acc*m*S.les.dy;S.les.burn-=h;S.ang=Math.atan2(S.les.dy,S.les.dx);S.av=0}
 // velocity Verlet: gravity re-evaluated at the new position
 const ax=fx/m,ay=fy/m,g0=-B.mu/(r*r*r);S.g=Math.hypot(ax,ay)/G0;
 S.vx+=(g0*S.rx+ax)*h/2;S.vy+=(g0*S.ry+ay)*h/2;S.rx+=S.vx*h;S.ry+=S.vy*h;const r1=Math.hypot(S.rx,S.ry),g1=-B.mu/(r1*r1*r1);S.vx+=(g1*S.rx+ax)*h/2;S.vy+=(g1*S.ry+ay)*h/2;
 S.ang+=S.av*h;GS.t+=h;
 if(!S.landed)S.air+=h;if(B===T)S.maxAlt=Math.max(S.maxAlt,alt);
 // ground contact, measured against the moving surface
 const ncx=Math.cos(S.ang),ncy=Math.sin(S.ang);let pen=0;for(const sg of[1,-1]){const d=B.R-Math.hypot(S.rx+sg*ncx*S.H/2,S.ry+sg*ncy*S.H/2);if(d>pen)pen=d}
 if(pen<=0){S.landed=false;return}
 if(B.star)return crash(0,'Fell into Tau Ceti. Nothing survives that.');if(B.gas&&!cheat('brk'))return crash(0,'Sank into Urial. An ice giant has no solid surface: aim your periapsis above its air, or skim the top to brake.');
 const qx=S.vx+sp0*S.ry,qy=S.vy-sp0*S.rx,vr=qx*ux+qy*uy,tx=qx-vr*ux,ty=qy-vr*uy,sp=Math.hypot(qx,qy),tilt=Math.acos(clamp(ncx*ux+ncy*uy,-1,1));
 const lg=legsOut()&&S.legT>.9;if(!S.landed&&!cheat('brk')&&(sp>(lg?20:12)||(tilt>(lg?1.05:.8)&&sp>(lg?7:4))))return crash(sp);
 S.rx+=ux*pen;S.ry+=uy*pen;const nv=Math.max(0,vr),fr=Math.exp(-3*h);S.vx=-sp0*S.ry+ux*nv+tx*fr;S.vy=sp0*S.rx+uy*nv+ty*fr;
 if(!S.landed)onLand(sp);S.landed=true;if(S.chute==='open'&&!S.th){S.chute='cut'}}
function stepDeb(d,h){const B=d.body;if(d.landed){const sp=B.spin||0,a=sp*h,c=Math.cos(a),s_=Math.sin(a),x=d.rx,y=d.ry;d.rx=c*x-s_*y;d.ry=s_*x+c*y;d.vx=-sp*d.ry;d.vy=sp*d.rx;d.ang+=a;return}const r=Math.hypot(d.rx,d.ry),alt=r-B.R;let ax=-B.mu*d.rx/r**3,ay=-B.mu*d.ry/r**3;
 if(B.atm&&alt<B.atm.top){const m=d.st.reduce((s,q)=>s+PARTS[q.id].m+q.f+(q.sm||0),0),wx=d.vx+B.spin*d.ry,wy=d.vy-B.spin*d.rx,v=Math.hypot(wx,wy),fd=.5*B.atm.rho0*Math.exp(-alt/B.atm.H)*v*v*1.5/1000/m;if(v>0){ax-=fd*wx/v;ay-=fd*wy/v}}
 d.vx+=ax*h;d.vy+=ay*h;d.rx+=d.vx*h;d.ry+=d.vy*h;d.ang+=d.av*h;d.age+=h;
 if(alt<d.H/2&&Math.hypot(d.rx,d.ry)<B.R+d.H*.3)wreck(d)}
function wreck(d){const B=d.body,sp=B.spin||0,r=Math.hypot(d.rx,d.ry),ux=d.rx/r,uy=d.ry/r,vs=Math.hypot(d.vx+sp*d.ry,d.vy-sp*d.rx);boom(B,d.rx,d.ry,-sp*d.ry,sp*d.rx,vs>40?40:12);
 if(B.gas||B.star||GS.debris.filter(o=>o.landed).length>=60){d.gone=1;return}
 const w=d.shell?d.shell.r:Math.max(...d.st.map(q=>PARTS[q.id].w))/2;d.landed=1;d.rx=ux*(B.R+w*.8);d.ry=uy*(B.R+w*.8);d.vx=-sp*d.ry;d.vy=sp*d.rx;d.av=sp;d.ang=Math.atan2(uy,ux)+PI/2+(Math.random()-.5)*.25}
export function sim(dt){
 pb('sim.fx');for(const p of GS.fx){p.life+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=(p.z||0)+(p.vz||0)*dt;if(p.air){const sp=p.b.spin||0,k=Math.exp(-dt*(p.dr||1.2)),ax=-sp*p.y,ay=sp*p.x,r=Math.hypot(p.x,p.y);p.vx=ax+(p.vx-ax)*k+p.x/r*1.2*dt;p.vy=ay+(p.vy-ay)*k+p.y/r*1.2*dt;p.vz=(p.vz||0)*k}else if(!p.fl){p.vx*=.985;p.vy*=.985}}GS.fx=GS.fx.filter(p=>p.life<p.max);if(GS.fx.length>7000)GS.fx.splice(0,GS.fx.length-7000);pe('sim.fx');
 if(S.dead){GS.t+=dt;if(GS.overT>0&&(GS.overT-=dt)<=0)$('#over').hidden=false;if(S.ap)S.ap=null;return}
 pb('sim.autopilot');try{apTick()}catch(err){console.error(err);apOff('Autopilot stopped: '+err.message)}pe('sim.autopilot');
 const e=eng(),thrusting=(S.thr>0&&e.thr>0&&e.fuel>0)||e.srbF>0,alt=Math.hypot(S.rx,S.ry)-S.body.R,inAtm=S.body.atm&&alt<S.body.atm.top;
 const mw=thrusting&&e.orb&&!inAtm&&!S.rcsFire?5:(thrusting||S.rcsFire||(inAtm&&!S.landed))?2:WARPS.length-1;if(GS.warp>mw){GS.warp=mw;toast('Time warp limited while thrusting or in the air')}
 if(S.warpTo!=null){const left=S.warpTo-GS.t;if(left<=0){GS.warp=0;S.warpTo=null;if(!S.ap)toast('Arrived at maneuver')}else{let w=mw;while(w>0&&WARPS[w]*dt>left*.5)w--;GS.warp=w}}
 if(S.node){const ni=nodeInfo();if(!ni&&!S.node.lock)S.node=null;else if(!S.node.lock){S.node.rem=[ni.dvx,ni.dvy];S.node.dv0=[ni.dvx,ni.dvy];if(GS.t>=S.node.t-burnTime(Math.hypot(ni.dvx,ni.dvy))/2-5)S.node.lock=true}
  else{const r2=S.node.rem,d0=S.node.dv0;if(Math.hypot(r2[0],r2[1])<.5||r2[0]*d0[0]+r2[1]*d0[1]<0){S.node=null;S.thr=0;sync();toast('Maneuver complete',1)}}}
 const total=dt*WARPS[GS.warp];
 pb('sim.ship');if(WARPS[GS.warp]>=10&&!thrusting&&!S.rcsFire&&(S.landed||!inAtm))rails(total);else{const hm=(thrusting||inAtm||alt<3000)?.01:.1,n=Math.min(2000,Math.ceil(total/hm)),h=total/n;pc('steps',n);for(let i=0;i<n&&!S.dead;i++)step(h)}pe('sim.ship');
 if(total>60)for(const d of GS.debris)if(!d.landed)d.gone=1;
 pb('sim.debris');for(const d of GS.debris){if(d.landed){stepDeb(d,total);if(d.body!==S.body)d.gone=1;continue}const k=Math.min(200,Math.ceil(total/.05));for(let i=0;i<k&&!d.gone;i++)stepDeb(d,total/k);if((d.age>600&&!d.landed)||d.body!==S.body)d.gone=1}GS.debris=GS.debris.filter(d=>!d.gone);pe('sim.debris');
 if(S.les)lesTick(total);else if(GS.stack[0]&&GS.stack[0].id==='les'&&GS.stack.length>1&&!S.landed){const B=S.body,al=Math.hypot(S.rx,S.ry)-B.R;if(al>(B.atm?B.atm.top*.75:5000)){dropLES();crewSay(["o:Escape tower's jettisoned. Don't need it up here.|q:Nothing left to escape from."],'lesdrop',120)}}
 if(S.rcsFire&&WARPS[GS.warp]<=4&&!S.dead){const cx=Math.cos(S.ang),cy=Math.sin(S.ang),[f0,l0]=S.tin,ex=-(cx*f0-cy*l0),ey=-(cy*f0+cx*l0),mg=Math.hypot(ex,ey);let y=0;
  for(const q of GS.stack){const P=PARTS[q.id];if(P.k==='rcs'){const off=S.H/2-y-P.h/2;for(const sd of[-1,1]){const px=S.rx+cx*off-cy*sd*.9,py=S.ry+cy*off+cx*sd*.9;GS.fx.push({b:S.body,x:px,y:py,z:(Math.random()-.5)*.4,vz:(Math.random()-.5)*4,vx:S.vx+ex/mg*16+(Math.random()-.5)*3,vy:S.vy+ey/mg*16+(Math.random()-.5)*3,life:0,max:.5,sz:.25,gr:2.4,a:.5,c:[235,238,242],ro:Math.random()*7})}}y+=P.h}}
 pb('sim.exhaust');if(S.th&&WARPS[GS.warp]<=4&&!S.dead){spawnFlame(Math.min(160,Math.ceil(1000*dt/.28)));sideFlames(dt);const cx=Math.cos(S.ang),cy=Math.sin(S.ang),bx=S.rx-cx*(S.H/2+.5),by=S.ry-cy*(S.H/2+.5),B=S.body,pr=B.atm?Math.exp(-Math.max(0,alt)/B.atm.H):0,bt=PARTS[GS.stack[GS.stack.length-1].id],srb=bt.k==='srb',nw=bt.w*.8,fl=S.srbOn?1:S.thr;
  if(pr>.03){const n=Math.ceil((srb?3:2)*Math.min(1,pr*3))*(e.orb?10:1),life=(srb?9:6)+8*pr;for(let i=0;i<n;i++){const s=25+Math.random()*25,j=(Math.random()-.5)*6,f=Math.random(),g=srb?225+f*25:150+f*60;
   GS.fx.push({b:B,x:bx-cx*f*8,y:by-cy*f*8,z:(Math.random()-.5)*nw,vz:(Math.random()-.5)*5,vx:S.vx-cx*s-cy*j,vy:S.vy-cy*s+cx*j,life:0,max:life*(.7+.6*Math.random()),sz:nw*1.6,gr:(srb?5.5:3.8)*(1+(1-pr)*2),a:(srb?.75:.45)*Math.min(1,pr*2)*(.4+.6*fl),c:[g,g,g*.98],air:1,dr:.9,ro:Math.random()*7})}}
  if(alt<45&&S.body.atm){const gx=S.rx/Math.hypot(S.rx,S.ry)*B.R,gy=S.ry/Math.hypot(S.rx,S.ry)*B.R,ex=-gy/B.R,ey=gx/B.R,k=1-alt/45;for(let i=0;i<3;i++){const sd=Math.random()<.5?-1:1,s=(25+Math.random()*30)*k,f=Math.random(),g=200+f*40,lat=Math.random()<.7;
   GS.fx.push({b:B,x:gx+gx/B.R*2,y:gy+gy/B.R*2,z:lat?(Math.random()-.5)*4:sd*4-14,vz:lat?(Math.random()-.5)*12:-s*.4,vx:S.vx+(lat?ex*sd*s:0)+gx/B.R*(3+Math.random()*6),vy:S.vy+(lat?ey*sd*s:0)+gy/B.R*(3+Math.random()*6),life:0,max:12+Math.random()*8,sz:6,gr:9,a:.6*k,c:[g,g,g],air:1,dr:.45,ro:Math.random()*7})}}
  if(pr<=.03||Math.random()<.4)for(let i=0,N=e.orb?10:1;i<N;i++){const s=60+Math.random()*40,j=e.orb?(Math.random()-.5)*30:0;GS.fx.push({b:B,x:bx,y:by,z:e.orb?(Math.random()-.5)*nw:0,vz:e.orb?(Math.random()-.5)*12:0,vx:S.vx-cx*s-cy*j,vy:S.vy-cy*s+cx*j,life:0,max:e.orb?.9:.25,sz:nw*(1+(1-pr)*2),gr:nw*2*(e.orb?1.6:1),a:e.orb?.18:.25,c:e.orb?[140,200,255]:[255,180,110],add:1})}}
 pe('sim.exhaust');const B=S.body,el=elems(S.rx,S.ry,S.vx,S.vy,B.mu),a2=Math.hypot(S.rx,S.ry)-B.R;
 chk('lift',B===T&&a2>60&&!S.landed);chk('space',B===T&&a2>T.atm.top);chk('orbit',B===T&&el.e<1&&el.rp>T.R+T.atm.top);chk('soi',B===M);chk('sorbit',B===M&&el.e<1&&el.rp>M.R+3000&&el.ra<M.soi);chk('escape',B.star);chk('zin',B===ZIN);chk('adr',B===ADR);chk('uri',B===URI);
 pb('sim.crew');try{crewWatch()}catch(err){}pe('sim.crew');
 if(++GS.predAge>12){pb('sim.predict');GS.predAge=0;GS.pred=predict();const ni=S.node&&!S.node.lock?nodeInfo():null;GS.nodePred=ni?predict(...ni.post,S.node.t):null;pe('sim.predict')}}
function railMisc(h){S.heat=Math.max(0,S.heat-.03*h);S.legT=clamp(S.legT+(S.legs?1:-1)*h/1.6,0,1);S.solT=clamp(S.solT+(S.sol&&!S.solBrk?1:-1)*h/3,0,1);const em=ecCap();
 if(S.solT>0&&!S.solBrk){const a=shipAbs(),l=sunAt(a[0],a[1],0);S.sunK=(l[0]+l[1]+l[2])/3*solFlux(a);S.ec+=GS.stack.reduce((s,q)=>s+(PARTS[q.id].sol||0),0)*S.solT*S.sunK*h}S.ec=cheat('ec')?em:clamp(S.ec,0,em)}
const solFlux=a=>Math.min(4,(T.a/Math.max(1e9,Math.hypot(a[0],a[1])))**2);
function rails(total){let B=S.body;
 if(S.landed){const a=(B.spin||0)*total,c=Math.cos(a),s=Math.sin(a),x=S.rx,y=S.ry,u=S.vx,w=S.vy;S.rx=c*x-s*y;S.ry=s*x+c*y;S.vx=c*u-s*w;S.vy=s*u+c*w;S.ang+=a;S.av=B.spin||0;GS.t+=total;railMisc(total);return}
 let left=total,guard=0;const dmin=Math.max(.5,total/300);S.av=0;
 while(left>1e-6&&guard++<400&&!S.dead){B=S.body;const r=Math.hypot(S.rx,S.ry),v=Math.hypot(S.vx,S.vy),el=elems(S.rx,S.ry,S.vx,S.vy,B.mu),ra=el.e<1?el.ra:Infinity,rv=S.rx*S.vx+S.ry*S.vy;let dt=left;
  if(B.par&&ra>B.soi*.98)dt=Math.min(dt,Math.max(dmin,(B.soi-r)/v*.8));
  for(const k of B.kids){if(ra<k.a-k.soi*1.1||el.rp>k.a+k.soi*1.1)continue;const q=rpos(k,GS.t),d=Math.hypot(S.rx-q[0],S.ry-q[1])-k.soi;dt=Math.min(dt,Math.max(dmin,d/(v+Math.abs(k.n*k.a))*.8))}
  const top=B.R+(B.atm?B.atm.top:0)+(B.star?B.R:200);if(el.rp<top){const m=r-top;if(m<v*1.2&&rv<0){GS.warp=Math.min(GS.warp,2);toast(B.atm?`Time warp stopped: entering ${B.name}'s air`:'Time warp stopped: close to the ground');break}dt=Math.min(dt,Math.max(.2,m/v*.6))}
  const n=kep(S.rx,S.ry,S.vx,S.vy,B.mu,dt);S.rx=n[0];S.ry=n[1];S.vx=n[2];S.vy=n[3];GS.t+=dt;left-=dt;railMisc(dt);soiCheck()}}
