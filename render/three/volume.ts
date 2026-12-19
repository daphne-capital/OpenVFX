import type * as T from 'three';
import type { Frame, VolumeItem } from '../../core/frame.ts';
import type { ThreeLib, ThreeRendererOptions } from './renderer.ts';
import { volumeCache } from './volume-cache.ts';
import { vertex, march, composite } from './volume-shader.ts';

export type VolumeLib = Pick<typeof T, 'WebGLRenderTarget' | 'Data3DTexture' | 'RedFormat' | 'RepeatWrapping' | 'Scene'>;

/** No GPU objects until the first admitted layer. A partial three namespace can always draw its fallback. */
export function volumePass(lib: ThreeLib, group: T.Group, options: ThreeRendererOptions, gain: number) {
  if (!lib.WebGLRenderTarget || !lib.Data3DTexture || !lib.Scene || !lib.RedFormat || !lib.RepeatWrapping) return null;
  const three = lib as ThreeLib & VolumeLib;
  const sequences = volumeCache(three, typeof options.volumes === 'object' ? options.volumes : {
    sequences: { 'rolling-smoke': './vfx/sheets/volumes/rolling-smoke.json', plume: './vfx/sheets/volumes/plume.json' },
  });
  const bytes = new Uint8Array(32 ** 3);
  let seed = 197;
  for (let i = 0; i < bytes.length; i++) bytes[i] = (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24;
  const grain = new three.Data3DTexture(bytes, 32, 32, 32);
  grain.format = three.RedFormat;
  grain.minFilter = grain.magFilter = three.LinearFilter;
  grain.wrapS = grain.wrapT = grain.wrapR = three.RepeatWrapping;
  grain.needsUpdate = true;
  const target = new three.WebGLRenderTarget(1, 1, { depthBuffer: false, generateMipmaps: false });
  const scene = new three.Scene();
  const geo = new three.BufferGeometry();
  geo.setAttribute('position', new three.BufferAttribute(new Float32Array([0,0,0, 1,0,0, 1,1,0, 0,0,0, 1,1,0, 0,1,0]), 3));
  const depth = options.depthTest !== false && options.softParticles?.depth;
  const defines = depth ? { WITH_DEPTH: 1 } : {};
  const vp = new three.Vector4(), corner = new three.Vector4(), bounds = new three.Vector4();
  const box = new three.Matrix4(), inverse = new three.Matrix4(), clip = new three.Matrix4(), toBox = new three.Matrix4();
  const common = { bounds: { value: bounds }, boxToClip: { value: clip }, clipToBox: { value: toBox }, sceneZ: { value: depth || null } };
  const lights = new Float32Array(32), recipe = new three.Vector4();
  const uniforms = { ...common, relief: { value: false }, marchSteps: { value: 28 }, boxToWorld: { value: box }, worldToBox: { value: inverse },
    baked: { value: grain }, sampleFrames: { value: new three.Vector4() },
    grain: { value: grain }, paint: { value: new Float32Array(12) }, lights: { value: lights },
    recipe: { value: recipe }, clockSeed: { value: new three.Vector4() } };
  const pass = new three.ShaderMaterial({ glslVersion: three.GLSL3, uniforms, defines, vertexShader: vertex,
    fragmentShader: march, depthWrite: false, depthTest: false, toneMapped: false });
  const quad = new three.Mesh(geo, pass);
  quad.frustumCulled = false;
  scene.add(quad);
  const opacity = new three.Vector3();
  const display = new three.ShaderMaterial({ name: 'OpenVFX volume', glslVersion: three.GLSL3, defines,
    uniforms: { ...common, image: { value: target.texture }, opacityAddGain: { value: opacity } },
    vertexShader: vertex, fragmentShader: composite, depthTest: options.depthTest !== false, depthWrite: false,
    transparent: true, premultipliedAlpha: true, toneMapped: options.toneMapped === true });

  function before(r: T.WebGLRenderer, camera: T.Camera, item: VolumeItem, frame: Frame) {
    r.getCurrentViewport(vp);
    const [steps, divisor] = frame.volumeQuality ?? [28, 2];
    uniforms.relief.value = !!item.promoted;
    uniforms.marchSteps.value = steps;
    target.setSize(Math.max(1, Math.ceil(vp.z / divisor)), Math.max(1, Math.ceil(vp.w / divisor)));
    box.fromArray(item.box);
    inverse.copy(box).invert();
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(box);
    toBox.copy(clip).invert();
    // Restrict both passes to the box; near-plane crossings conservatively cover the viewport.
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, 1).applyMatrix4(clip);
      if (corner.w <= 0) { x0 = y0 = 0; x1 = y1 = 1; break; }
      const x = .5 + .5 * corner.x / corner.w, y = .5 + .5 * corner.y / corner.w;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    bounds.set(Math.max(0, x0 - 2 / target.width), Math.max(0, y0 - 2 / target.height),
      Math.min(1, x1 + 2 / target.width), Math.min(1, y1 + 2 / target.height));
    const s = item.fallback;
    const sequence = item.sequence && sequences?.get(item.sequence);
    const sample = uniforms.sampleFrames.value;
    if (sequence) {
      const cursor = s.t[1] * (sequence.loop ? sequence.frames : sequence.frames - 1);
      const i = Math.floor(cursor);
      sample.set(i, (i + 1) % sequence.frames, cursor - i, Math.ceil(sequence.frames / 16));
      uniforms.baked.value = sequence.texture;
    } else {
      sample.set(0, 0, 0, 0);
      uniforms.baked.value = grain;
    }
    uniforms.paint.value.set(s.c);
    uniforms.clockSeed.value.fromArray(s.t);
    recipe.set(item.density, item.turbulence, item.flow, s.add);
    opacity.set(s.t[3], s.add, gain);
    lights.fill(0);
    for (let i = 0; i < Math.min(4, frame.lights.length); i++) {
      const l = frame.lights[i]!;
      lights.set([l.x,l.y,l.z,l.radius,l.r*l.intensity,l.g*l.intensity,l.b*l.intensity,0], i * 8);
    }
    // A nested render just before this layer preserves transparent ordering and reuses one target for every box.
    const prior = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel();
    const clear = r.autoClear, xr = r.xr.enabled;
    try {
      r.xr.enabled = false; r.autoClear = false;
      r.setRenderTarget(target);
      pass.uniformsNeedUpdate = true;
      r.render(scene, camera);
    } finally {
      r.setRenderTarget(prior, face, mip);
      r.autoClear = clear; r.xr.enabled = xr;
    }
    display.uniformsNeedUpdate = true;
  }

  function slot() {
    const mesh = new three.Mesh(geo, display);
    mesh.userData.isVfx = true;
    mesh.raycast = () => {};
    mesh.frustumCulled = false;
    group.add(mesh);
    const s = { mesh, item: null as VolumeItem | null, frame: null as Frame | null };
    mesh.onBeforeRender = (r, _scene, camera, _geo, material) => {
      if (s.item && s.frame && material === display) before(r, camera, s.item, s.frame);
    };
    return s;
  }
  const slots: ReturnType<typeof slot>[] = [];
  let used = 0;
  // Compile the march and composite separately. Until each is ready, keep drawing the ordinary layer.
  let stage = 0, pending = false, retired = false;
  function release() { pass.dispose(); display.dispose(); }
  const uploaded = new WeakSet<object>();
  function ready(camera: T.Camera) {
    const schedule = options.progressive;
    if (!schedule || stage === 2) return true;
    if (pending || !schedule.admit()) return false;
    const gl = schedule.webgl;
    if (!gl?.compileAsync) { stage = 2; return false; }
    const object = stage === 0 ? scene : new three.Mesh(geo, display);
    pending = true;
    const previous = gl.getRenderTarget(), face = gl.getActiveCubeFace(), mip = gl.getActiveMipmapLevel();
    try {
      if (stage === 0) gl.setRenderTarget(target);
      void gl.compileAsync(object, camera).then(() => { stage++; }, () => { stage = -1; }).finally(() => {
        pending = false;
        if (retired) release();
      });
    } catch { pending = false; stage = -1; }
    finally { if (gl.getRenderTarget() !== previous) gl.setRenderTarget(previous, face, mip); }
    return false;
  }
  return {
    reset() {
      for (const s of slots) { s.mesh.visible = false; s.item = null; s.frame = null; }
      used = 0;
    },
    surface(r: T.WebGLRenderer, camera: T.Camera, item: VolumeItem, frame: Frame, mat: T.ShaderMaterial) {
      before(r, camera, item, frame);
      // The camera ray in box space gives the signed shift of the foreground folds on orbit.
      // Perspective rays converge at the eye; an orthographic camera has parallel rays.
      const eye = camera.matrixWorld.elements;
      if (camera.projectionMatrix.elements[15] === 0) corner.set(eye[12], eye[13], eye[14], 1);
      else corner.set(eye[8], eye[9], eye[10], 0);
      corner.applyMatrix4(inverse);
      const length = Math.hypot(corner.x, corner.y, corner.z) || 1;
      const u = mat.uniforms;
      u.uRelief!.value = target.texture;
      u.uReliefView!.value.copy(vp);
      u.uReliefBounds!.value.copy(bounds);
      u.uReliefParams!.value.set(.96 * corner.x / length, .96 * corner.y / length,
        item.promoted === 'fire' ? .26 : 1, frame.volumeQuality?.[1] ?? 2);
      mat.uniformsNeedUpdate = true;
    },
    draw(frame: Frame, item: VolumeItem, camera: T.Camera, surface?: T.Object3D | null) {
      const data = item.sequence ? sequences.get(item.sequence) : undefined;
      if (stage < 0 || !ready(camera) || (item.sequence && !data)) return null;
      if (data && !uploaded.has(data)) {
        if (options.progressive && !options.progressive.admit()) return null;
        uploaded.add(data);
      }
      if (surface) return surface;
      const s = slots[used] ??= slot();
      used++;
      s.item = item; s.frame = frame;
      return s.mesh;
    },
    dispose() {
      for (const s of slots) group.remove(s.mesh);
      sequences?.dispose();
      target.dispose(); grain.dispose(); geo.dispose();
      retired = true;
      if (!pending) release();
    },
  };
}
