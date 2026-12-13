// Flight HUD, pitch control, map view and targets
import { GS } from '../state.js';
import { $, PI, clamp } from '../util.js';
import { T, bpos, rpos } from '../world/bodies.js';
import { PARTS } from '../parts/parts.js';
import { MISSIONS, cheat } from '../parts/career.js';
import { analyze } from '../parts/analyze.js';
import { S, WARPS, ecCap, elems, eng, lastDec, shipAbs, toast } from '../flight/ship.js';
import { wrap2 } from '../flight/orbit.js';
import { lesIdx } from '../flight/les.js';
import { fd } from '../gfx/draw.js';
import { fc, mnvUI, pmUI } from './input.js';

let hudN=0;
export function hud(){const B=S.body,r=Math.hypot(S.rx,S.ry),alt=r-B.R,v=Math.hypot(S.vx,S.vy),vr=(S.rx*S.vx+S.ry*S.vy)/r,el=elems(S.rx,S.ry,S.vx,S.vy,B.mu),e=eng();
 const A=analyze(GS.stack),tm=Math.floor(GS.t),hh=Math.floor(tm/3600),mm=Math.floor(tm/60)%60,ss=tm%60;
 $('#tele').innerHTML=[...(GS.NAME?[['Vessel',GS.NAME.replace(/[&<>"']/g,'')]]:[]),['Body',B.name],...(B.star?[]:[['From Tau Ceti',fd(Math.hypot(...shipAbs()))]]),['Altitude',fd(alt)],['Orbital speed',Math.round(v).toLocaleString()+' m/s'],['Surface speed',Math.round(Math.hypot(S.vx+(B.spin||0)*S.ry,S.vy-(B.spin||0)*S.rx)).toLocaleString()+' m/s'],['Vertical',(vr>=0?'+':'')+Math.round(vr)+' m/s'],['Apoapsis',el.e<1?fd(el.ra-B.R):'escape'],['Periapsis',el.rp<B.R?'below ground':fd(el.rp-B.R)],['Tilt',fmtP(curPitch())],['G-force',S.g.toFixed(1)+' g'],['Power',cheat('ec')?'unlimited':Math.round(S.ec)+' / '+ecCap()],...(S.q>1?[['Mach',S.mach.toFixed(2)],['Dyn. pressure',(S.q/1000).toFixed(1)+' kPa']]:[]),['Δv left',Math.round(A.reduce((s,a)=>s+a.dv,0)).toLocaleString()+' m/s'],['Mission',`T+${tm>=86400?Math.floor(tm/86400)+'d ':''}${String(hh%24).padStart(2,'0')}:${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`]].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
 $('#fuelb').style.width=(e.cap?e.fuel/e.cap*100:0)+'%';$('#heatb').style.width=Math.min(100,S.heat*100)+'%';{let a=0,c=0;for(const q of GS.stack)if(q.id==='mono'){a+=q.f;c+=PARTS.mono.f}$('#monob').style.width=(c?a/c*100:0)+'%'}{const em=ecCap();$('#ecb').style.width=(em?Math.min(1,S.ec/em)*100:0)+'%';$('#bLegs').hidden=!GS.stack.some(q=>q.id==='legs');$('#bLegs').setAttribute('aria-pressed',!!S.legs);$('#bSolar').hidden=!GS.stack.some(q=>q.id==='solar')||S.solBrk;$('#bSolar').setAttribute('aria-pressed',!!S.sol);$('#bFair').hidden=!(GS.stack.some(q=>q.id==='fbase'&&!q.open&&q.sm>0)||((GS.stack[0].id==='fair'||GS.stack[0].id==='les')&&GS.stack.length>1));$('#bRov').hidden=!(GS.stack.some(q=>q.id==='rover')||(S.rov&&S.rov.B===S.body));$('#bAbort').hidden=!lesIdx()||!!S.les}$('#bRcs').firstChild.textContent=S.rcs?'RCS on':'RCS off';$('#bRcs').setAttribute('aria-pressed',S.rcs);$('#rcsPad').hidden=!S.rcs||S.dead;const nx=MISSIONS.find(m=>!GS.done[m[0]]);$('#obj').textContent=nx?'Next: '+nx[1]:'All missions complete. Fly free.';
 $('#wL').textContent=WARPS[GS.warp].toLocaleString()+'×';$('#bAp').setAttribute('aria-pressed',!!S.ap);$('#apS').hidden=!S.ap;if(S.ap)$('#apS').textContent='Autopilot · '+(S.ap.msg||'working');$('#mapP').hidden=!GS.map||S.dead;if(GS.map&&performance.now()-hudN>300){hudN=performance.now();$('#tgtI').innerHTML=tgtInfo()}$('#bStage').textContent=S.dead?'—':!S.ign&&(()=>{const g=eng(true);return g.thr||g.srbF})()?'Ignite':lastDec()>0?'Separate stage':S.chute==='packed'&&GS.stack.some(q=>q.id==='chute')?'Deploy chute':'No stages left';
 $('#bMap').firstChild.textContent=GS.map?'Flight':'Map';$('#sasM').value=S.sasM;pitUI();$('#bHang').textContent=!S.dead&&S.landed&&B===T&&GS.t>1?'Recover':'Hangar';$('#bSci').firstChild.textContent='Science'+(Object.keys(S.data).length?' ('+Object.keys(S.data).length+')':'');mnvUI();pmUI()}
export function curPitch(){const phi=Math.atan2(S.ry,S.rx),rel=Math.atan2(Math.sin(S.ang-phi),Math.cos(S.ang-phi));return 90+rel*180/PI}
export const fmtP=p=>{p=Math.round(p);return p===90?'90° up':p<90&&p>=0?p+'° east':p>90&&p<=180?(180-p)+'° west':p>180?'past west':'below east'};
export function pitUI(){if(!S)return;const p=Math.round(clamp(S.pitchT??90,0,180));if(document.activeElement!==$('#pit'))$('#pit').value=p;$('#pitO').textContent=(p<=90?p:180-p)+'°'+(p<90?' E':p>90?' W':'')}
export function setPitch(p){if(!S||S.dead)return;S.pitchT=clamp(p,0,180);S.sasM='pitch';$('#sasM').value='pitch';pitUI()}
export function sync(){if(!S)return;$('#thr').value=Math.round(S.thr*100);$('#thrO').textContent=Math.round(S.thr*100)+'%'}
GS.TGT=null;
GS.MAPF=null;
GS.MAPHIT=[];
export function toggleMap(){GS.map=!GS.map;if(GS.map){GS.MAPF=null;mapFit()}}
export function mapFit(){const B=S.body,el=elems(S.rx,S.ry,S.vx,S.vy,B.mu),r=Math.hypot(S.rx,S.ry),ext=Math.min(B.soi,Math.max(isFinite(el.ra)&&el.e<1?el.ra:r*1.5,r*1.3,B.R*1.6));GS.mapD=ext*2.4}
export function mapFocus(){let F=GS.MAPF||S.body,p=bpos(F,GS.t);while(F.par){let k=clamp(Math.log(GS.mapD/(F.a*.35))/Math.log(4),0,1);k=k*k*(3-2*k);if(k<=0)break;const q=bpos(F.par,GS.t);p=[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];if(k<1)break;F=F.par}return p}
export const fdur=x=>{x=Math.max(0,x);return x<120?Math.round(x)+' s':x<7200?Math.round(x/60)+' min':x<172800?(x/3600).toFixed(1)+' h':x<6.3e7?Math.round(x/86400)+' days':(x/3.156e7).toFixed(1)+' years'};
export function pickBody(e){const r=fc.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;let best=null,bd=16;for(const h of GS.MAPHIT){const d=Math.hypot(h.x-mx,h.y-my);if(d<bd&&!h.b.star){bd=d;best=h.b}}if(!best)return false;setTgt(best===GS.TGT?null:best);return true}
export function setTgt(b){GS.TGT=b;$('#tgt').value=b?b.name:'';hudN=0;if(b)toast('Target: '+b.name)}
function tgtInfo(){const G=GS.TGT;if(!G||!S)return'';const B=S.body,a=shipAbs(),g=bpos(G,GS.t),L=[`<b>${G.name}</b> · ${fd(Math.hypot(g[0]-a[0],g[1]-a[1]))} away`];
 if(G===B){L.push('You are in its sphere of influence.');return L.join('<br>')}const P=G.par;let O=null,r1,a1;
 if(B.par===P){O=B;r1=B.a;const q=rpos(B,GS.t);a1=Math.atan2(q[1],q[0])}
 else if(B===P){const el=elems(S.rx,S.ry,S.vx,S.vy,B.mu);r1=el.e<1?el.p/(1-el.e*el.e):Math.hypot(S.rx,S.ry);a1=Math.atan2(S.ry,S.rx)}
 else{L.push(B.par&&B.par.par===P?`Leave ${B.name} first, then plan the transfer from ${B.par.name} orbit.`:`Travel to ${P.name}'s neighbourhood first.`);return L.join('<br>')}
 const mu=P.mu,r2=G.a,th=PI*Math.sqrt(((r1+r2)/2)**3/mu),q2=rpos(G,GS.t),sg=Math.sign(G.n)||-1,a2=Math.atan2(q2[1],q2[0]),req=PI-Math.abs(G.n)*th,cur=Math.atan2(Math.sin((a2-a1)*sg),Math.cos((a2-a1)*sg)),n1=O?Math.abs(O.n):Math.sqrt(mu/r1**3),dw=Math.abs(G.n)-n1;
 const syn=2*PI/Math.max(1e-12,Math.abs(dw));let wait=dw>0?wrap2(req-cur)/dw:wrap2(cur-req)/-dw;if(wait>syn*.98)wait=0;
 const vi=Math.abs(Math.sqrt(mu/r1)*(Math.sqrt(2*r2/(r1+r2))-1));let dv=vi;if(O){const rp=Math.max(Math.hypot(S.rx,S.ry),O.R+(O.atm?O.atm.top:0)+10000);dv=Math.sqrt(vi*vi+2*O.mu/rp)-Math.sqrt(O.mu/rp)}
 const deg=x=>Math.round(Math.atan2(Math.sin(x),Math.cos(x))*180/PI);
 L.push(`Transfer: about ${Math.round(dv).toLocaleString()} m/s${O?' from orbit':''}, then ${fdur(th)} coasting.`);
 L.push(`Phase angle ${deg(cur)}°, best ${deg(req)}°. `+(wait<syn*.02?'<b style="color:#8fe28f">Window open now.</b>':`Next window in ${fdur(wait)}. Use time warp (. key).`));
 L.push(O?(r2>r1?`Burn prograde on ${O.name}'s night side, facing away from Tau Ceti.`:`Burn prograde on ${O.name}'s day side, facing Tau Ceti.`)+' Fine-tune with a maneuver node until an encounter shows.':(r2>r1?'Raise your orbit with a prograde maneuver node':'Lower your orbit with a retrograde maneuver node')+' until an encounter shows.');
 if(GS.pred&&GS.pred.enc&&GS.pred.enc.body===G)L.push(`<b style="color:#f0b46a">Encounter in ${fdur(GS.pred.enc.tt-GS.t)}.</b>`);return L.join('<br>')}
