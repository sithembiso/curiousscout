// The flight scene: atmosphere, planets, launch site, plumes and smoke
import { LI } from '../three-setup.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GS } from '../state.js';
import { $, PI } from '../util.js';
import { CETI, M, PLANETS, T, ZIN } from '../world/bodies.js';
import { GL_NOISE, cyl, mat, terrainMat, texs } from './materials.js';
import { truss } from './partMesh.js';
import { setupR, skyEnv } from './env.js';
import { cloudNoise, cumulusMat } from './clouds.js';

const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export const SUN=THREE?new THREE.Vector3(.42,.78,.46).normalize():null;
export const NI=110;
export const NJ=72;
export let R3=null;
GS.SA=[0,0];
GS.camY=0;
GS.camP=.12;
GS.camD=40;
GS.mapY=-PI/2;
GS.mapP=1.05;
GS.mapD=1e6;
export const A_HR=5.6;
export const A_HM=1.1;
export const A_BR=[5.8e-3*2.2,13.5e-3*2.2,33.1e-3*2.2];
export const A_BM=.021*1.4;
const GL_ATM=`
uniform vec3 uCenter,uSun;uniform float uR,uRa,uSunI;varying vec3 vW;
const float HR=${A_HR.toFixed(2)},HM=${A_HM.toFixed(2)};const vec3 BR=vec3(${A_BR.map(v=>v.toFixed(5))});const float BM=${A_BM.toFixed(5)};
vec2 rs(vec3 o,vec3 d,float r){float b=dot(o,d);vec3 p=o-b*d;float h=r*r-dot(p,p);if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
`;
function atmMat(){return new THREE.ShaderMaterial({uniforms:{uCenter:{value:new THREE.Vector3()},uSun:{value:SUN},uR:{value:T.R/1000},uRa:{value:T.R/1000+70},uSunI:{value:7}},transparent:true,depthWrite:false,
 blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,
 vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`,
 fragmentShader:`#include <common>
#include <logdepthbuf_pars_fragment>
${GL_ATM}
void main(){
#include <logdepthbuf_fragment>
 vec3 o=(cameraPosition-uCenter)*1e-3,d=normalize(vW-cameraPosition);vec2 a=rs(o,d,uRa);if(a.y<0.)discard;vec2 g=rs(o,d,uR);
 float t0=max(a.x,0.),t1=a.y;if(g.x>0.)t1=min(t1,g.x);float ds=(t1-t0)/24.,odR=0.,odM=0.,jt=.5+.4*(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);vec3 sR=vec3(0),sM=vec3(0);
 for(int i=0;i<24;i++){vec3 p=o+d*(t0+ds*(float(i)+jt));float h=max(length(p)-uR,0.),dr=exp(-h/HR)*ds,dm=exp(-h/HM)*ds;odR+=dr;odM+=dm;
  vec2 gs=rs(p,uSun,uR);if(gs.x>0.)continue;vec2 as=rs(p,uSun,uRa);float ls=as.y/5.,rr=0.,mm=0.;
  for(int j=0;j<5;j++){float hq=max(length(p+uSun*ls*(float(j)+.5))-uR,0.);rr+=exp(-hq/HR)*ls;mm+=exp(-hq/HM)*ls;}
  vec3 at=exp(-(BR*(odR+rr)+BM*1.1*(odM+mm)));sR+=at*dr;sM+=at*dm;}
 float mu=dot(d,uSun),gg=.76,pR=.0597*(1.+mu*mu),pM=.1194*((1.-gg*gg)*(1.+mu*mu))/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*mu,1.5));
 vec3 L=uSunI*(sR*BR*pR+sM*BM*pM),Tr=exp(-(BR*odR+BM*1.1*odM));
 gl_FragColor=vec4(L,1.-dot(Tr,vec3(.3333)));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})}
