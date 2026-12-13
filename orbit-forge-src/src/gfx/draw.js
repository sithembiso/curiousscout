// Drawing each flight frame: camera, lighting, ground patch, map and navball
import { LI } from '../three-setup.js';
import * as THREE from 'three';
import { GS } from '../state.js';
import { $, PI, clamp } from '../util.js';
import { AU, BODIES, CETI, M, T, ZIN, bpos } from '../world/bodies.js';
import { PARTS, SIDEOFF } from '../parts/parts.js';
import { MATS, SUNK } from './materials.js';
import { animDep, disposeG, rocketGroup, shellHalf, shipCam } from './partMesh.js';
import { fit } from '../build/hangar.js';
import { S, elems, eng, shipAbs, sideY } from '../flight/ship.js';
import { nodeInfo } from '../flight/orbit.js';
import { cloudsHalf, updCumulus } from './clouds.js';
import { lowPass, makeLow } from './lowres.js';
import { IVA, ivaCams, ensureIVA } from '../crew/cabin.js';
import { eva, evaCam } from '../surface/eva.js';
import { rovA, rovCam, rovDraw, rovTh } from '../surface/rover.js';
import { A_BM, A_BR, A_HM, A_HR, NI, NJ, PLC, PL_U, R3, SUN } from './scene.js';
import { fdur, mapFocus } from '../ui/hud.js';
import { expOff, expOn, gpuBeg, gpuEnd, pb, pc, pe, pexp } from '../perf.js';
// switches in the performance panel (F3): each hides a feature from the 3D render
const hide=o=>[o,'visible',false];
pexp([
 {n:'3D clouds',objs:R=>[hide(R.cumulus),hide(R.cuQ)]},
 {n:'Cloud layer',objs:R=>[hide(R.cloud),...R.plan.filter(o=>o.cl).map(o=>hide(o.cl))]},
 {n:'Air glow',objs:R=>[hide(R.atm),hide(R.atmQ),...R.plan.map(o=>hide(o.ha))]},
 {n:'Shadows',objs:R=>[[R.sun,'castShadow',false]]},
 {n:'Smoke & sparks',objs:R=>[hide(R.smoke),hide(R.fire)]},
 {n:'Engine flames',objs:R=>[hide(R.flame),hide(R.core),hide(R.glow),...(R.sfl||[]).map(hide)]},
 {n:'Terra globe',objs:R=>[hide(R.tS)]},
 {n:'Ground patch',objs:R=>[hide(R.patch)]},
 {n:'Launch site',objs:R=>[hide(R.site)]},
 {n:'Other worlds',objs:R=>[hide(R.mG),hide(R.star),...R.plan.map(o=>hide(o.g))]},
 {n:'Rocket',objs:R=>[hide(R.shipC),hide(R.debG)]},
 {n:'Stars & sun',objs:R=>[hide(R.stars),hide(R.sunS)]},
]);

// The whole globe of the world you're near, drawn under the ground patch
const globeOf=B=>B===T?R3.tS:B===M?R3.mS:(R3.plan.find(o=>o.b===B)||{g:{children:[]}}).g.children[0];
function updPatch(B){const P=R3.patch,alt=Math.hypot(S.rx,S.ry)-B.R;for(const b of BODIES){const g=!b.star&&globeOf(b);if(g)g.visible=true}if(GS.map||alt>40000){P.visible=false;return}if(B.star){P.visible=false;return}P.visible=true;P.material=B===T?R3.pT:B===M?R3.pM:B.pm;
 const fo=rovA&&S.rov&&S.rov.B===B?S.rov:null,span=clamp((alt+3000)*8/B.R,.006,.6),phi=fo?rovTh(fo):Math.atan2(S.ry,S.rx),ps0=fo?fo.ps:0,sp=(B.spin||0)*GS.t,bp0=bpos(B,GS.t),ox=bp0[0]-GS.SA[0],oy=bp0[1]-GS.SA[1];
 // The patch is built in the world's own turning frame, relative to its centre point on the surface (so the numbers
 // stay small and precise), and only rebuilt when the ship has moved away from that centre or the span has changed.
 // Each frame only its position and turn are set.
 const lon0=phi-sp,U=P.userData;
 if(U.B!==B||Math.abs(span/U.span-1)>.05||Math.abs(Math.atan2(Math.sin(lon0-U.lon),Math.cos(lon0-U.lon)))*Math.cos(ps0)>span*.05||Math.abs(ps0-U.ps)>span*.05){
  pb('draw.patchbuild');const g=P.geometry,pos=g.attributes.position.array,nor=g.attributes.normal.array,dl=g.attributes.dirL.array,c0=Math.cos(ps0),cx0=Math.cos(lon0)*c0*B.R,cy0=Math.sin(lon0)*c0*B.R,cz0=Math.sin(ps0)*B.R;let k=0;
  for(let j=0;j<NJ;j++){const v=j/(NJ-1)*2-1,ps=ps0+span*v*Math.abs(v),cp=Math.cos(ps),sz=Math.sin(ps);
   for(let i=0;i<NI;i++){const u=i/(NI-1)*2-1,lt=lon0+span*u*Math.abs(u),dx=Math.cos(lt)*cp,dy=Math.sin(lt)*cp;pos[k]=B.R*dx-cx0;pos[k+1]=B.R*dy-cy0;pos[k+2]=B.R*sz-cz0;nor[k]=dl[k]=dx;nor[k+1]=dl[k+1]=dy;nor[k+2]=dl[k+2]=sz;k+=3}}
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=g.attributes.dirL.needsUpdate=true;g.computeBoundingSphere();Object.assign(U,{B,span,lon:lon0,ps:ps0,c:[cx0,cy0,cz0]});pe('draw.patchbuild')}
 const cs=Math.cos(sp),sn=Math.sin(sp),[qx,qy,qz]=U.c;P.position.set(ox+cs*qx-sn*qy,oy+sn*qx+cs*qy,qz);P.rotation.set(0,0,sp);
 // When the patch reaches past the horizon the globe is hidden under it, but the GPU would still shade every
 // pixel of it (the log depth buffer stops it skipping hidden pixels), so don't draw it.
 const c=R3.cam.position,ch=Math.max(1,Math.hypot(c.x-ox,c.y-oy,c.z)-B.R),hz=Math.sqrt(2*B.R*ch),arc=span*B.R,fc=fo?R3.rovG.position:null,off=Math.hypot(c.x-(fc?fc.x:0),c.y-(fc?fc.y:0),c.z-(fc?fc.z:0));
 const gl=globeOf(B);if(gl&&arc>hz*1.25+off)gl.visible=false}
