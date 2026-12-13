// 3D models of parts, whole rockets, hull cameras and fairing shells
import * as THREE from 'three';
import { GS } from '../state.js';
import { PI } from '../util.js';
import { PARTS, SIDEOFF, shellR } from '../parts/parts.js';
import { hgt } from '../parts/career.js';
import { cyl, cylT, lathe, mat } from './materials.js';
import { S, toast } from '../flight/ship.js';
import { toggleIVA } from '../crew/cabin.js';
import { toggleMap } from '../ui/hud.js';

export function partMesh(id,hi,lo={}){const P=PARTS[id],g=new THREE.Group(),w=P.w,h=P.h,r=w/2,Bc=GS.PAINT.b,Sc=GS.PAINT.s,E=hi?{emissive:'#164f73'}:{},DS={side:THREE.DoubleSide};
 const add=(geo,col,y=0,o={})=>{const m=new THREE.Mesh(geo,mat(col,Object.assign({},E,o)));m.position.y=y;g.add(m);return m};
 const metal={metalness:.85,roughness:.35},dark='#2d3036';
 switch(P.mk||P.k){
 case'vac':add(cyl(w*.3,w*.33,h*.18),'#4a4e55',h*.41,metal);add(cyl(w*.1,w*.14,h*.1),'#6a6f78',h*.28,metal);add(lathe([[w*.14,h*.23],[w*.16,h*.17],[w*.26,0],[w*.38,-h*.25],[r*1.02,-h/2]]),'#3a3634',0,{metalness:.7,roughness:.45,side:THREE.DoubleSide});add(cyl(r*1.02+.01,r*1.02+.01,.05),'#8d9299',-h/2+.025,metal);break;
 case'ion':add(cyl(r*.7,r*.8,h*.5),'#c9ced6',h*.25,{tex:'foil',metalness:1,roughness:.3});add(cyl(r*.82,r*.82,h*.5,32,true),'#55595f',-h*.25,Object.assign({},metal,DS));add(cyl(r*.78,r*.78,.02),'#2a3a8a',-h/2+.03,{emissive:'#3a5cff',roughness:.4});break;
 case'legs':{add(cylT(r,r,h),'#4a4f58',0,{tex:'panel',metalness:.4});for(let i=0;i<3;i++){const a=(lo.ang??PI/2)+i*2*PI/3,o=new THREE.Group();o.position.set(Math.cos(a)*(r+.05),h*.3,Math.sin(a)*(r+.05));o.rotation.y=-a;const pv=new THREE.Group();pv.userData.dep='leg';o.add(pv);g.add(o);
  const L=2.1+(lo.ext||0),st=new THREE.Mesh(cyl(.06,.05,L,8),mat('#b8bec7',Object.assign({},E,metal)));st.position.y=-L/2;pv.add(st);const ft=new THREE.Mesh(cyl(.22,.26,.07,12),mat('#6a6f78',Object.assign({},E,metal)));ft.position.y=-L;pv.add(ft)}break}
 case'solar':{add(cylT(r,r,h),'#3b4049',0,{tex:'panel',metalness:.4});const cm=mat('#16244f',Object.assign({},E,{metalness:.6,roughness:.25,emissive:hi?'#164f73':'#020615'}));for(const a of[0,PI]){const o=new THREE.Group();o.position.set(Math.cos(a)*(r+.04),0,Math.sin(a)*(r+.04));o.rotation.y=-a;const pv=new THREE.Group();pv.userData.dep='sol';o.add(pv);g.add(o);
  for(let k=0;k<3;k++){const pn=new THREE.Mesh(new THREE.BoxGeometry(.95,.03,.85),cm);pn.position.x=.08+.5+k*1.0;pv.add(pn)}const bm=new THREE.Mesh(new THREE.BoxGeometry(3.05,.05,.06),mat('#8d9299',Object.assign({},E,metal)));bm.position.x=1.55;pv.add(bm)}break}
 case'les':{add(lathe([[0,h/2],[.12,h/2-.2],[.2,h/2-.42]]),'#e8e6e0',0,{roughness:.5});add(cyl(.2,.2,.8,24),'#c8352b',h/2-.82,{roughness:.5});add(cyl(.205,.205,.06,24),'#e8e6e0',h/2-.62,{roughness:.5});add(cyl(.2,.23,.14,24),'#3a3c40',h/2-1.29,metal);
  for(let i=0;i<4;i++){const a=i*PI/2+PI/4,nz=add(cyl(.035,.075,.2,10),'#2d3036',h/2-1.38,metal);nz.position.x=Math.cos(a)*.17;nz.position.z=Math.sin(a)*.17;nz.rotation.set(Math.sin(a)*.45,0,-Math.cos(a)*.45)}
  const y0=h/2-1.36,y1=-h/2+.05;for(let i=0;i<4;i++){const a=i*PI/2,ax=Math.cos(a),az=Math.sin(a),pA=new THREE.Vector3(ax*.16,y0,az*.16),pB=new THREE.Vector3(ax*.34,y1,az*.34),L=pA.distanceTo(pB),m=add(cyl(.022,.022,L,6),'#b8bec7',0,metal);m.position.copy(pA).add(pB).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),pB.clone().sub(pA).normalize())}
  add(cyl(.37,.37,.06,32),'#8d9299',-h/2+.03,metal);break}
 case'rover':{add(cyl(r,r,.08),'#4a4f58',h/2-.04,metal);add(cyl(r,r,.08),'#4a4f58',-h/2+.04,metal);for(let i=0;i<4;i++){const a=i*PI/2+PI/4,st=add(cyl(.03,.03,h-.1,6),'#8d9299',0,metal);st.position.x=Math.cos(a)*(r-.07);st.position.z=Math.sin(a)*(r-.07)}
  add(new THREE.BoxGeometry(1.1,.3,.78),'#e6e4dd',.12,{roughness:.6});add(new THREE.BoxGeometry(.95,.03,.62),'#16244f',.29,{metalness:.6,roughness:.3});
  for(const xx of[-.4,0,.4])for(const zz of[-.42,.42]){const wh=add(cyl(.17,.17,.12,14),'#26282b',-.22,{roughness:.9,metalness:0});wh.rotation.x=PI/2;wh.position.x=xx;wh.position.z=zz}break}
 case'bat':add(cylT(r,r,h),'#2a2d33',0,{roughness:.6});add(cyl(r+.01,r+.01,.07),'#e8c23a',0,{roughness:.5});break;
 case'fair':add(lathe([[0,h/2],[r*.35,h*.38],[r*.72,h*.15],[r*.95,-h*.15],[r,-h/2]]),'#efefea',0,Object.assign({tex:'panel'},DS));add(cyl(r+.006,r+.006,.08),'#8d9299',-h/2+.04,metal);break;
 case'tank':add(cylT(r,r,h),Bc,0,{tex:'panel'});add(cyl(r+.006,r+.006,.2),Sc,0,{roughness:.5});add(cyl(r+.01,r+.01,.07),'#8d9299',h/2-.035,metal);add(cyl(r+.01,r+.01,.07),'#8d9299',-h/2+.035,metal);break;
 case'pod':{add(cylT(.34,r,h),Bc,0,{tex:'panel'});add(cyl(r+.01,r+.01,.1),'#2a2420',-h/2+.05,{roughness:.95});add(cyl(.36,.36,.12),'#9aa0a8',h/2-.06,metal);
  {const hz=add(new THREE.BoxGeometry(.34,.4,.02),Bc,-.05,{roughness:.5});hz.position.z=.555;hz.rotation.x=-.19;const wd=add(new THREE.BoxGeometry(.11,.09,.03),'#06080c',.02,{roughness:.05,metalness:.3});wd.position.z=.55;wd.rotation.x=-.19;for(const a of[-.9,.9]){const w2=add(new THREE.BoxGeometry(.09,.075,.03),'#06080c',.12,{roughness:.05,metalness:.3});w2.position.x=Math.sin(a)*.49;w2.position.z=Math.cos(a)*.49;w2.rotation.y=a;w2.rotation.x=-.19}}}break;
 case'probe':add(cyl(r-.18,r,h,8),'#ffffff',0,{tex:'foil',metalness:1,roughness:.32});add(cyl(.025,.025,.7,6),'#c9ced6',h/2+.35,metal);break;
 case'chute':add(lathe([[0,h/2],[r*.6,h*.38],[r*.92,h*.05],[r,-h/2]]),'#d9d4c7',0,{roughness:.9,side:THREE.DoubleSide});add(cyl(r+.005,r+.005,.06),'#8d9299',-h/2+.03,metal);break;
 case'nose':add(lathe([[0,h/2],[r*.42,h*.28],[r*.78,-h*.08],[r,-h/2]]),Bc,0,Object.assign({tex:'panel'},DS));add(cyl(r+.006,r+.006,.08),'#8d9299',-h/2+.04,metal);break;
 case'fins':{add(cylT(r,r,h),Bc,0,{tex:'panel'});const sh=new THREE.Shape();sh.moveTo(0,-h/2);sh.lineTo(.9,-h/2);sh.lineTo(.55,-h/2+.25);sh.lineTo(0,h/2-.02);sh.closePath();const geo=new THREE.ExtrudeGeometry(sh,{depth:.04,bevelEnabled:true,bevelSize:.01,bevelThickness:.01,bevelSegments:1});geo.translate(0,0,-.02);
  for(let i=0;i<4;i++){const f=new THREE.Mesh(geo,mat('#9aa0a8',Object.assign({},E,{metalness:.7,roughness:.4}))),a=i*PI/2+PI/4;f.position.set(Math.cos(a)*(r-.01),0,Math.sin(a)*(r-.01));f.rotation.y=-a;g.add(f)}}break;
 case'dec':add(cyl(r,r,h),'#3b3f46',0,metal);add(cyl(r+.008,r+.008,.04),'#c8a52a',0,{roughness:.6});break;
 case'fbase':add(cyl(r*1.02,r*1.05,h),'#8d9299',0,metal);add(cyl(r*1.06,r*1.06,.05),'#efefea',h/2-.025,{roughness:.5});break;
 case'orb':add(cyl(w*.36,w*.4,h*.28),'#3e4a5c',h*.36,metal);add(cyl(w*.14,w*.2,h*.1),'#6a6f78',h*.17,metal);add(lathe([[w*.2,h*.12],[w*.24,h*.02],[w*.36,-h*.2],[w*.46,-h*.38],[r*1.05,-h/2]]),'#ffffff',0,{tex:'bell',metalness:.9,roughness:.35,side:THREE.DoubleSide});add(cyl(r*1.05+.01,r*1.05+.01,.06),'#4fa8ff',-h/2+.03,{emissive:'#2a7fff',roughness:.4});break;
 case'hawk':add(cyl(w*.36,w*.4,h*.32),'#4d4f55',h*.34,metal);add(cyl(w*.37,w*.37,.07),'#c0392b',h*.5-.06,{roughness:.5});add(cyl(w*.14,w*.2,h*.12),'#6a6f78',h*.13,metal);add(lathe([[w*.2,h*.08],[w*.22,h*.02],[w*.32,-h*.2],[w*.44,-h*.38],[r*1.02,-h/2]]),'#ffffff',0,{tex:'bell',metalness:.9,roughness:.4,side:THREE.DoubleSide});break;
 case'valiant':add(cyl(w*.28,w*.3,h*.14),'#4a4e55',h*.43,metal);add(cyl(w*.09,w*.12,h*.08),'#6a6f78',h*.32,metal);add(lathe([[w*.12,h*.28],[w*.15,h*.22],[w*.24,h*.05],[w*.36,-h*.2],[r*1.04,-h/2]]),'#2f3640',0,{metalness:.8,roughness:.35,side:THREE.DoubleSide});add(cyl(r*1.04+.01,r*1.04+.01,.05),'#d4a640',-h/2+.025,metal);break;
 case'kolibri':add(cyl(w*.3,w*.34,h*.35),'#6a6f78',h*.32,metal);add(lathe([[w*.14,h*.15],[w*.18,0],[w*.3,-h*.3],[r*.95,-h/2]]),'#c9ced6',0,{metalness:.95,roughness:.3,side:THREE.DoubleSide});break;
 case'frontier':{add(cyl(r*.95,r,h*.28),'#3a3f47',h*.36,metal);add(cyl(r*.96,r*.96,.06),'#e0b030',h*.5-.05,{roughness:.5});add(cyl(r*.3,r*.3,h*.22),'#6a6f78',h*.13,metal);for(let k=0;k<3;k++){const a=k*2*PI/3,b=add(lathe([[w*.08,h*.2],[w*.1,h*.12],[w*.16,-h*.15],[w*.22,-h*.5]]),'#ffffff',0,{tex:'bell',metalness:.9,roughness:.38,side:THREE.DoubleSide});b.position.x=Math.cos(a)*r*.46;b.position.z=Math.sin(a)*r*.46}}break;
 case'peregrine':add(cyl(w*.3,w*.36,h*.3),'#2b2f36',h*.35,metal);add(cyl(w*.12,w*.16,h*.12),'#8d9299',h*.15,metal);add(lathe([[w*.16,h*.1],[w*.19,h*.03],[w*.3,-h*.2],[w*.42,-h*.4],[r,-h/2]]),'#1f2126',0,{metalness:.7,roughness:.3,side:THREE.DoubleSide});add(cyl(r+.01,r+.01,.05),'#4fa8ff',-h/2+.025,{emissive:'#2a6fff',roughness:.4});break;
 case'side':{add(cyl(r,r,h),'#3b3f46',0,metal);add(cyl(r+.008,r+.008,.05),'#d0602a',0,{roughness:.6});const sd0=P.side||[];if(sd0.length){const off=SIDEOFF(P);let H2=0;for(const i2 of sd0)H2+=PARTS[i2].h;
  for(const sd of[-1,1]){const sg=new THREE.Group();let yy=h/2;for(const i2 of sd0){const m=partMesh(i2,hi);m.position.y=yy-PARTS[i2].h/2;yy-=PARTS[i2].h;sg.add(m)}sg.position.x=sd*off;g.add(sg);
   for(const dy of[-.12,-Math.max(.3,H2*.7)]){const b=add(new THREE.BoxGeometry(Math.max(.1,off-.75-(P.sW||1.5)/2+.12),.09,.09),'#5a5f68',h/2+dy,metal);b.position.x=sd*(.75+(off-(P.sW||1.5)/2))/2}}}}break;
 case'eng':add(cyl(w*.33,w*.36,h*.3),'#4a4e55',h*.35,metal);add(cyl(w*.12,w*.18,h*.12),'#6a6f78',h*.16,metal);add(lathe([[w*.18,h*.12],[w*.2,h*.05],[w*.3,-h*.18],[w*.42,-h*.38],[r,-h/2]]),'#ffffff',0,{tex:'bell',metalness:.9,roughness:.38,side:THREE.DoubleSide});break;
 case'srb':add(cylT(r,r,h-.6),'#f0f0ec',.3,{tex:'panel'});for(let i=0;i<4;i++)add(cyl(r+.012,r+.012,.06),'#8d9299',h/2-.4-i*1.1,metal);add(lathe([[w*.24,-h/2+.6],[w*.3,-h/2+.3],[w*.38,-h/2]]),'#222326',0,{roughness:.8,side:THREE.DoubleSide});break;
 case'shield':{add(cyl(r,r,h*.5),'#25201c',h*.25,{roughness:.95});const m=add(new THREE.SphereGeometry(r,32,8,0,PI*2,PI/2,PI/2),'#1d1916',0,{roughness:.98});m.scale.y=h*.6/r}break;
 case'antenna':{add(cyl(.02,.03,h,8),'#c9ced6',0,metal);const d=add(new THREE.SphereGeometry(.4,24,8,0,PI*2,0,.7),'#e6e8eb',h*.1,{side:THREE.DoubleSide,roughness:.35});d.rotation.x=PI;add(new THREE.SphereGeometry(.04,8,6),'#ff5530',h/2,{emissive:'#ff3010'})}break;
 case'sensor':add(cylT(r,r,h),'#b8bec7',0,{tex:'panel',metalness:.3});for(let i=0;i<6;i++){const a=i*PI/3,m=add(new THREE.BoxGeometry(.18,.22,.06),'#111418',0,{roughness:.15,metalness:.4});m.position.x=Math.cos(a)*(r+.02);m.position.z=Math.sin(a)*(r+.02);m.rotation.y=-a+PI/2}break;
 case'rcs':add(cylT(r,r,h),Bc,0,{tex:'panel'});for(let i=0;i<4;i++){const a=i*PI/2+PI/4,b=new THREE.Mesh(new THREE.BoxGeometry(.2,.26,.2),mat(dark,Object.assign({},E,metal)));b.position.set(Math.cos(a)*(r+.07),0,Math.sin(a)*(r+.07));b.rotation.y=-a;g.add(b);
  for(const d of[-1,1]){const n=new THREE.Mesh(cyl(.03,.055,.1,10),mat('#777c84',Object.assign({},E,metal)));n.position.set(Math.cos(a)*(r+.07),d*.17,Math.sin(a)*(r+.07));n.rotation.z=d>0?0:PI;g.add(n)}}break;
 case'mono':{for(let i=0;i<4;i++){const a=i*PI/2,s=add(cyl(.025,.025,h,6),'#8d9299',0,metal);s.position.x=Math.cos(a)*r*.86;s.position.z=Math.sin(a)*r*.86}add(cyl(r*.9,r*.9,.05),'#8d9299',h/2-.025,metal);add(cyl(r*.9,r*.9,.05),'#8d9299',-h/2+.025,metal);
  const m=add(new THREE.SphereGeometry(r*.72,32,20),'#d8dce2',0,{metalness:.9,roughness:.25});m.scale.y=Math.min(1,h*.46/(r*.72))}break}
 g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});return g}
