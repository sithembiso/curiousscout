// Cumulus clouds
import * as THREE from 'three';
import { GS } from '../state.js';
import { T } from '../world/bodies.js';
import { S } from '../flight/ship.js';
import { SUN } from './scene.js';

export function cloudNoise(){const N=64,NN=N*N*N;let s=987654321;const rnd=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
 const worley=c=>{const pts=new Float32Array(c*c*c*3).map(rnd),out=new Float32Array(NN),sc=c/N;let n=0;
  for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const px=(x+.5)*sc,py=(y+.5)*sc,pz=(z+.5)*sc,cx=Math.floor(px),cy=Math.floor(py),cz=Math.floor(pz);let m=9;
   for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=cx+i,Y=cy+j,Z=cz+k,o=(((X%c)+c)%c+(((Y%c)+c)%c)*c+(((Z%c)+c)%c)*c*c)*3,dx=X+pts[o]-px,dy=Y+pts[o+1]-py,dz=Z+pts[o+2]-pz,dd=dx*dx+dy*dy+dz*dz;if(dd<m)m=dd}
   out[n++]=1-Math.min(1,Math.sqrt(m))}return out};
 const value=c=>{const L=new Float32Array(c*c*c).map(rnd),out=new Float32Array(NN),sc=c/N,g=(x,y,z)=>L[(x%c)+(y%c)*c+(z%c)*c*c],sm=t=>t*t*(3-2*t);let n=0;
  for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const px=x*sc,py=y*sc,pz=z*sc,X=Math.floor(px),Y=Math.floor(py),Z=Math.floor(pz),fx=sm(px-X),fy=sm(py-Y),fz=sm(pz-Z),l=(a,b,t)=>a+(b-a)*t;
   out[n++]=l(l(l(g(X,Y,Z),g(X+1,Y,Z),fx),l(g(X,Y+1,Z),g(X+1,Y+1,Z),fx),fy),l(l(g(X,Y,Z+1),g(X+1,Y,Z+1),fx),l(g(X,Y+1,Z+1),g(X+1,Y+1,Z+1),fx),fy),fz)}return out};
 const w1=worley(4),w2=worley(8),w3=worley(16),v1=value(4),v2=value(8),v3=value(16),f=new Float32Array(NN);let lo=9,hi=-9;
 for(let i=0;i<NN;i++){const wf=w1[i]*.625+w2[i]*.25+w3[i]*.125,pf=v1[i]*.5+v2[i]*.3+v3[i]*.2,v=pf*.45+wf*.8;f[i]=v;if(v<lo)lo=v;if(v>hi)hi=v}
 const d=new Uint8Array(NN);for(let i=0;i<NN;i++)d[i]=Math.round((f[i]-lo)/(hi-lo)*255);
 const t=new THREE.Data3DTexture(d,N,N,N);t.format=THREE.RedFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t}
