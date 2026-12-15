import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { dawnPlain } from '../../shapes/vehicle-terminator.ts';

/** One slow turn of the plain under the line of dawn. 3 s is a whole number of drawings in the stepped themes (12 and 15 a second). */
const PERIOD = 3;
const RELEASE = 0.6;
/** The patch's radius inside its quad, as the shape's own number. */
const PATCH = 0.9;

export default defineEffect({
  id: 'vehicle.planets',
  title: 'Mercury dawn line',
  category: 'vehicle',
  use: 'A planetary backdrop, map or title scene needs a sunrise crossing an airless cratered world. Play it over the planet or the map patch and stop it when the scene changes.',
  find: {
    en: ['mercury', 'dawn line', 'terminator', 'sunrise on planet', 'cratered plain', 'airless world', 'planet surface', 'crater shadows', 'moon sunrise'],
    zh: ['水星', '晨昏线', '日出', '陨石坑', '行星表面', '月球日出', '环形山阴影'],
  },
  events: ['objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 1.5,
  extentMax: 3.3,
  source: 'planets/dawn-line-creep',
  params: {
    sunriseSpeed: { default: 2, min: 1, max: 4, about: 'How many of the big craters slide under the line of dawn each three seconds: 1 a slow crawl, 4 a brisk one. Rounded to a whole number so the loop has no jump.' },
    ridgeHeight: { default: 1, min: 0.4, max: 2, about: 'Height of the crater rims and walls: low rims barely catch the sun, tall ones blaze and throw shadows.' },
    shadowLength: { default: 1, min: 0.3, max: 3, about: 'How far each rim throws its shadow across the floor behind it.' },
    craters: { default: 0.7, min: 0.3, max: 0.95, about: 'Share of the plain that holds a crater: 0.3 a sparse plain, 0.95 packed with them.' },
    craterCells: { default: 6, min: 4, max: 9, about: 'How many big craters fit across the patch; more of them are smaller. Rounded to a whole number.' },
    radius: { default: 1.2, min: 0.6, max: 2.4, about: 'Radius of the patch of plain, in units.' },
    waver: { default: 0.1, min: 0, max: 0.35, about: 'How far the line of dawn bends round the ridges it crosses; 0 draws it dead straight.' },
    glints: { default: 12, min: 0, max: 36, about: 'Sparks of light thrown off the rims the line has just reached, per second; 0 for none.' },
    lineWidth: { default: 1, min: 0.4, max: 2.5, about: 'Thickness of the bright line of dawn itself, as a share of the usual width.' },
  },
  variants: {
    iceWorld: {
      about: 'A frozen crater field in cold blue light, with long shadows and a thin line.',
      colors: ['#9fd8ff', '#3a6fb0', '#e6f7ff', '#5fffe6'], params: { shadowLength: 2.2, ridgeHeight: 1.4, lineWidth: 0.6 },
    },
    scorched: {
      about: 'A baking red plain with low rims and a fat, glowing line crawling fast.',
      colors: ['#ff7a3a', '#8c1d12', '#ffe29a', '#ffb02e'], params: { ridgeHeight: 0.6, lineWidth: 1.8, sunriseSpeed: 3, glints: 28 },
    },
    packed: {
      about: 'A heavily cratered highland: small craters packed edge to edge, tall rims, no glints.',
      params: { craters: 0.95, craterCells: 9, ridgeHeight: 1.6 }, parts: { glints: { off: true } },
    },
    steady: {
      about: 'A slow, calm view: a straight line over a sparse plain and no glints.',
      speed: 0.6, params: { craters: 0.4, waver: 0, glints: 0, sunriseSpeed: 1 },
    },
    mini: {
      about: 'A small patch for a map marker, with a few large craters and no glow behind it.',
      params: { radius: 0.6, craterCells: 4, glints: 4 }, parts: { halo: { off: true } },
    },
  },
  build(fx) {
    const R = fx.p.radius;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    const n = fx.intensity;
    const cells = Math.round(fx.p.craterCells);
    const scroll = Math.round(fx.p.sunriseSpeed);
    const wave = fx.p.waver;
    const lineW = 0.07 * fx.p.lineWidth * (flat ? Math.sqrt(chunk) : 1);
    const params = {
      radius: PATCH, cells, density: fx.p.craters, relief: fx.p.ridgeHeight, shadow: fx.p.shadowLength,
      line: 0, wave, scroll, phase: fx.rand.next(), rise: 1,
    };
    // The line's place at height y and layer time u, the same as the plain's own, in units.
    const lineX = (y: number, u: number): number => {
      const yy = y / (R / PATCH);
      return (R / PATCH) * (0 + wave * (0.6 * Math.sin(yy * 5 + params.phase * TAU) + 0.4 * Math.sin(yy * 11 + u * TAU + params.phase * 3)));
    };
    const hot: Role = fx.look.backdrop === 'light' ? 'accent' : 'core';
    const standing = { size: (e: number): number => 1 - ease.in(e) };

    // A soft haze of light along the line, lifting from the dark side. Flat themes draw no soft light.
    if (soft) {
      fx.shape(glow, {
        name: 'halo', size: [0.6 + 0.12 * R, 1.05 * R], pos: (u) => [lineX(0, u) + 0.05 * R, 0], color: 'accent', color2: hot, glow: 1,
        alpha: 0.35, p: { power: 1.8 }, close: standing,
      });
    }

    // The cratered ground: lit on the day side of the line, black behind it on the night side.
    fx.shape(dawnPlain, {
      name: 'plain', size: R / PATCH, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.25,
      p: params, close: standing,
    });

    // The line of dawn: a thin bright band along the edge between day and night.
    const top = 0.92 * R;
    fx.ribbon({
      name: 'dawnLine', path: (s, u) => { const y = (s - 0.5) * 2 * top; return [lineX(y, u), y]; },
      head: 1, tail: 0, width: lineW, taper: (s) => 1 - (2 * s - 1) ** 6, color: ['accent', 'core', 'accent'],
      alpha: 1, glow: 1, segments: 24, close: { size: (e: number) => 1 - ease.in(e), alpha: (e: number) => 1 - ease.in(e) },
    });

    // Sparks off the rims the line has just reached, thrown a little up and sunward, and falling back.
    const along = Math.max(1, R / 1.2);
    fx.sprites({
      name: 'glints', sprite: 'mote', rate: fx.p.glints * along * n, life: [0.5, 1],
      from: { shape: 'line', from: [-0.05 * R, -0.8 * R], to: [-0.05 * R, 0.8 * R] }, dir: Math.PI * 0.62, spread: 1.2, speed: [0.4, 1.3], gravity: 1.4, drag: 0.8,
      size: [0.04, 0.065], sizeOver: keys([0, 0.3], [0.15, 1], [1, 0]), color: ['core', 'accent'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.light({ name: 'halo', pos: [0, 0], color: 'accent', intensity: 0.7, radius: 2.5 * R });
    fx.sound('rise', { volume: 0.3, pitch: 0.8 });
  },
});
