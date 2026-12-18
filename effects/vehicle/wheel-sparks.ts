import { defineEffect, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { skidPaving, skidWheel, skidFlash } from '../../shapes/wheel-sparks.ts';

interface Chip {
  x: number; y: number; vx: number; vy: number;
  size: number; age: number; life: number; hit: number;
  trail: { x: number; y: number }[];
}

function scrape(fx: Fx, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const stand = keys([0, 0.7], [0.09, 1], [0.65, 1], [0.83, 0.74], [0.96, 0], [1, 0]);
  const r = (u: number) => p.radius! * stand(u);
  const road = p.reach! * 0.49 + 0.33;
  const recede = keys([0, 1], [0.69, 1], [0.83, 0.75], [0.94, 0], [1, 0]);
  fx.shape(skidPaving, {
    name: 'cobbles', dur: fx.duration, size: [u => road * recede(u), u => p.depth! * stand(u)],
    pos: u => [(road - 0.61) * recede(u), -p.depth! * stand(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', p: { blocks: p.blocks! },
  });
  fx.shape(skidWheel, {
    name: 'wheel', dur: fx.duration, size: r, pos: u => [0, 0.94 * r(u)],
    color: 'secondary', color2: 'primary', color3: 'accent',
    p: { turn: u => (calm ? 0 : p.spin!) * u * (1.5 - 0.65 * u) },
  });

  // Each spark keeps its last few positions, including the actual bend at a ricochet.
  const launch = p.sprayTime!;
  const warm = fx.recoloured('sparks') ? 'primary' : 'gold';
  fx.sim<Chip[]>({
    name: 'sparks',
    init: () => [],
    step(chips, dt, t, rng, io) {
      const n = Math.round(p.count! * io.density * fx.intensity);
      const due = Math.ceil(n * Math.min(1, t / launch));
      while (!io.stopped && chips.length < due) {
        const loft = rng.range(0.38, 1);
        const flight = 0.48 * loft;
        const height = p.height! * loft * loft * (calm ? 0.42 : 1);
        chips.push({
          x: rng.range(0, 0.075), y: 0.026,
          vx: p.reach! * rng.range(0.88, 1.78) * (calm ? 0.66 : 1), vy: 4 * height / flight,
          size: p.width! * rng.range(0.62, 1.16) * k, age: 0, life: flight + rng.range(0.1, 0.22),
          hit: -1, trail: [],
        });
      }
      const gravity = 8 * p.height! / (0.48 * 0.48) * (calm ? 0.42 : 1) * io.gravity;
      const floor = io.floor?.y ?? 0;
      for (const c of chips) if (c.age < c.life) {
        c.trail.unshift({ x: c.x, y: c.y });
        if (c.trail.length > Math.round(p.tail!)) c.trail.pop();
        c.age += dt;
        c.vx += io.wind * dt;
        c.x += c.vx * dt;
        c.y += (c.vy - 0.5 * gravity * dt) * dt;
        c.vy -= gravity * dt;
        if (c.y <= floor && c.vy < 0) {
          c.y = floor;
          c.vy *= -(io.floor?.bounce ?? p.bounce!);
          c.vx *= 1 - (io.floor?.friction ?? 0.32);
          if (c.hit < 0) c.hit = c.age;
        }
      }
    },
    draw(chips, pen, t) {
      for (const c of chips) if (c.age < c.life) {
        const size = c.size * Math.min(1, (c.life - c.age) / 0.16);
        let x = c.x, y = c.y;
        for (let i = 0; i < c.trail.length; i++) {
          const pt = c.trail[i]!;
          const dx = x - pt.x, dy = y - pt.y;
          const w = size * (1 - i / (p.tail! + 1)) * (fx.look.theme.pixel ? 0.68 : 1.38);
          if (w > 0 && dx * dx + dy * dy > 0.00001) {
            pen.mark({ x: x - dx / 2, y: y - dy / 2, sprite: 'spark', size: w,
              rot: Math.atan2(dy, dx), aspect: 1 + Math.hypot(dx, dy) * 1.02 / w,
              color: i < p.tail! * 0.55 ? warm : i < p.tail! * 0.8 ? 'accent' : 'secondary', glow: 0.85 });
          }
          x = pt.x; y = pt.y;
        }
        const strike = c.hit >= 0 && c.age - c.hit < 0.067;
        pen.mark({ x: c.x, y: c.y, sprite: strike ? 'flare' : 'mote', size: size * (strike ? 3.1 : 1.2),
          color: strike ? 'accent' : c.hit >= 0 ? warm : 'core', glow: 1 });
      }
    },
  });
  fx.sprites({
    name: 'grit', sprite: 'spark', count: p.count! * fx.intensity * 0.84, emit: launch,
    dir: 0.42, spread: 0.32, speed: [2, 5], gravity: 12, life: [0.09, 0.21],
    size: [p.width!, p.width! * 1.6], aspect: [1.5, 3.6], sizeOver: fall(0.16),
    color: ['core', 'accent', 'primary'], glow: 0.86,
  });
  const flash = keys([0, 0.5], [0.14, 1], [0.52, 0.64], [1, 0]);
  fx.shape(skidFlash, {
    name: 'contact', dur: launch + 0.14, size: [u => p.flare! * k * flash(u) * 2.1, u => p.flare! * k * flash(u)],
    color: 'core', color2: 'primary', glow: 1,
  });
  fx.light({ name: 'contact', radius: p.flare! * 3, intensity: fall(0.2), dur: launch + 0.12, color: 'primary' });
  fx.sound('slash', { volume: 0.46, pitch: 1.35 });
  fx.sound('hit', { at: launch, volume: 0.22, pitch: 1.75 });
}

export default defineEffect({
  id: 'vehicle.wheel-sparks', title: 'Wheel sparks', category: 'vehicle',
  use: 'Place at the road contact of a skidding wheel to throw a fan of hot sparks along the ground toward +x.',
  find: {
    en: ['hot sparks arcing off wheels', 'rim scraping road', 'skidding wheel sparks', 'braking spray', 'wheel grinding sparks'],
    zh: ['车轮擦地火花', '车轮甩出弧形火星', '轮毂摩擦路面', '急刹车火花'],
  },
  events: ['hit.light'], timing: 'once', duration: 1.12, extent: 2.12, extentMax: 3.1,
  center: [1.14, 0.65], kind: 'spray', objects: ['wheel', 'cobbles'], elemental: true,
  params: {
    count: { default: 21, min: 9, max: 34, about: 'Number of hot chips thrown by the scrape.' },
    reach: { default: 2.66, min: 1.75, max: 3.4, about: 'Forward throw of the spray and length of the road.' },
    height: { default: 1.06, min: 0.52, max: 1.68, about: 'Height of the tallest arc at normal gravity.' },
    width: { default: 0.046, min: 0.032, max: 0.072, about: 'Thickness of the incandescent filings.' },
    tail: { default: 6, min: 3, max: 9, about: 'Length of the glowing trace in simulation steps.' },
    bounce: { default: 0.38, min: 0.16, max: 0.65, about: 'Fraction of speed retained on each upward skip.' },
    sprayTime: { default: 0.29, min: 0.16, max: 0.36, about: 'Seconds of friction before the wheel lifts.' },
    radius: { default: 0.69, min: 0.44, max: 0.9, about: 'Radius of the wheel resting on the contact point.' },
    spin: { default: 4.6, min: 1, max: 7, about: 'Turn of the spokes as the wheel slows down.' },
    depth: { default: 0.15, min: 0.09, max: 0.31, about: 'Depth of the visible strip of paving.' },
    blocks: { default: 7, min: 4, max: 11, about: 'Number of stones across each course.' },
    flare: { default: 0.31, min: 0.17, max: 0.48, about: 'Size of the first flash against the rim.' },
  },
  variants: {
    cobbles: {
      about: 'Drop high amber arcs onto broad courses of slate cobbles and let them skip between stones.',
      params: { depth: 0.3, blocks: 6, height: 1.55, bounce: 0.59, tail: 8, radius: 0.47 },
      colors: ['#ff9425', '#e83e12', '#ffdf65', '#fffbd4'],
      parts: { cobbles: { colors: ['#8a8194', '#423d56', '#ffd199'] }, wheel: { off: true } },
    },
    axleDrag: {
      about: 'Use a low dense sheet of red filings when a bare axle drags on asphalt.',
      colors: ['#ff5024', '#b8200c', '#ffbe33'], params: { height: 0.56, count: 32, width: 0.062, tail: 4, spin: 1.2 },
      parts: { cobbles: { off: true } },
    },
    titanium: {
      about: 'Send a few long blue-white streaks off a fast racing wheel.',
      colors: ['#83eaff', '#3c59cc', '#eceaff'], params: { count: 11, spin: 6.9, tail: 9, reach: 3.3, radius: 0.81 },
      speed: 1.23,
    },
  },
  build(fx) { scrape(fx, false); },
  reduced(fx) { scrape(fx, true); },
});