export function sunAt(px,py,pz){const dl=Math.hypot(px,py,pz)||1,dx=-px/dl,dy=-py/dl,dz=-pz/dl;for(const b of BODIES){if(b.star)continue;const c=bpos(b,GS.t),ox=px-c[0],oy=py-c[1],oz=pz,bb=ox*dx+oy*dy+oz*dz;if(bb<0){const d2=ox*ox+oy*oy+oz*oz-bb*bb;if(d2<(b.R*.998)**2)return[0,0,0]}}
 const c=bpos(T,GS.t),ox=px-c[0],oy=py-c[1],r=Math.hypot(ox,oy,pz),h=(r-T.R)/1000;if(h>70)return[1,1,1];const mu=(ox*dx+oy*dy+pz*dz)/r,Rk=T.R/1000+h;
 const am=x=>{const s=Math.sqrt(Math.max(0,Rk*Rk*mu*mu+2*Rk*x+x*x))-Rk*mu;return s};// chord through a layer x km thick: rough air mass
 const dR=Math.exp(-h/A_HR)*Math.min(am(A_HR),A_HR*40),dM=Math.exp(-h/A_HM)*Math.min(am(A_HM),A_HM*40),sh=clamp((mu+.02)*25,0,1);return A_BR.map(b=>Math.exp(-(b*dR+A_BM*1.1*dM))*sh)}
const _v=new THREE.Vector3();
export function ts(x,y){_v.set(x-GS.SA[0],y-GS.SA[1],0).project(R3.cam);if(_v.z>1||_v.z<-1)return null;return[(_v.x+1)/2*GS.W,(1-_v.y)/2*GS.H]}
function conic(el,cx,cy,R,lim,col,from,dir){GS.ctx.strokeStyle=col;GS.ctx.lineWidth=1.6;GS.ctx.beginPath();let pen=false,a0,a1;
 if(el.e<1){a0=0;a1=2*PI}else{const nm=Math.acos(-1/el.e)-.02;let f=from-el.w;f=Math.atan2(Math.sin(f),Math.cos(f));a0=el.w+f;a1=el.w+(dir>0?nm:-nm)}
 for(let i=0;i<=360;i++){const a=a0+(a1-a0)*i/360,r=el.p/(1+el.e*Math.cos(a-el.w));if(r<R||r>lim||r<0){pen=false;continue}const q=ts(cx+r*Math.cos(a),cy+r*Math.sin(a));if(!q){pen=false;continue}pen?GS.ctx.lineTo(q[0],q[1]):GS.ctx.moveTo(q[0],q[1]);pen=true}GS.ctx.stroke()}
function ringW(cx,cy,r,col,dash){GS.ctx.strokeStyle=col;GS.ctx.lineWidth=1.2;GS.ctx.setLineDash(dash||[]);GS.ctx.beginPath();let pen=false;for(let i=0;i<=128;i++){const a=i/128*2*PI,q=ts(cx+r*Math.cos(a),cy+r*Math.sin(a));if(!q){pen=false;continue}pen?GS.ctx.lineTo(q[0],q[1]):GS.ctx.moveTo(q[0],q[1]);pen=true}GS.ctx.stroke();GS.ctx.setLineDash([])}
function mark(x,y,txt,col){const q=ts(x,y);if(!q)return;GS.ctx.strokeStyle=col;GS.ctx.lineWidth=1.5;GS.ctx.beginPath();GS.ctx.moveTo(q[0]-4,q[1]);GS.ctx.lineTo(q[0]+4,q[1]);GS.ctx.moveTo(q[0],q[1]-4);GS.ctx.lineTo(q[0],q[1]+4);GS.ctx.stroke();GS.ctx.fillStyle=col;GS.ctx.font='500 12px "Barlow Semi Condensed",sans-serif';GS.ctx.textAlign='left';GS.ctx.fillText(txt.toUpperCase(),q[0]+8,q[1]-6)}
export const fd=m=>Math.abs(m)>=1e9?(m/AU).toFixed(Math.abs(m)<10*AU?3:2)+' AU':Math.abs(m)<1e4?Math.round(m).toLocaleString()+' m':(m/1000).toLocaleString(undefined,{maximumFractionDigits:Math.abs(m)<1e6?1:0})+' km';
let envLast=-1;
export function envK(k){if(Math.abs(k-envLast)<.01)return;envLast=k;for(const m of Object.values(MATS))m.envMapIntensity=k}
function fillP(P,list,sx,sy){const g=P.geometry,pa=g.attributes.position.array,ca=g.attributes.rgba.array,za=g.attributes.size.array,ra=g.attributes.rot.array,n=Math.min(list.length,4000);
 for(let i=0;i<n;i++){const p=list[i],b=bpos(p.b,GS.t),f=p.life/p.max;pa[i*3]=b[0]+p.x-sx;pa[i*3+1]=b[1]+p.y-sy;pa[i*3+2]=p.z||0;const k=p.add?Math.max(0,1-f*1.4):1-f*.35;
  ca[i*4]=p.c[0]/255*k;ca[i*4+1]=p.c[1]/255*k;ca[i*4+2]=p.c[2]/255*k;ca[i*4+3]=(p.a||.8)*(p.add?(1-f):Math.min(1,p.life*4)*(1-f)*(1-f*.3));za[i]=p.sz+(p.gr||0)*Math.sqrt(p.life);ra[i]=(p.ro||0)+p.life*.15}
 g.setDrawRange(0,n);for(const a of['position','rgba','size','rot'])g.attributes[a].needsUpdate=true}
