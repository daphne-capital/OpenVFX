import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { jellyBell, jellyFringe } from '../../shapes/ambient-plankton.ts';

type Param = 'pulses' | 'bell' | 'depth' | 'squeeze' | 'trail' | 'push' | 'frill' | 'sway' | 'drift' | 'motes';

/** Two seconds: a whole number of drawings in the stepped themes. A pulse takes PERIOD over `pulses`, a whole number. */
const PERIOD = 2;
/** Seconds the shut-down takes after stop(). */
const RELEASE = 0.8;
/** The bell's margin sits this share of its quad up from the quad's centre line, and the bell is this wide of its quad. */
const MARGIN = 0.34;
const WIDTH = 0.78;

/**
 * A moon jellyfish rowing through the water. Each pulse the bell squeezes shut (fast, a third of the beat), pushing a fat
 * flat ring of water down past its fringe, then relaxes and rises (slowly) while the tendrils stream out behind and
 * ripple, and the next pulse starts from the rim. Plankton motes drift down through the wake. The bell and fringe move
 * together, so the animal bobs and sways as one; `calm` is the reduced-motion version: one slow pulse with no bobbing,
 * drifting or tendril ripple, the ring of water and the squeeze still telling the beat.
 */
function jelly(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const pulses = calm ? 1 : Math.round(fx.p.pulses);
  const pdur = PERIOD / pulses;
  const R = fx.p.bell;
  const Q = R / WIDTH;
  const frill = Math.round(fx.p.frill);
  const trail = fx.p.trail;
  const push = fx.p.push;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  // The squeeze over one pulse: fast shut, slow open; 0 at both ends, so a pulse repeats exactly.
  const beat = (u: number): number => (u < 0.3 ? ease.out(u / 0.3) : 1 - ease.inOut((u - 0.3) / 0.7));
  const squeeze = (u: number): number => Math.min(1, fx.p.squeeze * beat(u));
  // Bobbing and drifting: up through the power stroke and back, and a slow sideways lean, both closed over a pulse.
  const bob = (u: number): number => (calm ? 0 : 0.3 * R * Math.sin(Math.PI * u) ** 2);
  const lean = (u: number): number => (calm ? 0 : fx.p.drift * Math.sin(2 * Math.PI * u));
  const bellPos = (u: number): [number, number] => [lean(u), bob(u) + MARGIN * Q];
  const fringeHalfW = R * 0.85 + fx.p.sway + 0.1;
  const fringePos = (u: number): [number, number] => [lean(u), bob(u) + 0.15 - trail / 2];
  const body = { loop: true, dur: pdur, close: { size: keys([0, 1], [0.8, 0]) } } as const;

  // A soft bioluminescent glow behind the bell, brightest at the squeeze. Soft themes only: in flat ones it would
  // be a blot.
  if (!flat) {
    fx.shape(glow, {
      name: 'glow', dur: pdur, size: Q * 1.5, pos: (u) => [lean(u), bob(u) + 0.2 * R], color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => 0.3 + 0.2 * beat(u), close: { size: keys([0, 1], [0.8, 0]), alpha: fall(0, ease.out) },
      p: { radius: 1, power: 2 },
    });
  }
  // The tendrils trail behind the bell: they stream out on the squeeze and ripple down as it relaxes.
  fx.shape(jellyFringe, {
    name: 'fringe', ...body, size: [fringeHalfW, trail / 2 + 0.15], pos: fringePos, color: 'primary', color2: 'secondary', color3: 'accent',
    p: {
      sway: calm ? 0 : (u: number) => fx.p.sway * (0.6 + 0.4 * beat(u)), wave: calm ? 0 : (u: number) => u, count: pix ? 4 : 7,
      hang: (u: number) => 0.72 + 0.18 * beat(u), width: 0.045, spread: (u: number) => 0.8 * R * (1 - 0.3 * squeeze(u)),
    },
  });
  fx.shape(jellyBell, {
    name: 'bell', ...body, size: Q, pos: bellPos, color: 'primary', color2: 'secondary', color3: 'accent',
    p: { squeeze, depth: fx.p.depth, frill },
  });
  // The ring of water pushed down on each squeeze: a flat ring leaving the margin, widening as it sinks and fading.
  // Soft themes fade it; flat ones thin it to nothing.
  const wakeW = (u: number): number => R * (1.05 + 0.55 * ease.out(u)) * push;
  const wakeH = (u: number): number => 0.3 * wakeW(u) * (1 + 0.3 * u);
  const wakePos = (u: number): [number, number] => [lean(u), bob(u) - 0.25 * R - 2.2 * push * ease.outCubic(u)];
  if (flat) {
    fx.shape(solidRing, {
      name: 'wake', dur: pdur, size: [wakeW, wakeH], pos: wakePos, color: 'primary', color2: 'core', glow: 0,
      alpha: keys([0, 0], [0.06, 1], [1, 1]), close: { size: keys([0, 1], [0.6, 0]) },
      p: { radius: 0.8, width: (u: number) => (pix ? 0.2 : 0.17) * (1 - ease.in(Math.max(0, (u - 0.2) / 0.8))) },
    });
  } else {
    fx.shape(ring, {
      name: 'wake', dur: pdur, size: [wakeW, wakeH], pos: wakePos, color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0], [0.08, 0.85], [0.55, 0.45], [1, 0]), close: { size: keys([0, 1], [0.6, 0]), alpha: fall(0, ease.out) },
      p: { radius: 0.68, width: (u: number) => 0.15 * (1 - 0.6 * u), bloom: 0.6 },
    });
  }
  // Plankton: motes hung in the water, sinking slowly through the wake. Longest life 1 s divides the loop.
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [0.5, 1], from: { shape: 'box', w: 4 + R * 2, h: 4 + trail, at: [0, -trail * 0.35] },
    dir: -Math.PI / 2, spread: Math.PI, speed: [0.05, 0.25], gravity: 0.5, drag: 1, size: [0.05, 0.1],
    sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.8, 0.8], [1, 0]) : keys([0, 0.2], [0.2, 1], [1, 0.3]),
    alphaOver: pix ? undefined : keys([0, 0], [0.2, 0.9], [1, 0]),
    color: ['core', 'primary', 'secondary', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });
  fx.light({
    name: 'glow', dur: pdur, color: 'primary', radius: 3.5 * k, pos: [0, 0.4 * R],
    intensity: (u) => 0.8 + 0.5 * beat(u), close: { alpha: fall(0, ease.out) },
  });
  fx.sound('sweep', { volume: 0.25, pitch: 0.7, loop: true });
}

