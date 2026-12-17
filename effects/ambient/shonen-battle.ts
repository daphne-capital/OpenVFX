import { defineEffect, ease, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';

import { glow } from '../../shapes/basic.ts';
/** One lap of the loop. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 2;
// Seconds the ending takes after stop().
const RELEASE = 0.8;
// Seconds the sparks gather, before the belt locks into place.
const LOCK = 0.9;
/** How flat the rings look, as a share of their radius: the view is slightly from above. */
const TILT = 0.28;
/** The most ember streaks drawn together (tracks x sparks a track), so the ribbons stay within the vertex budget. */
const STREAKS = 24;

export default defineEffect({
  id: 'ambient.shonen-battle',
  title: 'Ember belt gathering',
  category: 'ambient',
  kind: 'orbit',
  objects: [],
  use: 'A fighter is gathering power: loose embers spiral in from the ground, circle the waist and lock into a glowing belt. Play it at their feet and stop it when the power is released.',
  find: {
    en: ['power up', 'charging', 'gather energy', 'ember ring', 'energy belt', 'aura', 'ki charge', 'anime power', 'battle aura', 'embers gathering', 'orbiting sparks'],
    zh: ['聚气', '蓄力', '能量环', '火星', '气场', '战斗光环', '腰带', '燃烧'],
  },
  events: ['charge.gather', 'buff.attack'],
  source: 'shonen-battle/ember-ring-gathering',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 3,
  // The gathering radius and the waist height at their largest, and the ending ring and its sparks, stay inside this.
  extentMax: 5,
  center: [0, 0.7],
  params: {
    radius: { default: 2, min: 1, max: 4, about: 'How far from the fighter the sparks start, on the ground, in units.' },
    rings: { default: 3, min: 1, max: 4, about: 'Tracks of sparks that spiral in, each starting a little nearer than the last. Rounded to a whole number.' },
    sparks: { default: 4, min: 2, max: 6, about: 'Sparks on each track. Rounded to a whole number.' },
    turns: { default: 1.5, min: 0.5, max: 3, about: 'Laps each spark makes round the fighter before it joins the belt: more is a tighter spiral.' },
    waist: { default: 0.9, min: 0.4, max: 2, about: 'Height of the belt above the feet, in units.' },
    belt: { default: 0.5, min: 0.25, max: 1, about: 'Radius of the belt round the torso, in units.' },
    heat: { default: 1, min: 0.3, max: 2.5, about: 'How hot the belt glows: its throb, its thickness, and the light it casts.' },
    tail: { default: 0.3, min: 0.1, max: 0.55, about: 'Length of each spark\'s glowing tail, as a share of its path.' },
    flares: { default: 3, min: 1, max: 5, about: 'Bright arcs running round the locked belt. Rounded to a whole number.' },
    spin: { default: 2, min: -3, max: 3, about: 'Laps the bright arcs make round the belt in each loop; negative runs the other way, 0 holds them still. Rounded to a whole number so the loop has no jump.' },
    dust: { default: 14, min: 0, max: 40, about: 'Specks of dust and ember lifting off the ground and drifting in; 0 for none.' },
  },
  variants: {
    inferno: {
      about: 'A raging red-orange blaze: four tracks of long-tailed embers and a belt that throbs white hot.',
      colors: ['#ff5a1a', '#c4190f', '#ffb347', '#fff1c4'],
      params: { rings: 4, heat: 2, tail: 0.45, dust: 30, turns: 2 },
    },
    azure: {
      about: 'A cool blue-white spirit gathering: two tracks, quick bright arcs and no dust.',
      colors: ['#58b8ff', '#2858ff', '#bfe8ff', '#ffffff'],
      params: { rings: 2, spin: 3, flares: 4, dust: 0, heat: 1.4 },
    },
    crown: {
      about: 'A small tight ring held high, up at the head, with the embers lifting a long way to reach it.',
      params: { waist: 1.9, belt: 0.32, rings: 2, sparks: 3, turns: 2.5, radius: 1.6 },
    },
    smoulder: {
      about: 'A slow low smoulder: few dim embers, a faint belt and a drift of dust.',
      colors: ['#ff9a3c', '#8a3b12', '#ffd9a0'],
      params: { rings: 1, sparks: 3, heat: 0.4, tail: 0.18, spin: 1, flares: 1, dust: 36 },
    },
    dyeSwirl: {
      about: 'Slow swirling ribbons of coloured dye pulling inward from wide rings into a soft central pool.',
      colors: ['#2b6cb0', '#168aad', '#a83279', '#6b46c1'],
      blend: 'normal',
      glow: 0,
      speed: 0.65,
      params: { radius: 2.6, rings: 4, sparks: 4, turns: 1.85, waist: 0.4, belt: 0.38, heat: 0.85, tail: 0.55, dust: 0 },
      parts: {
        embers: { size: 1.85, stretch: [1, 1.65] },
        glow: { size: 1.25, stretch: [1.8, 0.75], offset: [0, -0.15] },
        belt: { off: true },
        flares: { off: true },
        burst: { off: true },
      },
    },
  },
  build(fx) {
    const radius = fx.p.radius;
    const tracks = Math.round(fx.p.rings);
    const per = Math.max(1, Math.round(fx.p.sparks));
    const turns = fx.p.turns;
    const waist = fx.p.waist;
    const rb = fx.p.belt;
    const heat = fx.p.heat;
    const tl = fx.p.tail;
    const flares = Math.round(fx.p.flares);
    const spin = Math.round(fx.p.spin);
    const soft = fx.look.edge > 0.2;
    const pixel = fx.look.theme.pixel > 0;
    // Pixel art breaks a line under about two art pixels into dashes.
    const thin = (w: number): number => Math.max(w, pixel ? 0.14 : 0);
    const total = tracks * per;

    // One spark's path, in effect units, from the ground out at the gathering radius to the belt: it circles the fighter
    // as the circle shrinks onto the belt and the spark climbs to the waist. The view is a little from above, so every
    // circle is an ellipse (TILT). s is the place along the path, 0 to 1.
    const route = (track: number, i: number) => {
      const start = radius * (0.55 + (0.45 * (track + 1)) / tracks);
      const a0 = (TAU * i) / per + track * 1.1;
      const h1 = waist + (track - (tracks - 1) / 2) * 0.06;
      return (s: number): Vec2 => {
        const rho = rb + (start - rb) * (1 - s) ** 1.6;
        const th = a0 + TAU * turns * s;
        const h = 0.03 + (h1 - 0.03) * ease.in(s);
        return [rho * Math.cos(th), h + TILT * rho * Math.sin(th)];
      };
    };
    /** The belt's ellipse at radius r and angle fraction f of a lap, round the torso at the waist. */
    const belt = (r: number, f: number): Vec2 => [r * Math.cos(TAU * f), waist + TILT * r * Math.sin(TAU * f)];

    // A soft glow of heat round the belt, in soft themes only (flat themes have no soft light).
    if (soft) {
      fx.shape(glow, {
        name: 'glow', at: LOCK, pos: [0, waist], size: [rb * 2 + 0.7, 0.9 + 0.5 * heat], color: 'primary', color2: 'accent', glow: 1,
        alpha: (u) => (0.2 + 0.14 * heat) * (0.75 + 0.25 * pulse(1)(u)), p: { power: 1.7 },
        close: { alpha: keys([0, 1], [0.6, 0.2], [1, 0]) },
      });
    }
    fx.light({ name: 'glow', at: LOCK * 0.5, pos: [0, waist], color: 'primary', intensity: (u) => (0.35 + 0.3 * heat) * (0.8 + 0.2 * pulse(1)(u)), radius: 2 + rb * 2 });

    // The sparks gathering: each is a short streak with a hot head, running along its own spiral from the ground to the
    // belt and starting again, the sparks of a track spaced evenly round the loop. They are ribbons, so they stay on
    // their paths whatever the game's wind does. Fewer segments as sparks are added keeps the ribbons in budget.
    const segs = Math.max(10, Math.min(22, Math.floor(4200 / (12 * Math.min(total, STREAKS)))));
    const w = thin(0.17);
    for (let track = 0; track < tracks; track += 1) {
      for (let i = 0; i < per; i += 1) {
        const path = route(track, i);
        const phase = (track * per + i) / total;
        const g = (u: number): number => ((u + phase) % 1) * (1 + tl);
        fx.ribbon({
          name: 'embers', path: (s) => path(s), head: (u) => Math.min(1, g(u)), tail: (u) => Math.max(0, g(u) - tl),
          width: w, taper: (q) => 0.15 + 0.85 * q ** 0.7, color: ['secondary', 'accent', 'primary', 'core'], glow: 1, segments: segs,
          close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.6, 0]) },
        });
      }
    }

    // The belt locks: a ring closes onto the torso, then stands, throbbing with heat.
    const stand = (u: number): number => thin(0.16) * (1 + 0.35 * heat * (0.5 + 0.5 * pulse(1)(u)));
    fx.ribbon({
      name: 'belt', loop: false, at: LOCK - 0.3, dur: 0.3, path: (s, u) => belt(rb * (1 + 1.2 * (1 - ease.out(u))), s), width: (u) => stand(0) * ease.out(u) * 1.2,
      taper: () => 1, color: ['primary', 'core', 'accent'], glow: 1, segments: 48,
    });
    fx.ribbon({
      name: 'belt', at: LOCK, path: (s) => belt(rb, s), width: stand, taper: () => 1, color: ['accent', 'primary', 'core'], glow: 1, segments: 48,
      close: { size: keys([0, 1], [0.6, 0]), alpha: keys([0, 1], [0.7, 0]) },
    });
    // Bright arcs running round the standing belt: each rides the ring a whole number of laps in every loop.
    for (let j = 0; j < flares; j += 1) {
      const len = 0.16;
      fx.ribbon({
        name: 'flares', at: LOCK, path: (s, u) => belt(rb * 1.04, spin * u + j / flares - len * (1 - s)), width: stand(0) * 1.4, color: 'core', glow: 1, segments: 12,
        close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.6, 0]) },
      });
    }

    // Dust and loose sparks lift off the ground round the fighter and drift in, lying on the floor as the view shows it.
    fx.sprites({
      name: 'dust', space: 'ground', sprite: 'spark', rate: fx.p.dust * fx.intensity, life: [0.6, 1],
      from: { shape: 'ring', r: radius * 1.1 }, speed: [0.1, 0.4], pull: { to: [0, 0], over: ramp(0, 0.85, ease.in) }, size: [0.05, 0.1], aspect: [1, 2],
      sizeOver: keys([0, 0.3], [0.2, 1], [1, 0.1]), color: ['secondary', 'primary', 'core'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
    });

    // The ending: the belt springs open as one ring and a last burst of sparks lifts off it.
    fx.ribbon({
      name: 'burst', when: 'stop', dur: 0.5, path: (s, u) => belt(rb * (1 + 2.2 * ease.outCubic(u)), s), width: (u) => thin(0.14) * (1 - ease.in(u)), taper: () => 1,
      color: ['primary', 'core', 'accent'], glow: 1, segments: 48,
    });
    fx.sprites({
      name: 'burst', when: 'stop', sprite: 'spark', count: 14 * fx.intensity, emit: 0.1, life: [0.25, 0.45],
      from: { shape: 'ring', r: rb, at: [0, waist] }, dir: Math.PI / 2, spread: 1.4, speed: [1.5, 3.5], drag: 2, size: [0.05, 0.09], aspect: [2, 4], sizeOver: keys([0, 1], [1, 0]),
      color: ['core', 'primary', 'secondary'], glow: 1,
    });

    fx.sound('charge', { loop: true, volume: 0.4 });
    fx.sound('whoosh', { when: 'stop', volume: 0.6 });
  },
});