// The scene spans 10 cm bolts to worlds millions of km away: more than one ordinary depth buffer can hold.
// It used to use a logarithmic depth buffer, but that writes depth from the pixel shader, which stops the GPU
// skipping hidden pixels, so every layer (ground, globe, clouds, air) was shaded in full. Instead the view is
// split into distance bands, each at most BAND times deeper than its near end, drawn far to near with the depth
// cleared between them. Each band clips to its own range, so every pixel is drawn once in the right band.
const BAND=4000;
// Inside Terra's air the glow is raymarched for every sky pixel (24 steps, 5 towards the sun at each): draw it at half
// resolution, laid over the sky just past the horizon so all the ground in view stays in front of it.
let atmLow=null;
function atmHalf(R,cam,tp){if(!atmLow){atmLow=makeLow(R,R.atm,2);R.atmQ=atmLow.q}const A=R.atm,on=A.visible&&!GS.map&&A.material.side===THREE.BackSide;
 const c=cam.position,h=Math.max(1,Math.hypot(c.x-(tp[0]-GS.SA[0]),c.y-(tp[1]-GS.SA[1]),c.z)-T.R);lowPass(R,cam,atmLow,on,Math.max(3e4,1.05*Math.sqrt(2*T.R*h+h*h)))}
// Each object only goes into the distance bands it can reach. three's own culling already
// drops small objects by the near/far planes, but a big sphere's bounding sphere reaches every
// band, so for spheres use the distances of the surface the camera can actually see.
const _bs=new THREE.Sphere(),_cp=new THREE.Vector3(),bandL=[];
function bandRanges(sc,cam){bandL.length=0;sc.updateMatrixWorld();cam.updateMatrixWorld();_cp.setFromMatrixPosition(cam.matrixWorld);
 const t=Math.tan(cam.fov*Math.PI/360),ec=1/Math.sqrt(1+t*t*(1+cam.aspect*cam.aspect));// band edges are flat: a point at distance d off to the side can be as near as d*ec
 sc.traverseVisible(o=>{const g=o.geometry;if(!g||o.children.length||!(o.frustumCulled||o.userData.bandOK))return;// no fixed bounds (particles): every band
  if(!g.boundingSphere)g.computeBoundingSphere();_bs.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
  const d=_bs.center.distanceTo(_cp),r=_bs.radius;let lo=Math.max(0,d-r),hi=d+r;
  if(g.type==='SphereGeometry'){lo=Math.abs(d-r);if(o.material.side===THREE.FrontSide&&d>r)hi=Math.min(hi,Math.sqrt(d*d-r*r)+r*.02)}// a ball's surface only, and from outside only out to its horizon
  bandL.push(o,lo*ec*.98,hi*1.02)})}
function renderBands(r,sc,cam){const n0=cam.near,f0=cam.far,K=Math.log(f0/n0),np=Math.max(1,Math.ceil(K/Math.log(BAND)));
 r.state.buffers.depth.setMask(true);// clear() and the shadow pass leave depth writes as the last material set them: off after the transparent layers
 if(np===1){r.render(sc,cam);return}
 bandRanges(sc,cam);let hid=0;
 const ac=r.autoClear,su=r.shadowMap.autoUpdate,bg=sc.background;
 for(let i=np-1;i>=0;i--){const bn=n0*Math.exp(K*i/np),bf=n0*Math.exp(K*(i+1)/np);cam.near=bn;cam.far=bf*(i<np-1?1.001:1);cam.updateProjectionMatrix();
  if(i<np-1){r.autoClear=false;r.state.buffers.depth.setMask(true);r.clearDepth();r.shadowMap.autoUpdate=false;sc.background=null}// a colour background would clear the bands already drawn// shadows were drawn with the first band
  for(let j=0;j<bandL.length;j+=3){const o=bandL[j],v=(bandL[j+1]<=bf&&bandL[j+2]>=bn)||(i===np-1&&o.castShadow);o.visible=v;if(!v)hid++}// shadow casters stay in the first band: the shadow map is drawn there
  r.render(sc,cam)}
 for(let j=0;j<bandL.length;j+=3)bandL[j].visible=true;pc('band skips',hid);
 cam.near=n0;cam.far=f0;cam.updateProjectionMatrix();r.autoClear=ac;r.shadowMap.autoUpdate=su;sc.background=bg}
