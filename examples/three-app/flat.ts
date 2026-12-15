// Three Flat: a small 2D game drawn with three.js (an orthographic camera, one world unit per pixel, y up), using
// OpenVFX through hosts/three.ts with ground: 'screen', so ground rings lie in the screen plane instead of edge-on.
//   arrows or WASD move · Space slash · click shoot · E blow up a crate · L lightning · R rain on/off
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
const size = { w: proof ? settings.width : innerWidth, h: proof ? settings.height : innerHeight };

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.setSize(size.w, size.h);
stage.appendChild(renderer.domElement);

// ---------------------------------------------------------------- the world (pixels, y up, origin at the world centre)
const BG = new THREE.Color(PLAIN_BG);
const NIGHT = new THREE.Color('#141a3a');
const scene = new THREE.Scene();
scene.background = BG;
const camera = new THREE.OrthographicCamera(-size.w / 2, size.w / 2, size.h / 2, -size.h / 2, -1000, 1000);
const sprites: THREE.Object3D[] = [];
const quad = (w: number, h: number, color: number, x: number, y: number): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, 0);
  scene.add(m);
  sprites.push(m);
  return m;
};
const disc = (r: number, color: number, x: number, y: number): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, 0);
  scene.add(m);
  sprites.push(m);
  return m;
};
for (let y = -600; y < 600; y += 80) for (let x = -800; x < 800; x += 80) quad(80, 80, (x + y) % 160 === 0 ? 0x2a3245 : 0x263044, x + 40, y + 40);
const crates = [[-120, 60, 140], [300, -200, 90], [-500, -300, 110], [520, 260, 100]].map(([x = 0, y = 0, s = 0]) => quad(s, s, 0x8a5a2b, x, y));
const enemies = [[160, 120], [-300, 220], [420, -40], [-160, -260]].map(([x = 0, y = 0]) => ({ m: disc(26, 0xc4473a, x, y), home: x, dir: 1, alive: true }));
const coins = Array.from({ length: 8 }, (_, i) => disc(11, 0xf4c542, -560 + i * 160, -220 + (i % 3) * 220));
const player = quad(36, 52, 0x4a8fe0, -300, 0);
const marker = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ color: MARKER }));
marker.visible = false;
scene.add(marker);
let score = 0;

