// Three Arena: a small 3D three.js game with a perspective camera that follows the player, using OpenVFX through
// hosts/three.ts. Effects are meshes in the game's own scene: they depth-test against the boxes and use its lights.
//   WASD or arrows move · Space slash · click the floor shoot · E blow up a crate · L lightning · R rain on/off
//   H heal on/off · hold G charge · T scene change · mouse wheel zoom
import * as THREE from 'three';
import { BINDINGS } from '../../events/bindings.ts';
import { EFFECTS } from '../../effects/index.ts';
import type { Handle, HostCallbacks, PlayOptions } from '../../core/types.ts';
import { mountThree } from '../../hosts/three.ts';
import type { ThreeHost } from '../../hosts/three.ts';
import { createSynth } from '../../hosts/sound.ts';
import { MARKER, PLAIN_BG, installProof, readSettings, recordCallbacks } from '../../tools/stage/hosts-proof.ts';
import type { Point } from '../../tools/stage/hosts-proof.ts';

const settings = readSettings({ width: 960, height: 540 });
const proof = settings.proof;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = document.getElementById('stage') as HTMLDivElement;
const size = (): { w: number; h: number } => (proof ? { w: settings.width, h: settings.height } : { w: innerWidth, h: innerHeight });

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.setSize(size().w, size().h);
stage.appendChild(renderer.domElement);

// ---------------------------------------------------------------- the world
const SKY = new THREE.Color('#2b3a5c');
const scene = new THREE.Scene();
scene.background = SKY;
const camera = new THREE.PerspectiveCamera(50, size().w / size().h, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x302820, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(6, 12, 4);
scene.add(sun);
const props: THREE.Object3D[] = [];
const add = <T extends THREE.Object3D>(o: T): T => {
  scene.add(o);
  props.push(o);
  return o;
};
add(new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4b5568, roughness: 0.95 })));
const crates = [[-3, -2, 1.6], [3, -1, 1.1], [0, -6, 1.3], [5, 4, 1.2]].map(([x = 0, z = 0, s = 1]) => {
  const m = add(new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 })));
  m.position.set(x, s / 2, z);
  return m;
});
const enemies = [[2, -4], [-5, 2], [6, -3], [-2, 5]].map(([x = 0, z = 0]) => {
  const m = add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), new THREE.MeshStandardMaterial({ color: 0xc4473a })));
  m.position.set(x, 0.5, z);
  return { m, home: x, dir: 1, alive: true };
});
const coins = Array.from({ length: 8 }, (_, i) => {
  const m = add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf4c542, metalness: 0.6, roughness: 0.3 })));
  const a = (i / 8) * Math.PI * 2;
  m.position.set(Math.cos(a) * 7, 0.5, Math.sin(a) * 7);
  return m;
});
const player = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.8, 6, 16), new THREE.MeshStandardMaterial({ color: 0x4a8fe0 })));
player.position.set(0, 0.75, 2);
const marker = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshBasicMaterial({ color: MARKER }));
marker.visible = false;
scene.add(marker);
let facing = new THREE.Vector3(0, 0, -1);
let score = 0;
const view = { target: new THREE.Vector3(0, 1, 2), orbit: 0, zoom: 1 };

// ---------------------------------------------------------------- OpenVFX
const synth = createSynth();
let trauma = 0;
let clock = 0;
let frozenUntil = 0;
let night = false;
const gameOn: HostCallbacks = {
  ...synth.callbacks,
  // Camera feel goes to the game's own camera: shake moves the camera below, hit-stop freezes the game.
  feel: (e) => {
    if (!reduced) trauma = Math.min(1, trauma + e.shake);
    frozenUntil = Math.max(frozenUntil, clock + e.hitstop / 1000);
  },
  signal: (e) => {
    if (e.name === 'covered') {
      night = !night;
      scene.background = night ? new THREE.Color('#141a3a') : SKY;
    }
  },
};
let fx: ThreeHost | null = null;
if (settings.mount) {
  fx = mountThree(THREE, {
    scene, camera, theme: settings.theme, effects: EFFECTS, events: BINDINGS, lights: true, reducedMotion: reduced, seed: 7,
    on: proof ? recordCallbacks(gameOn, () => fx?.vfx ?? null) : gameOn,
  });
}
const cue = (event: string, o: PlayOptions): Handle | null => fx?.vfx.cue(event, o) ?? null;
let rain: Handle | null = null;
let heal: Handle | null = null;
let charge: Handle | null = null;
const timers: { at: number; run: () => void }[] = [];