// The first look at the map, another world or the cabin used to freeze while its shaders compiled (slow on
// Windows, where ANGLE turns each one into Direct3D). 1.5 s after flight starts (clear of the launch itself), compile everything in the
// background instead: every object, hidden or not, plus the cabin. compileAsync doesn't block the frame.
let warmT=0;
function warm(R){const back=[];// the air glow and 3D clouds may be in their half-res pass's own scene: put them home while compiling
 for(const[m,home]of[[R.atm,R.tG],[R.cumulus,R.sc]])if(m&&m.parent!==home){back.push([m,m.parent,m.position.clone()]);home.add(m);if(home!==R.sc)m.position.set(0,0,0)}
 const hid=[];R.sc.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}});
 const cv={};for(const n of['atm','cloud','cumulus'])if(R[n])cv[n]=R[n].material.side;
 const jobs=[R.r.compileAsync(R.sc,R.cam)];
 for(const n in cv){const M=R[n].material;M.side=cv[n]===THREE.BackSide?THREE.FrontSide:THREE.BackSide;M.needsUpdate=true}// both sides: shells flip side between inside and outside
 jobs.push(R.r.compileAsync(R.sc,R.cam));for(const n in cv){R[n].material.side=cv[n];R[n].material.needsUpdate=true}
 for(const o of hid)o.visible=false;for(const[m,par,pos]of back){par.add(m);m.position.copy(pos)}
 try{const I=ensureIVA(),h2=[];I.sc.traverse(o=>{if(!o.visible){h2.push(o);o.visible=true}});jobs.push(R.r.compileAsync(I.sc,I.cam));for(const o of h2)o.visible=false}catch(e){}
 Promise.all(jobs).catch(()=>{})}
