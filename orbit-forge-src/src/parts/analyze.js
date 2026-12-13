// Stage analysis: delta-v, thrust-to-weight and burn time per stage
import { G0 } from '../util.js';
import { GT } from '../world/bodies.js';
import { PARTS, ispOf, orbK } from './parts.js';

export function segs(st){const o=[];let c=[];st.forEach(q=>{if(PARTS[q.id].k==='dec'&&c.length){o.push(c);c=[]}c.push(q)});if(c.length)o.push(c);return o}
export function analyze(st){let ab=0;const r=[],sg0=segs(st);sg0.forEach((sg,j)=>{let w=0,f=0,th=0,fl=0,ts=0;const ok=orbK(sg);for(const q of sg){const P=PARTS[q.id];w+=P.m+q.f+(q.sm||0);if(P.k!=='mono')f+=q.f;if(P.k==='eng'||P.k==='srb'){const[iS,iV]=ispOf(P,ok);th+=P.thr;fl+=P.thr/iV;ts+=P.thr*iS/iV}if(P.k==='side'&&P.sthr){th+=P.sthr;fl+=P.sthr/P.sispV;ts+=P.sthr*P.sispS/P.sispV}}
 const m0=ab+w,isp=th?th/fl:0,dv=th&&f?isp*G0*Math.log(m0/(m0-f)):0,bot=j===sg0.length-1;r.push({m0,dv,th,twr:(bot?ts:th)/(m0*GT),burn:th?f*isp*G0/th:0,sl:bot});ab=m0});return r.reverse()}
