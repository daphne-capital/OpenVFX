// Crate Run: a small side-view Canvas 2D game with a scrolling, zooming camera, using OpenVFX through the Canvas 2D
// bridge (hosts/canvas2d.ts). Effects are drawn into the game's own context after the world and before the HUD.
//   arrows or A/D move · Space slash · click shoot · E blow up a crate · L lightning · R rain on/off
//   H heal on/off · hold G charge · T scene change · + and - (or the wheel) zoom
import { BINDINGS } from '../../events/bindings.ts';
import { EFFECTS } from '../../effects/index.ts';
import { createVfx } from '../../core/player.ts';
import type { Vfx } from '../../core/player.ts';
import type { Handle, HostCallbacks } from '../../core/types.ts';
import { createCanvas2dBridge } from '../../hosts/canvas2d.ts';
import { createSynth } from '../../hosts/sound.ts';
import { MARKER, PLAIN_BG, installProof, readSettings, recordCallbacks } from '../../tools/stage/hosts-proof.ts';
import type { Point } from '../../tools/stage/hosts-proof.ts';

const settings = readSettings({ width: 960, height: 540 });
const proof = settings.proof;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('Canvas 2D is not available');
if (proof) {
  canvas.style.width = `${settings.width}px`;
  canvas.style.height = `${settings.height}px`;
}

// ---------------------------------------------------------------- the world
const WORLD_W = 2000;
const GROUND = 440;
const player = { x: 220, y: GROUND, facing: 1, speed: 260 };
const enemies = [520, 900, 1300, 1700].map((x) => ({ x, y: GROUND, dir: 1, home: x, alive: true }));
const coins = [380, 640, 760, 1100, 1450, 1820].map((x, i) => ({ x, y: GROUND - 70 - (i % 2) * 40, taken: false }));
const crates = [{ x: 460, w: 120, h: 120 }, { x: 1000, w: 80, h: 80 }, { x: 1560, w: 100, h: 100 }].map((c) => ({ ...c, alive: true }));
const cam = { x: 0, y: 0, zoom: 1, rotation: 0 };
let night = false;
let score = 0;

// ---------------------------------------------------------------- OpenVFX
const synth = createSynth();
let trauma = 0;
let frozenUntil = 0;
let clock = 0;
const gameOn: HostCallbacks = {
  ...synth.callbacks,
  // Camera feel goes to the game's own camera: shake is added to the camera transform below, hit-stop freezes the game.
  feel: (e) => {
    if (!reduced) trauma = Math.min(1, trauma + e.shake);
    frozenUntil = Math.max(frozenUntil, clock + e.hitstop / 1000);
  },
  signal: (e) => {
    if (e.name === 'covered') night = !night;
  },
};
let vfx: Vfx | null = null;
const on = proof ? recordCallbacks(gameOn, () => vfx) : gameOn;
if (settings.mount) {
  vfx = createVfx({
    theme: settings.theme, effects: EFFECTS, events: BINDINGS, unit: 48, yDown: true, groundSquash: 0.45,
    reducedMotion: reduced, seed: 7, on,
  });
}
const bridge = settings.mount ? createCanvas2dBridge() : null;
const fx = {
  cue: (event: string, o: Parameters<Vfx['cue']>[1]): Handle | null => vfx?.cue(event, o) ?? null,
  play: (id: string, o: Parameters<Vfx['play']>[1]): Handle | null => vfx?.play(id, o) ?? null,
};

let rain: Handle | null = null;
let heal: Handle | null = null;
let charge: Handle | null = null;
const timers: { at: number; run: () => void }[] = [];

// ---------------------------------------------------------------- input
const keys = new Set<string>();
let pointer: Point | null = null;
const toWorld = (sx: number, sy: number): Point => {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  // The camera transform below, undone: unzoom, unrotate, then unscroll.
  const dx = (sx - w / 2) / cam.zoom;
  const dy = (sy - h / 2) / cam.zoom;
  const cos = Math.cos(cam.rotation);
  const sin = Math.sin(cam.rotation);
  return { x: cam.x + w / 2 + cos * dx + sin * dy, y: cam.y + h / 2 - sin * dx + cos * dy };
};
const nearest = <T extends { x: number }>(list: T[], x: number, ok: (t: T) => boolean): T | null =>
  list.filter(ok).reduce<T | null>((best, t) => (!best || Math.abs(t.x - x) < Math.abs(best.x - x) ? t : best), null);