export function draw(){if(warmT>=0){const t=performance.now();if(!warmT)warmT=t;else if(t-warmT>1500){warmT=-1;warm(R3)}}const R=R3,B=S.body,cv=$('#fc3'),w=cv.clientWidth,h=cv.clientHeight;GS.SA=shipAbs();const[sx,sy]=GS.SA,rr=Math.hypot(S.rx,S.ry),alt=rr-B.R,ux=S.rx/rr,uy=S.ry/rr;
 SUN.set(-sx,-sy,0).normalize();if(!PL_U.value)PL_U.value=new THREE.Vector3();PL_U.value.set(-sx,-sy,0);
 R.r.setSize(w,h,false);R.cam.aspect=w/h;R.cam.near=GS.map?Math.max(.1,GS.mapD*1e-6):.1;R.cam.far=GS.map?Math.max(3e9,GS.mapD*40):3e9;R.cam.updateProjectionMatrix();
 const tp=bpos(T,GS.t),mp=bpos(M,GS.t);R.tG.position.set(tp[0]-sx,tp[1]-sy,0);R.tG.rotation.z=T.spin*GS.t;R.mG.position.set(mp[0]-sx,mp[1]-sy,0);R.mG.rotation.z=M.spin*GS.t;
 for(const o of R.plan){const p=bpos(o.b,GS.t);o.g.position.set(p[0]-sx,p[1]-sy,0);o.g.rotation.z=o.b.spin*GS.t}R.star.position.set(-sx,-sy,0);R.starG.position.set(-sx,-sy,0);R.starG.visible=GS.map;R.starG.scale.setScalar(Math.max(CETI.R*14,GS.mapD*.05));
 const sig=GS.stack.map(q=>q.id+(q.open?'o':'')).join()+GS.PAINT.b+GS.PAINT.s;if(sig!==R.sig){if(R.rk){R.shipC.remove(R.rk);disposeG(R.rk)}R.rk=rocketGroup(GS.stack);R.shipC.add(R.rk);R.sig=sig}animDep(R.rk,S.legT||0,S.solT||0,S.solBrk);
 R.shipC.visible=!S.dead;R.shipC.rotation.set(0,0,S.ang-PI/2);const bot=PARTS[GS.stack[GS.stack.length-1].id],fl=S.th?(S.srbOn?1:S.thr):0;
 const pr=B.atm?Math.exp(-Math.max(0,alt)/B.atm.H):0,tt=performance.now()/1000;
 R.flame.visible=R.core.visible=fl>0&&!S.dead;if(fl>0){const srb=bot.k==='srb',nw=bot.w*.82,ex=1+3.2*(1-pr),L=nw*(srb?9:7)*(.6+.4*fl)*(1+1.6*(1-pr)),j=1+.03*Math.sin(tt*53);
  R.flame.scale.set(nw*j,L,nw*j);R.flame.geometry.parameters;R.flame.position.y=-S.H/2+.05;R.core.scale.set(nw*.55,L*(.35+.25*pr),nw*.55);R.core.position.y=-S.H/2+.05;
  for(const m of[R.flame,R.core]){const u=m.material.uniforms;u.uT.value=tt;u.uK.value=(srb?1.4:1)*(.45+.55*fl)*(.35+.65*pr+.15);u.uDia.value=pr>.25&&!srb?.9*pr:0;u.uL.value=L/nw*2.2}
  R.flame.scale.x=R.flame.scale.z=nw*ex*j;R.flame.material.uniforms.uK.value*=1/Math.sqrt(ex);if(eng().orb){R.flame.scale.x*=1.8;R.flame.scale.z*=1.8;R.flame.scale.y*=2.6;R.core.scale.y*=2;R.flame.material.uniforms.uK.value*=1.6}}
 {const e2=eng(),L=[];if(!S.dead)for(const i of e2.side){const q=GS.stack[i],P=PARTS[q.id];if(q.f>0&&(P.solid||S.thr>0))L.push([i,P])}R.sfl=R.sfl||[];while(R.sfl.length<L.length*2){const m=R.flame.clone();R.flame.parent.add(m);R.sfl.push(m)}
  R.sfl.forEach((m,k)=>{const it=L[k>>1];if(!it){m.visible=false;return}m.visible=true;const[i,P]=it,sd=k%2?1:-1,nw=(P.sW||1.5)*.66,Lh=nw*(P.solid?9:7)*(1+1.4*(1-pr))*(P.solid?1:.6+.4*S.thr),j=1+.04*Math.sin(tt*47+k);m.position.set(sd*SIDEOFF(P),sideY(i)-P.sH+.05,0);m.scale.set(nw*j*(1+2*(1-pr)),Lh,nw*j*(1+2*(1-pr)))})}
 R.chute.visible=S.chute==='open'&&!S.dead;if(R.chute.visible){const k=Math.max(.15,S.ck),cw=1+7*k;R.chute.children[0].scale.set(cw/2,cw*.4,cw/2);R.chute.children[1].scale.set(cw/2,2+6*k,cw/2);R.chute.position.y=S.H/2+2+6*k}
 const svx=B.spin?-B.spin*S.ry:0,svy=B.spin?B.spin*S.rx:0,avx=S.vx-svx,avy=S.vy-svy,av=Math.hypot(avx,avy);
 R.glow.visible=S.flux>.04&&!S.dead&&av>1;if(R.glow.visible){const k=Math.min(1.4,(S.flux-.04)*3),wd=Math.max(...GS.stack.map(q=>PARTS[q.id].w))*.62,dir=new THREE.Vector3(avx/av,avy/av,0),ax=new THREE.Vector3(Math.cos(S.ang),Math.sin(S.ang),0),lead=ax.dot(dir)>0?1:-1;R.glow.scale.set(wd,S.H*(.6+.5*k),wd);R.glow.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);R.glow.position.copy(ax).multiplyScalar(lead*S.H*.5).addScaledVector(dir,wd*.3);
  const u=R.glow.material.uniforms;u.uT.value=tt;u.uK.value=k;u.uDia.value=0;u.uL.value=4}
 for(const d of GS.debris){if(!d.mesh){d.mesh=d.shell?shellHalf(d.shell):rocketGroup(d.st);R.debG.add(d.mesh)}const b=bpos(d.body,GS.t);d.mesh.position.set(b[0]+d.rx-sx,b[1]+d.ry-sy,0);d.mesh.rotation.set(0,0,d.ang-PI/2)}
 for(const m of [...R.debG.children])if(!GS.debris.some(d=>d.mesh===m)){R.debG.remove(m);disposeG(m)}
 pb('draw.particles');fillP(R.smoke,GS.fx.filter(p=>!p.add),sx,sy);fillP(R.fire,GS.fx.filter(p=>p.add),sx,sy);pe('draw.particles');const ps=h/(2*Math.tan(R.cam.fov*PI/360))*R.r.getPixelRatio();R.smoke.material.uniforms.uScale.value=R.fire.material.uniforms.uScale.value=ps;
 const cam=R.cam;if(R.rk){const pi=GS.stack.findIndex(q=>q.id==='pod');R.rk.children.forEach((c,i)=>{c.visible=c.userData.shell?!(GS.iva&&!GS.map):!(GS.iva&&!GS.map&&i<=pi)})}
 if(R.evaG)R.evaG.visible=false;rovDraw(R);if(rovA&&!GS.map&&!S.dead&&R.rovG&&R.rovG.visible)rovCam(R);else if(eva&&!GS.map&&!S.dead&&R.evaG)evaCam(R,w,h,ux,uy,rr);else if(GS.iva&&!GS.map&&!S.dead&&IVA)ivaCams(R,w,h,sunAt(sx,sy,0),.5);else if(!GS.map&&GS.rcam>0&&!S.dead&&shipCam(R)){}else if(!GS.map){cam.fov=50;{const mn=(1.5-alt)/GS.camD;if(!B.star&&Math.sin(GS.camP)<mn)GS.camP=Math.asin(clamp(mn,-1,1))}// keep the camera above the ground
 const ex=uy,ey=-ux,cp=Math.cos(GS.camP),spp=Math.sin(GS.camP);cam.position.set(GS.camD*(cp*Math.sin(GS.camY)*ex+spp*ux),GS.camD*(cp*Math.sin(GS.camY)*ey+spp*uy),GS.camD*cp*Math.cos(GS.camY));cam.up.set(ux,uy,0);cam.lookAt(0,0,0)}
 else{cam.fov=50;const b=mapFocus(),tx=b[0]-sx,ty=b[1]-sy,cp=Math.cos(GS.mapP);cam.position.set(tx+GS.mapD*cp*Math.cos(GS.mapY),ty+GS.mapD*cp*Math.sin(GS.mapY),GS.mapD*Math.sin(GS.mapP));cam.up.set(0,0,1);cam.lookAt(tx,ty,0)}
 // light and air at the camera
 const cw=new THREE.Vector3().copy(cam.position),cax=sx+cw.x,cay=sy+cw.y,caz=cw.z,shipSun=sunAt(sx,sy,0),camSun=sunAt(cax,cay,caz);
 const tc=Math.hypot(cax-tp[0],cay-tp[1],caz),calt=tc-T.R,inAir=calt<70000,local=!GS.map&&B===T&&alt<25000;
 const gS=local?shipSun:[1,1,1];R.sun.color.setRGB(gS[0],gS[1],gS[2]);R.sun.intensity=2.1*LI;R.sun.position.set(SUN.x*600,SUN.y*600,SUN.z*600);R.sun.target.position.set(0,0,0);
 const sb=Math.max(10,S.H*.9+(alt<200?60:0));Object.assign(R.sun.shadow.camera,{left:-sb,right:sb,top:sb,bottom:-sb});R.sun.shadow.camera.updateProjectionMatrix();
 if(rovA&&R.rovG&&R.rovG.visible&&!GS.map){const p=R.rovG.position;R.sun.target.position.copy(p);R.sun.position.set(p.x+SUN.x*600,p.y+SUN.y*600,p.z+SUN.z*600);Object.assign(R.sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30});R.sun.shadow.camera.updateProjectionMatrix()}
 SUNK.value.setRGB(shipSun[0]/gS[0]||0,shipSun[1]/gS[1]||0,shipSun[2]/gS[2]||0);
 const day=(shipSun[0]+shipSun[1]+shipSun[2])/3,airK=B.atm?clamp(1-alt/B.atm.top,0,1):0,skyK=day*airK;
 R.hemi.intensity=(.05+.55*skyK)*LI;R.hemi.color.setRGB(.55+.4*(1-shipSun[2]),.68,.85);envK(GS.map?.15:.08+.9*skyK);
 for(const m of[R.pT,R.mT,R.pM,R.mM])m.envMapIntensity=local?.15+.85*skyK:0;
 const cr=calt/1000,rho=inAir?Math.exp(-Math.max(0,cr)/A_HR):0,csun=(camSun[0]+camSun[1]+camSun[2])/3;
 R.sc.fog.density=!GS.map&&inAir&&B===T?Math.sqrt(rho)*2.4e-5:0;R.sc.fog.color.setRGB((.35+.35*camSun[0])*csun+.004,(.42+.3*camSun[1])*csun+.006,(.55+.25*camSun[2])*csun+.012);
 {const C=PLC[B.name],ins=!GS.map&&C&&alt<B.atm.top;if(ins){const k=Math.exp(-Math.max(0,alt)/B.atm.H),d=.04+.96*day;R.sc.background.setRGB(C.sky[0]*d*airK,C.sky[1]*d*airK,C.sky[2]*d*airK);R.sc.fog.color.setRGB(C.sky[0]*d,C.sky[1]*d,C.sky[2]*d);R.sc.fog.density=Math.sqrt(k)*C.fog}else R.sc.background.setRGB(0,0,0);
  for(const o of R.plan)if(o.cl){const ins=B===ZIN&&alt<42000&&!GS.map;o.cl.material.uniforms.uAlpha.value=ins?.9:.97;o.cl.material.side=ins?THREE.BackSide:THREE.FrontSide}}
 const outside=calt>=69000||GS.map;R.atm.material.side=outside?THREE.FrontSide:THREE.BackSide;R.atm.renderOrder=outside?5:2;R.atm.material.uniforms.uCenter.value.set(tp[0]-sx,tp[1]-sy,0);
 R.cloud.visible=B===T&&(GS.map||calt>0);const cu=R.cloud.material.uniforms;cu.uT.value=GS.t;cu.uSunC.value.setRGB(2.4*gS[0],2.4*gS[1],2.4*gS[2]);cu.uAmb.value.setRGB(.008+.3*skyK,.01+.34*skyK,.014+.4*skyK);
 pb('draw.clouds');updCumulus(R,cw,tp,sx,sy,camSun,skyK,gS);pe('draw.clouds');if(GS.iva&&IVA)IVA.sc.children.find(o=>o.isHemisphereLight).intensity=(.08+.3*skyK)*LI;
 for(const P of[R.smoke,R.fire]){const u=P.material.uniforms;u.uSunC.value.setRGB(3*shipSun[0],3*shipSun[1],3*shipSun[2]);u.uAmb.value.setRGB(.05+.35*skyK,.055+.4*skyK,.06+.48*skyK)}
 R.site.visible=B===T&&alt<40000&&!GS.map;R.stars.material.opacity=clamp(1-rho*3-csun*rho*8,0,1)*(GS.map?1:.85);R.stars.position.copy(cam.position);
 const sd=1e7;R.sunS.position.set(cam.position.x+SUN.x*sd,cam.position.y+SUN.y*sd,cam.position.z+SUN.z*sd);R.sunS.scale.setScalar(sd*.12);R.sunS.material.color.setRGB(6*camSun[0]+.001,5.6*camSun[1]+.001,5*camSun[2]+.001);R.sunS.visible=csun>0&&!GS.map;
 R.r.toneMappingExposure=GS.map?1:.9;pb('draw.patch');updPatch(B);pe('draw.patch');pb('draw.render');expOff(R);gpuBeg(R.r);cloudsHalf(R,cam);atmHalf(R,cam,tp);renderBands(R.r,R.sc,cam);if(GS.iva&&!GS.map&&!S.dead&&IVA){R.r.autoClear=false;R.r.state.buffers.depth.setMask(true);R.r.clearDepth();const sk=SUNK.value.clone();SUNK.value.setRGB(1,1,1);R.r.render(IVA.sc,IVA.cam);SUNK.value.copy(sk);R.r.autoClear=true}gpuEnd();expOn();pe('draw.render');
 pb('draw.overlay2d');
 let w2,h2;[GS.ctx,w2,h2]=fit($('#fc'));GS.W=w2;GS.H=h2;GS.ctx.clearRect(0,0,GS.W,GS.H);
 if(GS.map&&!S.dead){const bb=bpos(B,GS.t),el=elems(S.rx,S.ry,S.vx,S.vy,B.mu),lim=B.par?B.soi:1e13,OC='#8fd0ff',PC='#f0b46a',NC='#ff9a5a',pxm=GS.H/(2*Math.tan(R.cam.fov*PI/360)*GS.mapD);GS.MAPHIT=[];
  for(const b of BODIES){if(!b.par)continue;const pp=bpos(b.par,GS.t),bp=bpos(b,GS.t);if(b.a*pxm<8)continue;ringW(pp[0],pp[1],b.a,b===GS.TGT?'rgba(255,214,120,.5)':'rgba(255,255,255,.14)');if(b.soi*pxm>10)ringW(bp[0],bp[1],b.soi,'rgba(200,205,215,.28)',[4,6])}
  conic(el,bb[0],bb[1],B.R,lim,OC,Math.atan2(S.ry,S.rx),el.h);
  const big=(el.e<1?el.ra:B.soi)*pxm>40;if(big&&el.rp>B.R)mark(bb[0]+el.rp*Math.cos(el.w),bb[1]+el.rp*Math.sin(el.w),'Pe '+fd(el.rp-B.R),OC);
  if(big&&el.e<1&&el.ra<lim)mark(bb[0]-el.ra*Math.cos(el.w),bb[1]-el.ra*Math.sin(el.w),'Ap '+fd(el.ra-B.R),OC);
  const drawPred=(P,col,dash,lab)=>{if(!P)return;GS.ctx.setLineDash(dash);for(let i=1;i<P.segs.length;i++){const sg=P.segs[i],o=bpos(sg.body,GS.t);GS.ctx.strokeStyle=col;GS.ctx.lineWidth=1.6;GS.ctx.beginPath();let pen=false;for(const pt of sg.pts){const q=ts(o[0]+pt[0],o[1]+pt[1]);if(!q){pen=false;continue}pen?GS.ctx.lineTo(q[0],q[1]):GS.ctx.moveTo(q[0],q[1]);pen=true}GS.ctx.stroke()}GS.ctx.setLineDash([]);
   const E=P.enc;if(E){const o=bpos(E.frame,GS.t),mx=o[0]+E.cx,my=o[1]+E.cy,k=E.body,e2=elems(E.rx,E.ry,E.vx,E.vy,k.mu);ringW(mx,my,Math.max(k.R,4/pxm),col);GS.ctx.setLineDash(dash);conic(e2,mx,my,k.R,k.soi,col,Math.atan2(E.ry,E.rx),e2.h);GS.ctx.setLineDash([]);
    mark(mx+E.rx,my+E.ry,lab+k.name+(e2.rp<k.R?': impact':' · Pe '+fd(e2.rp-k.R))+' · in '+fdur(E.tt-GS.t),col)}};
  drawPred(GS.pred,PC,[],'Encounter ');
  const ni=S.node&&!S.node.lock?nodeInfo():null;if(ni){const e3=elems(...ni.post,B.mu);GS.ctx.setLineDash([7,5]);conic(e3,bb[0],bb[1],B.R,lim,NC,Math.atan2(ni.st[1],ni.st[0]),e3.h);GS.ctx.setLineDash([]);
   if(e3.rp>B.R)mark(bb[0]+e3.rp*Math.cos(e3.w),bb[1]+e3.rp*Math.sin(e3.w),'New Pe '+fd(e3.rp-B.R),NC);if(e3.e<1&&e3.ra<lim)mark(bb[0]-e3.ra*Math.cos(e3.w),bb[1]-e3.ra*Math.sin(e3.w),'New Ap '+fd(e3.ra-B.R),NC);
   const q=ts(bb[0]+ni.st[0],bb[1]+ni.st[1]);if(q){GS.ctx.strokeStyle='#6fa8ff';GS.ctx.lineWidth=2;GS.ctx.beginPath();GS.ctx.arc(q[0],q[1],7,0,7);GS.ctx.stroke();GS.ctx.fillStyle='#6fa8ff';GS.ctx.beginPath();GS.ctx.arc(q[0],q[1],2.5,0,7);GS.ctx.fill()}
   drawPred(GS.nodePred,NC,[7,5],'Planned: ')}
  for(const b of BODIES){const bp=bpos(b,GS.t),q=ts(bp[0],bp[1]);if(!q)continue;if(b.par&&b.par.par&&b.a*pxm<6&&b!==B)continue;const rp=b.R*pxm;GS.MAPHIT.push({b,x:q[0],y:q[1]});
   if(rp<5){GS.ctx.fillStyle=b.star?'#ffd27a':b.col;GS.ctx.beginPath();GS.ctx.arc(q[0],q[1],b.star?6:4,0,7);GS.ctx.fill()}
   if(rp<80){GS.ctx.fillStyle=b===GS.TGT?'#ffd678':'rgba(230,235,245,.85)';GS.ctx.font='600 12px "Barlow Semi Condensed",sans-serif';GS.ctx.textAlign='left';GS.ctx.fillText(b.name.toUpperCase()+(b===GS.TGT?' · TARGET':''),q[0]+Math.max(8,rp+5),q[1]+4)}}
  const q=ts(sx,sy);if(q){GS.ctx.strokeStyle='#ffffff';GS.ctx.lineWidth=1.5;GS.ctx.beginPath();GS.ctx.moveTo(q[0],q[1]-7);GS.ctx.lineTo(q[0]+6,q[1]+5);GS.ctx.lineTo(q[0]-6,q[1]+5);GS.ctx.closePath();GS.ctx.stroke()}
  if(!S.landed&&!S.node){GS.ctx.fillStyle='rgba(220,226,235,.7)';GS.ctx.font='13px "Barlow Semi Condensed",sans-serif';GS.ctx.textAlign='center';GS.ctx.fillText('Click your orbit to plan a maneuver · click a world to target it · scroll to zoom out to the whole system',GS.W/2,GS.H-90)}}
 drawDial();pe('draw.overlay2d')}
