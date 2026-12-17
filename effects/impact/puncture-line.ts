import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { puncture } from '../../shapes/puncture-line.ts';

type Params = 'count' | 'length' | 'radius' | 'bore' | 'sweep' | 'scatter' | 'chips' | 'kick' | 'descent';

function strike(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const count = Math.round(p.count);
  const gap = p.length / (count - 1);
  const k = Math.sqrt(fx.intensity);
  const flight = 0.15 * p.descent;
  const hits = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const start = p.sweep * t;
    const at = start + flight;
    const x = (t - 0.5) * p.length;
    const y = (fx.rand.next() * 2 - 1) * p.scatter;
    const pos = [x, y] as const;
    const radius = Math.min(gap * 0.73, p.radius * (0.92 + 0.16 * fx.rand.next()) * k);
    const phase = fx.rand.angle();
    hits.push({ at, pos, radius, phase });
    const end = 1.08 + t * 0.29;
    const shrink = (end - at - 0.26) / (end - at);
    fx.shape(puncture, {
      name: 'holes', at, pos, dur: end - at,
      size: keys([0, radius * 0.52], [0.08, radius * 1.09], [0.15, radius], [shrink, radius], [1, 0]),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { phase, bore: p.bore },
    });
    if (flight > 0 && !calm) {
      const path = (s: number) => [x + (1 - s) * 0.58 * p.descent, y + (1 - s) * 1.7 * p.descent] as const;
      fx.ribbon({
        name: 'flares', at: start, dur: flight, path,
        head: ramp(0, 1), tail: keys([0, 0], [0.75, 0], [1, 1]),
        width: radius * 0.73, taper: s => Math.sqrt(s), color: ['secondary', 'accent', 'core'], glow: 0.8,
      });
      fx.shape(burst, {
        name: 'flares', at: start, dur: flight, pos: path, size: ramp(radius * 0.6, radius * 1.3),
        color: 'accent', color2: 'core', glow: 0.65, p: { spikes: 5, inner: 0.38, sharp: 2.45, jitter: 0 },
      });
    }
    fx.shape(burst, {
      name: 'flares', at, pos, dur: 0.145, rot: phase,
      size: ramp(radius * (calm ? 0.84 : 1.72), 0, ease.out),
      color: 'accent', color2: 'core', glow: 0.68,
      p: { spikes: 6, inner: 0.36, sharp: 2, jitter: 0.38 },
    });
  }
  // Draw the loose fragments in front of all the marks as one particle batch.
  const speed = p.kick * (calm ? 0.38 : 1);
  for (const { at, pos, radius, phase } of hits) {
    fx.sprites({
      name: 'chips', sprite: 'shard', at, count: p.chips * fx.intensity,
      from: { shape: 'disc', at: pos, r: radius * 0.3 },
      life: [0.19, 0.35], dir: TAU / 4, spread: 2.7, speed: [0.45 * speed, speed], gravity: 12, drag: 3,
      size: [0.075, 0.116], aspect: [1.05, 1.6], spin: [-9, 9], sizeOver: fall(0.53),
      color: ['accent', 'primary', 'secondary'], glow: 0.16,
    });
    fx.sound('hit', { at, pitch: 1.18 + 0.12 * Math.sin(phase), volume: 0.44 });
  }
}

export default defineEffect({
  id: 'impact.puncture-line',
  title: 'Line of small impact holes',
  category: 'impact',
  kind: 'debris',
  objects: [],
  use: 'Center on a wall or panel where a burst of shots punches a row of holes from left to right.',
  find: {
    en: ['line of small impact holes', 'row of bullet holes', 'strafing hits', 'perforations', 'machine gun impacts'],
    zh: ['一排弹孔', '连续弹着点', '扫射痕迹', '一串小孔'],
  },
  events: ['bullet.impact'],
  timing: 'once',
  duration: 1.45,
  extent: 2.35,
  extentMax: 3.35,
  elemental: true,
  params: {
    count: { default: 6, min: 3, max: 8, about: 'How many holes are punched across the line.' },
    length: { default: 3.2, min: 2.4, max: 4.2, about: 'Distance between the first and last strikes.' },
    radius: { default: 0.39, min: 0.26, max: 0.56, about: 'Reach of the splits, limited by the space between hits.' },
    bore: { default: 0.34, min: 0.21, max: 0.42, about: 'Radius of the opening relative to the split tips.' },
    sweep: { default: 0.46, min: 0.18, max: 0.68, about: 'Seconds from the first impact to the last.' },
    scatter: { default: 0.09, min: 0, max: 0.38, about: 'Vertical deviation from the line, with 0 for a straight row.' },
    chips: { default: 6, min: 2, max: 13, about: 'Fragments thrown off by each hit.' },
    kick: { default: 5.3, min: 2.2, max: 6.5, about: 'Launch speed of the fastest fragments.' },
    descent: { default: 0, min: 0, max: 1.2, about: 'Length of the incoming star trails, with 0 for none.' },
  },
  variants: {
    fallingStars: {
      about: 'Golden stars streak down one after another and punch a line of violet craters.',
      colors: ['#ed8226', '#6436b1', '#ffdf58'],
      params: { descent: 1.15, sweep: 0.66, count: 5, radius: 0.49, chips: 9 },
    },
    rivets: {
      about: 'A fast straight seam of tiny silver holes for a mechanical punch.',
      colors: ['#bfe7fe', '#486184', '#ffffff'],
      params: { count: 8, scatter: 0, sweep: 0.23, chips: 2, kick: 2.4, radius: 0.3 },
    },
    masonry: {
      about: 'Three deep gouges throw coarse sandstone chips in wide arcs.',
      colors: ['#e6aa78', '#854e37', '#fff2bc'],
      params: { count: 3, kick: 6, chips: 13, radius: 0.56, scatter: 0.28, bore: 0.41 },
      pitch: 0.75,
    },
  },
  build(fx) { strike(fx, false); },
  reduced(fx) { strike(fx, true); },
});
