import { bump, defineEffect, ease, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { geyserColumn, geyserDome } from '../../shapes/energy-geyser.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'height' | 'width' | 'buildup' | 'swell' | 'spray' | 'spread' | 'mist' | 'splash' | 'surge' | 'dropSize';

/** Seconds the column takes to shoot up to its full height once the dome has burst. */
const RISE = 0.35;
/** The reduced-motion column takes this long, so it swells into view and is not a flash. */
const CALM_RISE = 0.9;
/** Seconds the burst takes to throw the dome apart, after the pressure has peaked. */
const POP = 0.14;
/** Standing pulses of the column's head per period. Whole numbers, so the loop closes. */
const SURGES = 2;

/** One builder for the whole geyser: the swell, the burst, the standing column and its fall back. */
function geyser(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.height;
  const W = fx.p.width;
  const B = fx.p.buildup;
  const n = fx.intensity;
  const rt = calm ? CALM_RISE : RISE;
  const flat = fx.look.solid > 0;
  const drop = fx.p.dropSize;
  // Puffs are large already: the theme's chunk, which enlarges small marks so they read, would make steam heavy.
  const pf = 1 / Math.sqrt(fx.look.chunk);
  // Water leaves the head at about 2.5 units a second and must come down to the basin within one second of
  // flight, so the fall is as strong as the column is tall.
  const fallG = 2 * (H + 2.5);
  // The burst throws water from the vent a little above the head, then it falls back.
  const thrown = Math.sqrt(2 * fallG * (H + 0.5));
  // The top of the column, where the spray and the steam are born: it breathes by `surge` of the height.
  const headY = H * (1 - fx.p.surge * 0.5);
  const headBox = { shape: 'box' as const, w: W * 1.3, h: H * fx.p.surge + 0.4, at: [0, headY] as const };

  // ---- Pressure builds: water swells into a dome over the vent, bubbling, and quivers harder until it bursts.
  const rx = W * 2.2;
  const hDome = fx.p.swell;
  const S = Math.max(rx / 0.85, hDome / 1.45);
  const peak = B / (B + POP);
  fx.shape(geyserDome, {
    name: 'dome', loop: false, at: 0, dur: B + POP, pos: [0, 0.7 * S], size: S, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.5,
    p: {
      radius: (u) => (rx / S) * (u < peak ? 0.78 + 0.22 * ease.out(u / peak) : 1 + 0.35 * ease.out((u - peak) / (1 - peak))),
      height: (u) => (hDome / S) * (u < peak ? 0.12 + 0.88 * ease.out(u / peak) ** 1.4 : 1 - ease.outCubic((u - peak) / (1 - peak))),
      ground: -0.7,
      quiver: (u) => (u < peak ? 0.2 + 1.3 * ease.in(u / peak) : 1.2),
    },
  });
  // Bubbles rising through the swelling water.
  fx.sprites({
    name: 'dome', sprite: 'mote', loop: false, count: 8 * n * (0.5 + B), emit: B, life: [0.25, 0.5], from: { shape: 'disc', r: W * 1.1 },
    dir: Math.PI / 2, spread: 1.2, speed: [0.2, 0.8], gravity: -0.6, size: [0.05, 0.11], sizeOver: bump(0.5),
    color: ['core', 'accent'], glow: 0.8,
  });
  // The ground tightens round the vent: rings drawn inward, faster as the pressure climbs.
  for (const [i, at] of [0.15, 0.55].entries()) {
    const start = at * B;
    const dur = Math.max(0.18, B * 0.45);
    const R = W * 2.6;
    if (flat) {
      fx.shape(solidRing, {
        name: 'pool', loop: false, space: 'ground', at: start, dur, size: R, color: 'primary', color2: 'core', glow: 0,
        p: { radius: ramp(0.8, 0.3, ease.inOut), width: ramp(0.05, 0.08 + 0.02 * i) },
      });
    } else {
      fx.shape(ring, {
        name: 'pool', loop: false, space: 'ground', at: start, dur, size: R, color: 'secondary', color2: 'primary', glow: 0.7,
        alpha: bump(0.35), p: { radius: ramp(0.8, 0.3, ease.inOut), width: ramp(0.06, 0.12) },
      });
    }
  }
  // Droplets hop on the vent as it rumbles, and a thin hiss of steam leaks out.
  fx.sprites({
    name: 'splash', sprite: 'mote', loop: false, rate: 14 * n, emit: B, at: 0.05, life: [0.2, 0.4], from: { shape: 'ring', r: W * 1.6 },
    dir: Math.PI / 2, spread: 1.4, speed: [0.8, 2], gravity: 9, size: [0.04, 0.08], sizeOver: fall(0.3), color: ['core', 'accent'], glow: 0.8,
  });
  fx.sprites({
    name: 'mist', sprite: 'puff', loop: false, count: 5 * n, emit: B * 0.8, at: B * 0.2, life: [0.6, 1.0], from: { shape: 'disc', r: W * 0.8 },
    dir: Math.PI / 2, spread: 0.8, speed: [0.5, 1.2], gravity: -0.5, size: [0.2 * pf, 0.34 * pf], sizeOver: ramp(0.6, 1.5), alpha: 0.5, alphaOver: bump(0.3),
    color: ['core', 'primary'], glow: 0.2,
  });

  // ---- It bursts through: a white flash, a shock along the ground, and the water thrown up in a fan.
  // A flash is soft light: flat themes have none, and their shock ring and spray carry the moment.
  if (!flat && !calm) {
    fx.shape(disc, {
      name: 'burst', loop: false, at: B, dur: 0.12, pos: [0, 0.5], size: ramp(W * 1.4, W * 3.2, ease.outExpo), color: 'core', color2: 'core', glow: 1,
      alpha: keys([0, 0.55], [0.3, 0.4], [1, 0]), p: { radius: 0.8, bloom: 0.6 },
    });
  }
  if (flat) {
    fx.shape(solidRing, {
      name: 'burst', loop: false, space: 'ground', at: B, dur: 0.4, size: W * 6, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.2, 0.8, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
    });
  } else {
    fx.shape(ring, {
      name: 'burst', loop: false, space: 'ground', at: B, dur: 0.4, size: W * 6, color: 'primary', color2: 'core', glow: 0.9, alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.2, 0.8, ease.outCubic), width: ramp(0.16, 0.03, ease.out) },
    });
  }
  fx.sprites({
    name: 'burst', sprite: 'spark', loop: false, at: B, count: 30 * n, emit: 0.06, life: [0.4, 0.9], from: { shape: 'disc', r: W * 0.6 },
    dir: Math.PI / 2, spread: 0.7, speed: [0.5 * thrown, thrown], drag: 0.3, gravity: fallG, size: [0.07, 0.13], aspect: [1.5, 3], sizeOver: fall(0.4),
    alphaOver: fall(0.5), color: ['core', 'primary', 'secondary'], glow: 1,
  });

  // ---- The column: it shoots up (once), then stands, its head breathing, until the game stops it.
  const reach = Math.max(H * 1.2, H + 0.6) + 0.3;
  const margin = 0.3;
  const hh = (reach + margin) / 2;
  const hw = W * 2.8 + 0.2;
  // The jet is two layers of one shape: the body of water, and a narrower, hotter stream running up inside it.
  const jets = [
    { w: 1, l: 1, color: 'primary', color2: 'core', color3: 'secondary' },
    { w: 0.55, l: 0.96, color: 'accent', color2: 'core', color3: 'accent' },
  ] as const;
  const closing = { alpha: keys([0, 1], [0.7, 1], [0.8, 0]), p: { rise: keys([0, 1], [0.15, 1.04], [0.78, 0]), halfw: keys([0, 1], [0.7, 0.85], [1, 0.3]) } };
  for (const j of jets) {
    const base = {
      name: 'column', pos: [0, hh - margin] as const, size: [hw, hh] as const, color: j.color, color2: j.color2, color3: j.color3, glow: 0.6,
    };
    const lens = { len: H * j.l, halfw: W * j.w, y0: margin, flare: j.w === 1 ? 1 : 0.3, wave: 1 };
    fx.shape(geyserColumn, {
      ...base, loop: false, at: B, dur: rt, p: { ...lens, rise: (u) => 1.1 * ease.outCubic(u) - 0.1 * ease.smooth(u) },
    });
    fx.shape(geyserColumn, {
      ...base, at: B + rt, p: { ...lens, rise: (u) => 1 - fx.p.surge * pulse(SURGES)(u) }, close: closing,
    });
  }
  fx.light({ name: 'column', color: 'primary', radius: 3 + H * 0.5, intensity: keys([0, 0.9], [0.5, 1.3], [1, 0.9]), at: B, pos: [0, H * 0.4] });

  // ---- Spray thrown from the head and falling back in arcs, and the steam that hangs over it.
  const hold = { at: B + rt * 0.6, from: headBox, dir: Math.PI / 2, gravity: fallG };
  fx.sprites({
    ...hold, name: 'spray', sprite: 'spark', rate: fx.p.spray * 0.5 * n, life: [0.5, 1], spread: fx.p.spread * 0.6, speed: [1.8, 4.2], drag: 0.2,
    size: [0.06 * drop, 0.11 * drop], aspect: [1.4, 3], sizeOver: fall(0.45), alphaOver: fall(0.5), color: ['core', 'accent', 'primary'], glow: 1,
    close: { size: keys([0, 1], [0.3, 0]) },
  });
  fx.sprites({
    ...hold, name: 'spray', sprite: 'mote', rate: fx.p.spray * 0.5 * n, life: [0.5, 1], spread: Math.min(3, fx.p.spread * 1.9), speed: [0.8, 3], drag: 0.3,
    size: [0.05 * drop, 0.1 * drop], sizeOver: fall(0.4), alphaOver: fall(0.5), color: ['accent', 'core', 'secondary'], glow: 0.9,
    close: { size: keys([0, 1], [0.3, 0]) },
  });
  fx.sprites({
    name: 'mist', sprite: 'puff', at: B + rt * 0.6, rate: fx.p.mist * n, life: [1, 2], from: { shape: 'box', w: W * 2.2, h: H * fx.p.surge + 0.6, at: [0, headY] },
    dir: Math.PI / 2, spread: 1.6, speed: [0.3, 0.9], gravity: -0.2, size: [0.4 * pf, 0.75 * pf], sizeOver: ramp(0.6, 1.7), rot: [0, 6.28], spin: [-0.4, 0.4],
    alpha: 0.5, alphaOver: bump(0.3), color: ['core', 'secondary'], glow: 0.2, close: { size: keys([0, 1], [0.6, 0]) },
  });
  fx.sprites({
    name: 'mist', sprite: 'puff', at: B + rt, rate: fx.p.mist * 0.5 * n, life: [1, 2], from: { shape: 'ring', r: W * 1.5 },
    dir: Math.PI / 2, spread: 2.4, speed: [0.2, 0.6], gravity: -0.3, size: [0.3 * pf, 0.55 * pf], sizeOver: ramp(0.7, 1.8), rot: [0, 6.28], spin: [-0.3, 0.3],
    alpha: 0.45, alphaOver: bump(0.3), color: ['core', 'primary'], glow: 0.2, close: { size: keys([0, 1], [0.6, 0]) },
  });

  // ---- At the foot: ripples run out over the basin, and droplets fall back into it and hop.
  for (const at of [0, 0.5]) {
    if (flat) {
      fx.shape(solidRing, {
        name: 'pool', space: 'ground', at: B + rt + at, dur: 1, size: W * 5, color: 'primary', color2: 'core', glow: 0,
        p: { radius: ramp(0.3, 0.8, ease.out), width: ramp(0.1, 0.03) },
        close: { size: keys([0, 1], [0.8, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'pool', space: 'ground', at: B + rt + at, dur: 1, size: W * 5, color: 'primary', color2: 'core', glow: 0.7, alpha: bump(0.25),
        p: { radius: ramp(0.3, 0.8, ease.out), width: ramp(0.1, 0.03) }, close: { size: keys([0, 1], [0.8, 0]), alpha: keys([0, 1], [0.6, 0]) },
      });
    }
  }
  fx.sprites({
    name: 'splash', sprite: 'mote', at: B + rt, rate: fx.p.splash * n, life: 0.5, from: { shape: 'ring', r: W * 1.8 },
    dir: Math.PI / 2, spread: 1.7, speed: [2, 4.4], gravity: 16, size: [0.05 * drop, 0.1 * drop], sizeOver: fall(0.4),
    color: ['core', 'accent', 'primary'], glow: 0.9, close: { size: keys([0, 1], [0.3, 0]) },
  });
  fx.sprites({
    name: 'splash', sprite: 'puff', at: B + rt, rate: fx.p.splash * 0.3 * n, life: 1, from: { shape: 'disc', r: W * 1.6 },
    dir: Math.PI / 2, spread: 2.8, speed: [0.3, 1], gravity: -0.3, size: [0.2 * pf, 0.4 * pf], sizeOver: ramp(0.6, 1.4), alpha: 0.5, alphaOver: bump(0.3),
    color: 'core', glow: 0.2, close: { size: keys([0, 1], [0.4, 0]) },
  });

  // ---- When stopped: the head falls back down the column and crashes into the basin in a crown of drops.
  fx.sprites({
    name: 'splash', sprite: 'mote', when: 'stop', count: 26 * n, emit: 0.1, life: [0.3, 0.55], from: { shape: 'ring', r: W * 1.5 },
    dir: Math.PI / 2, spread: 2.2, speed: [2, 5], gravity: 14, size: [0.06 * drop, 0.11 * drop], sizeOver: fall(0.4), color: ['core', 'accent', 'primary'], glow: 0.9,
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'pool', when: 'stop', space: 'ground', at: 0.2, dur: 0.5, size: W * 6, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.2, 0.8, ease.outCubic), width: ramp(0.14, 0.02) },
    });
  } else {
    fx.shape(ring, {
      name: 'pool', when: 'stop', space: 'ground', at: 0.2, dur: 0.5, size: W * 6, color: 'primary', color2: 'core', glow: 0.8, alpha: fall(0.2, ease.out),
      p: { radius: ramp(0.2, 0.8, ease.outCubic), width: ramp(0.14, 0.02) },
    });
  }
  fx.sprites({
    name: 'mist', sprite: 'puff', when: 'stop', at: 0.1, count: 9 * n, emit: 0.15, life: [0.3, 0.5], from: { shape: 'disc', r: W * 1.4 },
    dir: Math.PI / 2, spread: 2.6, speed: [0.6, 1.6], gravity: -0.4, size: [0.3 * pf, 0.55 * pf], sizeOver: keys([0, 0.6], [0.6, 1.3], [1, 0]), alpha: 0.5, alphaOver: bump(0.3),
    color: ['core', 'primary'], glow: 0.2,
  });

  fx.sound('rise', { volume: 0.5 });
  fx.sound('pop', { at: B, volume: 0.8 });
  fx.sound('whoosh', { at: B, volume: 0.7 });
  fx.sound('rain', { at: B + rt, loop: true, volume: 0.4 });
  fx.sound('whoosh', { when: 'stop', volume: 0.5, pitch: 0.7 });
  if (!calm) {
    fx.feel({ shake: 0.06 });
    fx.feel({ at: B, shake: 0.2, zoom: 0.012 });
  }
}

