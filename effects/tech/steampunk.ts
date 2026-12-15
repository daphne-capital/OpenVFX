import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

const DEG = Math.PI / 180;
// Seconds the whole play takes: the valve opens, a column bursts out, billows and thins away.
const LENGTH = 2.2;
// The shock ring's quad is this much bigger than the ring, so its glow is never cut into a flat side.
const ROOM = 1.3;

export default defineEffect({
  id: 'tech.steampunk',
  title: 'Boiler safety plume',
  category: 'tech',
  use: 'A pressure valve, boiler or steam pipe lets go: a bright clack at its brass cap and a white column of steam that bursts out and bends away. Play it at the valve and aim it with the vent angle.',
  find: {
    en: ['steam', 'steam vent', 'steam burst', 'boiler', 'safety valve', 'pressure release', 'steam pipe', 'steampunk', 'hiss', 'exhaust plume'],
    zh: ['蒸汽', '蒸汽喷发', '锅炉', '安全阀', '泄压', '蒸汽朋克', '喷气'],
  },
  events: ['charge.release'],
  timing: 'once',
  duration: LENGTH,
  extent: 4.2,
  // A reach of 1.8 with the most bend sends the head of the column out to about 7 units, billowing wider still.
  extentMax: 9.5,
  source: 'steampunk/boiler-safety-plume',
  params: {
    plumeWidth: { default: 1, min: 0.4, max: 2.2, about: 'How wide the column is and how far its puffs fan out: 0.4 a thin jet, 2.2 a billowing cloud.' },
    ventAngle: { default: 65, min: 0, max: 180, about: 'Direction of the vent in degrees: 0 blows right, 90 straight up, 180 left.' },
    flashGlow: { default: 1, min: 0, max: 2, about: 'Brightness and size of the flash at the brass cap; 0 for none.' },
    reach: { default: 1, min: 0.5, max: 1.8, about: 'How far the column carries, as a share of the usual distance.' },
    puffs: { default: 28, min: 8, max: 70, about: 'Puffs of steam thrown out in the burst.' },
    puffSize: { default: 1, min: 0.5, max: 2, about: 'Size of each puff of steam.' },
    bend: { default: 1, min: 0, max: 2, about: 'How far the column bends upward as it travels, and how buoyant the puffs are; 0 for a straight jet.' },
    droplets: { default: 12, min: 0, max: 30, about: 'Drops of hot water thrown out with the steam that fall away; 0 for none.' },
    burst: { default: 0.35, min: 0.15, max: 0.8, about: 'Seconds the valve stays lifted, pushing steam out.' },
  },
  variants: {
    kettle: {
      about: 'A small thin whistle of steam from a pot or a pipe joint, with a quiet clack.',
      params: { plumeWidth: 0.5, reach: 0.6, puffs: 12, puffSize: 0.6, droplets: 3, burst: 0.25 }, volume: 0.6, shake: 0.4,
    },
    locomotive: {
      about: 'A huge roaring blast from a locomotive stack, wide and tall, with a heavy clack.',
      params: { plumeWidth: 1.9, reach: 1.6, puffs: 60, puffSize: 1.7, burst: 0.7, droplets: 24 }, pitch: 0.8, shake: 2,
    },
    toxic: {
      about: 'A sickly green gas leaking out of a ruptured tank, thick and slow, dripping.',
      colors: ['#9dff3a', '#e8ffa0', '#3aa63a'], params: { plumeWidth: 1.5, reach: 0.8, puffSize: 1.4, droplets: 24, bend: 1.5 },
    },
    sideVent: {
      about: 'A flat sideways jet with no bend, like a pipe venting along the floor.',
      params: { ventAngle: 0, bend: 0, plumeWidth: 0.7, reach: 1.4, droplets: 6 },
    },
    hush: {
      about: 'Only the soft billow, with no flash, shock ring or sparks, for a slow leak that should not draw the eye.',
      params: { flashGlow: 0, droplets: 0 }, parts: { ring: { off: true }, sparks: { off: true }, flash: { off: true } }, volume: 0.5, shake: 0,
    },
  },
  build(fx) {
    const k = fx.intensity;
    const chunk = fx.look.chunk;
    // Flat themes have no see-through paint: they draw the flash and the shock ring solid and let everything shrink away.
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const a = fx.p.ventAngle * DEG;
    const w = fx.p.plumeWidth;
    const reach = fx.p.reach;
    const bend = fx.p.bend;
    const open = fx.p.burst;
    const L = 2.7 * reach;
    const glowK = fx.p.flashGlow;

    // ---- the clack: a flash at the brass cap, a ring of pressure and a few hot specks
    if (glowK > 0) {
      if (!flat) {
        fx.shape(glow, {
          name: 'flash', loop: false, dur: 0.16, size: 1.3 * glowK, color: 'primary', color2: 'core', glow: 1, alpha: ramp(0.8, 0, ease.out), p: { power: 1.4 },
        });
      }
      fx.shape(disc, {
        name: 'flash', loop: false, dur: 0.1, size: 0.45 * glowK, color: 'core', color2: 'core', glow: 1,
        alpha: flat ? 1 : ramp(1, 0, ease.out), p: { radius: flat ? ramp(0.9, 0.2) : 0.7, bloom: 0.6 },
      });
    }
    if (flat) {
      fx.shape(solidRing, {
        name: 'ring', loop: false, dur: 0.28, size: 1.4 * w, color: 'primary', color2: 'core', glow: 0,
        p: { radius: ramp(0.25, 0.9, ease.outCubic), width: ramp(0.12 * chunk, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'ring', loop: false, dur: 0.3, size: 1.4 * w * ROOM, color: 'primary', color2: 'core', glow: 0.8, alpha: ramp(0.9, 0, ease.out),
        p: { radius: ramp(0.25 / ROOM, 0.85 / ROOM, ease.outCubic), width: ramp(0.12 / ROOM, 0.02 / ROOM, ease.out) },
      });
    }
    fx.sprites({
      name: 'sparks', sprite: 'spark', count: 9 * k, life: [0.15, 0.32], from: { shape: 'point' }, dir: a, spread: 2.2, speed: [2.5, 6], drag: 5,
      size: [0.04, 0.07], aspect: [2.5, 4], sizeOver: ramp(1, 0.2), color: ['core', 'accent'], glow: 1,
    });

    // ---- the column: a bright jet that runs out along the vent and bends upward, then closes up behind its head
    const path = (s: number): Vec2 => [
      Math.cos(a) * L * s,
      Math.sin(a) * L * s + bend * 0.25 * L * s * s,
    ];
    fx.ribbon({
      name: 'jet', at: 0.02, dur: open + 0.35, path,
      head: ramp(0, 1, ease.outExpo), tail: keys([0, 0], [0.5, 0], [1, 1]),
      width: (u) => 0.7 * w * (u < 0.15 ? u / 0.15 : 1), taper: (s) => 0.3 + 0.7 * s,
      color: ['core', 'accent', 'primary'], alpha: 1, glow: 0.6, segments: 24,
    });

    // ---- the billow: puffs thrown out of the cap in a cone, drag slowing them, buoyancy bending them upward
    const buoy = -1.5 * bend;
    const puffSize = fx.p.puffSize;
    fx.sprites({
      name: 'plume', sprite: 'puff', count: fx.p.puffs * k, emit: open, at: 0.02, life: [0.7, 1.3], from: { shape: 'disc', r: 0.08 },
      dir: a, spread: 0.45 * w, speed: [2.5 * reach, 6 * reach], drag: 1.1, gravity: buoy,
      size: [0.28 * puffSize, 0.5 * puffSize], sizeOver: keys([0, 0.5], [0.4, 1.2], [0.85, 1.9], [1, 1.2]),
      alphaOver: pix ? undefined : fade(0.08, 0.55), rot: [0, 6.28], spin: [-1.5, 1.5],
      color: ['core', 'accent', 'primary', 'secondary'], glow: 0.8,
    });
    // Slow wisps that hang and thin out after the burst has gone.
    fx.sprites({
      name: 'wisps', sprite: 'puff', count: fx.p.puffs * 0.35 * k, emit: open, at: 0.1, life: [0.7, 1.1], from: { shape: 'disc', r: 0.12 },
      dir: a, spread: 0.9 * w, speed: [1 * reach, 3 * reach], drag: 1.5, gravity: buoy * 1.4,
      size: [0.4 * puffSize, 0.65 * puffSize], sizeOver: keys([0, 0.6], [0.4, 1.2], [1, 0]),
      alphaOver: pix ? undefined : fade(0.15, 0.6), rot: [0, 6.28], spin: [-0.8, 0.8],
      color: ['accent', 'secondary', 'primary'], glow: 0.6,
    });

    // ---- hot water thrown out with the steam, falling under the game's gravity
    fx.sprites({
      name: 'droplets', sprite: 'mote', count: fx.p.droplets * k, emit: open, at: 0.05, life: [0.5, 0.9], from: { shape: 'disc', r: 0.1 },
      dir: a, spread: 0.9 * w, speed: [2 * reach, 5 * reach], drag: 1.2, gravity: 6,
      size: [0.035, 0.06], sizeOver: ramp(1, 0.2), color: ['accent', 'core'], glow: 0.5,
      alphaOver: pix || flat ? undefined : fade(0.05, 0.4),
    });
    fx.light({ name: 'flash', loop: false, dur: 0.3, color: 'primary', intensity: keys([0, 0], [0.05, 1.4 * glowK], [1, 0]), radius: 3 });

    fx.sound('hit', { volume: 0.6 });
    fx.sound('whoosh', { at: 0.04, volume: 0.7 });
    fx.feel({ shake: 0.06 });
  },
});
