import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { smokeHalo } from '../../shapes/ambient-barbecue-grilling.ts';

type Params = 'radius' | 'rings' | 'gap' | 'thickness' | 'wobble' | 'smoke' | 'curl' | 'warmth' | 'embers';

// Seconds the halo takes to thicken from a thin hint into its standing ring.
const BUILD = 1;
// Seconds in one cycle of the standing halo; its edges wander once round this.
const CYCLE = 3;

function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const gap = fx.p.gap;
  const flat = fx.look.solid > 0;
  const wide = fx.p.thickness * (flat ? 1.35 * Math.min(fx.look.chunk, 1.55) : 1.08);
  const k = Math.sqrt(fx.intensity);
  const warm = fx.p.warmth;
  // One quad holds the rings at their widest: every distance below is in units, then shared out by `Q`.
  const Q = (R + 2 * gap + 0.13 * wide + 2 * fx.p.wobble) * 1.12;
  const still = calm ? 0 : 1;
  const ring = (ph: (u: number) => number, width: (u: number) => number) => ({
    radius: R / Q, gap: gap / Q, width: (u: number) => (0.12 * wide * width(u)) / Q, wobble: (fx.p.wobble * still) / Q,
    rings: fx.p.rings, ph,
  });
  // Both halo layers close cleanly: in flat themes width shrinks to zero while opaque; in soft themes it dissolves out.
  const close = {
    size: keys([0, 1], [0.5, 1.05], [0.78, 0.9]),
    alpha: flat ? keys([0, 1], [0.58, 1], [0.64, 0]) : keys([0, 1], [0.45, 0.85], [0.78, 0]),
    p: { width: keys([0, 1], [0.45, 0.35], [0.64, 0]), wobble: keys([0, 1], [1, 1.6]) },
  };
  const closeFast = { size: keys([0, 1], [0.35, 0]) };

  // ---- The halo: it starts thin and thickens over BUILD seconds, then stands and slowly breathes.
  fx.shape(smokeHalo, {
    name: 'halo', loop: false, dur: BUILD, size: Q, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.78,
    alpha: flat ? 1 : ramp(0.75, 1, ease.out), close,
    p: ring((u) => (u - 1) * (BUILD / CYCLE), ramp(flat ? 0.52 : 0.42, 1, ease.out)),
  });
  fx.shape(smokeHalo, {
    name: 'halo', at: BUILD, dur: CYCLE, size: Q, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.78, close,
    p: ring((u) => u, (u) => 1 + 0.08 * Math.sin(u * 6.2831853)),
  });

  // ---- The warm heat under the meat, an ember glow that breathes.
  // Flat styles get a small solid ember disc that scales with warmth (and shuts off cleanly at 0).
  const warmLevel = Math.min(1.5, warm);
  fx.shape(flat ? disc : glow, {
    name: 'heat',
    size: warm > 0 ? (flat ? 0.16 + 0.32 * warmLevel + 0.12 * R : R * (0.85 + 0.28 * warmLevel) + 0.25) : 0,
    color: 'accent', color2: 'secondary', glow: 1,
    alpha: warm > 0
      ? (flat ? 0.9 : (u: number) => Math.min(1, 0.15 + 0.65 * warmLevel) * (0.72 + 0.14 * Math.sin(u * 6.2831853 * 2)))
      : 0,
    close: {
      size: keys([0, 1], [0.48, 0]),
      alpha: flat ? keys([0, 1], [0.45, 1], [0.5, 0]) : keys([0, 1], [0.52, 0]),
    },
    p: flat
      ? { radius: (u: number) => 0.72 + 0.1 * Math.sin(u * 6.2831853 * 2), hole: -1 }
      : { power: 1.5 },
  });

  // ---- Thin smoke rolling off the surface, curling round the centre as it rises.
  fx.sprites({
    name: 'smoke', sprite: 'puff', rate: 8 * fx.p.smoke * k, life: [0.8, 1.5], from: { shape: 'disc', r: R * 0.55 },
    speed: [0.15, 0.5], drag: 1.2, gravity: -0.25, orbit: calm ? 0 : [0.25, 0.7].map((v) => v * fx.p.curl) as [number, number],
    size: flat ? [0.11, 0.19] : [0.16, 0.27], sizeOver: ramp(0.6, 1.55, ease.out), alpha: flat ? 0.9 : 0.82, alphaOver: bump(0.35),
    color: ['core', 'secondary', 'accent'], glow: 0.45, close: closeFast,
  });
  // Pale threads that follow the ring and stream round it.
  fx.sprites({
    name: 'wisps', sprite: 'mote', rate: 6 * fx.p.smoke * k, life: [0.8, 1.5], from: { shape: 'ring', r: R },
    speed: 0, orbit: calm ? 0 : [-0.5, 0.5].map((v) => v * fx.p.curl) as [number, number], size: [0.06, 0.11], sizeOver: bump(0.5),
    alphaOver: bump(0.5), color: ['core', 'accent'], glow: 1, close: closeFast,
  });
  // Embers that lift off the coals and cool.
  fx.sprites({
    name: 'embers', sprite: 'spark', rate: fx.p.embers * k, life: [0.8, 1.5], from: { shape: 'disc', r: R * 0.7 },
    speed: [0.2, 0.75], drag: 1, gravity: -0.55, wobble: { amp: 0.15, freq: 2 }, size: [0.05, 0.08], aspect: [1.5, 2.5],
    sizeOver: fall(0.2), color: ['accent', 'secondary'], glow: 1, close: closeFast,
  });

  // ---- When it ends the ring breaks apart: puffs let go of the ring and drift off.
  fx.sprites({
    name: 'smoke', when: 'stop', sprite: 'puff', count: 10 * fx.p.smoke * k, life: [0.22, 0.42], from: { shape: 'ring', r: R },
    speed: [0.3, 0.85], drag: 2, gravity: -0.3, size: [0.15, 0.24], sizeOver: fall(0.2, ease.out), alphaOver: fall(0.45),
    color: ['primary', 'core'], glow: 0.45,
  });
  fx.sound('rise', { volume: 0.25 });
}

