// Environment lighting and renderer setup
import * as THREE from 'three';

export function studioEnv(r){const pm=new THREE.PMREMGenerator(r),sc=new THREE.Scene();sc.add(new THREE.Mesh(new THREE.BoxGeometry(60,30,60),new THREE.MeshBasicMaterial({color:'#2a2d33',side:THREE.BackSide})));
 for(const[x,y,z,w,h]of[[0,14.5,0,30,8],[-29.5,6,0,.1,10],[29.5,8,-10,.1,6],[0,6,-29.5,20,4]]){const p=new THREE.Mesh(new THREE.BoxGeometry(w||.1,h>5&&!w?.1:.1,h),new THREE.MeshBasicMaterial({color:'#ffffff'}));p.scale.set(1,1,1);p.position.set(x,y,z);
  if(y>14){p.geometry=new THREE.BoxGeometry(w,.1,h)}else if(Math.abs(x)>29){p.geometry=new THREE.BoxGeometry(.1,h,w||14)}else p.geometry=new THREE.BoxGeometry(w,h,.1);sc.add(p)}
 return pm.fromScene(sc,.04).texture}
export function skyEnv(r){const pm=new THREE.PMREMGenerator(r),sc=new THREE.Scene(),g=new THREE.SphereGeometry(10,32,16),c=[],p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/10,k=Math.max(0,y);
 const col=y>0?[.35+.25*(1-k),.5+.2*(1-k),.8]:[.12,.1,.08];c.push(...col)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));sc.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
 const s=new THREE.Mesh(new THREE.SphereGeometry(.6,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(30,28,25)}));s.position.set(3,7,4);sc.add(s);return pm.fromScene(sc,.02).texture}
export function setupR(r){r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setPixelRatio(Math.min(2,devicePixelRatio||1))}
