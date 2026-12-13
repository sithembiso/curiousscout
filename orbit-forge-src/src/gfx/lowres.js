// Drawing a smooth, expensive effect (3D clouds, air glow) at half resolution: half as wide and half as tall, a
// quarter of the pixels. The effect's mesh is moved into a scene of its own and drawn into a render target; a quad
// facing the camera at distance D then lays the result over the main image. The quad is depth-tested like anything
// else, so objects nearer than D still hide the effect, while everything behind D (sky, far worlds) is covered.
import * as THREE from 'three';

const VS = `#include <common>
#include <logdepthbuf_pars_vertex>
void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`;
const FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uTex;uniform vec2 uRes;void main(){
#include <logdepthbuf_fragment>
 vec4 c=texture2D(uTex,gl_FragCoord.xy/uRes);if(c.a<.002)discard;gl_FragColor=c;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

// mesh: the effect, drawn with premultiplied alpha (One, OneMinusSrcAlpha); order: renderOrder for its quad
export function makeLow(R, mesh, order) {
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { uTex: { value: rt.texture }, uRes: { value: new THREE.Vector2(1, 1) } },
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    vertexShader: VS, fragmentShader: FS }));
  q.frustumCulled = false; q.userData.bandOK = true; q.renderOrder = order; q.visible = false; R.sc.add(q);
  return { mesh, rt, q, sc: new THREE.Scene(), home: mesh.parent };
}

const _d = new THREE.Vector3(), _sz = new THREE.Vector2();
// on: draw at half resolution this frame (otherwise the mesh goes back into the main scene); D: the quad's distance
export function lowPass(R, cam, L, on, D) {
  const { mesh, q, rt } = L, r = R.r;
  const home = L.home;
  if (!on) { if (mesh.parent !== home) { home.add(mesh); if (home !== R.sc) mesh.position.set(0, 0, 0) } q.visible = false; return false }
  if (mesh.parent !== L.sc) L.sc.add(mesh);
  // a mesh that lives inside a group (the air glow is centred on Terra's group) keeps that group's position
  if (home !== R.sc) { home.updateWorldMatrix(true, false); mesh.position.setFromMatrixPosition(home.matrixWorld) }
  r.getDrawingBufferSize(_sz); const w = Math.max(1, _sz.x >> 1), h = Math.max(1, _sz.y >> 1); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
  // tone mapping is applied once, by the quad, so the effect itself renders untoned linear colour
  const oc = r.getClearAlpha(), ot = r.getRenderTarget(), osm = r.shadowMap.autoUpdate, otm = r.toneMapping;
  r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping;
  r.setRenderTarget(rt); r.setClearAlpha(0); r.clear(true, false, false); r.render(L.sc, cam);
  r.setRenderTarget(ot); r.setClearAlpha(oc); r.shadowMap.autoUpdate = osm; r.toneMapping = otm;
  cam.getWorldDirection(_d); q.position.copy(cam.position).addScaledVector(_d, D); q.quaternion.copy(cam.quaternion);
  const hh = 2 * D * Math.tan(cam.fov * Math.PI / 360) * 1.1; q.scale.set(hh * cam.aspect, hh, 1);
  q.material.uniforms.uRes.value.copy(_sz); q.visible = true; return true;
}