export default defineEffect({
  id: 'ambient.plankton',
  title: 'Jellyfish bell',
  category: 'ambient',
  kind: 'glow',
  objects: ['bell', 'fringe'],
  use: 'A moon jellyfish rowing through the water: place it in an underwater scene; its bell squeezes, pushes a ring of water down past its trailing fringe, relaxes and rises, until the game stops it.',
  find: {
    en: ['jellyfish', 'moon jelly', 'bell pulse', 'plankton', 'underwater', 'sea life', 'bioluminescent', 'deep sea ambient'],
    zh: ['水母', '浮游生物', '海洋', '深海', '水下', '生物发光', '环境'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 3.4,
  center: [0, -1],
  extentMax: 4.6,
  params: {
    pulses: { default: 2, min: 1, max: 3, about: 'Pulses of the bell in each 2 s loop, rounded to a whole number: 1 a slow, drifting beat, 3 a quick rowing.' },
    bell: { default: 1, min: 0.6, max: 1.5, about: 'Radius of the bell in effect units; the fringe, the ring of water and the glow grow with it.' },
    depth: { default: 1, min: 0.6, max: 1.3, about: 'How tall the dome of the bell stands: 0.6 a flat saucer, 1.3 a deep helmet.' },
    squeeze: { default: 0.55, min: 0.15, max: 0.8, about: 'How far the bell contracts on each pulse: 0.15 barely flexes, 0.8 clamps in hard.' },
    trail: { default: 2.4, min: 1.2, max: 3.5, about: 'Length of the trailing tendrils below the bell, in effect units.' },
    push: { default: 1, min: 0.6, max: 1.4, about: 'How big a ring of water each pulse pushes down, and how far it sinks.' },
    frill: { default: 8, min: 4, max: 12, about: 'How many scalloped lappets ring the bell\'s margin, rounded to a whole number.' },
    sway: { default: 0.3, min: 0.1, max: 0.5, about: 'How far in effect units the tendrils ripple from side to side.' },
    drift: { default: 0.25, min: 0, max: 0.7, about: 'How far in effect units the whole animal leans from side to side on each pulse: 0 holds it on its line.' },
    motes: { default: 14, min: 0, max: 30, about: 'Plankton motes hanging in the water, per second: 0 for none.' },
  },
  variants: {
    moon: { about: 'A serene pale moon jelly: slow single pulses, a clear bell and a few motes.', colors: ['#cfe8ff', '#5d7fb8', '#ffd6f2'], params: { pulses: 1, depth: 1.1, sway: 0.15, motes: 8 } },
    abyssal: { about: 'A huge deep-sea jelly glowing violet and green: slow pulses, a long fringe and a cloud of plankton.', colors: ['#6a3dff', '#10063a', '#37ffc8'], params: { pulses: 1, bell: 1.4, trail: 3.4, depth: 1.25, motes: 26 } },
    darting: { about: 'A small quick jelly rowing three times a loop with a hard squeeze and a short fringe.', params: { pulses: 3, bell: 0.7, trail: 1.5, squeeze: 0.8, push: 0.8 } },
    lionsMane: { about: 'A flame-coloured jelly with a wide, flat bell and a long, restless fringe.', colors: ['#ff8a3d', '#8a1f00', '#ffe08a'], params: { pulses: 1, depth: 0.7, frill: 12, trail: 3.5, sway: 0.5, bell: 1.25 } },
    blueHaze: { about: 'A soft pulsing blue underwater haze with drifting luminous motes and no jellyfish body.', colors: ['#0088ff', '#003e9e', '#38d0ff'], glow: 1.5, intensity: 1.3, params: { pulses: 1, bell: 1.5, drift: 0, motes: 30 }, parts: { bell: { off: true }, fringe: { off: true }, wake: { off: true }, glow: { colors: ['#0088ff', '#0048b8', '#42d4ff'], size: 1.3, stretch: [1.3, 1.05], offset: [0, -0.6], saturation: 1.45, brightness: 1.35 }, motes: { colors: ['#2ca8ff', '#0c52a8', '#8ce8ff'], size: 2.4 } } },
    siltBell: { about: 'A submerged bronze-teal bell pulsing wide sandy silt rings and stirred sediment downward.', colors: ['#6bb5ab', '#234a52', '#e0c07a'], glow: 0.85, params: { pulses: 3, bell: 1.15, depth: 1.3, squeeze: 0.25, push: 1.35, frill: 4, drift: 0, motes: 28 }, parts: { fringe: { off: true }, wake: { colors: ['#dfc084', '#9a7b47', '#fff0ce'], size: 1.2, stretch: [1.3, 0.95], brightness: 1.45 }, motes: { colors: ['#e3c892', '#9c8052', '#fff2d2'], size: 1.8 }, glow: { colors: ['#4a9498', '#1a3d45', '#b0d8d2'], brightness: 0.85 } } },
    bluePulseRing: { about: 'A luminous blue bioluminescent pulse ring expanding through dark water with drifting glowing motes and no jellyfish body.', colors: ['#0084ff', '#00369e', '#48dcff'], glow: 1.55, intensity: 1.3, params: { pulses: 3, bell: 1.5, push: 0.6, drift: 0, motes: 18 }, parts: { bell: { off: true }, fringe: { off: true }, wake: { colors: ['#0088ff', '#0040b8', '#48e0ff'], size: 1.55, stretch: [1.0, 2.55], offset: [0, 1.45], brightness: 1.3, saturation: 1.5 }, glow: { colors: ['#007cff', '#003299', '#38d0ff'], size: 0.85, offset: [0, -1.65], brightness: 1.3, saturation: 1.45 }, motes: { colors: ['#28b8ff', '#0c52b8', '#90f0ff'], size: 1.5, brightness: 1.25 } } },
    bellRings: { about: 'A submerged ocean-blue bell pulsing wide, fading rings downward through deep water.', colors: ['#5bc0e0', '#164568', '#c8f2ff'], speed: 0.85, glow: 0.9, params: { pulses: 2, bell: 1.1, depth: 1.3, squeeze: 0.2, push: 1.35, frill: 4, drift: 0, motes: 12 }, parts: { fringe: { off: true }, bell: { colors: ['#4a9ab8', '#173d5c', '#9ed8eb'], brightness: 0.85 }, wake: { colors: ['#7ee4ff', '#2a78a8', '#e8fbff'], size: 1.35, stretch: [1.25, 1.15], brightness: 1.35 }, glow: { colors: ['#3888b0', '#0e2d4a', '#8cd8f0'], brightness: 0.75 }, motes: { colors: ['#88e0ff', '#26628a', '#dcf8ff'], size: 1.2 } } },
  },
  source: 'plankton/bell-rowing',
  build(fx) {
    jelly(fx, false);
  },
  reduced(fx) {
    jelly(fx, true);
  },
});
