// Orbit maths for maneuvers and trajectory prediction
import { GS } from '../state.js';
import { G0, PI, clamp } from '../util.js';
import { kep, rpos, rvel } from '../world/bodies.js';
import { PARTS } from '../parts/parts.js';
import { S, elems, eng, mass } from './ship.js';

export const wrap2=a=>((a%(2*PI))+2*PI)%(2*PI);
export function nu2M(nu,e){const E=2*Math.atan(Math.sqrt((1-e)/(1+e))*Math.tan(nu/2));return E-e*Math.sin(E)}
function M2nu(Mm,e){Mm=wrap2(Mm);let E=e>.8?PI:Mm;for(let i=0;i<30;i++)E-=(E-e*Math.sin(E)-Mm)/(1-e*Math.cos(E));return 2*Math.atan2(Math.sqrt(1+e)*Math.sin(E/2),Math.sqrt(1-e)*Math.cos(E/2))}
export function stateAt(el,mu,nu){const sg=Math.sign(el.h)||1,th=el.w+sg*nu,r=el.p/(1+el.e*Math.cos(nu)),k=Math.sqrt(mu/el.p),vr=k*el.e*Math.sin(nu),vt=k*(1+el.e*Math.cos(nu)),ux=Math.cos(th),uy=Math.sin(th),tx=-sg*uy,ty=sg*ux;return[r*ux,r*uy,vr*ux+vt*tx,vr*uy+vt*ty]}
export function orbitNow(){const B=S.body,el=elems(S.rx,S.ry,S.vx,S.vy,B.mu);if(el.e>=1)return null;const sg=Math.sign(el.h)||1,a=el.p/(1-el.e*el.e),n=Math.sqrt(B.mu/a**3),nu=wrap2(sg*(Math.atan2(S.ry,S.rx)-el.w));return{el,n,M0:nu2M(nu,el.e),per:2*PI/n}}
export function nodeInfo(){const N=S.node,o=orbitNow();if(!N||!o)return null;const B=S.body,nu=M2nu(o.M0+o.n*(N.t-GS.t),o.el.e),st=stateAt(o.el,B.mu,nu),v=Math.hypot(st[2],st[3]),fx=st[2]/v,fy=st[3]/v;
 let px=-fy,py=fx;if(px*st[0]+py*st[1]<0){px=-px;py=-py}const dvx=N.pro*fx+N.rad*px,dvy=N.pro*fy+N.rad*py;return{st,dvx,dvy,post:[st[0],st[1],st[2]+dvx,st[3]+dvy]}}
export function burnTime(dv){const e=eng(),m0=mass(),F=e.thr+e.srb.reduce((s,i)=>s+PARTS[GS.stack[i].id].thr,0);if(!F)return Infinity;const isp=e.thr?e.ispV:235,m1=m0*Math.exp(-dv/(isp*G0));return(m0-m1)*isp*G0/F}
export function predict(x0=S.rx,y0=S.ry,vx0=S.vx,vy0=S.vy,t0=GS.t,tg=null){let B=S.body,x=x0,y=y0,vx=vx0,vy=vy0,tt=t0,skip=null,patch=0,mn=Infinity;const segs=[{body:B,pts:[]}];
 const el0=elems(x,y,vx,vy,B.mu),per=a=>2*PI*Math.sqrt(Math.abs(a)**3/B.mu);let end=t0+(el0.e<1?per(el0.p/(1-el0.e*el0.e)):3e9);
 for(let i=0;i<3200&&tt<end;i++){const r=Math.hypot(x,y);if(r<B.R){segs[segs.length-1].impact=[x,y];return{min:mn,segs,enc:null}}
  const dt=clamp(.012*Math.sqrt(r**3/B.mu),2,4e6),n=kep(x,y,vx,vy,B.mu,dt),t2=tt+dt;
  for(const k of B.kids){if(k===skip)continue;const p1=rpos(k,tt),p2=rpos(k,t2),ax=x-p1[0],ay=y-p1[1],bx=n[0]-p2[0],by=n[1]-p2[1],dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy,u=L?clamp(-(ax*dx+ay*dy)/L,0,1):0;
   {const dd=Math.hypot(ax+dx*u,ay+dy*u);if(k===tg&&dd<mn)mn=dd}if(Math.hypot(ax+dx*u,ay+dy*u)<k.soi){let lo=0,hi=Math.max(u,1e-3)*dt;for(let j=0;j<30;j++){const m=(lo+hi)/2,s2=kep(x,y,vx,vy,B.mu,m),q=rpos(k,tt+m);if(Math.hypot(s2[0]-q[0],s2[1]-q[1])<k.soi)hi=m;else lo=m}
    const s2=kep(x,y,vx,vy,B.mu,hi),q=rpos(k,tt+hi),qv=rvel(k,tt+hi);segs[segs.length-1].pts.push([s2[0],s2[1]]);return{min:mn,segs,enc:{body:k,frame:B,tt:tt+hi,cx:q[0],cy:q[1],rx:s2[0]-q[0],ry:s2[1]-q[1],vx:s2[2]-qv[0],vy:s2[3]-qv[1]}}}}
  if(B.par&&Math.hypot(n[0],n[1])>B.soi){if(++patch>2)return{min:mn,segs,enc:null};let lo=0,hi=dt;for(let j=0;j<30;j++){const m=(lo+hi)/2,s2=kep(x,y,vx,vy,B.mu,m);if(Math.hypot(s2[0],s2[1])>B.soi)hi=m;else lo=m}
   const s2=kep(x,y,vx,vy,B.mu,hi),q=rpos(B,tt+hi),qv=rvel(B,tt+hi);segs[segs.length-1].pts.push([s2[0],s2[1]]);tt+=hi;x=s2[0]+q[0];y=s2[1]+q[1];vx=s2[2]+qv[0];vy=s2[3]+qv[1];skip=B;B=B.par;segs.push({body:B,pts:[[x,y]],t0:tt});
   const e2=elems(x,y,vx,vy,B.mu);end=tt+(e2.e<1?Math.min(per(e2.p/(1-e2.e*e2.e)),3e9):3e9);continue}
  segs[segs.length-1].pts.push([n[0],n[1]]);x=n[0];y=n[1];vx=n[2];vy=n[3];tt=t2}
 return{min:mn,segs,enc:null}}