canvas.addEventListener('pointerdown', (e) => {
  void synth.resume();
  const box = canvas.getBoundingClientRect();
  pointer = toWorld(e.clientX - box.left, e.clientY - box.top);
  if (proof) return;
  const target = pointer;
  fx.cue('attack.shoot', { x: player.x, y: player.y - 40, target: [target.x, target.y] });
  timers.push({
    at: clock + 0.25,
    run: () => {
      fx.cue('bullet.impact', { x: target.x, y: target.y });
      const hit = enemies.find((en) => en.alive && Math.hypot(en.x - target.x, en.y - 30 - target.y) < 50);
      if (hit) {
        hit.alive = false;
        fx.cue('death.enemy', { x: hit.x, y: hit.y - 30 });
      }
    },
  });
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!proof) cam.zoom = Math.min(2, Math.max(0.6, cam.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
}, { passive: false });
addEventListener('keydown', (e) => {
  void synth.resume();
  if (proof || e.repeat) return;
  keys.add(e.key.toLowerCase());
  const k = e.key.toLowerCase();
  if (k === ' ') {
    fx.cue('attack.slash', { x: player.x + player.facing * 40, y: player.y - 40, rotation: player.facing > 0 ? 0 : Math.PI });
    for (const en of enemies) {
      if (en.alive && Math.abs(en.x - player.x - player.facing * 50) < 70) {
        en.alive = false;
        fx.cue('hit.heavy', { x: en.x, y: en.y - 30, rotation: player.facing > 0 ? 0 : Math.PI });
      }
    }
  } else if (k === 'e') {
    const crate = nearest(crates, player.x, (c) => c.alive);
    if (crate) {
      crate.alive = false;
      fx.cue('barrel.explode', { x: crate.x, y: GROUND - crate.h / 2 });
    }
  } else if (k === 'l') {
    const en = nearest(enemies, player.x, (x) => x.alive);
    if (en) {
      en.alive = false;
      fx.cue('strike.lightning', { x: en.x, y: en.y });
    }
  } else if (k === 'r') {
    if (rain) { rain.stop(); rain = null; } else rain = fx.cue('weather.rain', { x: player.x, y: GROUND - 200 });
  } else if (k === 'h') {
    if (heal) { heal.stop(); heal = null; } else heal = fx.play('heal.aura', { x: player.x, y: player.y });
  } else if (k === 'g' && !charge) {
    charge = fx.cue('charge.gather', { x: player.x, y: player.y - 40 });
  } else if (k === 't') {
    fx.cue('scene.change', { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 });
  } else if (k === '+' || k === '=') cam.zoom = Math.min(2, cam.zoom * 1.1);
  else if (k === '-') cam.zoom = Math.max(0.6, cam.zoom / 1.1);
});
addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === 'g' && charge) {
    charge.stop();
    charge = null;
  }
});

// ---------------------------------------------------------------- simulation
function simulate(dt: number): void {
  const dir = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  if (dir !== 0) player.facing = dir;
  player.x = Math.min(WORLD_W - 40, Math.max(40, player.x + dir * player.speed * dt));
  for (const en of enemies) {
    if (!en.alive) continue;
    en.x += en.dir * 60 * dt;
    if (Math.abs(en.x - en.home) > 80) en.dir = -en.dir;
  }
  for (const c of coins) {
    if (!c.taken && Math.abs(c.x - player.x) < 30 && Math.abs(c.y - (player.y - 40)) < 60) {
      c.taken = true;
      score += 10;
      fx.cue('pickup.coin', { x: c.x, y: c.y, text: '+10' });
    }
  }
  for (let i = timers.length - 1; i >= 0; i -= 1) {
    const timer = timers[i];
    if (timer && clock >= timer.at) {
      timers.splice(i, 1);
      timer.run();
    }
  }
  heal?.moveTo(player.x, player.y);
  charge?.moveTo(player.x, player.y - 40);
  rain?.moveTo(player.x, GROUND - 200);
  // The camera follows the player sideways.
  const w = canvas.clientWidth;
  cam.x = Math.min(WORLD_W - w, Math.max(0, player.x - w / 2));
}

// ---------------------------------------------------------------- drawing
let marker: Point | null = null;
let plain = proof && settings.scene === 'plain';