const CU_RB=1.3;
const CU_RT=5.2;
export function cumulusMat(noise){return new THREE.ShaderMaterial({uniforms:{uNoise:{value:noise},uCenter:{value:new THREE.Vector3()},uSun:{value:SUN},uSunC:{value:new THREE.Color(2.4,2.4,2.4)},uAmb:{value:new THREE.Color(.3,.35,.45)},
  uFogC:{value:new THREE.Color()},uFogD:{value:0},uR:{value:T.R/1000},uRb:{value:T.R/1000+CU_RB},uRt:{value:T.R/1000+CU_RT},uRot:{value:0},uT:{value:0},uCov:{value:.5}},transparent:true,depthWrite:false,
 blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,
 vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`,
 fragmentShader:`precision highp sampler3D;
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler3D uNoise;uniform vec3 uCenter,uSun,uSunC,uAmb,uFogC;uniform float uR,uRb,uRt,uRot,uT,uFogD,uCov;varying vec3 vW;
vec2 rs(vec3 o,vec3 d,float r){float b=dot(o,d);vec3 p=o-b*d;float h=r*r-dot(p,p);if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
vec3 rz(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
float weather(vec3 dl){return texture(uNoise,dl*1.9+.31).r*.62+texture(uNoise,dl*5.3+.77).r*.38;}
float dens(vec3 p,bool fine){float r=length(p),h=(r-uRb)/(uRt-uRb);if(h<0.||h>1.)return 0.;vec3 dl=p/r;float w=smoothstep(uCov,uCov+.2,weather(dl));if(w<.01)return 0.;
 float top=.25+.75*w,prof=smoothstep(0.,.06,h)*smoothstep(top,top*.35,h);vec3 q=p*.24+vec3(uT*.0011,uT*.0004,0.);float b=texture(uNoise,q).r,cov=w*prof;
 float c=clamp((b-(1.-cov))/max(cov,.05),0.,1.);if(fine&&c>0.){float dt=texture(uNoise,q*4.1+.5).r;c=clamp(c-(1.-c)*mix(dt,1.-dt,h)*.55,0.,1.);}return c*smoothstep(0.,.25,h)+c*.25*(1.-smoothstep(0.,.25,h));}
float hg(float mu,float g){float g2=g*g;return (1.-g2)/pow(1.+g2-2.*g*mu,1.5)*.0796;}
void main(){
#include <logdepthbuf_fragment>
 vec3 o=rz((cameraPosition-uCenter)*1e-3,-uRot),d=rz(normalize(vW-cameraPosition),-uRot),sun=rz(uSun,-uRot);float r0=length(o);
 vec2 a=rs(o,d,uRt);if(a.y<0.)discard;vec2 b=rs(o,d,uRb),g=rs(o,d,uR);float t0,t1;
 if(r0>uRt){t0=a.x;t1=b.x>0.?b.x:a.y;}else if(r0>uRb){t0=0.;t1=b.x>0.?b.x:a.y;}else{t0=b.y;t1=a.y;}
 if(g.x>0.)t1=min(t1,g.x);t1=min(t1,t0+70.);if(t1<=t0)discard;
 const int N=64;float ds=(t1-t0)/float(N),jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),Tr=1.,tf=-1.;vec3 S=vec3(0);
 float mu=dot(d,sun),ph=mix(hg(mu,.65),hg(mu,-.2),.35)*12.566;const float EXT=9.;
 for(int i=0;i<N;i++){float t=t0+ds*(float(i)+jt);vec3 p=o+d*t;float c=dens(p,ds<1.2);if(c<=0.)continue;if(tf<0.)tf=t;
  float sh=rs(p,sun,uR).x>0.?0.:1.,tl=0.;if(sh>0.){for(int j=1;j<=4;j++)tl+=dens(p+sun*(.12*float(j*j)),false)*.12*float(2*j-1);}
  float h=clamp((length(p)-uRb)/(uRt-uRb),0.,1.),sig=c*EXT,ex=exp(-sig*ds),pw=1.-exp(-c*EXT*.6);
  vec3 Ls=uSunC*sh*(exp(-tl*EXT*.55)*ph*(.4+.6*pw)+exp(-tl*EXT*.12)*.12)+uAmb*(.35+.65*h);
  S+=Tr*Ls*(1.-ex);Tr*=ex;if(Tr<.015)break;}
 if(tf<0.)discard;float fd=uFogD*tf*1000.,ff=1.-exp(-fd*fd);S=mix(S,uFogC*(1.-Tr),ff);
 gl_FragColor=vec4(S,1.-Tr);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`})}
export function updCumulus(R,cw,tp,sx,sy,camSunC,skyK,gS){const C=R.cumulus;if(!C)return;const B=S.body,cpx=cw.x-(tp[0]-sx),cpy=cw.y-(tp[1]-sy),ck=Math.hypot(cpx,cpy,cw.z)/1000-T.R/1000;
 C.visible=B===T||GS.map;if(!C.visible)return;const u=C.material.uniforms;u.uCenter.value.set(tp[0]-sx,tp[1]-sy,0);u.uRot.value=T.spin*GS.t;u.uT.value=GS.t;
 if(ck>CU_RT){C.position.copy(u.uCenter.value);C.scale.setScalar((T.R/1000+CU_RT)*1000);C.material.side=THREE.FrontSide}
 else if(ck<CU_RB){C.position.copy(u.uCenter.value);C.scale.setScalar((T.R/1000+CU_RB)*1000);C.material.side=THREE.BackSide}
 else{C.position.copy(cw);C.scale.setScalar(Math.max(60,GS.camD+S.H*1.5));C.material.side=THREE.BackSide}
 u.uSunC.value.setRGB(2.6*gS[0],2.6*gS[1],2.6*gS[2]);u.uAmb.value.setRGB(.012+.42*skyK,.014+.47*skyK,.02+.55*skyK);u.uFogC.value.copy(R.sc.fog.color);u.uFogD.value=R.sc.fog.density}

// Drawing the clouds at half resolution. Below the cloud base (on the pad, driving, low flight) the raymarch above
// runs for every sky pixel, which is the most expensive thing on screen on weak GPUs. There it is drawn into a
// render target half as wide and half as tall (a quarter of the pixels), then laid over the sky by a quad placed
// just below the cloud base, so anything nearer (rocket, tower, rover) still hides the clouds behind it.
const half={};
function halfInit(R){
 half.rt=new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,depthBuffer:false});half.sc=new THREE.Scene();
 half.q=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:{uTex:{value:half.rt.texture},uRes:{value:new THREE.Vector2(1,1)}},
  transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,
  vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,
  fragmentShader:`#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uTex;uniform vec2 uRes;void main(){
#include <logdepthbuf_fragment>
 vec4 c=texture2D(uTex,gl_FragCoord.xy/uRes);if(c.a<.002)discard;gl_FragColor=c;
#include <tonemapping_fragment>
#include <encodings_fragment>
}`}));
 half.q.frustumCulled=false;half.q.renderOrder=4;R.sc.add(half.q);R.cuQ=half.q}
const _d=new THREE.Vector3(),_sz=new THREE.Vector2();
// Called just before the main render. Returns true when the clouds were drawn at half resolution.
export function cloudsHalf(R,cam){const C=R.cumulus;if(!C)return false;if(!half.rt)halfInit(R);
 const low=C.visible&&C.material.side===THREE.BackSide&&C.scale.x>T.R,q=half.q;
 if(!low){if(C.parent!==R.sc)R.sc.add(C);q.visible=false;return false}
 if(C.parent!==half.sc)half.sc.add(C);
 R.r.getDrawingBufferSize(_sz);const w=Math.max(1,_sz.x>>1),h=Math.max(1,_sz.y>>1);if(half.rt.width!==w||half.rt.height!==h)half.rt.setSize(w,h);
 // tone mapping is applied once, by the quad, so the cloud pass itself renders untoned linear colour
 const r=R.r,oc=r.getClearAlpha(),ot=r.getRenderTarget(),osm=r.shadowMap.autoUpdate,otm=r.toneMapping;r.shadowMap.autoUpdate=false;r.toneMapping=THREE.NoToneMapping;
 r.setRenderTarget(half.rt);r.setClearAlpha(0);r.clear(true,false,false);r.render(half.sc,cam);r.setRenderTarget(ot);r.setClearAlpha(oc);r.shadowMap.autoUpdate=osm;r.toneMapping=otm;
 // the quad: facing the camera, just under the cloud base, filling the view
 const cp=cam.position,ctr=C.material.uniforms.uCenter.value,camAlt=cp.distanceTo(ctr)-T.R,D=Math.max(30,(CU_RB*1000-camAlt)*.9);
 cam.getWorldDirection(_d);q.position.copy(cp).addScaledVector(_d,D);q.quaternion.copy(cam.quaternion);const hh=2*D*Math.tan(cam.fov*Math.PI/360)*1.1;q.scale.set(hh*cam.aspect,hh,1);
 q.material.uniforms.uRes.value.copy(_sz);q.visible=true;return true}
