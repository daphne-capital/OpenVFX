import { defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { mirrorLamp, mirrorRipples } from '../../shapes/portal-mirrors.ts';

type Params =
  | 'dropSize' | 'rings' | 'settle' | 'reach' | 'ringWidth' | 'waver' | 'lamp' | 'lampAngle' | 'spray' | 'height';

// Seconds the lamp's image stays after the last ripple has gone, so it shrinks away instead of popping out.
const LINGER = 0.15;
// A disc shape's radius inside its quad.
const DISC = 0.8;

/** Both versions share one builder; `calm` is the reduced-motion one: no spray, the lamp image holds still. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const H = fx.p.height;
  const R = fx.p.reach;
  const S = fx.p.settle;
  // The bead falls under a steady pull: a taller drop takes a little longer, not much.
  const FALL = 0.2 + 0.1 * H;
  const bead = (0.13 * fx.p.dropSize) / DISC;
  const n = Math.round(fx.p.rings);
  const lampAng = (fx.p.lampAngle * Math.PI) / 180;
  const waver = calm ? 0 : fx.p.waver;

  // ---- The bead falls, and its image rises out of the mirror to meet it.
  fx.shape(disc, {
    name: 'bead', dur: FALL, color: 'secondary', color2: 'core', glow: 0.5,
    pos: (u) => [0, H * (1 - u * u)],
    size: [(u) => bead * (1 - 0.2 * u) * (u > 0.9 ? 1 - (u - 0.9) * 6 : 1), (u) => bead * (1 + 0.45 * u) * (u > 0.9 ? 1 - (u - 0.9) * 6 : 1)],
    p: { radius: DISC, bloom: 0.6 },
  });
  fx.shape(disc, {
    name: 'reflection', dur: FALL, color: 'primary', color2: 'secondary', glow: 0.4, alpha: 0.6,
    pos: (u) => [0, -H * (1 - u * u)],
    size: [(u) => bead * 0.85 * (1 - 0.2 * u) * (u > 0.9 ? 1 - (u - 0.9) * 6 : 1), (u) => bead * 0.85 * (1 + 0.45 * u) * (u > 0.9 ? 1 - (u - 0.9) * 6 : 1)],
    p: { radius: DISC, bloom: 0.5 },
  });

  // ---- The landing: a pinch of light and a crown of droplets thrown up under the game's gravity.
  if (soft) {
    fx.shape(glow, {
      name: 'flash', at: FALL, dur: 0.18, size: 0.9 * fx.p.dropSize, color: 'primary', color2: 'core', glow: 1, alpha: ramp(0.9, 0, ease.out),
    });
  } else {
    fx.shape(disc, {
      name: 'flash', at: FALL, dur: 0.14, size: (u) => 0.3 * fx.p.dropSize * (1 - u), color: 'core', color2: 'primary', glow: 0, p: { radius: DISC },
    });
  }
  if (!calm) {
    fx.sprites({
      name: 'splash', at: FALL, sprite: 'mote', count: fx.p.spray * k, life: [0.3, 0.55], from: { shape: 'disc', r: 0.1 * fx.p.dropSize },
      dir: Math.PI / 2, spread: 1.2, speed: [1.8 * (0.7 + 0.3 * H), 3.6 * (0.7 + 0.3 * H)], gravity: 9, drag: 0.5,
      size: [0.035, 0.07].map((v) => v * (0.7 + 0.3 * fx.p.dropSize)) as [number, number], sizeOver: fall(0.3), color: ['core', 'primary', 'accent'], glow: 1,
    });
  }

  // ---- The ripples: rings race out of the landing, each bending the lamp's reflection into a bright, wavering arc.
  const gap = n > 1 ? 0.45 / (n - 1) : 0.2;
  fx.shape(mirrorRipples, {
    name: 'rings', at: FALL, dur: S, size: R / 0.78, space: 'ground', color: 'primary', color2: 'core', color3: 'accent', glow: 0.8,
    p: { count: n, gap, maxr: 0.78, width: 0.11 * fx.p.ringWidth, lampang: lampAng, lampw: 0.3, lamp: fx.p.lamp, waver },
  });

  // ---- The lamp: its still image lies in the mirror from the start, is shaken broken by the ripples and settles again.
  const L = FALL + S + LINGER;
  const u0 = FALL / L;
  const es = LINGER / L;
  const lampSize = 0.59 * fx.p.lamp;
  const wob = (u: number): number => (u < u0 ? 0 : waver * (1 - (u - u0) / (1 - u0)) ** 1.5);
  fx.shape(mirrorLamp, {
    name: 'lamp', dur: L, size: (u) => lampSize * keys([0, 0], [0.05, 1], [1 - es, 1], [1, 0])(u), space: 'ground', color: 'secondary', color2: 'core', glow: 0.6, alpha: 0.9,
    pos: [Math.cos(lampAng) * R * 0.55, Math.sin(lampAng) * R * 0.55],
    p: { radius: 0.68, wide: 1.8, wob },
  });

  fx.light({ name: 'flash', at: FALL, dur: 0.5, color: 'primary', intensity: ramp(1.2, 0, ease.out), radius: R * 2.5 });
  fx.feel({ at: FALL, shake: 0.03 * fx.p.dropSize });
  fx.sound('pop', { at: FALL, volume: 0.7 });
  fx.sound('sparkle', { at: FALL + 0.05, volume: 0.35 });
}

export default defineEffect({
  id: 'portal.mirrors',
  title: 'Drop in the silver',
  category: 'portal',
  kind: 'rings',
  objects: ['lamp'],
  use: 'A bead falls onto a polished mirror and rings race out, bending a reflected lamp into bright wavering arcs: for a droplet, a dropped orb or a magic touch on a mirror, mercury or glass pool. Place it where the drop lands.',
  find: {
    en: ['mirror ripple', 'drop on mirror', 'water drop rings', 'ripples', 'reflection ripple', 'silver pool', 'puddle drop', 'mercury drop', 'concentric rings'],
    zh: ['镜面涟漪', '水滴落镜', '涟漪', '同心圆波纹', '水银滴落', '倒影'],
  },
  events: ['water.splash', 'item.drop'],
  source: 'mirrors/drop-in-the-silver',
  timing: 'once',
  duration: 2.2,
  extent: 2,
  extentMax: 3.3,
  params: {
    dropSize: { default: 1, min: 0.5, max: 2, about: 'Size of the falling bead and its splash; 2 is twice as big.' },
    rings: { default: 4, min: 1, max: 8, about: 'How many rings race out; rounded to a whole number.' },
    settle: { default: 1.2, min: 0.6, max: 1.5, about: 'Seconds the mirror takes to go calm again after the landing.' },
    reach: { default: 1.5, min: 0.8, max: 2.8, about: 'How far the outermost ring travels, in units.' },
    ringWidth: { default: 1, min: 0.5, max: 2, about: 'Thickness of the rings; 2 is twice as thick.' },
    waver: { default: 1, min: 0, max: 2, about: 'How much the lamp arcs and the lamp image waver; 0 for a steady, unbroken image.' },
    lamp: { default: 1, min: 0.4, max: 2, about: 'Size and brightness of the reflected lamp and of the arcs it makes on each ring.' },
    lampAngle: { default: 120, min: 0, max: 360, about: 'Which way the lamp lies from the landing, in degrees: 90 is straight up the screen.' },
    spray: { default: 9, min: 0, max: 24, about: 'Droplets thrown up where the bead lands; 0 for none.' },
    height: { default: 1.6, min: 0.8, max: 2.4, about: 'How high above the mirror the bead starts, in units.' },
  },
  variants: {
    mercury: {
      about: 'Liquid metal: grey-silver rings, six tight ripples and a bold, barely wavering lamp.',
      colors: ['#c8d2de', '#66788e', '#ffffff'], params: { rings: 6, waver: 0.5, lamp: 1.5, ringWidth: 0.7 },
    },
    heavy: {
      about: 'A heavy drop from high up: a big bead, six wide rings, a fierce crown of spray and a long, shaky settle.',
      params: { dropSize: 1.8, rings: 6, waver: 1.3, spray: 20, settle: 1.5, height: 2.3, reach: 2.4, ringWidth: 1.1 }, volume: 1.2,
    },
    dewdrop: {
      about: 'A tiny, quiet drop: two small rings, no spray and a nearly still lamp.',
      params: { dropSize: 0.6, rings: 2, waver: 0.3, spray: 0, settle: 0.8, reach: 0.9, height: 1 }, volume: 0.6,
    },
    amber: {
      about: 'A warm candle-lit mirror: amber rings with a large, glowing lamp.',
      colors: ['#ffb347', '#a8431a', '#ffe9a8'], params: { lamp: 1.7, lampAngle: 60 },
    },
    blackGlass: {
      about: 'Black glass with no visible lamp: only a violet drop and its rings, for a dark, empty room.',
      colors: ['#a46bff', '#2a0a5e', '#d9c2ff'], params: { rings: 5, ringWidth: 1.3 }, parts: { lamp: { off: true } },
    },
    poolPortal: {
      about: 'A glowing mirror pool portal lighting up: a radiant central mirror glow, bright flash, cyan-blue ripples and rising light motes.',
      colors: ['#16b8e8', '#1438b8', '#b8f4ff'], glow: 1.1, intensity: 1.25,
      params: { dropSize: 1.4, rings: 6, reach: 1.75, ringWidth: 1.0, settle: 1.5, waver: 0.7, lamp: 0.5, lampAngle: 90, spray: 18, height: 0.8 },
      parts: {
        bead: { off: true },
        reflection: { off: true },
        lamp: { offset: [0, -1.3], size: 3.3, stretch: [0.95, 1.65] },
        flash: { size: 1.7, speed: 0.45 },
      },
    },
    obsidianDrop: {
      about: 'A polished black drop lands in a pinprick of light that spreads into silver-blue ripples.',
      colors: ['#b7ecff', '#100f1e', '#859aff'], glow: 0.8,
      params: { dropSize: 1.8, rings: 2, ringWidth: 1.25, reach: 2, settle: 1.4, waver: 0.2, lamp: 0.65, spray: 0, height: 1.85 },
      parts: {
        bead: { colors: ['#898fae', '#090821', '#96b9e3', '#c5daf9'], size: 1.28, blend: 'normal' },
        lamp: { off: true },
        reflection: { off: true },
        flash: { size: 0.55 },
      },
    },
    puddleReflection: {
      about: 'A raindrop breaks a streetlight reflection in a puddle into wavering arcs that settle back together.',
      colors: ['#78abc6', '#ffc177', '#ffe4a9', '#f2faff'], glow: 0.32, volume: 0.6,
      params: { dropSize: 0.75, height: 1.45, spray: 4, rings: 4, ringWidth: 0.65, reach: 1.7, settle: 1.35, lampAngle: 105, lamp: 1.35, waver: 1.85 },
      parts: {
        bead: { colors: ['#78abc6', '#abd9ed', '#d4edfa', '#f2faff'], stretch: [0.8, 1.45] },
        lamp: { offset: [-0.03, -0.68], stretch: [0.56, 1.55] },
        rings: { stretch: [1.12, 0.64] },
        flash: { size: 0.4, brightness: 0.5 },
      },
    },
    fishNose: {
      about: 'A fish noses the pond surface, leaving a tiny dimple and widening green ripples.',
      colors: ['#339887', '#245c55', '#71caba', '#d1f6e9'], glow: 0.22, volume: 0.22,
      params: { dropSize: 0.6, height: 0.8, spray: 0, rings: 3, ringWidth: 0.88, reach: 1.85, settle: 1.5, lamp: 0.4, waver: 0.35 },
      parts: {
        bead: { off: true },
        reflection: { off: true },
        lamp: { off: true },
        flash: { colors: ['#bf8054', '#7a4d38', '#ebae78', '#ffdbad'], blend: 'normal', size: 0.62, stretch: [1.12, 0.82], brightness: 0.95, speed: 0.32 },
        rings: { stretch: [1.12, 0.68], blend: 'normal' },
      },
    },
    goldenReflection: {
      about: 'A golden reflection shimmers beneath a portal as bright oval rings open above it.',
      colors: ['#ffb421', '#da750d', '#ffe06a', '#fff5bc'], glow: 0.98, speed: 0.8,
      params: { dropSize: 1.15, height: 0.9, rings: 3, ringWidth: 1.4, reach: 1.55, settle: 1.5, lamp: 1.15, lampAngle: 270, waver: 0.55, spray: 14 },
      parts: {
        bead: { off: true },
        reflection: { off: true },
        lamp: { stretch: [1.75, 0.7], offset: [0, -0.65] },
        rings: { stretch: [0.6, 0.89], offset: [0, 0.18], colors: ['#ffad09', '#df7605', '#ffcd32', '#fff4a2'] },
        flash: { stretch: [0.7, 1.4], speed: 0.4, offset: [0, 0.18] },
      },
    },
    reflectionBurst: {
      about: 'A still reflection on water bursts into widening rings of silver and blue.',
      colors: ['#459abc', '#a1d8e9', '#87e1ef', '#f0fcff'], glow: 0.38, volume: 0.55,
      params: { dropSize: 1, height: 2, spray: 0, rings: 5, ringWidth: 0.8, reach: 1.85, settle: 1.25, lampAngle: 90, lamp: 1.55, waver: 1.9 },
      parts: {
        bead: { off: true },
        reflection: { off: true },
        lamp: { offset: [0, -1.34], stretch: [0.51, 1.32], speed: 2.75 },
        flash: { size: 0.65 },
        rings: { stretch: [1, 0.56] },
      },
    },
    gravelPuddle: {
      about: 'An overcast raindrop hitting a gravel puddle: muted wet-stone ripples, fine splash droplets and no mirror lamp.',
      colors: ['#95a4ad', '#6b655c', '#d4dce0'], glow: 0.2, volume: 0.7,
      params: { dropSize: 0.65, rings: 6, reach: 1.55, ringWidth: 0.55, settle: 1.45, waver: 0.25, lamp: 0.4, lampAngle: 90, spray: 9, height: 1.9 },
      parts: {
        lamp: { off: true },
        reflection: { off: true },
        flash: { size: 0.4, brightness: 0.7 },
        splash: { colors: ['#b5afa4', '#70695f', '#dce1e3'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