function drawWorld(c: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, night ? '#141a3a' : '#2b3a5c');
  sky.addColorStop(1, night ? '#2a2347' : '#55708f');
  c.fillStyle = sky;
  c.fillRect(-WORLD_W, -h, WORLD_W * 3, h * 3);
  c.fillStyle = night ? '#1b2033' : '#33402f';
  c.fillRect(-WORLD_W, GROUND, WORLD_W * 3, h * 2);
  for (const crate of crates) {
    if (!crate.alive) continue;
    c.fillStyle = '#8a5a2b';
    c.fillRect(crate.x - crate.w / 2, GROUND - crate.h, crate.w, crate.h);
    c.strokeStyle = '#5b3a1a';
    c.lineWidth = 6;
    c.strokeRect(crate.x - crate.w / 2 + 3, GROUND - crate.h + 3, crate.w - 6, crate.h - 6);
  }
  for (const coin of coins) {
    if (coin.taken) continue;
    c.fillStyle = '#f4c542';
    c.beginPath();
    c.arc(coin.x, coin.y, 11, 0, Math.PI * 2);
    c.fill();
  }
  for (const en of enemies) {
    if (!en.alive) continue;
    c.fillStyle = '#c4473a';
    c.beginPath();
    c.arc(en.x, en.y - 26, 26, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#4a8fe0';
  c.beginPath();
  c.roundRect(player.x - 18, player.y - 72, 36, 72, 12);
  c.fill();
}

function frame(): void {
  if (!ctx) return;
  const ratio = Math.min(2, devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
  if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.fillStyle = PLAIN_BG;
  ctx.fillRect(0, 0, w, h);
  // Camera: zoom about the screen centre, then scroll; shake is part of it, so effects shake with the world.
  const k = trauma * trauma * 12;
  const sx = k > 0.05 ? Math.sin(clock * 83) * k : 0;
  const sy = k > 0.05 ? Math.cos(clock * 97) * k : 0;
  ctx.translate(w / 2 + sx, h / 2 + sy);
  ctx.rotate(cam.rotation);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x - w / 2, -cam.y - h / 2);
  if (!plain) drawWorld(ctx, w, h);
  if (marker) {
    ctx.fillStyle = MARKER;
    ctx.fillRect(marker.x - 5, marker.y - 5, 10, 10);
  }
  // Still inside the camera transform: the bridge reads it, so effects sit in world coordinates like the crates.
  if (bridge && vfx) bridge.draw(ctx, vfx);
  if (!plain) {
    // The HUD is drawn after the effects, so it stays readable above them.
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#e8ecf4';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(`Score ${score}`, 16, 28);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('arrows move · Space slash · click shoot · E crate · L lightning · R rain · H heal · hold G charge · T scene · +/- zoom', 16, h - 14);
  }
}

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
      vfx?.update(dt);
    }
  }
  frame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ---------------------------------------------------------------- proof mode (tools/hosts-check.mjs)
if (proof) {
  installProof({
    host: 'canvas2d',
    engine: 'Canvas 2D',
    options: { unit: 48, yDown: true, groundSquash: 0.45 },
    reduced,
    vfx: () => vfx,
    scene: (mode) => { plain = mode === 'plain'; },
    world: toWorld,
    camera: (c) => { cam.x = c.x; cam.y = c.y; cam.zoom = c.zoom; cam.rotation = c.rotation ?? 0; },
    resize: (w, h, css = 1) => {
      // A Canvas 2D game's screen is its CSS box, so stretching by CSS is just a bigger box.
      canvas.style.width = `${w * css}px`;
      canvas.style.height = `${h * css}px`;
    },
    marker: (at) => { marker = at; },
    block: () => {
      const crate = crates[0] ?? { x: 0, h: 0 };
      return { x: crate.x, y: GROUND - crate.h / 2 };
    },
    showBlock: (visible) => {
      const crate = crates[0];
      if (crate) crate.alive = visible;
    },
    feel: () => ({ shake: trauma * trauma * 12, hitstop: frozenUntil > 0 }),
    resetFeel: () => { trauma = 0; frozenUntil = 0; night = false; },
    voices: () => synth.playing,
    canvas: () => canvas,
    overlay: () => null,
    lastPointer: () => pointer,
  });
}