function cloudMat(){const u=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{uSun:{value:SUN},uSunC:{value:new THREE.Color(3,3,3)},uAmb:{value:new THREE.Color(.3,.35,.45)},uT:{value:0}}]);
 return new THREE.ShaderMaterial({uniforms:u,fog:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
#include <fog_pars_vertex>
varying vec3 vD,vN,vV;void main(){vD=normalize(position);vN=normalize(mat3(modelMatrix)*position);vec4 w=modelMatrix*vec4(position,1.);vV=w.xyz-cameraPosition;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <logdepthbuf_vertex>
#include <fog_vertex>
}`,
 fragmentShader:`#include <common>
#include <logdepthbuf_pars_fragment>
#include <fog_pars_fragment>
${GL_NOISE}uniform vec3 uSun,uSunC,uAmb;uniform float uT;varying vec3 vD,vN,vV;
void main(){
#include <logdepthbuf_fragment>
 float px=length(fwidth(vD)),oct=clamp(log2(1./max(px*2.5,1e-9))-1.,1.,8.);vec3 p=vD*vec3(6.,24.,24.)+vec3(uT*.002,0.,uT*.001);
 float big=fbmL(vD*2.3+8.,4.),c=fbmL(p,oct)+big*.7-.02,cov=smoothstep(.0,.22,c),th=smoothstep(.05,.45,c);if(cov<.01)discard;
 float ndl=dot(normalize(vN),uSun),below=dot(normalize(vN),normalize(vV))>0.?1.:0.;
 float lit=smoothstep(-.12,.25,ndl);vec3 col=uSunC*lit*mix(.95,.55-th*.3,below)*.32+uAmb*mix(1.,.7,th);
 gl_FragColor=vec4(col,cov*.5*mix(.7,1.,th));
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`})}
function plumeMat(c1,c2){return new THREE.ShaderMaterial({uniforms:{uT:{value:0},uK:{value:1},uDia:{value:0},uL:{value:10},uC1:{value:new THREE.Color(...c1)},uC2:{value:new THREE.Color(...c2)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
 vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying float vS;varying vec3 vN,vV;void main(){vS=-position.y;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`,
 fragmentShader:`#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uT,uK,uDia,uL;uniform vec3 uC1,uC2;varying float vS;varying vec3 vN,vV;
float h1(float x){return fract(sin(x*127.1)*43758.5);}
void main(){
#include <logdepthbuf_fragment>
 float f=abs(dot(normalize(vN),normalize(vV))),core=pow(f,2.5),s=clamp(vS,0.,1.);
 float fl=.85+.15*h1(floor(uT*30.)+floor(s*8.)),ax=pow(1.-s,1.6)*smoothstep(0.,.04,s+.02);
 float dia=uDia*pow(.5+.5*cos(s*uL*1.15),10.)*(1.-s)*core;
 vec3 col=mix(uC1,uC2,smoothstep(0.,.55,s))*(core*ax*fl*uK)+vec3(1.,.85,.6)*dia*uK*2.;
 gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})}
function smokeMat(add){return new THREE.ShaderMaterial({uniforms:{uScale:{value:400},uMap:{value:texs().smoke},uSunC:{value:new THREE.Color(1,1,1)},uAmb:{value:new THREE.Color(.4,.45,.5)}},transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,
 vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute float size;attribute vec4 rgba;attribute float rot;varying vec4 vC;varying float vR;uniform float uScale;
void main(){vC=rgba;vR=rot;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(size*uScale/max(-mv.z,.1),1.,1024.);gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`,
 fragmentShader:`#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uMap;uniform vec3 uSunC,uAmb;varying vec4 vC;varying float vR;
void main(){
#include <logdepthbuf_fragment>
 vec2 q=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);q=mat2(c,-s,s,c)*q+.5;vec4 tx=texture2D(uMap,q);float a=tx.a*vC.a;if(a<.004)discard;
 ${add?'gl_FragColor=vec4(vC.rgb*a,1.);':'float sh=.55+.45*tx.r;gl_FragColor=vec4(vC.rgb*(uSunC*sh*.42+uAmb),a);'}
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})}
function patchGeo(){const g=new THREE.BufferGeometry();for(const n of['position','normal','dirL'])g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(NI*NJ*3),3));
 const idx=[];for(let j=0;j<NJ-1;j++)for(let i=0;i<NI-1;i++){const a=j*NI+i;idx.push(a,a+1,a+NI,a+1,a+NI+1,a+NI)}g.setIndex(idx);return g}
function launchSite(){const s=new THREE.Group(),T_=texs(),add=(geo,m,x,y,z,sh=true)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;s.add(o);return o};
 const cT=T_.concrete.clone();cT.needsUpdate=true;cT.repeat.set(8,8);cT.colorSpace=THREE.SRGBColorSpace;const conc=new THREE.MeshStandardMaterial({map:cT,roughness:.92,color:'#bdb8ae'});
 add(new THREE.BoxGeometry(70,3,70),conc,0,-1.49,0,false);
 add(new THREE.BoxGeometry(9,.05,34),mat('#0d0d0e',{roughness:1}),0,.02,-14,false);// flame trench opening
 add(new THREE.BoxGeometry(14,2.2,1.2),conc,0,1.1,-31.5);
 const steel=mat('#5d6168',{metalness:.7,roughness:.5}),rust=mat('#4e4a45',{metalness:.6,roughness:.6});
 for(let i=0;i<4;i++){const a=i*PI/2+PI/4;add(new THREE.BoxGeometry(.6,1.4,.6),steel,Math.cos(a)*2.3,.7,Math.sin(a)*2.3)}
 add(new THREE.TorusGeometry(2.3,.12,8,40),steel,0,1.3,0).rotation.x=PI/2;
 const tw=truss(52,2.6,'#8a7055');tw.position.set(-7.5,0,-1.5);s.add(tw);for(const hgt of[14,26,38]){add(new THREE.BoxGeometry(4.4,.6,1.2),rust,-4.4,hgt,-1.5)}
 add(new THREE.BoxGeometry(4,3,4),steel,-7.5,53.5,-1.5);add(cyl(.08,.08,10,6),steel,-7.5,60,-1.5);
 const wt=new THREE.Group();wt.position.set(80,0,-60);s.add(wt);const tank=new THREE.Mesh(new THREE.SphereGeometry(7,32,20),mat('#c8ccd0',{metalness:.3,roughness:.55}));tank.position.y=38;tank.castShadow=true;wt.add(tank);
 for(let i=0;i<6;i++){const a=i*PI/3,l=new THREE.Mesh(cyl(.3,.4,34,8),steel);l.position.set(Math.cos(a)*5,17,Math.sin(a)*5);l.castShadow=true;wt.add(l)}
 const fT=T_.facade.clone();fT.needsUpdate=true;fT.repeat.set(3,2);fT.colorSpace=THREE.SRGBColorSpace;add(new THREE.BoxGeometry(150,112,130),new THREE.MeshStandardMaterial({map:fT,color:'#a9acb1',roughness:.75}),0,56,-470,false);add(new THREE.BoxGeometry(152,2.5,132),mat('#6d7075',{roughness:.7}),0,112.5,-470,false);for(let i=0;i<4;i++){add(new THREE.BoxGeometry(24,96,.8),mat('#3d4146',{metalness:.4,roughness:.6}),-45+i*30,48,-404.6,false);for(let y=8;y<96;y+=8)add(new THREE.BoxGeometry(24.4,.35,1),mat('#5b5f65',{metalness:.4}),-45+i*30,y,-404.1,false)}
 add(new THREE.BoxGeometry(70,40,60),mat('#9fa3a8',{roughness:.8}),110,20,-440,false);
 const tankF=new THREE.Group();tankF.position.set(-90,0,40);s.add(tankF);for(let i=0;i<3;i++){const sp=new THREE.Mesh(new THREE.SphereGeometry(4,32,20),mat('#cfd2d5',{roughness:.5,metalness:.25}));sp.position.set(i*11,6.5,0);sp.castShadow=true;tankF.add(sp);for(let j=0;j<4;j++){const a=j*PI/2+PI/4,l=new THREE.Mesh(cyl(.15,.15,5,6),mat('#5d6168',{metalness:.7,roughness:.5}));l.position.set(i*11+Math.cos(a)*3,2.5,Math.sin(a)*3);tankF.add(l)}}
 // forest: instanced conifers placed outside the cleared area, dropped for curvature
 const c1=new THREE.ConeGeometry(1,.62,9,1,true),c2=new THREE.ConeGeometry(.72,.55,9,1,true);c1.translate(0,.31,0);c2.translate(0,.75,0);const crown=new THREE.BufferGeometry(),pa=[...c1.toNonIndexed().attributes.position.array,...c2.toNonIndexed().attributes.position.array];crown.setAttribute('position',new THREE.Float32BufferAttribute(pa,3));crown.computeVertexNormals();const trunk=cyl(.12,.16,1,5);trunk.translate(0,.5,0);const N=2400,cm=new THREE.MeshStandardMaterial({color:'#0f170b',roughness:.95,side:THREE.DoubleSide}),tm=mat('#3b2c20',{roughness:1});
 // three r149 never culls an InstancedMesh, so the trees were drawn in full in every distance band and
 // behind the camera too. Plant them in chunks (2 rings x 8 sectors), each with real bounds, so three can skip them.
 const ch=Array.from({length:16},()=>[]);let k=0;while(k<N){const r=180+Math.pow(Math.random(),.7)*2600,a=Math.random()*PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<30&&z<0&&z>-620)continue;if(Math.abs(x-0)<110&&z<-380&&z>-560)continue;
  ch[(r<800?0:8)+Math.floor(a/(PI/4))%8].push([x,z,r,11+Math.random()*14,Math.random()*7]);k++}
 const o=new THREE.Object3D(),col=new THREE.Color(),bx=new THREE.Box3(),v=new THREE.Vector3();
 for(const L of ch){if(!L.length)continue;const ci=new THREE.InstancedMesh(crown.clone(),cm,L.length),ti=new THREE.InstancedMesh(trunk.clone(),tm,L.length);bx.makeEmpty();
  L.forEach(([x,z,r,h,ry],i)=>{const y=-r*r/(2*T.R);o.position.set(x,y+h*.18,z);o.scale.set(h*.22,h*.85,h*.22);o.rotation.y=ry;o.updateMatrix();ci.setMatrixAt(i,o.matrix);col.setHSL(.22+Math.random()*.08,.2+Math.random()*.2,.45+Math.random()*.4);ci.setColorAt(i,col);
   o.position.y=y;o.scale.set(h*.25,h*.2,h*.25);o.updateMatrix();ti.setMatrixAt(i,o.matrix);bx.expandByPoint(v.set(x,y,z)).expandByPoint(v.set(x,y+h,z))});
  const sp=bx.getBoundingSphere(new THREE.Sphere());sp.radius+=6;for(const m of[ci,ti]){m.frustumCulled=true;m.geometry.boundingSphere=sp}ci.receiveShadow=true;s.add(ci,ti)}// three culls by the geometry's sphere, so each chunk's copy gets the whole chunk's
 mergeStatic(s);return s}
// The site never moves, so meshes that share a material (and shadow settings) are merged into one: fewer draw calls
function mergeStatic(root){root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),groups=new Map(),m=new THREE.Matrix4();
 root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry.index)return;const k=o.material.uuid+(o.castShadow?'c':'')+(o.receiveShadow?'r':'');(groups.get(k)||groups.set(k,[]).get(k)).push(o)});
 for(const list of groups.values()){if(list.length<2)continue;const geos=list.map(o=>{const g=o.geometry.clone();for(const n of Object.keys(g.attributes))if(!['position','normal','uv'].includes(n))g.deleteAttribute(n);return g.applyMatrix4(m.multiplyMatrices(inv,o.matrixWorld))});
  const mg=mergeGeometries(geos);if(!mg)continue;geos.forEach(g=>g.dispose());const a=list[0],o=new THREE.Mesh(mg,a.material);o.castShadow=a.castShadow;o.receiveShadow=a.receiveShadow;for(const x of list)x.parent.remove(x);root.add(o)}}
export const PL_U={value:null};
export const PLC={Zin:{kind:3,gcols:['#6e4a2c','#a8733f','#000'],cols:['#ecd8a2','#c8a058','#fff0c8'],atm:'#ffcf80',sky:[.62,.45,.2],fog:9e-5},Adrian:{kind:1,cols:['#1d4b86','#4b7a37','#8a7350'],atm:'#7fb0ff',sky:[.32,.48,.78],fog:2.2e-5},Urial:{kind:2,cols:['#4cc2bc','#2b88aa','#8fe0d4'],atm:'#7fe8dc',sky:[.3,.6,.62],fog:1.5e-5}};
// Worlds far from the ship sit ~1e11 m out, past what a GPU float can place to better than ~16 km. So work
// relative to the camera: modelViewMatrix is built on the CPU in double precision, and vR is the camera-to-point
// vector in world axes (small near the camera, where precision matters).
const PL_V=`#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 dirL;varying vec3 vR,vN,vD;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vR=transpose(mat3(viewMatrix))*mv.xyz;vN=normalize(mat3(modelMatrix)*normal);vD=dirL;gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`;
function planetMat(kind,cols,atm,o={}){if(!PL_U.value)PL_U.value=new THREE.Vector3();return new THREE.ShaderMaterial({uniforms:{uStar:PL_U,uKind:{value:kind},uA:{value:new THREE.Color(cols[0]).convertSRGBToLinear()},uB:{value:new THREE.Color(cols[1]).convertSRGBToLinear()},uC:{value:new THREE.Color(cols[2]).convertSRGBToLinear()},uAtm:{value:new THREE.Color(atm).convertSRGBToLinear()},uAlpha:{value:o.alpha||1}},
 transparent:!!o.alpha,side:o.side||THREE.FrontSide,depthWrite:!o.alpha,vertexShader:PL_V,
 fragmentShader:`#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uStar,uA,uB,uC,uAtm;uniform float uKind,uAlpha;varying vec3 vR,vN,vD;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
void main(){
#include <logdepthbuf_fragment>
 vec3 d=normalize(vD),n=normalize(vN),L=normalize(uStar-cameraPosition-vR),V=normalize(-vR);float lat=d.z,nl=dot(n,L),dist=length(vR),fine=fbm(d*1400.)*smoothstep(90000.,4000.,dist);vec3 col;float lit;
 if(uKind<.5){float w=fbm(d*2.5+vec3(0.,0.,lat*3.)),f=fbm(d*4.+vec3(w*2.,w,0.)),b=sin(lat*11.+f*5.)*.5+.5;col=mix(uA,uB,clamp(b*.55+f*.6-.15,0.,1.));lit=smoothstep(-.25,.6,nl);}
 else if(uKind<1.5){float h=fbm(d*2.2)+fbm(d*9.)*.25+fine*.12,land=smoothstep(.62,.655,h),veg=fbm(d*5.+3.);vec3 gr=mix(uB,uC,smoothstep(.42,.68,veg))*(.8+.4*fine);col=mix(uA*(.6+.5*smoothstep(.45,.62,h)),gr,land);
  col=mix(col,vec3(.9,.93,.97),smoothstep(.84,.9,abs(lat)+fbm(d*6.)*.08));float cl=smoothstep(.56,.76,fbm(d*4.+vec3(0.,0.,7.)))*smoothstep(30000.,120000.,dist);col=mix(col,vec3(.95),cl*.75);lit=max(nl,0.);}
 else if(uKind<2.5){float f=fbm(d*3.+vec3(0.,0.,lat*2.)),b=sin(lat*9.+f*2.2)*.5+.5;col=mix(uA,uB,b*.7+f*.3);col=mix(col,uC,smoothstep(.75,.95,abs(lat))*.5);lit=smoothstep(-.15,.7,nl);}
 else{float h=fbm(d*7.)*.6+fbm(d*60.)*.25+fine*.5;col=mix(uA,uB,clamp(h,0.,1.));lit=max(nl,0.)*.75+.03;}
 float fr=pow(1.-max(dot(n,V),0.),3.)*smoothstep(25000.,250000.,dist);vec3 c=col*lit*2.+uAtm*fr*smoothstep(-.3,.6,nl)*1.1;
 gl_FragColor=vec4(c,uAlpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})}
function haloMat(col){if(!PL_U.value)PL_U.value=new THREE.Vector3();return new THREE.ShaderMaterial({uniforms:{uStar:PL_U,uC:{value:new THREE.Color(col).convertSRGBToLinear()}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vR,vN;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vR=transpose(mat3(viewMatrix))*mv.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uStar,uC;varying vec3 vR,vN;void main(){
#include <logdepthbuf_fragment>
 vec3 n=normalize(vN),V=normalize(-vR),L=normalize(uStar-cameraPosition-vR);float rim=pow(1.-abs(dot(n,V)),2.2),day=smoothstep(-.35,.5,dot(n,L));gl_FragColor=vec4(uC*rim*day*1.3,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})}
function sphDir(r){const q=new THREE.SphereGeometry(r,192,96);q.rotateX(PI/2);const p=q.attributes.position,d=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,y,z);d[i*3]=x/l;d[i*3+1]=y/l;d[i*3+2]=z/l}q.setAttribute('dirL',new THREE.BufferAttribute(d,3));return q}
export function initFlight3(){const r=new THREE.WebGLRenderer({canvas:$('#fc3'),antialias:true});setupR(r);
 const sc=new THREE.Scene();sc.background=new THREE.Color(0,0,0);sc.fog=new THREE.FogExp2('#8aa0b8',0);const cam=new THREE.PerspectiveCamera(50,1,.1,3e9);
 const sun=new THREE.DirectionalLight('#ffffff',3*LI);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.04;Object.assign(sun.shadow.camera,{near:1,far:3000});sc.add(sun,sun.target);
 const hemi=new THREE.HemisphereLight('#8fb0d8','#3a3428',.3*LI);sc.add(hemi);// three 0.16x+ filters the sky map with GGX, whose long tails light things more than the old blur did: .75 matches the
 // old ground, and the globes (whose night side used to stay dark) get none
 const env=skyEnv(r);sc.environment=env;sc.environmentIntensity=.75;
 const tG=new THREE.Group(),mG=new THREE.Group();sc.add(tG,mG);const mT=terrainMat(T,false),mM=terrainMat(M,false),pT=terrainMat(T,true),pM=terrainMat(M,true);for(const m of[mT,mM]){m.envMap=env;m.envMapIntensity=0}
 const sg=(b,a,c)=>{const g=new THREE.SphereGeometry(b.R*.9993,a,c);g.rotateX(PI/2);return g};const tS=new THREE.Mesh(sg(T,320,160),mT),mS=new THREE.Mesh(sg(M,192,96),mM);tG.add(tS);mG.add(mS);
 const atm=new THREE.Mesh(new THREE.SphereGeometry(T.R+70000,160,80),atmMat());atm.renderOrder=5;tG.add(atm);
 const cloud=new THREE.Mesh(sg({R:(T.R+8500)/.9993},288,144),cloudMat());cloud.renderOrder=3;tG.add(cloud);let cumulus=null;{cumulus=new THREE.Mesh(new THREE.SphereGeometry(1,256,128),cumulusMat(cloudNoise()));cumulus.frustumCulled=false;cumulus.userData.bandOK=true;cumulus.renderOrder=4;sc.add(cumulus)}
 const site=launchSite();site.position.set(0,T.R,0);tG.add(site);
 const patch=new THREE.Mesh(patchGeo(),pT);patch.userData.bandOK=true;patch.receiveShadow=true;sc.add(patch);
 const shipC=new THREE.Group();sc.add(shipC);
 const pg=new THREE.CylinderGeometry(.5,.5,1,40,24,true);pg.translate(0,-.5,0);const flame=new THREE.Mesh(pg,plumeMat([1.6,1.35,1],[1.4,.5,.12])),core=new THREE.Mesh(pg,plumeMat([2.2,2,1.7],[1.6,.9,.4]));flame.renderOrder=core.renderOrder=8;shipC.add(flame,core);
 const chg=new THREE.SphereGeometry(1,32,10,0,PI*2,0,PI/2),chc=[];for(let i=0;i<chg.attributes.position.count;i++){const a=Math.atan2(chg.attributes.position.getZ(i),chg.attributes.position.getX(i));chc.push(...(Math.floor((a+PI)/(PI/6))%2?[.86,.84,.8]:[.78,.3,.1]))}
 chg.setAttribute('color',new THREE.Float32BufferAttribute(chc,3));const chute=new THREE.Group(),cm=new THREE.Mesh(chg,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.85}));cm.castShadow=true;chute.add(cm);
 const lp=[];for(let i=0;i<12;i++){const a=i/12*PI*2;lp.push(Math.cos(a),0,Math.sin(a),0,-1,0)}const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));chute.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#bdb8ad',transparent:true,opacity:.7})));shipC.add(chute);
 const gg=new THREE.CylinderGeometry(1.05,1.6,1,40,16,true);gg.translate(0,-.5,0);const glow=new THREE.Mesh(gg,plumeMat([2.2,1.1,.6],[1.2,.3,.5]));glow.renderOrder=8;sc.add(glow);
 const stg=new THREE.BufferGeometry(),sp=[],scol=[];for(let i=0;i<6000;i++){const u=Math.random()*2-1,a=Math.random()*PI*2,q=Math.sqrt(1-u*u),m=Math.pow(Math.random(),6)*.9+.08,tint=Math.random();sp.push(q*Math.cos(a)*1e9,q*Math.sin(a)*1e9,u*1e9);scol.push(m*(tint<.2?.8:1),m*(tint<.2?.9:1),m*(tint>.85?.85:1))}
 stg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));stg.setAttribute('color',new THREE.Float32BufferAttribute(scol,3));const stars=new THREE.Points(stg,new THREE.PointsMaterial({size:1.5,sizeAttenuation:false,vertexColors:true,transparent:true,fog:false,depthWrite:false}));sc.add(stars);
 const sunS=new THREE.Sprite(new THREE.SpriteMaterial({map:texs().sun,color:new THREE.Color(6,5.6,5),blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));sunS.renderOrder=6;sc.add(sunS);
 const mkP=add=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(4000*3),3));g.setAttribute('rgba',new THREE.BufferAttribute(new Float32Array(4000*4),4));g.setAttribute('size',new THREE.BufferAttribute(new Float32Array(4000),1));g.setAttribute('rot',new THREE.BufferAttribute(new Float32Array(4000),1));const p=new THREE.Points(g,smokeMat(add));p.frustumCulled=false;p.renderOrder=add?9:7;sc.add(p);return p};
 const smoke=mkP(false),fire=mkP(true),debG=new THREE.Group();sc.add(debG);
 const plan=PLANETS.map(b=>{const C=PLC[b.name],g=new THREE.Group(),surf=planetMat(C.kind,C.gcols||C.cols,C.atm);b.pm=surf;g.add(new THREE.Mesh(sphDir(b.R*.9993),surf));let cl=null;
  if(b===ZIN){cl=new THREE.Mesh(sphDir(b.R+42000),planetMat(0,C.cols,C.atm,{alpha:.97}));cl.renderOrder=3;g.add(cl)}
  const ha=new THREE.Mesh(new THREE.SphereGeometry(b.R+b.atm.top*.9,96,48),haloMat(C.atm));ha.renderOrder=5;g.add(ha);sc.add(g);return{b,g,cl,ha}});
 const star=new THREE.Mesh(new THREE.SphereGeometry(CETI.R,64,32),new THREE.MeshBasicMaterial({color:new THREE.Color(9,7,4.4),fog:false}));sc.add(star);
 const starG=new THREE.Sprite(new THREE.SpriteMaterial({map:texs().sun,color:new THREE.Color(3,2.5,1.6),blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));starG.renderOrder=6;sc.add(starG);
 R3={plan,star,starG,cumulus,r,sc,cam,sun,hemi,tG,mG,tS,mS,mT,mM,pT,pM,atm,cloud,site,patch,shipC,flame,core,chute,glow,stars,sunS,smoke,fire,debG,rk:null,sig:''}}
