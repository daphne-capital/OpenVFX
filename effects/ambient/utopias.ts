import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { spireSkyline } from '../../shapes/ambient-skyline.ts';
import { burst, glow } from '../../shapes/basic.ts';

// The whole play, in seconds. Every layer's times are written in seconds and turned into a share of it.
const DUR = 3.4;
// Seconds the beam takes to land on the lead spire, and the light to run down it.
const LAND = 0.5;
const SWEEP = 0.5;
// Half the width of the skyline, in units, and the height of the lead spire as a share of the quad.
const HALF_W = 2.6;
const BASE_H = 1.3;
const LEAD_TOP = 0.96;
// Margin of the skyline's quad past the towers, so the glow round them is never cut off.
const MARGIN = 0.3;
const u = (s: number): number => s / DUR;

export default defineEffect({
  id: 'ambient.utopias',
  title: 'Spire sunrise',
  category: 'ambient',
  use: 'Dawn over an ideal city: a sunbeam strikes the tallest white spire and light runs down it, tower to tower, until the skyline glows. Play it on the ground line.',
  find: {
    en: ['spire sunrise', 'sunrise', 'dawn', 'skyline', 'city lights up', 'utopia', 'white towers', 'sunbeam', 'sun glare', 'city reveal'],
    zh: ['尖塔日出', '日出', '黎明', '城市天际线', '乌托邦', '白色高塔', '阳光', '城市亮起'],
  },
  events: ['level.start', 'level.complete', 'victory'],
  timing: 'once',
  duration: DUR,
  extent: 3.2,
  center: [0, 1.5],
  extentMax: 3.8,
  source: 'utopias/spire-sunrise',
  params: {
    towers: { default: 7, min: 3, max: 12, about: 'Spires in the skyline. Rounded to a whole number.' },
    height: { default: 1, min: 0.6, max: 1.4, about: 'How tall the skyline stands, as a share of the usual height.' },
    sunAngle: { default: -30, min: -60, max: 60, about: 'Where the sun is, in degrees from straight up: negative from the left, positive from the right. It sets the beam, the tower struck first and the side of each spire that catches light.' },
    glare: { default: 1, min: 0.5, max: 2.5, about: 'Width of the bright line racing down the spires, of the beam and of the flare at the first tip.' },
    spread: { default: 1, min: 0.55, max: 1.6, about: 'How fast the light passes from tower to tower: 0.55 is a slow wave, 1.6 nearly all at once.' },
    radiance: { default: 1, min: 0.3, max: 2, about: 'How much the whole skyline glows once every spire is lit, and the sky glow behind it.' },
    girth: { default: 0.85, min: 0.5, max: 1, about: 'How broad the spires are: 0.5 slender needles, 1 broad towers.' },
    glints: { default: 18, min: 0, max: 40, about: 'Twinkles of light drifting up from the glowing city; 0 for none.' },
  },
  variants: {
    dusk: {
      about: 'A rose and amber sunset from the right, with the light spreading slowly through a tall skyline.',
      colors: ['#ff8a3d', '#ff4f7b', '#ffd36e', '#fff3d6'], params: { sunAngle: 40, height: 1.2, spread: 0.7, radiance: 1.4 },
    },
    crystal: {
      about: 'A cold glass city: many slender spires lit in ice blue, with plenty of glints.',
      colors: ['#7fd8ff', '#3b7bff', '#c8f0ff', '#ffffff'], params: { towers: 11, girth: 0.55, glints: 34, spread: 1.4 },
    },
    mini: {
      about: 'A small distant town: a few short spires with a quiet glow and no twinkles.',
      scale: 0.6, params: { towers: 4, height: 0.7, radiance: 0.5, glints: 0 },
    },
    blaze: {
      about: 'A blinding noon-white dawn: a broad glare, a huge glow and swarms of glints.',
      colors: ['#ffe27a', '#ff9d2e', '#fff6c8', '#ffffff'], params: { glare: 2.2, radiance: 2, glints: 38, girth: 1 },
    },
  },
  build(fx) {
    const n = Math.max(1, Math.round(fx.p.towers));
    const H = BASE_H * fx.p.height;
    const glare = fx.p.glare;
    const rad = fx.p.radiance;
    const a = (fx.p.sunAngle * Math.PI) / 180;
    const soft = fx.look.edge > 0.2;

    // The spire the sun strikes first: nearer the side the sun is on. The shape tells it the same number.
    const lead = Math.min(n - 1, Math.max(0, Math.round((0.5 + 0.36 * Math.sin(a)) * n - 0.5)));
    const cw = (2 * HALF_W) / n;
    const tipX = (lead + 0.5) * cw - HALF_W;
    const tipY = 2 * H * LEAD_TOP;
    const maxDist = Math.max(1, Math.max(lead, n - 1 - lead));
    // The lead spire takes SWEEP seconds; the rest follow over 0.9 s / spread in all.
    const spreadTime = 0.9 / fx.p.spread;
    const gap = spreadTime / maxDist / SWEEP;
    const waveEnd = LAND + SWEEP + spreadTime;
    const wave = (age: number): number => Math.max(0, (age - LAND) / SWEEP);
    const rampTo = 1 + maxDist * gap;
    // How far down the lead spire the light is, as a share of its height: 0 at the tip, 1 at the ground.
    const leadFront = (t: number): number => Math.min(1, wave(t));

    // The glow of the whole city rises as the last towers light, and holds.
    const glowStart = Math.max(LAND + SWEEP, waveEnd - 0.35);
    const sinkAt = DUR - 0.34;
    const cityGlow = (t: number): number => ease.inOut(Math.min(1, Math.max(0, (t - glowStart) / 0.7)));

    // ---- the skyline: rises from the ground, takes the light tower by tower, glows, then sinks away
    fx.shape(spireSkyline, {
      name: 'skyline', pos: [0, H], size: [HALF_W + MARGIN, H + MARGIN], color: 'core', color2: 'accent', color3: 'secondary', glow: 0.4,
      alpha: (v) => (v < u(DUR - 0.05) ? 1 : 0),
      p: {
        floor: MARGIN, side: MARGIN, count: n, lead, girth: fx.p.girth, sun: Math.max(-1, Math.min(1, fx.p.sunAngle / 45)), gap,
        grow: (v) => {
          const t = v * DUR;
          const up = ease.outCubic(Math.min(1, t / 0.4));
          const down = t > sinkAt ? 1 - ease.in((t - sinkAt) / (DUR - sinkAt - 0.03)) : 1;
          return Math.max(0, up * Math.max(0, down));
        },
        wave: (v) => Math.min(rampTo + 0.01, wave(v * DUR)),
        line: (v) => (v * DUR < LAND ? 0 : 0.1 * glare),
        glow: (v) => rad * cityGlow(v * DUR) * (v * DUR > sinkAt ? Math.max(0, 1 - (v * DUR - sinkAt) / 0.3) : 1),
        bloom: 1,
      },
    });

    // ---- the sky: a warm wash behind the city, in soft themes (a flat theme has no see-through light)
    if (soft) {
      fx.shape(glow, {
        name: 'sky', pos: [0, 1.15 * H], size: [HALF_W * 1.15, 1.2 * H], color: 'primary', color2: 'accent', glow: 1,
        alpha: (v) => 0.5 * Math.min(0.6 + 0.4 * rad, 1) * (0.25 * ease.out(Math.min(1, v * DUR / 1.4)) + 0.75 * cityGlow(v * DUR)) * fade(0.0, 0.18)(v),
        p: { power: 1.7 },
      });
    }

    // ---- the beam: a long thin ray from the sun lands on the lead tip, then is drawn in
    const L = 1.7;
    const sx = tipX + L * Math.sin(a);
    const sy = tipY + L * Math.cos(a);
    fx.ribbon({
      name: 'beam', dur: LAND + 0.7,
      path: (s) => [sx + (tipX - sx) * s, sy + (tipY - sy) * s],
      head: (v) => ease.outExpo(Math.min(1, v * (LAND + 0.7) / (LAND * 0.9))),
      tail: (v) => ease.in(Math.max(0, ((v * (LAND + 0.7)) - LAND * 0.7) / 0.7)),
      width: (v) => 0.16 * glare * (1 - 0.4 * v),
      taper: (s) => 0.25 + 0.75 * s,
      color: ['primary', 'core', 'core'], alpha: 1, glow: 1,
    });

    // ---- the glare: a flare at the tip as the beam lands, and a bright bloom that rides the light down the lead spire
    fx.shape(burst, {
      name: 'glare', at: LAND - 0.1, dur: 0.75, pos: [tipX, tipY], size: (v) => 0.7 * glare * (0.3 + 0.7 * ease.outCubic(v)) * (1 - ease.in(Math.max(0, (v - 0.55) / 0.45))),
      rot: (v) => 0.5 * v, color: 'primary', color2: 'core', glow: 1,
      alpha: keys([0, 0], [0.12, 1], [0.7, 0.9], [1, 0]),
      p: { radius: 0.95, spikes: 4, sharp: 2.4, inner: 0.06, jitter: 0 },
    });
    fx.shape(glow, {
      name: 'glare', at: LAND, dur: SWEEP + 0.7,
      pos: (v) => [tipX, tipY * (1 - leadFront(v * (SWEEP + 0.7) + LAND))],
      size: (v) => 0.55 * glare * bump(0.3)(v) + 0.001, color: 'core', color2: 'primary', color3: 'primary', glow: 1,
      alpha: keys([0, 0], [0.15, 0.9], [0.7, 0.8], [1, 0]), p: { power: 1.4 },
    });

    // ---- the glints: specks of light that lift off the lit city
    fx.sprites({
      name: 'glints', sprite: 'flare', count: fx.p.glints * fx.intensity, at: waveEnd - 0.2, emit: Math.min(0.9, DUR - waveEnd - 0.4), life: [0.5, 0.9],
      from: { shape: 'box', w: HALF_W * 0.95, h: 0.45 * H, at: [0, 1.25 * H] }, dir: Math.PI / 2, spread: 0.6, speed: [0.1, 0.4], gravity: -0.5, drag: 0.5,
      size: [0.07, 0.14], sizeOver: bump(0.35), alphaOver: fade(0.15, 0.4), color: ['core', 'primary', 'accent'], glow: 1,
    });

    fx.light({
      name: 'light', pos: [0, 1.3 * H], color: 'primary', radius: 5.5,
      intensity: (v) => 0.2 + 0.9 * Math.min(1, rad) * cityGlow(v * DUR) * fade(0, 0.15)(v) + 0.4 * ramp(0, 1)(Math.min(1, v * DUR / LAND)) * fade(0, 0.5)(v),
    });

    fx.sound('rise', { volume: 0.5 });
    fx.sound('sweep', { at: LAND, volume: 0.6 });
    fx.sound('sparkle', { at: waveEnd - 0.1, volume: 0.6 });
  },
});
