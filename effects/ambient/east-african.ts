import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { reliefRake } from '../../shapes/ambient-relief.ts';

type Param = 'size' | 'columns' | 'rows' | 'sunAngle' | 'depth' | 'groove' | 'beamWidth' | 'rest' | 'dust' | 'glint';

/** Seconds the sun takes to slide in and the shadows to lengthen; the standing light starts then. */
const RISE = 1.4;

/**
 * Raking sun on a carved door. `calm` is the reduced-motion version: the same light, already risen, with no slide,
 * no breathing and no drifting dust.
 */
function rake(fx: Fx<Param>, calm: boolean): void {
  const { size, depth, groove, beamWidth, rest, glint } = fx.p;
  const cols = Math.round(fx.p.columns);
  const rows = Math.round(fx.p.rows);
  const ang = -(fx.p.sunAngle * Math.PI) / 180;
  const flat = fx.look.solid > 0;
  const k = Math.sqrt(fx.intensity);
  const base = { cols, rows, gap: groove, ang };
  const breathe = (u: number): number => (calm ? 1 : 0.92 + 0.08 * Math.sin(TAU * u));
  const rise = calm ? 0.05 : RISE;

  // ---- the shadows: each raised panel throws a thin sliver into the groove on the side away from the sun, and the
  // sliver lengthens as the sun climbs; once up, it breathes slowly.
  fx.shape(reliefRake, {
    name: 'shadow', loop: false, dur: rise, size, color: 'secondary', color2: 'secondary', alpha: 1,
    p: { ...base, mode: 0, len: (u) => depth * ease.smooth(u) * 0.92 },
  });
  fx.shape(reliefRake, {
    name: 'shadow', at: rise, size, color: 'secondary', color2: 'secondary', alpha: 1,
    close: { alpha: fall(0) },
    p: { ...base, mode: 0, len: (u) => depth * 0.92 * breathe(u) },
  });
  // ---- the lit edge each panel turns to the sun.
  fx.shape(reliefRake, {
    name: 'edge', loop: false, dur: rise, size, color: 'core', color2: 'core', alpha: 1,
    p: { ...base, mode: 1, edge: (u) => glint * ease.smooth(u) },
  });
  fx.shape(reliefRake, {
    name: 'edge', at: rise, size, color: 'core', color2: 'core', alpha: 1,
    close: { alpha: fall(0) },
    p: { ...base, mode: 1, edge: glint },
  });
  // ---- the sun itself: a band of light slides across the door to where it rests, and drifts a little there.
  fx.shape(reliefRake, {
    name: 'light', loop: false, dur: rise, size, color: 'accent', color2: 'accent', alpha: ramp(0.2, 1, ease.out),
    p: { ...base, mode: 2, wide: beamWidth, sweep: ramp(-2.4, rest, ease.outCubic) },
  });
  fx.shape(reliefRake, {
    name: 'light', at: rise, size, color: 'accent', color2: 'accent', alpha: 1,
    close: { alpha: fall(0) },
    p: { ...base, mode: 2, wide: beamWidth, sweep: (u) => rest + (calm ? 0 : 0.12 * Math.sin(TAU * u)) },
  });
  // The sun clears the lintel when the effect is stopped: the band slides on out of the door.
  fx.shape(reliefRake, {
    name: 'light', when: 'stop', dur: 0.4, size, color: 'accent', color2: 'accent', alpha: 1,
    p: { ...base, mode: 2, wide: beamWidth, sweep: ramp(rest, 2.4, ease.in) },
  });

  // ---- dust turning in the beam.
  if (fx.p.dust >= 1) {
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * k, life: [1, 1.5], from: { shape: 'box', w: size * 1.2, h: size * 1.2 },
      dir: Math.PI / 2, spread: 3, speed: [0.05, 0.25], gravity: -0.12, drag: 1, size: [0.08, 0.16], sizeOver: ramp(0.6, 1),
      alphaOver: keys([0, 0], [0.3, 0.8], [1, 0]), color: ['core', 'accent', 'primary'], glow: 0.6,
      close: { size: keys([0, 1], [0.35, 0]) },
    });
  }
  fx.light({ name: 'light', color: 'accent', radius: 2.2 * size, intensity: keys([0, 0], [0.5, 0.8], [1, 0.6]), dur: 3 });
  fx.sound('sweep', { volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.east-african',
  title: 'Raking sun on carved wood',
  category: 'ambient',
  kind: 'shadow',
  objects: [],
  use: 'Morning sun slides across a carved door, a panelled wall or a relief: every raised panel throws a thin shadow that lengthens. Place it on the carving; the game draws the wood.',
  find: {
    en: ['raking light', 'carved door', 'relief', 'sunrise on wood', 'panel shadows', 'swahili door', 'zanzibar door', 'sunbeam', 'morning light'],
    zh: ['斜射光', '雕花门', '浮雕', '晨光', '木门阴影', '光束'],
  },
  events: ['objective', 'ambient.dust'],
  timing: 'sustained',
  duration: 3,
  release: 0.6,
  extent: 2.4,
  extentMax: 4.5,
  elemental: true,
  params: {
    size: { default: 2.4, min: 1.2, max: 4.5, about: 'Half the width and height of the carved field, in units.' },
    columns: { default: 3, min: 1, max: 6, about: 'Raised panels across the field.' },
    rows: { default: 3, min: 1, max: 6, about: 'Raised panels down the field.' },
    sunAngle: { default: 40, min: 10, max: 80, about: 'How steeply the sun comes down, in degrees: 10 casts shadows sideways, 80 straight down the grooves.' },
    depth: { default: 0.8, min: 0.2, max: 1, about: 'How deep the carving is: how long the shadows grow, up to filling the groove.' },
    groove: { default: 0.25, min: 0.12, max: 0.45, about: 'Width of the grooves between panels, as a share of a panel.' },
    beamWidth: { default: 0.45, min: 0.2, max: 0.9, about: 'Width of the band of sun that crosses the field.' },
    rest: { default: 0.1, min: -0.7, max: 0.7, about: 'Where the band of sun comes to rest, from one side of the field to the other.' },
    dust: { default: 12, min: 0, max: 24, about: 'Motes of dust turning in the light each second; 0 for none.' },
    glint: { default: 0.7, min: 0.2, max: 1, about: 'How bright and wide the lit edge of each panel is.' },
  },
  variants: {
    noon: { about: 'High sun: short shadows straight down the grooves and a wide, pale band.', params: { sunAngle: 75, depth: 0.4, beamWidth: 0.8 } },
    dawn: { about: 'Low gold sun: long sideways shadows and a narrow band of warm light.', colors: ['#ffb347', '#a3481c', '#ffe3a6'], params: { sunAngle: 12, depth: 1, beamWidth: 0.25, dust: 16 } },
    deep: { about: 'Heavily carved door: wide grooves, many small panels and deep shadows.', params: { columns: 5, rows: 5, groove: 0.4, depth: 1, glint: 1 } },
    moonlit: { about: 'Cold night light on the same carving, with no dust.', colors: ['#9ec5ff', '#2c3f8c', '#e8f2ff'], params: { glint: 0.4, beamWidth: 0.6 }, parts: { dust: { off: true } } },
    sandGrooves: {
      about: 'A narrow sweep of pale gold reveals parallel furrows in raked sand.',
      colors: ['#deb278', '#9c702e', '#ffda84', '#fff0cd'],
      parts: { edge: { off: true } },
      speed: 0.75,
      params: { columns: 1, rows: 6, sunAngle: 61, depth: 0.88, groove: 0.14, beamWidth: 0.4, rest: 0.29, dust: 3 },
    },
    firelight: {
      about: 'Orange firelight sways across wooden planks as flecks of ember drift through the glow.',
      colors: ['#ff650e', '#54180b', '#ff750d', '#ffb639'],
      intensity: 1.2,
      speed: 1.65,
      params: { columns: 4, rows: 1, sunAngle: 34, depth: 0.9, groove: 0.12, glint: 0.47, beamWidth: 0.55, rest: 0.14, dust: 9 },
    },
    strawLattice: {
      about: 'A diagonal diamond lattice of wooden spars casts crisp shadows across warm sunlit straw.',
      colors: ['#dfa942', '#7a4517', '#eec14a', '#f7dd8c'],
      params: { size: 1.65, columns: 4, rows: 4, sunAngle: 45, depth: 1, groove: 0.22, glint: 0.9, beamWidth: 0.55, rest: 0.05, dust: 8 },
      parts: {
        shadow: { rotation: 0.7854 },
        edge: { rotation: 0.7854 },
        light: { rotation: 0.7854 },
      },
    },
    dampTimber: {
      about: 'Cool morning light creeps across wet timber planks as deep damp shadows darken the grain.',
      colors: ['#7a4f2d', '#4d2e18', '#d4c3a8', '#ebe5d8'],
      speed: 0.7,
      params: { columns: 1, rows: 5, sunAngle: 28, depth: 1, groove: 0.14, glint: 0.45, beamWidth: 0.6, rest: 0.12, dust: 5 },
    },
    poreShadows: {
      about: 'A slanted beam of light slides across tiny surface pores, stretching their shadows long.',
      colors: ['#c99e76', '#3d2616', '#f2d2a2', '#fff3dc'],
      params: { columns: 6, rows: 6, sunAngle: 22, depth: 1, groove: 0.45, beamWidth: 0.32, rest: 0.15, glint: 0.3, dust: 4 },
    },
  },
  source: 'east-african/raking-sun-on-teak',
  build(fx) {
    rake(fx, false);
  },
  reduced(fx) {
    rake(fx, true);
  },
});
