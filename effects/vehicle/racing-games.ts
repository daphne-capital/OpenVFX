import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Particle } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

/** One period of the loop, in seconds: a whole number of drawings in the stepped themes. The longest puff lives this long. */
const PERIOD = 1;
/** Seconds the smoke takes to build up when the slide starts. */
const BUILD = 0.3;
/** Seconds the slide takes to end after stop(): the cloud thins into a trail and is gone. */
const RELEASE = 1.5;

/**
 * Tyre smoke is white, not the colour a theme paints its roles. The painted colour is greyed most of the way, so one colour a
 * game gives still tints the cloud and a list of colours still shows, and a puff differs a little from the next.
 */
const vapour = (p: Particle): void => {
  const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  const k = 0.88 + 0.12 * p.r[1];
  p.rgb[0] = (p.rgb[0] + (l - p.rgb[0]) * 0.6) * k;
  p.rgb[1] = (p.rgb[1] + (l - p.rgb[1]) * 0.6) * k;
  p.rgb[2] = (p.rgb[2] + (l - p.rgb[2]) * 0.6) * k;
};

/** Darkens the colour the core painted, for burnt rubber. */
const burnt = (p: Particle): void => {
  p.rgb[0] *= 0.35;
  p.rgb[1] *= 0.35;
  p.rgb[2] *= 0.35;
};

