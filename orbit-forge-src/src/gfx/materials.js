// Shaders, procedural textures and the shared material cache
import * as THREE from 'three';
import { T } from '../world/bodies.js';

export const GL_NOISE=`
float hash13(vec3 p3){p3=fract(p3*.1031);p3+=dot(p3,p3.zyx+31.32);return fract((p3.x+p3.y)*p3.z);}
vec3 hash33(vec3 p3){p3=fract(p3*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yxz+33.33);return fract((p3.xxy+p3.yxx)*p3.zyx);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbmL(vec3 p,float oct){float a=.5,s=0.;for(int i=0;i<17;i++){float fi=float(i);if(fi>=oct)break;s+=a*clamp(oct-fi,0.,1.)*(vnoise(p)-.5);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
`;
// Terrain noise. Each value-noise octave costs 8 hashes plus blending; fbmT reads fine detail from a 64³ noise
// texture instead (one lookup, blended by the GPU with the same smoothstep weights). Octaves stay exact when they
// set the planet's layout (the first lay octaves: continents, coasts, biomes), or when a noise cell is over 100 pixels
// across, where the texture's 8-bit blend weights could show as steps.
const GL_TERRAIN=GL_NOISE+`
precision highp sampler3D;uniform sampler3D uVN;
float tnoise(vec3 p){vec3 i=mod(floor(p),64.),f=fract(p);f=f*f*(3.-2.*f);return texture(uVN,(i+f+.5)/64.).r;}
float fbmT(vec3 p,float oct,float F,float px,float lay){float a=.5,s=0.,c=1./max(F*px,1e-12);for(int i=0;i<17;i++){float fi=float(i);if(fi>=oct)break;float n=(fi<lay||c>100.)?vnoise(p):tnoise(p);s+=a*clamp(oct-fi,0.,1.)*(n-.5);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;c*=.4926;}return s;}
uniform float uRad;uniform int uBody;varying vec3 vDirL;
float crater(vec3 p){vec3 i=floor(p),f=fract(p);float h=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 n=vec3(float(x),float(y),float(z)),r=hash33(i+n);if(r.z<.55)continue;
  float rr=.12+.3*r.x*r.y,d=length(n+.2+.6*r-f)/rr;h+=d<1.?(smoothstep(0.,1.,d)*.75-.75)*.6+.18:.18*exp(-pow((d-1.)*3.,2.));}return h;}
void surface(vec3 d,float px,out vec3 col,out float hgt,out float wet){
 float oct=clamp(log2(1./max(px*1.7,1e-9)),1.,17.);
 if(uBody==0){
  float pd=distance(d,vec3(0,1,0))*uRad,pad=1.-smoothstep(4000.,15000.,pd);
  float e=fbmT(d*1.6+3.1,oct,1.6,px,6.)*1.7+.07;e=mix(e,max(e,.1+e*.2),pad);
  float m=fbmT(d*2.7+11.,min(oct,8.),2.7,px,6.),lat=abs(d.z),fine=fbmT(d*900.,max(oct-9.,0.),900.,px,0.);
  if(e<0.){wet=1.;hgt=0.;col=mix(vec3(.004,.02,.05),vec3(.016,.08,.11),smoothstep(-.18,0.,e));}
  else{wet=0.;hgt=e*5500.;
   vec3 forest=vec3(.026,.04,.02),grass=vec3(.062,.078,.036),dry=vec3(.15,.13,.08),rock=vec3(.14,.13,.12),snow=vec3(.75,.78,.82),sand=vec3(.38,.33,.24);
   vec3 wp=d*260.+vec3(fbmT(d*90.,6.,90.,px,0.),fbmT(d*90.+7.,6.,90.,px,0.),0.)*1.2;float fm=fbmT(wp,max(oct-8.,1.),260.,px,0.)+m*.6;col=mix(grass,forest,smoothstep(-.015,.015,fm));col=mix(col,grass*1.15,smoothstep(.1,.2,fine)*.5);col=mix(col,dry,smoothstep(.12,.35,m-lat*.4));col=mix(col,rock,smoothstep(.28,.42,e+fine*.3));
   col=mix(col,snow,smoothstep(.5,.58,e+lat*.5-.2));col=mix(sand,col,smoothstep(0.,.012,e));col*=.78+fine*.9;float pat=fbmT(d*24000.,max(oct-13.,0.),24000.,px,0.);col=mix(col,dry*.8,smoothstep(.1,.3,pat)*.5*(1.-smoothstep(.2,.4,e)));
   float ap=1.-smoothstep(30.,34.,pd);col=mix(col,vec3(.2,.195,.18)*(.92+fine*.3),ap);
   float rd=(1.-smoothstep(4.,6.,abs(d.x*uRad-0.)))*step(pd,420.)*step(60.,-d.z*uRad);col=mix(col,vec3(.11,.105,.1),rd);}
  float ice=smoothstep(.945,.97,lat+e*.05+fine*.01);col=mix(col,vec3(.78,.81,.86),ice);wet*=1.-ice;
 }else{
  float b=fbmT(d*2.2+5.,oct,2.2,px,6.),mare=smoothstep(-.02,.12,fbmL(d*1.2+2.,5.));
  float c1=crater(d*6.),c2=crater(d*30.),c3=oct>9.?crater(d*160.):0.,c4=oct>12.?crater(d*900.):0.;
  float fn=fbmT(d*400.,max(oct-8.,0.),400.,px,0.);hgt=b*1500.+c1*1100.+c2*220.+c3*45.+c4*8.+fn*60.;float g=.15+b*.12+fn*.05;col=vec3(g*1.02,g,g*.97)*mix(1.,.62,mare)*(1.+c1*.15+c2*.1);wet=0.;}
}
vec3 perturbN(vec3 sp,vec3 sn,vec2 dH){vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,sn),r2=cross(sn,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dH.x*r1+dH.y*r2);return normalize(abs(det)*sn-g);}
`;
// 64³ value noise for fbmT: uniform random values, wrapped, linearly filtered
let VN=null;
function valueTex(){if(VN)return VN;const N=64,d=new Uint8Array(N*N*N);let s=1234567;for(let i=0;i<d.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;d[i]=s>>>24}
 VN=new THREE.Data3DTexture(d,N,N,N);VN.format=THREE.RedFormat;VN.type=THREE.UnsignedByteType;VN.minFilter=VN.magFilter=THREE.LinearFilter;VN.wrapS=VN.wrapT=VN.wrapR=THREE.RepeatWrapping;VN.unpackAlignment=1;VN.needsUpdate=true;return VN}
