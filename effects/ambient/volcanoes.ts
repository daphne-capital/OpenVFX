import { bump, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { fissure } from '../../shapes/ambient-crack.ts';

type Param = 'ventWidth' | 'buildup' | 'dust' | 'height' | 'fountain' | 'spread' | 'glowSpread' | 'ash' | 'embers';

/** Gravity on the lava, in units a second squared. A blob thrown up at speed v climbs v squared over twice this. */
const G = 14;

/** How long the fountain keeps pouring out, in seconds. */
const POUR = 1;

/** A particle's own painted colour turned greyer and darker by `t`: lava cooling to rock, dust and ash. */
const cool = (p: Particle, t: number): void => {
  const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  const k = 1 - 0.5 * t;
  p.rgb[0] = (p.rgb[0] + (l - p.rgb[0]) * 0.6 * t) * k;
  p.rgb[1] = (p.rgb[1] + (l - p.rgb[1]) * 0.6 * t) * k;
  p.rgb[2] = (p.rgb[2] + (l - p.rgb[2]) * 0.6 * t) * k;
};

/** What falls back to the ground goes out there: lava that lands cools and stops showing, it is not drawn under the floor. */
const landed = (p: Particle): void => {
  if (p.y < 0) p.size = 0;
};

/**
 * The vent waking up. A crack in the ground brightens from its middle outward while tremors shake dust loose, then
 * a fountain of lava bursts out and climbs. `calm` is the reduced-motion version: the same crack and the same glow,
 * with a low, slow welling of lava in place of the throw, no shaking and no flash.
 */
function vent(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const L = fx.p.ventWidth;
  const B = fx.p.buildup;
  const total = B + POUR + 2.1;
  const b = B / total;
  const H = calm ? fx.p.height * 0.45 : fx.p.height;
  const v = Math.sqrt(2 * G * H);
  const soft = fx.look.edge > 0.2;
  const half = L * 1.15;

  // The heat that gathers around the vent, for soft-light themes; flat themes show it in the crack and the lava.
  if (soft) {
    fx.shape(glow, {
      name: 'heat', dur: total, size: [fx.p.glowSpread * (half + 1.2), fx.p.glowSpread * (half * 0.5 + 1.6)], pos: [0, 0.5],
      color: 'secondary', color2: 'primary', glow: 1, p: { power: 1.7 },
      alpha: keys([0, 0], [b, 0.45], [b + 0.1, 0.85], [(B + POUR) / total, 0.6], [1, 0]),
    });
  }

  if (soft) {
    fx.shape(glow, {
      name: 'heat', at: B * 0.5, dur: total - B * 0.5, size: [half * 0.6, 1.8], pos: [0, 0.4], color: 'accent', color2: 'core', glow: 1,
      p: { power: 1.5 }, alpha: keys([0, 0], [0.25, 0.5], [0.45, 0.8], [1, 0]),
    });
  }

  // The crack: a dark seam that opens, creeps wider and glows from its middle outward, then closes over cooling rock.
  fx.shape(fissure, {
    name: 'crack', dur: total, size: [half, 1.7], pos: [0, 0],
    color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.9,
    alpha: keys([0, 0], [0.04, 1], [0.9, 1], [1, 0]),
    p: {
      reach: ramp(0.5, 0.87, ease.outCubic),
      width: keys([0, 0.03], [b * 0.7, 0.07], [b, 0.12], [b + 0.08, 0.2], [0.8, 0.16], [1, 0]),
      heat: keys([0, 0], [b * 0.35, 0.12], [b, 0.95], [0.78, 1], [1, 0.1]),
      wander: 1,
    },
  });

  // Tremors: dust shaken loose along the crack, thicker as the quakes grow, tossed up and left to settle.
  const quakes = Math.round(B * 6);
  fx.sprites({
    name: 'dust', sprite: 'puff', rate: fx.p.dust * n, dur: B + 0.5, life: [0.5, 0.9], from: { shape: 'line', from: [-L, 0.05], to: [L, 0.05] },
    dir: Math.PI / 2, spread: 1.1, speed: calm ? [0.3, 0.9] : [0.8, 2.4], drag: 1.2, gravity: 2.2,
    size: [0.14, 0.26], sizeOver: ramp(0.7, 1.4), rot: [0, 6.28], spin: [-1, 1],
    color: ['secondary', 'accent'], alpha: 0.6, alphaOver: bump(0.25), glow: 0.1, each: (p) => cool(p, 0.5),
  });
  // Pebbles hopping off the lip of the crack.
  fx.sprites({
    name: 'dust', sprite: 'shard', rate: fx.p.dust * 0.5 * n, dur: B + 0.4, life: [0.4, 0.75], from: { shape: 'line', from: [-L, 0.05], to: [L, 0.05] },
    dir: Math.PI / 2, spread: 1.3, speed: calm ? [1, 2] : [2, 5], drag: 0.4, gravity: 12,
    size: [0.05, 0.09], sizeOver: fall(0.5), rot: [0, 6.28], spin: [-6, 6], color: ['secondary', 'primary'], glow: 0.2, each: landed,
  });
  if (!calm) {
    for (let i = 0; i < quakes; i++) {
      fx.feel({ at: (B * i) / quakes, shake: 0.04 + 0.16 * (i / quakes) });
    }
  }

  // The fountain: a hot jet at the vent that grows up and thins out, with blobs of lava thrown through it.
  const jet = 0.22 + 0.2 * Math.sqrt(L / 2.2);
  fx.ribbon({
    name: 'fountain', at: B, dur: POUR + 0.6, color: ['core', 'accent', 'primary', 'secondary'], glow: 1, alpha: fall(0.15),
    path: (s, u) => [0.25 * Math.sin(s * 5 + u * 9) * s * jet, s * H * 0.85],
    head: ramp(0.05, 1, ease.outCubic), tail: keys([0, 0], [0.55, 0], [1, 0.95]),
    width: keys([0, 0.3 * jet], [0.12, 2.6 * jet], [0.65, 2 * jet], [1, 0]), taper: (s) => 1 - 0.75 * s * s,
  });
  fx.sprites({
    name: 'lava', sprite: 'mote', at: B, count: fx.p.fountain * n, emit: POUR, life: [1.3, 1.9],
    from: { shape: 'line', from: [-0.6 * jet - 0.25 * L, 0], to: [0.6 * jet + 0.25 * L, 0] }, dir: Math.PI / 2, spread: fx.p.spread,
    speed: [v * 0.55, v], gravity: G, size: [0.22, 0.42], sizeOver: keys([0, 0.8], [0.15, 1.1], [1, 0.5]),
    color: ['core', 'accent', 'primary', 'secondary', 'accent', 'secondary'], alphaOver: fade(0, 0.35), glow: 1,
    each: (p) => {
      cool(p, ease.smooth(clamp01((p.u - 0.45) / 0.55)) * 0.8);
      landed(p);
    },
  });
  fx.sprites({
    name: 'spray', sprite: 'spark', at: B, count: fx.p.fountain * 0.8 * n, emit: POUR, life: [0.9, 1.5],
    from: { shape: 'line', from: [-0.4 * jet - 0.2 * L, 0], to: [0.4 * jet + 0.2 * L, 0] }, dir: Math.PI / 2, spread: fx.p.spread * 1.5,
    speed: [v * 0.7, v], gravity: G, size: [0.06, 0.11], aspect: [2.5, 4.5], sizeOver: fall(0.4), alphaOver: fall(0.5),
    color: ['accent', 'core', 'primary'], glow: 1, each: landed,
  });

  // Ash and smoke boiling up from the vent as the fountain climbs, and embers drifting off it.
  fx.sprites({
    name: 'ash', sprite: 'puff', at: B + 0.25, count: fx.p.ash * n, emit: POUR, life: [1.2, 1.6], from: { shape: 'line', from: [-0.5, 0], to: [0.5, 0] },
    dir: Math.PI / 2, spread: 0.7, speed: [v * 0.2, v * 0.4], drag: 1, gravity: 0, size: [0.5, 0.9], sizeOver: ramp(0.6, 1.9),
    rot: [0, 6.28], spin: [-0.5, 0.5], wobble: { amp: 0.15, freq: 1.2 }, color: 'secondary', alpha: 0.55, alphaOver: bump(0.3), glow: 0.1,
    each: (p) => cool(p, 0.55 + 0.4 * ease.smooth(clamp01(p.u / 0.6))),
  });
  fx.sprites({
    name: 'embers', sprite: 'mote', at: B + 0.1, count: fx.p.embers * n, emit: POUR + 0.4, life: [0.9, 1.4], from: { shape: 'line', from: [-L * 0.4, 0], to: [L * 0.4, 0] },
    dir: Math.PI / 2, spread: 1.4, speed: [v * 0.15, v * 0.35], drag: 1.5, gravity: -0.6, size: [0.05, 0.1], sizeOver: bump(0.3),
    color: ['core', 'accent', 'primary'], glow: 1, wobble: { amp: 0.25, freq: 2 },
  });

  fx.light({
    name: 'heat', at: B * 0.6, dur: total - B * 0.6, color: 'primary', radius: 6 + 2 * fx.p.glowSpread,
    intensity: keys([0, 0], [(B * 0.4) / (total - B * 0.6), 0.9], [0.45, 2.2], [1, 0]),
  });
  fx.feel(calm ? { at: B, hitstop: 0 } : { at: B, shake: 0.5 });
  fx.sound('charge', { volume: 0.6 });
  fx.sound('explosion', { at: B, volume: 0.8 });
}

export default defineEffect({
  id: 'ambient.volcanoes',
  title: 'Vent wakes up',
  category: 'ambient',
  kind: 'spray',
  objects: [],
  use: 'A volcano or lava vent comes alive: play it where a crack in the ground opens and erupts in a fountain. For scenery and set pieces.',
  find: {
    en: ['volcano', 'lava', 'eruption', 'vent', 'fissure', 'lava fountain', 'magma', 'crack', 'erupt'],
    zh: ['火山', '岩浆', '喷发', '熔岩', '裂缝', '喷泉'],
  },
  events: ['explode.large'],
  source: 'volcanoes/vent-wakes-up',
  timing: 'once',
  duration: 4.6,
  extent: 6.5,
  center: [0, 4],
  extentMax: 11,
  elemental: true,
  params: {
    ventWidth: { default: 2.2, min: 1, max: 4, about: 'Half the length of the crack in the ground, in units: a small vent or a long fissure.' },
    buildup: { default: 1.1, min: 0.5, max: 1.6, about: 'Seconds the crack glows and the ground shakes before the lava bursts out.' },
    dust: { default: 18, min: 6, max: 40, about: 'Dust shaken loose by the tremors, per second: few is a faint rumble, many is a violent quake.' },
    height: { default: 6, min: 2.5, max: 9, about: 'How high the fountain climbs above the vent, in units.' },
    fountain: { default: 40, min: 12, max: 90, about: 'How many blobs of lava the fountain throws: few is a spatter, many a solid sheet.' },
    spread: { default: 0.35, min: 0.12, max: 0.9, about: 'Width of the fountain as a cone, in radians: narrow is a jet, wide an umbrella of lava.' },
    glowSpread: { default: 1, min: 0.5, max: 2, about: 'How far the heat glow spreads around the vent, a multiple of the usual size.' },
    ash: { default: 12, min: 0, max: 30, about: 'How many puffs of ash and smoke climb with the fountain; 0 for none.' },
    embers: { default: 14, min: 0, max: 36, about: 'How many embers drift up off the vent; 0 for none.' },
  },
  variants: {
    mini: {
      about: 'A small vent: a short crack and a low spatter, for a background hill or a tiny landmark.',
      scale: 0.6, params: { fountain: 20, ash: 5, embers: 6 },
    },
    toxic: {
      about: 'A poisonous green vent with a thick cloud of fumes pouring out beside the spatter.',
      colors: { primary: '#8dff3a', secondary: '#2f9f2a', accent: '#d8ff6a', core: '#f2ffd9' },
      params: { ash: 28, height: 4, spread: 0.55 },
    },
    fissure: {
      about: 'A long fissure that opens wide and sprays a low curtain of lava along its whole length.',
      params: { ventWidth: 3.8, height: 3, spread: 0.8, fountain: 80, ash: 4 }, parts: { dust: { size: 1.3 } },
    },
    cryo: {
      about: 'A frozen cryovolcano: pale blue slush shoots up from the crack and hangs as cold vapour.',
      colors: { primary: '#6fd8ff', secondary: '#2e6bd6', accent: '#d4f6ff', core: '#ffffff' },
      params: { ash: 22, embers: 4, buildup: 0.8 },
    },
    coolingSpire: {
      about: 'A narrow spire of lava rises from a glowing vent and cools to dark cinders as it falls.',
      colors: { primary: '#9f2817', secondary: '#393744', accent: '#ff7125', core: '#ffd378' },
      speed: 0.72, glow: 0.58,
      params: { ventWidth: 1.1, buildup: 0.65, height: 7.8, fountain: 36, spread: 0.12, glowSpread: 0.65, ash: 9, embers: 5 },
      parts: {
        dust: { off: true }, spray: { off: true }, fountain: { size: 1.6 }, lava: { size: 0.95 },
        heat: { brightness: 0.4 }, crack: { size: 1.65 },
      },
    },
    metalCrack: {
      about: 'A molten glowing crack in hot metal, searing white-gold along the seam with sharp forge sparks and no lava or ash.',
      colors: { primary: '#ff7e0f', secondary: '#a82208', accent: '#ffec85', core: '#ffffff' },
      speed: 0.9,
      glow: 1.3,
      params: { ventWidth: 3.4, buildup: 0.6, height: 2.6, fountain: 34, spread: 0.9, glowSpread: 0.75, ash: 0, embers: 26 },
      parts: {
        fountain: { off: true },
        lava: { off: true },
        dust: { off: true },
        ash: { off: true },
        heat: { size: 0.85, brightness: 0.6 },
        crack: { size: 1.5, brightness: 1.25 },
        spray: { size: 1.2 },
      },
    },
  },
  build(fx) {
    vent(fx, false);
  },
  reduced(fx) {
    vent(fx, true);
  },
});