// ---------------------------------------------------------------- OpenVFX
const synth = createSynth();
let trauma = 0;
let clock = 0;
let frozenUntil = 0;
const gameOn: HostCallbacks = {
  ...synth.callbacks,
  feel: (e) => {
    if (!reduced) trauma = Math.min(1, trauma + e.shake);
    frozenUntil = Math.max(frozenUntil, clock + e.hitstop / 1000);
  },
  signal: (e) => {
    if (e.name === 'covered') scene.background = scene.background === NIGHT ? BG : NIGHT;
  },
};
let fx: ThreeHost | null = null;
if (settings.mount) {
  fx = mountThree(THREE, {
    scene, camera, theme: settings.theme, effects: EFFECTS, events: BINDINGS, seed: 7, reducedMotion: reduced,
    // One effect unit is 48 pixels here. A flat game draws effects over its sprites: no depth test, drawn last.
    unit: 48, ground: 'screen', groundSquash: 1, depthTest: false, renderOrder: 1000,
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
const toWorld = (sx: number, sy: number): Point => {
  const el = renderer.domElement;
  const v = new THREE.Vector3((sx / el.clientWidth) * 2 - 1, 1 - (sy / el.clientHeight) * 2, 0).unproject(camera);
  return { x: v.x, y: v.y };
};
const closest = <T extends { position: THREE.Vector3; visible: boolean }>(list: T[]): T | null =>
  list.filter((t) => t.visible).reduce<T | null>((best, t) => (!best || t.position.distanceTo(player.position) < best.position.distanceTo(player.position) ? t : best), null);
renderer.domElement.addEventListener('pointerdown', (e) => {
  void synth.resume();
  const box = renderer.domElement.getBoundingClientRect();
  const target = toWorld(e.clientX - box.left, e.clientY - box.top);
  pointer = target;
  if (proof) return;
  cue('attack.shoot', { x: player.position.x, y: player.position.y, target: [target.x, target.y] });
  timers.push({
    at: clock + 0.25,
    run: () => {
      cue('bullet.impact', target);
      const hit = enemies.find((en) => en.alive && Math.hypot(en.m.position.x - target.x, en.m.position.y - target.y) < 40);
      if (hit) {
        hit.alive = false;
        hit.m.visible = false;
        cue('death.enemy', { x: hit.m.position.x, y: hit.m.position.y });
      }
    },
  });
});
renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!proof) {
    camera.zoom = Math.min(2, Math.max(0.6, camera.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    camera.updateProjectionMatrix();
  }
}, { passive: false });
addEventListener('keydown', (e) => {
  void synth.resume();
  if (proof || e.repeat) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  const p = player.position;
  if (k === ' ') {
    cue('attack.slash', { x: p.x + 30, y: p.y });
    for (const en of enemies) {
      if (en.alive && Math.hypot(en.m.position.x - p.x - 30, en.m.position.y - p.y) < 80) {
        en.alive = false;
        en.m.visible = false;
        cue('hit.heavy', { x: en.m.position.x, y: en.m.position.y });
      }
    }
  } else if (k === 'e') {
    const crate = closest(crates);
    if (crate) {
      crate.visible = false;
      cue('barrel.explode', { x: crate.position.x, y: crate.position.y });
    }
  } else if (k === 'l') {
    const en = enemies.find((x) => x.m === closest(enemies.filter((y) => y.alive).map((y) => y.m)));
    if (en) {
      en.alive = false;
      en.m.visible = false;
      cue('strike.lightning', { x: en.m.position.x, y: en.m.position.y - 20 });
    }
  } else if (k === 'r') {
    if (rain) { rain.stop(); rain = null; } else rain = cue('weather.rain', { x: p.x, y: p.y });
  } else if (k === 'h') {
    if (heal) { heal.stop(); heal = null; } else heal = fx?.vfx.play('heal.aura', { x: p.x, y: p.y - 26 }) ?? null;
  } else if (k === 'g' && !charge) {
    charge = cue('charge.gather', { x: p.x, y: p.y });
  } else if (k === 't') {
    cue('scene.change', { x: camera.position.x, y: camera.position.y });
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
// The camera, in Phaser's convention so every example reads the same: scroll is the world offset in screen pixels
// (y down), zoom is about the screen centre.
const cam = { x: 0, y: 0 };
function placeCamera(): void {
  const k = trauma * trauma * 12;
  camera.position.set(cam.x + (k > 0.05 ? Math.sin(clock * 83) * k : 0), -cam.y + (k > 0.05 ? Math.cos(clock * 97) * k : 0), 10);
}

function simulate(dt: number): void {
  const dx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  const dy = (keys.has('arrowup') || keys.has('w') ? 1 : 0) - (keys.has('arrowdown') || keys.has('s') ? 1 : 0);
  const p = player.position;
  p.x = Math.min(780, Math.max(-780, p.x + dx * 260 * dt));
  p.y = Math.min(580, Math.max(-580, p.y + dy * 260 * dt));
  for (const en of enemies) {
    if (!en.alive) continue;
    en.m.position.x += en.dir * 60 * dt;
    if (Math.abs(en.m.position.x - en.home) > 80) en.dir = -en.dir;
  }
  for (const coin of coins) {
    if (coin.visible && coin.position.distanceTo(p) < 36) {
      coin.visible = false;
      score += 10;
      cue('pickup.coin', { x: coin.position.x, y: coin.position.y, text: '+10' });
    }
  }
  for (let i = timers.length - 1; i >= 0; i -= 1) {
    const timer = timers[i];
    if (timer && clock >= timer.at) {
      timers.splice(i, 1);
      timer.run();
    }
  }
  heal?.moveTo(p.x, p.y - 26);
  charge?.moveTo(p.x, p.y);
  rain?.moveTo(p.x, p.y);
  cam.x = p.x;
  cam.y = -p.y;
  document.title = `Three Flat · score ${score}`;
}

const resize = (w: number, h: number): void => {
  renderer.setSize(w, h);
  camera.left = -w / 2;
  camera.right = w / 2;
  camera.top = h / 2;
  camera.bottom = -h / 2;
  camera.updateProjectionMatrix();
};
addEventListener('resize', () => {
  if (!proof) resize(innerWidth, innerHeight);
});

let last = performance.now();
function loop(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!proof) {
    clock += dt;
    trauma = Math.max(0, trauma - dt * 1.6);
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
requestAnimationFrame(loop);

// ---------------------------------------------------------------- proof mode (tools/hosts-check.mjs)
if (proof) {
  const setScene = (mode: 'plain' | 'sprites'): void => {
    for (const o of sprites) o.visible = mode === 'sprites';
  };
  setScene(settings.scene);
  installProof({
    host: 'three-flat',
    engine: `three r${THREE.REVISION} (orthographic, ground: screen)`,
    options: { unit: 48, yDown: false, groundSquash: 1 },
    reduced,
    vfx: () => fx?.vfx ?? null,
    scene: setScene,
    world: toWorld,
    camera: (c) => {
      cam.x = c.x;
      cam.y = c.y;
      camera.zoom = c.zoom;
      camera.updateProjectionMatrix();
    },
    resize: (w, h) => resize(w, h),
    marker: (at) => {
      marker.visible = at !== null;
      if (at) marker.position.set(at.x, at.y, 0.5);
    },
    block: () => ({ x: crates[0]?.position.x ?? 0, y: crates[0]?.position.y ?? 0 }),
    showBlock: (visible) => {
      const c = crates[0];
      if (c) c.visible = visible;
    },
    feel: () => ({ shake: trauma * trauma * 12, hitstop: frozenUntil > 0 }),
    resetFeel: () => {
      trauma = 0;
      frozenUntil = 0;
      scene.background = BG;
    },
    voices: () => synth.playing,
    canvas: () => renderer.domElement,
    overlay: () => null,
    lastPointer: () => pointer,
  });
}