function drawDial(){const cv=$('#dial'),c=cv.getContext('2d'),D=cv.width/2,R=D*.86;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);const cx=D,cy=D;
 const bz=c.createRadialGradient(cx,cy-D*.3,D*.2,cx,cy,D);bz.addColorStop(0,'#3a3e45');bz.addColorStop(1,'#15171b');c.fillStyle=bz;c.beginPath();c.arc(cx,cy,D-1,0,7);c.fill();
 c.save();c.beginPath();c.arc(cx,cy,R,0,7);c.clip();
 let th=PI/2,s=1,hdg=90;if(S&&!S.dead){const phi=Math.atan2(S.ry,S.rx),rel=Math.atan2(Math.sin(S.ang-phi),Math.cos(S.ang-phi));th=PI/2-Math.abs(rel);s=rel<=0?1:-1;hdg=rel<=0?90:270}
 const hy=cy+R*Math.sin(th);c.fillStyle='#3f6f9c';c.fillRect(0,0,cv.width,cv.height);if(Math.abs(th)<PI/2+.001){c.fillStyle='#6b4e33';c.fillRect(0,hy,cv.width,cv.height)}
 c.strokeStyle='rgba(255,255,255,.85)';c.fillStyle='rgba(255,255,255,.85)';c.font=`600 ${Math.round(R*.13)}px "Barlow Semi Condensed",sans-serif`;c.textAlign='left';c.textBaseline='middle';
 for(let e=-80;e<=80;e+=10){const d=th-e*PI/180;if(Math.abs(d)>=PI/2)continue;const y=cy+R*Math.sin(d),wl=(e===0?R:e%30===0?R*.42:R*.24)*Math.cos(d);c.lineWidth=e===0?2:1;c.beginPath();c.moveTo(cx-wl,y);c.lineTo(cx+wl,y);c.stroke();if(e&&e%30===0)c.fillText(Math.abs(e),cx+wl+4,y)}
 c.textAlign='center';c.fillText(hdg,cx,Math.min(cy+R*.92,Math.max(cy-R*.92,hy-R*.1)));
 const sh=c.createRadialGradient(cx-R*.35,cy-R*.4,R*.1,cx,cy,R);sh.addColorStop(0,'rgba(255,255,255,.18)');sh.addColorStop(.6,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=sh;c.fillRect(0,0,cv.width,cv.height);
 if(S&&!S.dead){const pt=(a)=>{const d=Math.atan2(Math.sin(a-S.ang),Math.cos(a-S.ang));return Math.abs(d)<PI/2?cy-R*Math.sin(d*s):null};const v=Math.hypot(S.vx,S.vy),r=R*.11;
  if(v>1){const va=Math.atan2(S.vy,S.vx);let y=pt(va);c.strokeStyle='#d8f05a';c.lineWidth=2;if(y!=null){c.beginPath();c.arc(cx,y,r,0,7);c.moveTo(cx,y-r);c.lineTo(cx,y-r*1.8);c.moveTo(cx-r,y);c.lineTo(cx-r*1.8,y);c.moveTo(cx+r,y);c.lineTo(cx+r*1.8,y);c.stroke()}
   y=pt(va+PI);if(y!=null){c.beginPath();c.arc(cx,y,r,0,7);c.moveTo(cx-r*.7,y-r*.7);c.lineTo(cx+r*.7,y+r*.7);c.moveTo(cx+r*.7,y-r*.7);c.lineTo(cx-r*.7,y+r*.7);c.stroke()}}
  if(S.node&&S.node.rem){const y=pt(Math.atan2(S.node.rem[1],S.node.rem[0]));if(y!=null){c.strokeStyle='#6fa8ff';c.lineWidth=2.5;c.beginPath();c.arc(cx,y,r*1.1,0,7);c.stroke()}}}
 c.restore();c.strokeStyle='#e8892f';c.lineWidth=3;c.lineJoin='round';const k=R*.28;c.beginPath();c.moveTo(cx-k*1.6,cy);c.lineTo(cx-k*.6,cy);c.lineTo(cx-k*.3,cy+k*.4);c.lineTo(cx,cy);c.lineTo(cx+k*.3,cy+k*.4);c.lineTo(cx+k*.6,cy);c.lineTo(cx+k*1.6,cy);c.stroke();
 c.strokeStyle='rgba(255,255,255,.15)';c.lineWidth=1;c.beginPath();c.arc(cx,cy,R+1,0,7);c.stroke()}