// ---------------------------------------------------------------- input
const keys = new Set<string>();
let pointer: Point | null = null;
const ray = new THREE.Raycaster();
/** Shots fly level at this height (the player's chest), so a click aims at the point on that plane. */
const AIM_HEIGHT = 1;
/** The point on the horizontal plane at `height` under a CSS pixel of the canvas. */
const pick = (sx: number, sy: number, height: number): Point => {
  const el = renderer.domElement;
  ray.setFromCamera(new THREE.Vector2((sx / el.clientWidth) * 2 - 1, 1 - (sy / el.clientHeight) * 2), camera);
  const hit = new THREE.Vector3();
  ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), hit);
  return { x: hit.x, y: hit.y, z: hit.z };
};
const closest = <T extends { position: THREE.Vector3; visible: boolean }>(list: T[]): T | null =>
  list.filter((t) => t.visible).reduce<T | null>((best, t) => (!best || t.position.distanceTo(player.position) < best.position.distanceTo(player.position) ? t : best), null);

renderer.domElement.addEventListener('pointerdown', (e) => {
  void synth.resume();
  const box = renderer.domElement.getBoundingClientRect();
  const target = pick(e.clientX - box.left, e.clientY - box.top, AIM_HEIGHT);
  pointer = target;
  if (proof) return;
  cue('attack.shoot', { x: player.position.x, y: 1, z: player.position.z, target: [target.x, target.y, target.z ?? 0] });
  timers.push({
    at: clock + 0.25,
    run: () => {
      cue('bullet.impact', { x: target.x, y: target.y, z: target.z, direction: [facing.x, 0, facing.z] });
      const hit = enemies.find((en) => en.alive && Math.hypot(en.m.position.x - target.x, en.m.position.z - (target.z ?? 0)) < 0.8);
      if (hit) {
        hit.alive = false;
        hit.m.visible = false;
        cue('death.enemy', { x: hit.m.position.x, y: 0.5, z: hit.m.position.z });
      }
    },
  });
});
renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!proof) view.zoom = Math.min(2, Math.max(0.6, view.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
}, { passive: false });
addEventListener('keydown', (e) => {
  void synth.resume();
  if (proof || e.repeat) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  const p = player.position;
  if (k === ' ') {
    const at = p.clone().addScaledVector(facing, 0.8);
    cue('attack.slash', { x: at.x, y: 1, z: at.z, direction: [facing.x, 0, facing.z] });
    for (const en of enemies) {
      if (en.alive && en.m.position.distanceTo(at) < 1.4) {
        en.alive = false;
        en.m.visible = false;
        cue('hit.heavy', { x: en.m.position.x, y: 0.5, z: en.m.position.z });
      }
    }
  } else if (k === 'e') {
    const crate = closest(crates);
    if (crate) {
      crate.visible = false;
      cue('barrel.explode', { x: crate.position.x, y: 0.05, z: crate.position.z });
    }
  } else if (k === 'l') {
    const en = closest(enemies.filter((x) => x.alive).map((x) => x.m));
    const hit = enemies.find((x) => x.m === en);
    if (en && hit) {
      hit.alive = false;
      en.visible = false;
      cue('strike.lightning', { x: en.position.x, y: 0, z: en.position.z });
    }
  } else if (k === 'r') {
    if (rain) { rain.stop(); rain = null; } else rain = cue('weather.rain', { x: p.x, y: 3, z: p.z });
  } else if (k === 'h') {
    if (heal) { heal.stop(); heal = null; } else heal = fx?.vfx.play('heal.aura', { x: p.x, y: 0.02, z: p.z }) ?? null;
  } else if (k === 'g' && !charge) {
    charge = cue('charge.gather', { x: p.x, y: 1, z: p.z });
  } else if (k === 't') {
    cue('scene.change', { x: p.x, y: 1, z: p.z });
  }
});
addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === 'g' && charge) {
    charge.stop();
    charge = null;
  }
});