GS.rcam=0;
export function camList(){const L=[{n:'Chase'}],H=S.H;let mw=0;for(const q of GS.stack)mw=Math.max(mw,PARTS[q.id].w);const rad=mw/2+.45;L.push({n:'Nose',p:[rad,H/2+.6],t:[0,-H/2]});
 let y=H/2,k=0;GS.stack.forEach((q,i)=>{const P=PARTS[q.id];if(P.k==='dec'&&i>0)L.push({n:'Decoupler '+(++k),p:[rad,y+1.4],t:[0,y-10],dec:1});y-=P.h});L.push({n:'Base',p:[rad,-H/2+1.2],t:[0,-H/2-25]});return L}
export function shipCam(R){const L=camList();if(GS.rcam>=L.length)GS.rcam=L.length-1;const c=L[GS.rcam];if(!c.p)return false;R.shipC.updateMatrixWorld();const V=(x,y)=>R.shipC.localToWorld(new THREE.Vector3(x,y,0)),cp=V(c.p[0],c.p[1]);
 R.cam.fov=70;R.cam.position.copy(cp);R.cam.up.copy(V(c.p[0]+1,c.p[1]).sub(cp));R.cam.lookAt(V(c.t[0],c.t[1]));R.cam.updateProjectionMatrix();return true}
