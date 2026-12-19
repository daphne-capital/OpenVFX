import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { mirrorBall } from '../../shapes/ambient-mirrorball.ts';

/** One period. 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon); the ball turns whole times in it. */
const PERIOD = 3;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.6;
/** The longest a speck lives; it divides the period, so a baked loop repeats exactly. */
const LONGEST = 1.5;
/** Where the spotlight sits, up and to the left of the ball. */
const LAMP: readonly [number, number] = [-2.4, 2.7];
const TAU = 6.283185307179586;

export default defineEffect({
  id: 'ambient.disco',
  title: 'Mirror ball',
  category: 'ambient',
  kind: 'glints',
  objects: ['ball'],
  use: 'A dance floor, club, retro party or any place with a mirror ball. Play it above the room; the ball turns in a spotlight and throws hundreds of coloured specks sliding across the walls. Stop it when the music does.',
  find: {
    en: ['mirror ball', 'disco ball', 'disco', 'funk', 'dance floor', 'club lights', 'light specks', 'glitter ball', 'party lights', 'spotlight'],
    zh: ['镜面球', '迪斯科', '舞池', '派对灯光', '旋转灯球', '光斑'],
  },
  events: ['ambient.fireflies', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.2,
  center: [0, 0.2],
  // At the widest spread the specks reach about 4.8 units, and the ball and its beam stay within it.
  extentMax: 5.2,
  source: 'disco/facet-speck-scatter',
  params: {
    facets: { default: 12, min: 6, max: 20, about: 'Mirror facets round the middle of the ball; more of them are smaller. Rounded to a whole number.' },
    spin: {
      default: 1, min: -3, max: 3,
      about: 'Whole turns the ball makes each loop, and the rate the specks slide round the wall; negative turns it the other way, 0 holds it still. Rounded to a whole number so the loop has no jump.',
    },
    specks: { default: 70, min: 15, max: 160, about: 'Specks of light thrown onto the wall per second.' },
    speckSize: { default: 1, min: 0.5, max: 2, about: 'Size of each square speck; 2 is twice as big.' },
    ball: { default: 1, min: 0.5, max: 1.6, about: 'Size of the mirror ball; 1.6 is a big ball.' },
    spread: { default: 1, min: 0.6, max: 1.6, about: 'How far across the wall the specks reach, as a share of the usual area.' },
    beam: { default: 1, min: 0.3, max: 2, about: 'Width of the spotlight beam that falls on the ball.' },
    glints: { default: 6, min: 0, max: 14, about: 'Bright sparkles that flash off the ball, per second; 0 for none.' },
  },
  variants: {
    gold: {
      about: 'A warm golden ball in an amber spotlight, for a seventies lounge.',
      colors: ['#ffb830', '#a85a00', '#ffe9a8', '#fff6d8'], params: { facets: 14, specks: 55, glints: 8 },
    },
    swirl: {
      about: 'A fast, crowded floor: a small ball spinning three times a loop and a swarm of fine specks.',
      params: { spin: 3, specks: 150, speckSize: 0.6, ball: 0.8, glints: 12 },
    },
    lounge: {
      about: 'A slow, sparse lounge: few big specks that barely drift.',
      speed: 0.6, params: { spin: 1, specks: 22, speckSize: 1.7, facets: 8 },
    },
    giant: {
      about: 'A huge ball over a huge wall, with large facets and a broad beam.',
      params: { ball: 1.6, spread: 1.6, facets: 16, beam: 1.7, specks: 120, speckSize: 1.3 },
    },
    dark: {
      about: 'Only the specks: the ball and its beam are switched off, so the wall is lit by something out of sight.',
      parts: { ball: { off: true }, beam: { off: true }, halo: { off: true } },
    },
    warmDots: {
      about: 'Orbiting warm golden and amber dot reflections without the mirror ball or spotlight.',
      colors: ['#ffbe42', '#d96414', '#ffe38e', '#fff7dc'],
      params: { spin: 2, specks: 90, speckSize: 1.35 },
      parts: { ball: { off: true }, beam: { off: true }, halo: { off: true }, glints: { off: true }, specks: { sprite: 'glow' } },
    },
    wallSpectrum: {
      about: 'Fine rainbow speckles shimmer in place across a rough wall without a visible light source.',
      colors: ['#00baff', '#ff146e', '#ffdf08', '#7528ff'],
      speed: 0.45, density: 1.8, glow: 0.55,
      params: { spin: 0, specks: 150, speckSize: 1, spread: 0.95, glints: 0 },
      parts: { ball: { off: true }, beam: { off: true }, halo: { off: true }, light: { off: true } },
    },
    ceilingPools: {
      about: 'Broad pools of cool light circle across the ceiling above a dance floor.',
      colors: ['#84ceff', '#8584ed', '#b2ffed', '#fff6d6'],
      speed: 0.75, density: 0.48, params: { spin: 2, specks: 15, speckSize: 2, spread: 0.85, glints: 0 },
      parts: {
        ball: { off: true }, beam: { off: true }, halo: { off: true }, light: { off: true },
        specks: { sprite: 'glow', size: 6, stretch: [1, 0.45], offset: [0, 1.65] },
      },
    },
  },
  build(fx) {
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const n = fx.intensity;
    const spin = Math.round(fx.p.spin);
    const reach = fx.p.spread;
    const sz = fx.p.speckSize;
    const rb = 0.72 * fx.p.ball;
    // Flat themes draw small marks bigger; a speck under about a tenth of a unit is a dot of ink there.
    const away = flat ? keys([0, 0.5], [0.2, 1], [0.7, 0.8], [0.701, 0]) : bump(0.35);
    const shrinkOut = { size: keys([0, 1], [0.4, 0]) };
    // Specks slide round the ball as the ball turns: each turns about it at a share of the ball's own rate, the nearer
    // ones faster. With spin 0 the specks hold still and only twinkle.
    const rate = (TAU * spin) / PERIOD;

    // ---- the spotlight: a soft cone from the lamp down onto the ball.
    const toBall = (s: number): [number, number] => [LAMP[0] * (1 - s), LAMP[1] * (1 - s) + 0.05 * s];
    fx.ribbon({
      name: 'beam', path: (s) => toBall(s), head: 1, tail: 0, width: (u) => fx.p.beam * (flat ? 0.4 : 1.3) * (1 + 0.04 * Math.sin(TAU * u * 2)) * (rb / 0.72) ** 0.5,
      taper: (s) => 0.12 + 0.88 * s, color: ['primary', 'core'], alpha: soft ? 0.2 : 1, glow: 0.9, segments: 12,
      close: { size: keys([0, 1], [0.85, 0], [1, 0]), alpha: keys([0, 1], [0.85, 0], [1, 0]) },
    });

    // The lamp the beam leaves, a small bright spot up in the corner.
    fx.shape(glow, {
      name: 'beam', pos: LAMP, size: (u) => 0.32 * (1 + 0.05 * Math.sin(TAU * u * 2)), color: 'primary', color2: 'core', glow: 1, p: { power: 2.2 },
      close: { size: keys([0, 1], [0.85, 0], [1, 0]), alpha: keys([0, 1], [0.7, 0], [1, 0]) },
    });

    // ---- the specks on the wall.
    fx.sprites({
      name: 'specks', sprite: 'square', rate: fx.p.specks * n, life: [0.7, LONGEST], from: { shape: 'disc', r: 3 * reach },
      rot: pix ? 0 : [0, 0.8], aspect: 1, orbit: spin === 0 ? [0, 0] : [0.28 * rate, 0.5 * rate],
      size: [0.1 * sz, 0.18 * sz], sizeOver: away, alphaOver: flat ? undefined : fade(0.25, 0.4),
      color: ['core', 'primary', 'accent', 'secondary', 'primary'], glow: 1, close: shrinkOut,
    });

    // ---- the pool of light round the ball.
    if (soft) {
      fx.shape(glow, {
        name: 'halo', size: (u) => rb * (3 + 0.15 * Math.sin(TAU * u * 2)), color: 'primary', color2: 'core', alpha: 0.3, glow: 1, p: { power: 2.2 },
        close: { size: keys([0, 1], [0.85, 0], [1, 0]), alpha: keys([0, 1], [0.7, 0], [1, 0]) },
      });
    }

    // ---- sparkles flashing off the facets.
    if (fx.p.glints > 0) {
      fx.sprites({
        name: 'glints', sprite: 'flare', rate: fx.p.glints * n, life: [0.3, 0.6], from: { shape: 'ring', r: rb * 0.95 },
        speed: [0.1, 0.5], size: [0.12, 0.22], sizeOver: flat ? keys([0, 0.4], [0.3, 1], [0.7, 0.7], [0.701, 0]) : bump(0.4),
        color: ['core', 'accent'], glow: 1, close: shrinkOut,
      });
    }

    // ---- the ball, on top: facets turn through the beam and flash.
    const quad = (rb * (pix ? 1.1 : 1)) / 0.8;
    fx.shape(mirrorBall, {
      name: 'ball', size: quad, color: 'core', color2: 'secondary', color3: 'accent', glow: 0.4,
      p: { radius: 0.8, cols: Math.round(fx.p.facets), turn: spin, grout: 0.08 + (flat ? 0.04 : 0), bloom: soft ? 1 : 0 },
      close: { size: ramp(1, 0, ease.in) },
    });

    fx.light({
      name: 'light', pos: [0, 0], color: 'primary', intensity: (u) => 0.8 + 0.2 * Math.sin(TAU * u * 3), radius: 4 + 2 * fx.p.ball,
      close: { alpha: ramp(1, 0, ease.in) },
    });
    fx.sound('sparkle', { volume: 0.3 });
    fx.sound('sweep', { when: 'stop', volume: 0.3 });
  },
});
