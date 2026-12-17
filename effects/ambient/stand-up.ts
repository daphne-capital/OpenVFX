import { bump, defineEffect, ease, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { spotBeam, spotBricks, spotPool, spotShade } from '../../shapes/ambient-spotlight.ts';

type Param = 'poolWidth' | 'poolHeight' | 'spread' | 'beamHeight' | 'cone' | 'haze' | 'brick' | 'grain' | 'shade' | 'dust' | 'flicker';

/** Room round the lit bricks inside their quad, in units, so the last bricks are never cut by its edge. */
const MARGIN = 0.35;

function make(fx: Fx<Param>, calm: boolean): void {
  const { poolWidth: rx, poolHeight, spread, beamHeight, cone, haze, brick, grain, shade } = fx.p;
  const ry = rx * poolHeight;
  const soft = fx.look.edge > 0.2;
  const n = fx.intensity;
  // The wall quad is centred on the pool; the lit bricks and the shade both fade out inside it.
  const S = rx + spread + MARGIN;
  const wide = rx / S;
  const tall = ry / S;
  const reach = spread / rx;
  const rows = (2 * S) / brick;
  // The beam's quad runs from the pool's middle up to its source and is wide enough to hold the foot of the cone.
  const H = Math.max(beamHeight / 2 + 0.3, rx + 0.3);
  const mid: Vec2 = [0, beamHeight / 2];
  const foot = 0.9 * rx;
  const breath = (amount: number) => (soft && !calm ? (u: number): number => 1 - amount * (0.5 - 0.5 * Math.cos(TAU * u)) : 1);

  // Deep, uneven shadow round the pool, so the lit bricks stand out of it. Flat themes cannot draw a veil.
  if (soft) {
    fx.shape(spotShade, {
      name: 'shade', size: S, color: 'dark', alpha: 1, close: { alpha: fall(0) },
      p: { wide, tall, shade, reach },
    });
  }
  // The bricks, brightest in the pool and dying out in uneven bricks beyond it.
  fx.shape(spotBricks, {
    name: 'bricks', size: S, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.35, alpha: soft ? breath(fx.p.flicker * 0.6) : 1,
    close: { size: keys([0, 1], [0.6, 0.2], [1, 0]), alpha: soft ? fall(0.2) : 1 },
    p: { wide, tall, reach, rows, grain, mortar: 0.1 },
  });
  // The pool itself: a warm oval where the comic stands.
  fx.shape(spotPool, {
    name: 'pool', size: S, color: 'primary', color2: 'core', glow: 1, alpha: soft ? breath(fx.p.flicker) : 1,
    close: { size: keys([0, 1], [0.6, 0.3], [1, 0]), alpha: soft ? fall(0.2) : 1 },
    p: { wide, tall, soft: 0.55, amount: soft ? 0.75 : 1 },
  });
  // The beam, narrow at its source and wider at the pool.
  fx.shape(spotBeam, {
    name: 'beam', pos: mid, size: H, color: 'primary', color2: 'core', glow: 1, alpha: soft ? breath(fx.p.flicker * 0.7) : 1,
    close: { size: keys([0, 1], [0.7, 0.4], [1, 0]), alpha: soft ? fall(0) : 1 },
    p: {
      top: cone / H, bottom: foot / H, ytop: beamHeight / 2 / H, ybase: -beamHeight / 2 / H, haze,
    },
  });

  // Dust turning in the beam, and the odd speck that catches the light. Their longest life is half the period.
  const beamMid = (cone + foot) / 2;
  const count = fx.p.dust * n;
  const origin = { shape: 'box', w: beamMid * 1.7, h: beamHeight * 0.85, at: [0, beamHeight * 0.5] } as const;
  if (count > 0) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: count / 1.25, life: [1, 1.5], from: origin, speed: [0.02, 0.12], drag: 1,
      gravity: 0.08, wobble: { amp: calm ? 0 : 0.06, freq: 0.8 }, size: soft ? [0.03, 0.07] : [0.025, 0.045], sizeOver: bump(0.4),
      alphaOver: bump(0.4), color: ['core', 'accent', 'primary'], glow: 1, close: { size: fall(0) },
    });
    fx.sprites({
      name: 'glints', sprite: 'flare', rate: (count * 0.25) / 1.25, life: [1, 1.5], from: origin, speed: [0, 0.05], drag: 1,
      size: [0.06, 0.11], sizeOver: bump(0.5), alphaOver: bump(0.5), spin: calm ? 0 : [-1, 1],
      color: ['accent', 'core'], glow: 1, close: { size: fall(0) },
    });
  }

  fx.light({
    name: 'light', color: 'primary', radius: 2.2 * rx + 1, intensity: soft ? breath(fx.p.flicker) : 1, pos: [0, 0],
  });
  fx.sound('rise', { volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.stand-up',
  title: 'Spotlight on brick',
  category: 'ambient',
  kind: 'lightcast',
  objects: ['bricks'],
  use: 'A performer stands in a single spotlight against a bare brick wall. Play it at the spot on the wall where they stand; stop it when the act ends.',
  find: {
    en: ['spotlight', 'stand-up', 'comedy club', 'brick wall', 'stage light', 'light beam', 'dusty beam', 'single light', 'microphone spot'],
    zh: ['聚光灯', '单口喜剧', '喜剧俱乐部', '砖墙', '舞台灯', '光束', '尘埃'],
  },
  events: ['ambient.dust', 'ui.target', 'objective'],
  timing: 'sustained',
  duration: 3,
  attack: 0.6,
  release: 0.7,
  extent: 3.6,
  extentMax: 5.2,
  center: [0, 0.9],
  elemental: false,
  params: {
    poolWidth: { default: 1.6, min: 0.8, max: 2.6, about: 'Half the width of the pool of light on the wall, in units: a tight spot on one comic or a wide wash.' },
    poolHeight: { default: 0.55, min: 0.3, max: 0.9, about: 'How tall the pool is compared with how wide: a flat oval or nearly round.' },
    spread: { default: 0.6, min: 0.3, max: 1, about: 'How far the bricks stay lit beyond the pool, in units, before they sink into shadow.' },
    beamHeight: { default: 4.2, min: 2.5, max: 5.5, about: 'How high above the pool the beam starts, in units.' },
    cone: { default: 0.3, min: 0.1, max: 0.8, about: 'Half the width of the beam at its source: a pinpoint lamp or a broad one.' },
    haze: { default: 0.5, min: 0.15, max: 1, about: 'How thick the haze in the beam is; a flat style draws only its edge lines, a little bolder with more haze.' },
    brick: { default: 0.34, min: 0.2, max: 0.6, about: 'Height of one brick in units: small bricks for a far wall, big ones close up.' },
    grain: { default: 0.6, min: 0, max: 1, about: 'How uneven the bricks are in the light: 0 lights them all alike, 1 leaves many dim or dark.' },
    shade: { default: 0.55, min: 0, max: 0.9, about: 'How deep the shadow round the pool is; 0 for none.' },
    dust: { default: 18, min: 0, max: 40, about: 'Specks of dust turning in the beam each second, with a few bright glints among them; 0 for none.' },
    flicker: { default: 0.15, min: 0, max: 0.4, about: 'How much the light breathes over its three second cycle; 0 holds it steady.' },
  },
  variants: {
    amber: {
      about: 'The classic warm club light: amber beam and pool on deep brick red.',
      colors: ['#ffb347', '#8a3b12', '#ffe9b0'],
    },
    cool: {
      about: 'A cold blue-white spot for a tense late set or a night scene.',
      colors: ['#bcd8ff', '#2d4f9e', '#ffffff'], params: { haze: 0.7, flicker: 0.05 },
    },
    smoky: {
      about: 'A smoke-filled room: a thick beam full of drifting dust and a wide, forgiving pool.',
      colors: ['#ffc873', '#7a3a1a', '#fff1c8'], params: { haze: 1, dust: 40, poolWidth: 2.1, grain: 0.4 },
    },
    tight: {
      about: 'A tight pin spot: a small pool, a thin beam, big dim bricks and heavy shadow all round.',
      colors: ['#ffd9a0', '#6b2d12', '#fff5dc'], params: { poolWidth: 0.9, cone: 0.12, brick: 0.5, shade: 0.9, grain: 0.9, haze: 0.3 },
    },
    warmSway: {
      about: 'Golden light spots sway around a soft amber glow in midair.',
      colors: ['#ff9b38', '#df6624', '#ffcd67', '#ffe3a3'], speed: 0.75,
      params: { poolWidth: 2.5, poolHeight: 0.9, cone: 0.8, beamHeight: 2.5, dust: 13 },
      parts: {
        shade: { off: true }, bricks: { off: true }, pool: { size: 0.14, offset: [0, 1.25] }, beam: { off: true },
        light: { off: true }, glints: { off: true }, dust: { size: 7 },
      },
    },
    bare: {
      about: 'Just the lit wall: no beam and no dust, for when the lamp is off screen.',
      parts: { beam: { off: true }, dust: { off: true }, glints: { off: true } }, params: { poolWidth: 2.2, spread: 0.9 },
    },
  },
  source: 'stand-up/spotlight-on-brick',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
