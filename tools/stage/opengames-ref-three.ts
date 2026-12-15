// 3D diagnostic for tools/opengames-check.mjs, loaded into the 3D proof game's page only after the game has
// booted: it carries a second copy of three.js, and three warns once about that when this script loads, so the
// checker reads the page's warnings before injecting it. It explains misses of the WebGL2 reference, nothing else.
import * as THREE from 'three';
import { createThreeRenderer } from '../../render/three/renderer.ts';
import { playerAt } from './opengames-ref.ts';
import type { RefJob } from './opengames-ref.ts';

let own: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera } | null = null;

/**
 * 3D diagnostic: the same moment drawn by OpenVFX's own three.js renderer on a WebGLRenderer of its own (no
 * engine, no tone mapping, sRGB output), with the engine camera's matrices. Where the engine matches this but not
 * the WebGL2 reference, the difference is between OpenVFX's two renderers, not in the engine integration.
 */
export function referenceThree(job: RefJob): Uint8Array {
  if (!job.projection || !job.world || !job.view) throw new Error('referenceThree: needs the camera matrices and view');
  own ??= {
    renderer: new THREE.WebGLRenderer({ alpha: true, premultipliedAlpha: true, antialias: job.antialias === true, preserveDrawingBuffer: true }),
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
  };
  const { renderer, scene, camera } = own;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setPixelRatio(job.dpr);
  renderer.setSize(job.width / job.dpr, job.height / job.dpr, false);
  renderer.setClearColor(0x000000, 0);
  camera.matrixAutoUpdate = false;
  camera.matrixWorld.fromArray(job.world);
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  camera.projectionMatrix.fromArray(job.projection);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  const vfx = playerAt(job);
  const tr = createThreeRenderer(THREE);
  scene.add(tr.object);
  tr.update(vfx.frame(job.view), camera);
  renderer.render(scene, camera);
  const gl = renderer.getContext();
  const out = new Uint8Array(job.width * job.height * 4);
  gl.readPixels(0, 0, job.width, job.height, gl.RGBA, gl.UNSIGNED_BYTE, out);
  scene.remove(tr.object);
  tr.dispose();
  vfx.clear();
  return out;
}