export function terrainMat(body,attr){const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0});
 m.onBeforeCompile=sh=>{sh.uniforms.uRad={value:body.R};sh.uniforms.uVN={value:valueTex()};sh.uniforms.uBody={value:body===T?0:1};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDirL;'+(attr?'\nattribute vec3 dirL;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvDirL='+(attr?'dirL':'normalize(position)')+';');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+GL_TERRAIN)
   .replace('#include <color_fragment>','float hgt,wet;vec3 tcol;surface(normalize(vDirL),length(fwidth(vDirL)),tcol,hgt,wet);diffuseColor.rgb=tcol;')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.93,.09,wet);')
   .replace('#include <normal_fragment_maps>','normal=perturbN(-vViewPosition,normal,vec2(dFdx(hgt),dFdy(hgt)));')};
 m.customProgramCacheKey=()=>'terr'+body.name+attr;return m}
const TEX={};
function canvasTex(w,h,fn,rep=true){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}t.anisotropy=8;return t}
function noiseFill(x,w,h,base,amp){const id=x.getImageData(0,0,w,h),d=id.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*amp;d[i]=base[0]+n;d[i+1]=base[1]+n;d[i+2]=base[2]+n;d[i+3]=255}x.putImageData(id,0,0)}
export function texs(){if(TEX.panel)return TEX;
 TEX.panel=canvasTex(512,512,(x,w,h)=>{noiseFill(x,w,h,[236,236,233],10);x.globalAlpha=.05;for(let i=0;i<40;i++){x.fillStyle=Math.random()<.5?'#000':'#fff';x.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*40,40+Math.random()*200)}x.globalAlpha=1;
  for(let i=0;i<4;i++){const px=i*128;x.fillStyle='rgba(0,0,0,.28)';x.fillRect(px,0,1.5,h);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(px+1.5,0,1,h);for(let y=8;y<h;y+=16){x.fillStyle='rgba(0,0,0,.18)';x.fillRect(px+5,y,2,2)}}
  for(const py of[0,256]){x.fillStyle='rgba(0,0,0,.28)';x.fillRect(0,py,w,1.5);x.fillStyle='rgba(255,255,255,.3)';x.fillRect(0,py+1.5,w,1)}
  x.globalAlpha=.06;for(let i=0;i<14;i++){const sx=Math.random()*w,g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(60,50,40,0)');g.addColorStop(1,'rgba(60,50,40,1)');x.fillStyle=g;x.fillRect(sx,h*.4,3+Math.random()*8,h*.6)}x.globalAlpha=1});
 TEX.bell=canvasTex(64,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#3a4258');g.addColorStop(.35,'#5a5f66');g.addColorStop(.8,'#6a5034');g.addColorStop(1,'#83643f');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=9){x.fillStyle=`rgba(0,0,0,${.08+Math.random()*.08})`;x.fillRect(0,y,w,1.5)}},false);
 TEX.foil=canvasTex(256,256,(x,w,h)=>{noiseFill(x,w,h,[205,160,70],60);x.globalAlpha=.25;for(let i=0;i<300;i++){x.strokeStyle=Math.random()<.5?'#fff3c0':'#5a3a08';x.beginPath();const a=Math.random()*w,b=Math.random()*h;x.moveTo(a,b);x.lineTo(a+(Math.random()-.5)*40,b+(Math.random()-.5)*40);x.stroke()}x.globalAlpha=1});
 TEX.concrete=canvasTex(512,512,(x,w,h)=>{noiseFill(x,w,h,[118,116,110],26);x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=2;for(let i=0;i<=w;i+=128){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.moveTo(0,i);x.lineTo(w,i);x.stroke()}
  x.globalAlpha=.035;for(let i=0;i<30;i++){x.fillStyle='#000';x.beginPath();x.arc(Math.random()*w,Math.random()*h,10+Math.random()*50,0,7);x.fill()}x.globalAlpha=1});
 TEX.facade=canvasTex(512,512,(x,w,h)=>{noiseFill(x,w,h,[150,152,155],14);for(let i=0;i<w;i+=16){x.fillStyle='rgba(0,0,0,.12)';x.fillRect(i,0,1,h)}x.fillStyle='rgba(40,42,46,.9)';x.fillRect(w*.3,h*.15,w*.4,h*.85);for(let y=h*.15;y<h;y+=24){x.fillStyle='rgba(255,255,255,.08)';x.fillRect(w*.3,y,w*.4,1)}});
 TEX.smoke=canvasTex(128,128,(x,w,h)=>{for(let i=0;i<26;i++){const cx=w/2+(Math.random()-.5)*w*.45,cy=h/2+(Math.random()-.5)*h*.45,r=w*(.12+Math.random()*.2),g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}},false);
 TEX.sun=canvasTex(256,256,(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,250,1)');g.addColorStop(.06,'rgba(255,250,235,1)');g.addColorStop(.12,'rgba(255,230,190,.35)');g.addColorStop(1,'rgba(255,200,150,0)');x.fillStyle=g;x.fillRect(0,0,w,h)},false);
 return TEX}
export const MATS={};
export const SUNK={value:THREE?new THREE.Color(1,1,1):null};
function sunInject(sh){sh.uniforms.uSunK=SUNK;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uSunK;').replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/RE_Direct\( directLight/g,'directLight.color*=uSunK;RE_Direct( directLight'))}
export function mat(col,o={}){const k=col+JSON.stringify(o);if(MATS[k])return MATS[k];const p=Object.assign({color:col,roughness:.42,metalness:.15},o);if(p.tex){p.map=texs()[p.tex];delete p.tex}
 const m=new THREE.MeshStandardMaterial(p);m.onBeforeCompile=sunInject;if(p.map&&p.map!==TEX.bell)m.map.colorSpace=THREE.SRGBColorSpace;return MATS[k]=m}
export const cyl=(a,b,h,s=48)=>new THREE.CylinderGeometry(a,b,h,s);
export function cylT(a,b,h,s=48){const g=cyl(a,b,h,s),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,uv.getY(i)*h/1.6);return g}
export const lathe=pts=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),48);