export function cycleCam(){if(!S||S.dead)return;if(GS.iva)toggleIVA();if(GS.map)toggleMap();const L=camList();GS.rcam=(GS.rcam+1)%L.length;toast('Camera: '+L[GS.rcam].n+(GS.rcam?' camera':' view'))}
function shellGeo(h,r,nose,ps=0,pl=PI*2){const nl=nose?Math.min(r*2.4,Math.max(1,h*.5)):0,pts=[[r,0],[r,h],...(nose?[[r*.93,h+nl*.35],[r*.72,h+nl*.65],[r*.4,h+nl*.88],[.03,h+nl]]:[[.03,h]])];return new THREE.LatheGeometry(pts.map(([a,b])=>new THREE.Vector2(a,b)),48,ps,pl)}
let SG=null;
const shellMat=ghost=>ghost?(SG||(SG=new THREE.MeshStandardMaterial({color:'#dfe8f2',transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide,roughness:.3}))):mat('#eeeeea',{tex:'panel',side:THREE.DoubleSide});
export function shellHalf(s){const g=new THREE.Group(),m=new THREE.Mesh(shellGeo(s.h,s.r,s.nose,s.sd>0?PI:0,PI),shellMat(false));m.position.y=-s.h/2;m.castShadow=m.receiveShadow=true;g.add(m);return g}
export function rocketGroup(st,sel=-1,ghost=false){const g=new THREE.Group(),H=hgt(st);let y=H/2;const LG=[];{let yy=H/2;st.forEach((q,i)=>{const P=PARTS[q.id];if(q.id==='legs')LG.push({i,y:yy-P.h/2});yy-=P.h})}const lyMin=LG.length?Math.min(...LG.map(l=>l.y)):0;
 st.forEach((q,i)=>{const P=PARTS[q.id],li=LG.findIndex(l=>l.i===i),m=partMesh(q.id,i===sel,li<0?{}:{ang:PI/2+li*2*PI/(3*LG.length),ext:(LG[li].y-lyMin)/Math.cos(.56)});m.position.y=y-P.h/2;y-=P.h;g.add(m)});
 st.forEach((q,i)=>{if(q.id!=='fbase'||q.open||!(q.c1>=q.c0))return;let top=H/2;for(let j=0;j<q.c0;j++)top-=PARTS[st[j].id].h;let h=0;for(let j=q.c0;j<i;j++)h+=PARTS[st[j].id].h;const m=new THREE.Mesh(shellGeo(h,shellR(st,q),q.c0===0),shellMat(ghost));m.position.y=top-h;m.userData.shell=1;m.castShadow=m.receiveShadow=!ghost;g.add(m)});const an=[];g.traverse(o=>{if(o.userData.dep)an.push(o)});g.userData.anim=an;animDep(g,0,0,false);return g}