// ---------------------------------------------------------------- the loop
function placeCamera(): void {
  const dist = 12 / view.zoom;
  const t = view.target;
  camera.position.set(t.x + Math.sin(view.orbit) * dist * 0.8, t.y + dist * 0.6, t.z + Math.cos(view.orbit) * dist * 0.8);
  camera.lookAt(t);
  const k = trauma * trauma * 0.25;
  if (k > 0.002) camera.position.add(new THREE.Vector3(Math.sin(clock * 83) * k, Math.cos(clock * 97) * k, 0).applyQuaternion(camera.quaternion));
}

function simulate(dt: number): void {
  const dx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  const dz = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0);
  if (dx !== 0 || dz !== 0) facing = new THREE.Vector3(dx, 0, dz).normalize();
  player.position.x = Math.min(18, Math.max(-18, player.position.x + dx * 5 * dt));
  player.position.z = Math.min(18, Math.max(-18, player.position.z + dz * 5 * dt));
  for (const en of enemies) {
    if (!en.alive) continue;
    en.m.position.x += en.dir * 1.2 * dt;
    if (Math.abs(en.m.position.x - en.home) > 1.5) en.dir = -en.dir;
  }
  for (const coin of coins) {
    coin.rotation.y += dt * 3;
    if (coin.visible && coin.position.distanceTo(player.position) < 0.8) {
      coin.visible = false;
      score += 10;
      cue('pickup.coin', { x: coin.position.x, y: 1, z: coin.position.z, text: '+10' });
    }
  }
  for (let i = timers.length - 1; i >= 0; i -= 1) {
    const timer = timers[i];
    if (timer && clock >= timer.at) {
      timers.splice(i, 1);
      timer.run();
    }
  }
  const p = player.position;
  heal?.moveTo(p.x, 0.02, p.z);
  charge?.moveTo(p.x, 1, p.z);
  rain?.moveTo(p.x, 3, p.z);
  view.target.set(p.x, 1, p.z);
  document.title = `Three Arena · score ${score}`;
}

addEventListener('resize', () => {
  if (proof) return;
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

let last = performance.now();
function loop(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!proof) {
    clock += dt;
    trauma = Math.max(0, trauma - dt * 1.6);
    // Hit-stop holds the game and its effects for a few frames.
    if (clock >= frozenUntil) {
      simulate(dt);
      placeCamera();
      fx?.update(dt);
    } else fx?.sync();
  } else {
    placeCamera();
    fx?.sync();
  }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
placeCamera();
requestAnimationFrame(loop);

// ---------------------------------------------------------------- proof mode (tools/hosts-check.mjs)
if (proof) {
  view.target.set(0, 1, 0);
  const setScene = (mode: 'plain' | 'sprites'): void => {
    for (const o of props) o.visible = mode === 'sprites';
    scene.background = mode === 'sprites' ? SKY : new THREE.Color(PLAIN_BG);
  };
  setScene(settings.scene);
  installProof({
    host: 'three',
    engine: `three r${THREE.REVISION} (perspective)`,
    options: { unit: 1, yDown: false, groundSquash: 1 },
    reduced,
    vfx: () => fx?.vfx ?? null,
    scene: setScene,
    // Effects in this game sit at aiming height, so the checker's points are on that plane, the same one a click hits.
    world: (sx, sy) => pick(sx, sy, AIM_HEIGHT),
    camera: (c) => {
      view.target.set(c.x, 1, c.y);
      view.zoom = c.zoom;
      view.orbit = c.orbit ?? 0;
    },
    resize: (w, h) => {
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    marker: (at) => {
      marker.visible = at !== null;
      if (at) marker.position.set(at.x, at.y, at.z ?? 0);
    },
    block: () => {
      const c = crates[0];
      return { x: c?.position.x ?? 0, y: c?.position.y ?? 0, z: c?.position.z ?? 0 };
    },
    showBlock: (visible) => {
      const c = crates[0];
      if (c) c.visible = visible;
    },
    eye: () => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z }),
    feel: () => ({ shake: trauma * trauma * 0.25, hitstop: frozenUntil > 0 }),
    resetFeel: () => {
      trauma = 0;
      frozenUntil = 0;
      night = false;
      scene.background = props[0]?.visible === false ? new THREE.Color(PLAIN_BG) : SKY;
    },
    voices: () => synth.playing,
    canvas: () => renderer.domElement,
    overlay: () => null,
    lastPointer: () => pointer,
  });
}