export default defineEffect({
  id: 'vehicle.racing-games',
  title: 'Tyre smoke',
  category: 'vehicle',
  use: 'A car slides or drifts: play it at the rear tyre while the slide holds and stop it when the tyre grips again.',
  find: {
    en: ['tyre smoke', 'tire smoke', 'drift smoke', 'burnout', 'skid', 'racing', 'wheel spin', 'handbrake turn', 'rubber'],
    zh: ['轮胎烟', '漂移', '烧胎', '刹车痕', '赛车', '甩尾'],
  },
  events: ['slide'],
  source: 'racing-games/tyre-smoke-bloom',
  timing: 'sustained',
  duration: PERIOD,
  attack: BUILD,
  release: RELEASE,
  extent: 3.2,
  center: [-1.2, 0.8],
  extentMax: 7,
  params: {
    density: { default: 16, min: 4, max: 40, about: 'Puffs of smoke rolling off the rubber per second: few is a thin wisp, many a thick white wall.' },
    drift: { default: 22, min: 0, max: 80, about: 'Angle in degrees the smoke rolls off above the ground, behind the tyre: 0 along the road, 80 almost straight up.' },
    spread: { default: 0.6, min: 0.2, max: 1.4, about: 'How wide the cone of smoke opens, in radians.' },
    reach: { default: 1.6, min: 0.8, max: 3.2, about: 'How fast the smoke rolls away, in units per second: how far the cloud reaches.' },
    puff: { default: 1, min: 0.5, max: 1.6, about: 'Size of each puff of smoke.' },
    thick: { default: 0.8, min: 0.35, max: 1, about: 'How solid the smoke is: low shows the road through it, 1 is opaque white.' },
    bloom: { default: 1, min: 0.4, max: 2, about: 'Size of the dense bloom that bursts off the tyre when the slide starts.' },
    shreds: { default: 10, min: 0, max: 30, about: 'Flecks of burnt rubber thrown back per second; 0 for none.' },
    heat: { default: 1, min: 0, max: 1.6, about: 'Brightness and size of the hot glow at the rubber; 0 for none.' },
    trail: { default: 8, min: 0, max: 16, about: 'Wisps of the soft trail left drifting when the tyre grips again; 0 for none.' },
  },
  variants: {
    burnout: {
      about: 'A burnout: a thick wall of smoke going almost straight up from a hot tyre, with plenty of rubber thrown.',
      params: { density: 36, drift: 70, spread: 0.9, bloom: 1.6, shreds: 24, heat: 1.5, thick: 1 },
    },
    skim: {
      about: 'A long drift: a thin smoke streaming flat along the road behind the car.',
      params: { density: 10, drift: 4, spread: 0.3, reach: 3, puff: 0.8, thick: 0.55, trail: 14, shreds: 4 },
    },
    dust: {
      about: 'A dirt-track slide: brown dust kicked up in a low, wide cloud with no hot glow.',
      colors: ['#b98b52', '#8a6234', '#e0c08a'], params: { density: 24, drift: 14, spread: 1.1, puff: 1.3, heat: 0, shreds: 0 },
    },
    toxic: {
      about: 'A chemical spill slide: green smoke and a green glow, thin and drifting.',
      colors: ['#8dff3a', '#2f9f2a', '#e6ff9a'], params: { density: 12, reach: 1, thick: 0.6, heat: 0.8 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const { puff, thick, bloom } = fx.p;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    // The smoke leaves the tyre rearward (the effect faces +x, so behind is -x) and upward by `drift`.
    const back = Math.PI - (fx.p.drift * Math.PI) / 180;
    // How puffs end when the slide stops: flat themes shrink them away solid, soft ones fade them as well.
    const away = { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.75, 0]) };
    // Hard-edged themes draw marks bigger, so the puffs are a little smaller there.
    const chunk = Math.sqrt(fx.look.chunk);
    const P = puff / chunk;

    // A skid mark on the road behind the tyre: laid while the slide holds, drawn in as it ends.
    const skid = fx.p.reach * 1.1;
    fx.ribbon({
      name: 'skid', space: 'ground', path: (s) => [-skid * (1 - s), 0], head: 1, tail: 0, width: (u) => 0.2 * chunk * (1 + 0.3 * puff) * (1 + 0.12 * Math.sin(u * Math.PI * 6)),
      taper: (s) => 0.25 + 0.75 * s, color: fx.recoloured() ? 'accent' : 'dark', alpha: 0.7, glow: 0, segments: 8,
      close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.8, 0]) },
    });

    // The hot rubber: a glow on the contact patch, a solid hot spot where a flat theme has no glow.
    if (fx.p.heat > 0) {
      const h = fx.p.heat;
      if (soft) {
        fx.shape(glow, {
          name: 'glow', pos: [0, 0.15], size: 0.9 * h + 0.3, color: 'secondary', color2: 'primary', glow: 1,
          alpha: (u) => 0.55 + 0.2 * Math.sin(u * Math.PI * 2 * 3), p: { power: 1.6 }, close: { alpha: keys([0, 1], [0.6, 0]) },
        });
      } else {
        fx.shape(disc, {
          name: 'glow', pos: [0, 0.12], size: (0.2 + 0.15 * h) * chunk, color: 'primary', color2: 'core', glow: 0.8,
          p: { radius: 0.8, hole: -1, bloom: 0 }, close: { size: keys([0, 1], [0.5, 0]) },
        });
      }
    }

    // Burnt rubber thrown back and down.
    if (fx.p.shreds >= 1) {
      fx.sprites({
        name: 'shreds', sprite: 'shard', rate: fx.p.shreds * n, life: [0.3, 0.55], from: { shape: 'box', w: 0.3, h: 0.1, at: [0, 0.1] },
        dir: Math.PI - 0.55, spread: 0.6, speed: [2.2, 5], drag: 1, gravity: 9, size: [0.05, 0.09], sizeOver: ramp(1, 0.4),
        alphaOver: pix ? undefined : fade(0.05, 0.4), color: ['secondary', 'accent'], glow: 0, each: burnt, close: { size: keys([0, 1], [0.3, 0]) },
      });
    }

    // The smoke: dense puffs that swell as they roll off, built up as the slide takes hold.
    const roll = (scale: number) => [1.4 * fx.p.reach * scale, 3 * fx.p.reach * scale] as const;
    fx.sprites({
      name: 'smoke', sprite: 'puff', rate: fx.p.density * n, life: [0.65, PERIOD], from: { shape: 'box', w: 0.5, h: 0.2, at: [0, 0.2] },
      dir: back, spread: fx.p.spread, speed: roll(1), drag: 0.7, gravity: -0.5, size: [0.38 * P, 0.6 * P], sizeOver: ramp(0.4, 1.9, ease.outCubic),
      rot: [0, 6.28], spin: [-0.5, 0.5], wobble: { amp: 0.06, freq: 1.4 }, color: ['core', 'secondary', 'secondary', 'accent', 'accent', 'primary'],
      alpha: thick, alphaOver: keys([0, 0], [0.12, 1], [0.55, 0.8], [1, 0]), glow: 0.1, each: vapour, close: away,
    });

    // The opening bloom: a few large puffs bursting off the tyre when the slide starts.
    fx.sprites({
      name: 'bloom', loop: false, sprite: 'puff', count: 9 * n, emit: BUILD, life: [0.8, 1.2], from: { shape: 'box', w: 0.5, h: 0.2, at: [0, 0.25] },
      dir: back, spread: fx.p.spread * 1.2, speed: roll(1.15), drag: 0.8, gravity: -0.4, size: [0.55 * P * bloom, 0.85 * P * bloom],
      sizeOver: ramp(0.5, 1.5, ease.outCubic), rot: [0, 6.28], spin: [-0.4, 0.4], color: ['core', 'secondary', 'accent', 'accent'],
      alpha: thick, alphaOver: keys([0, 0], [0.15, 1], [0.6, 0.85], [1, 0]), glow: 0.1, each: vapour,
    });

    // The soft trail left when the tyre grips again: a few thin wisps drifting on after the cloud thins out.
    if (fx.p.trail >= 1) {
      fx.sprites({
        name: 'wisps', when: 'stop', sprite: 'puff', count: fx.p.trail * n, emit: 0.45, life: [0.6, 0.9], from: { shape: 'line', from: [-0.2, 0.2], to: [-skid, 0.2] },
        dir: back, spread: 0.3, speed: [0.2 * fx.p.reach, 0.6 * fx.p.reach], drag: 1, gravity: -0.3, size: [0.25 * P, 0.4 * P], sizeOver: ramp(0.6, 1.3),
        rot: [0, 6.28], color: ['core', 'secondary', 'accent'], alpha: thick * 0.6, alphaOver: bump(0.3), glow: 0.05, each: vapour,
      });
    }

    fx.light({ name: 'glow', color: 'primary', intensity: (u) => 0.4 * fx.p.heat * (0.8 + 0.2 * Math.sin(u * Math.PI * 4)), radius: 2.5 });
    fx.sound('whoosh', { volume: 0.6 });
    fx.sound('sweep', { when: 'stop', volume: 0.3 });
  },
});