export function animDep(g,legT,solT,brk){for(const o of g.userData.anim||[]){if(o.userData.dep==='leg')o.rotation.z=.04+.52*legT;else{o.rotation.z=-1.52*(1-solT);o.visible=!brk}}}
export function disposeG(o){o.traverse(c=>{if(c.geometry)c.geometry.dispose()})}
export function truss(hgt,wd,col){const g=new THREE.Group(),bx=new THREE.BoxGeometry(1,1,1),m=mat(col,{metalness:.6,roughness:.55}),n=Math.ceil(hgt/wd);const parts=[];
 const bar=(x1,y1,z1,x2,y2,z2,t)=>parts.push([x1,y1,z1,x2,y2,z2,t]);const c=wd/2;
 for(const[x,z]of[[-c,-c],[c,-c],[c,c],[-c,c]])bar(x,0,z,x,hgt,z,.16);
 for(let i=0;i<=n;i++){const y=i*wd;bar(-c,y,-c,c,y,-c,.08);bar(-c,y,c,c,y,c,.08);bar(-c,y,-c,-c,y,c,.08);bar(c,y,-c,c,y,c,.08);if(i<n){const y2=y+wd;bar(-c,y,-c,c,y2,-c,.06);bar(c,y,c,-c,y2,c,.06);bar(-c,y,c,-c,y2,-c,.06);bar(c,y,-c,c,y2,c,.06)}}
 const im=new THREE.InstancedMesh(bx,m,parts.length),o=new THREE.Object3D(),v=new THREE.Vector3();parts.forEach((p,i)=>{const a=new THREE.Vector3(p[0],p[1],p[2]),b=new THREE.Vector3(p[3],p[4],p[5]),L=a.distanceTo(b);o.position.copy(a).add(b).multiplyScalar(.5);o.scale.set(p[6],L,p[6]);
  v.subVectors(b,a).normalize();o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.castShadow=im.receiveShadow=true;g.add(im);return g}