export default defineEffect({
  id: 'energy.geysers',
  title: 'Geysers and hot springs',
  category: 'energy',
  kind: 'spray',
  objects: [],
  use: 'A geyser or hot spring erupts from the ground: pressure swells a dome of water, then a column bursts up and stands until the game stops it. Play it on the vent.',
  find: {
    en: ['geyser', 'hot spring', 'water jet', 'steam vent', 'eruption', 'water column', 'fountain', 'old faithful', 'pressure vent'],
    zh: ['间歇泉', '温泉', '喷泉', '水柱', '蒸汽喷口', '喷发'],
  },
  events: ['world.quake'],
  timing: 'sustained',
  duration: 2,
  release: 1.1,
  attack: 0.1,
  extent: 5.7,
  center: [0, 2.7],
  extentMax: 8.6,
  elemental: true,
  source: 'geysers/pressure-cork',
  params: {
    height: { default: 4.5, min: 2, max: 9, about: 'Height of the water column in units; 4.5 reaches about four characters tall.' },
    width: { default: 0.6, min: 0.3, max: 1.1, about: 'Half-width of the column in units; the dome, the steam and the splashes grow with it.' },
    buildup: { default: 0.7, min: 0.3, max: 1.2, about: 'Seconds the pressure builds in the dome before it bursts; a short one is a sudden eruption, a long one a slow tension.' },
    swell: { default: 1.1, min: 0.5, max: 1.9, about: 'Height of the dome of water over the vent just before it bursts, in units.' },
    spray: { default: 60, min: 12, max: 140, about: 'Drops thrown off the head of the column each second: few is a clean jet, many a roaring one.' },
    spread: { default: 0.9, min: 0.3, max: 2, about: 'How widely the spray fans out at the top, in radians; narrow is a tight fountain, wide an umbrella.' },
    mist: { default: 9, min: 0, max: 20, about: 'Puffs of steam over the head and round the foot each second; 0 for no steam while it stands.' },
    splash: { default: 24, min: 0, max: 60, about: 'Drops hopping each second where the water falls back at the foot; 0 for none while it stands.' },
    surge: { default: 0.14, min: 0, max: 0.4, about: 'How far the head of the column rises and drops as the water surges, as a share of its height; 0 holds it steady.' },
    dropSize: { default: 1, min: 0.5, max: 2, about: 'Size of the drops of spray and splash; small is a fine mist, large heavy blobs.' },
  },
  variants: {
    hotSpring: {
      about: 'A gentle hot spring: a low bubbling plume with a thick bank of steam and hardly any spray.',
      colors: ['#58d6c8', '#1d8f9a', '#c9fff2'], params: { height: 2.2, spray: 20, mist: 18, surge: 0.3, swell: 0.5, buildup: 0.4 }, shake: 0.3,
    },
    lava: {
      about: 'A fire geyser of molten rock: a tall orange column with heavy blobs and little steam.',
      colors: ['#ff7a1a', '#c8230a', '#ffe29a'], params: { height: 6, dropSize: 1.6, mist: 3, spray: 45, buildup: 1 }, shake: 1.5, pitch: 0.8,
    },
    towering: {
      about: 'A huge jet that fans out far above the screen centre, for a boss arena or a landmark.',
      params: { height: 9, width: 0.8, spray: 120, spread: 1.4, splash: 50, swell: 1.5 }, shake: 1.8,
    },
    mini: {
      about: 'A small spurt that pops up and settles, for a puddle, a fountain toy or a tiny vent.',
      scale: 0.7, params: { buildup: 0.4, spray: 24, mist: 4, splash: 12 }, volume: 0.6, shake: 0.4,
    },
    groundVent: {
      about: 'A low mound of earth swells under pressure and gives way to a billowing vent of steam.',
      colors: ['#bec7cd', '#939da8', '#edeae1'], glow: 0, volume: 0.45, density: 1.45,
      params: { width: 0.88, height: 2, swell: 1.6, buildup: 1.15, mist: 20, surge: 0.4 },
      parts: {
        dome: { colors: ['#ba865d', '#805239', '#b4895c', '#d2a677'] },
        mist: { size: 2.1 }, column: { opacity: 0.42 },
        pool: { off: true }, burst: { off: true }, spray: { off: true }, splash: { off: true },
      },
    },
    frost: {
      about: 'A pale ice-water geyser that fans out in fine droplets over a calm, quiet vent.',
      colors: ['#9fe6ff', '#4d8cff', '#f2fdff'], params: { dropSize: 0.6, spray: 90, spread: 1.4, surge: 0.05, mist: 6 },
    },
  },
  build(fx) {
    geyser(fx, false);
  },
  reduced(fx) {
    geyser(fx, true);
  },
});