export default defineEffect({
  id: 'ambient.barbecue-grilling',
  title: 'Barbecue grilling',
  category: 'ambient',
  kind: 'vapour',
  objects: [],
  use: 'A grill or smoker is working: thin smoke rolls off the meat and curls into a pale halo ring round it. Place it on the food; stop it when the cooking ends.',
  find: {
    en: ['barbecue', 'grill', 'grilling', 'smoke ring', 'smoker', 'brisket', 'bbq smoke', 'campfire cooking', 'smoke halo'],
    zh: ['烧烤', '烤架', '烟圈', '烟熏', '烤肉', '炭火'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: CYCLE,
  release: 0.8,
  extent: 2.1,
  extentMax: 4.0,
  source: 'barbecue-grilling/smoke-ring-halo',
  params: {
    radius: { default: 1.1, min: 0.6, max: 1.8, about: 'Radius of the innermost smoke ring in units.' },
    rings: { default: 2, min: 1, max: 3, about: 'Rings in the halo; a fraction fades the outer one in.' },
    gap: { default: 0.3, min: 0.15, max: 0.5, about: 'Space between one ring and the next in units.' },
    thickness: { default: 1, min: 0.5, max: 2, about: 'How thick the rings grow; 2 is twice as thick.' },
    wobble: { default: 0.05, min: 0.01, max: 0.12, about: 'How far the ring edges wander in units; larger is a looser, curlier smoke.' },
    smoke: { default: 1, min: 0.4, max: 2.5, about: 'How much smoke rolls off the surface and drifts round the ring.' },
    curl: { default: 1, min: 0.3, max: 2.5, about: 'How fast the smoke curls round the halo.' },
    warmth: { default: 0.8, min: 0, max: 1.5, about: 'Strength of the warm glow of the coals; 0 for none.' },
    embers: { default: 3, min: 0, max: 8, about: 'Embers lifting off each second; 0 for none.' },
  },
  variants: {
    mesquite: {
      about: 'A dense, dark-leaning ring of heavy smoke with a hot orange glow, for a long hickory or mesquite smoke.',
      colors: ['#9ab0c8', '#e8742a', '#ffe0b0'], params: { rings: 3, thickness: 1.5, warmth: 1.4, smoke: 1.8 },
    },
    wisp: {
      about: 'One thin, pale halo with barely any heat or embers, for a clean, quiet smoke.',
      colors: ['#bfe4ff', '#e8f4ff', '#ffffff'], params: { rings: 1, thickness: 0.6, warmth: 0.2, embers: 0, smoke: 0.5 },
    },
    grilledCitrus: {
      about: 'Thin lemon-tinted smoke lifts from a slice of citrus on the grill without sparks or a smoke ring.',
      colors: ['#f4d463', '#fff2bf', '#c4ccd0'], glow: 0.1, speed: 0.85, lift: 2, density: 1.9,
      params: { radius: 0.6, smoke: 2.25, curl: 0.35, warmth: 0.28, embers: 0 },
      parts: {
        halo: { off: true }, wisps: { off: true }, heat: { colors: ['#ffb432'], size: 0.82 },
        smoke: { size: 1.15, opacity: 0.32, stretch: [0.6, 1.35] },
      },
    },
    cauldron: {
      about: 'A wide, loose, quickly curling ring in poison green, for a witch brew instead of a roast.',
      colors: ['#7dff3a', '#1f8f2a', '#d6ff9a'], params: { radius: 1.6, wobble: 0.1, curl: 2, gap: 0.45 }, speed: 1.3,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
