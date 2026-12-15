import { defineEffect, keys } from '../../core/index.ts';
import type { Pen, Rng, SimIo } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { globe } from '../../shapes/earth-globe.ts';

/** One full sweep of the daylight band. 6 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 6;
const RELEASE = 0.8;
/** The globe's disc as a share of its quad, so the haze ring and its glow fit around it. */
const FILL = 0.8;

interface City { s: number; x: number; y: number; delay: number; lamps: { x: number; y: number; big: boolean; ph: number }[] }

export default defineEffect({
  id: 'earth.earth-orbit',
  title: 'Terminator ribbon',
  category: 'earth',
  source: 'earth-orbit/terminator-ribbon',
  use: 'A planet or world map seen from orbit, as a backdrop, a loading screen or a cutscene. Play it where the planet sits and stop it to shut the planet away; a band of daylight sweeps across it and city lights ignite behind the dusk edge.',
  find: {
    en: ['earth from orbit', 'terminator', 'city lights', 'planet night side', 'dusk line', 'day night cycle', 'planet', 'orbit view', 'dawn and dusk'],
    zh: ['轨道地球', '晨昏线', '城市灯光', '昼夜交替', '行星', '夜景灯火'],
  },
  events: ['objective', 'ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 2.4,
  // The globe at radius 2.4 sits in a quad of 3, with its haze ring and glow inside the corners of that quad.
  extentMax: 3.5,
  elemental: true,
  params: {
    globe: { default: 1.6, min: 0.9, max: 2.4, about: 'Radius of the planet in units.' },
    cityDensity: { default: 18, min: 4, max: 40, about: 'How many cities light up as the dusk passes: few is a sparse frontier, many a crowded coast.' },
    cityLamps: { default: 6, min: 2, max: 10, about: 'How many lamps make up each city: 2 is a hamlet, 10 a sprawl.' },
    lampSize: { default: 1, min: 0.6, max: 1.8, about: 'How big each lamp shines.' },
    sunAngle: { default: 0.35, min: -1.2, max: 1.2, about: 'Tilt of the dusk line in radians: 0 is straight up and down, the sign leans it left or right.' },
    daylight: { default: 0.55, min: 0.25, max: 0.9, about: 'How much of the planet is lit at once, as a share of its width: low is a thin band of day, high leaves only a sliver of night.' },
    haze: { default: 1, min: 0.3, max: 2.5, about: 'How thick the atmosphere glows at the planet\'s edge.' },
    duskSoft: { default: 0.12, min: 0.04, max: 0.3, about: 'How soft the dusk edge is: low is a crisp line, high a wide blush of twilight.' },
  },
  variants: {
    metropolis: {
      about: 'A crowded world: forty big cities, each a sprawl of bright lamps.',
      params: { cityDensity: 40, cityLamps: 10, lampSize: 1.3 },
    },
    frontier: {
      about: 'A sparse young colony: a few small cities, a thin edge of haze and a wide band of day.',
      params: { cityDensity: 6, cityLamps: 3, lampSize: 0.8, haze: 0.5, daylight: 0.8 },
    },
    dawnWorld: {
      about: 'A rosy world on the turn of dawn: a thick pink haze, a soft wide twilight and a tilted line.',
      colors: ['#ff8fa8', '#ffb86b', '#ffe9c7'], params: { haze: 2, duskSoft: 0.28, sunAngle: -0.7, daylight: 0.45 },
    },
    moonbase: {
      about: 'A cold grey moon with no atmosphere: a crisp dusk line and just a handful of pale lamps.',
      colors: ['#c9d3e0', '#6e7b8c', '#eaf4ff'], params: { haze: 0.3, duskSoft: 0.05, cityDensity: 5, cityLamps: 2 }, parts: { haze: { opacity: 0.4 } },
    },
  },
  build(fx) {
    const R = fx.p.globe;
    const Q = R / FILL;
    const lw = fx.p.daylight * 2 * R;
    const sin = Math.sin(fx.p.sunAngle);
    const cos = Math.cos(fx.p.sunAngle);
    // The dusk line starts with its whole band left of the planet and ends past its right edge, with a little extra so
    // the last lamps have lit before the loop joins.
    const from = -R - lw;
    const to = R + 0.6;
    const term = (u: number): number => from + (to - from) * u;
    const soft = fx.look.edge > 0.2;
    const lamps = fx.p.cityLamps;
    const clusters = Math.round(fx.p.cityDensity);
    const ending = { size: keys([0, 1], [0.8, 0]) };

    // The planet: a solid disc with the band of day sliding across it.
    fx.shape(globe, {
      name: 'globe', size: Q, color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.3, close: ending,
      p: {
        radius: FILL, term: (u) => term(u) / Q, band: lw / Q, angle: fx.p.sunAngle, soft: fx.p.duskSoft, ocean: 0.5,
      },
    });

    // The atmosphere: a thin glowing ring at the planet's edge, and a soft halo around it where the theme has light.
    fx.shape(ring, {
      name: 'haze', size: Q * 1.04, color: 'secondary', color2: 'primary', alpha: 0.9, glow: 0.9, close: ending,
      p: { radius: FILL * 0.98, width: 0.04 * fx.p.haze, bloom: 1.2 * fx.p.haze },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'haze', size: Q, color: 'secondary', color2: 'primary', alpha: Math.min(0.9, 0.35 * fx.p.haze), glow: 1,
        p: { radius: 1, power: 1.8 + 0.4 / fx.p.haze }, close: { alpha: keys([0, 1], [0.4, 0]) },
      });
    }

    // The dusk line: a thin bright ribbon laid along the trailing edge of the day, as long as the chord it cuts.
    const chord = (x: number): number => Math.sqrt(Math.max(0, R * R - x * x));
    const edge = (shift: number) => (s: number, u: number): [number, number] => {
      const q = Math.max(-R, Math.min(R, term(u) + shift));
      const h = chord(q) * (2 * s - 1);
      return [q * cos - h * sin, q * sin + h * cos];
    };
    const reach = (shift: number) => (u: number): number => Math.min(0.1, 0.5 * chord(Math.max(-R, Math.min(R, term(u) + shift))));
    fx.ribbon({
      name: 'dusk', path: edge(0), width: (u) => reach(0)(u) * (soft ? 0.9 : 0.7), taper: (s) => Math.sin(Math.PI * s) ** 0.5,
      color: ['accent', 'core', 'accent'], alpha: 0.85, glow: 0.8, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
    });
    fx.ribbon({
      name: 'dusk', path: edge(lw), width: (u) => reach(lw)(u) * 0.5, taper: (s) => Math.sin(Math.PI * s) ** 0.5,
      color: ['secondary', 'accent'], alpha: 0.6, glow: 0.6, close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
    });

    // The cities: clusters of lamps that light behind the dusk line, the coastal ones first, and go out when dawn
    // reaches them. Placed once from the play's own seed.
    const lampSize = fx.p.lampSize;
    fx.sim<City[]>({
      name: 'cities',
      init(rng: Rng): City[] {
        const out: City[] = [];
        for (let i = 0; i < clusters; i++) {
          const r = R * 0.86 * Math.sqrt(rng.next());
          const a = rng.angle();
          const x = r * Math.cos(a);
          const y = r * Math.sin(a);
          const ls = [];
          const spread = 0.05 * R + 0.1 * R * rng.next();
          const n = Math.max(1, Math.round(lamps * (0.6 + 0.8 * rng.next())));
          for (let k = 0; k < n; k++) {
            const aa = rng.angle();
            const rr = spread * Math.sqrt(rng.next());
            let lx = x + rr * Math.cos(aa);
            let ly = y + rr * Math.sin(aa);
            const m = Math.hypot(lx, ly);
            if (m > R * 0.93) { lx *= (R * 0.93) / m; ly *= (R * 0.93) / m; }
            ls.push({ x: lx, y: ly, big: k === 0, ph: rng.next() * 6.28 });
          }
          // Coastal cities (near the rim) light first, inland ones a little after the line has passed.
          out.push({ s: x * cos + y * sin, x, y, delay: 0.5 * (1 - r / R) * (0.5 + rng.next()), lamps: ls });
        }
        return out;
      },
      step() { /* nothing moves: the lamps are a function of the time drawn */ },
      draw(cities: City[], pen: Pen, t: number, io: SimIo) {
        const u = (t % PERIOD) / PERIOD;
        const q = term(u);
        const flat = fx.look.solid > 0;
        // The lamps arrive with the planet and shrink onto it as it closes (the globe's own close is 1 at the stop and 0
        // at 0.8 of the release), so none is left floating where the planet was.
        const e = io.stopped ? Math.min(1, io.sinceStop / RELEASE) : 0;
        const shut = Math.max(0, 1 - e / 0.8);
        const arrive = Math.min(1, t / 0.4);
        if (shut <= 0 || arrive <= 0) return;
        const grown = shut * Math.sin((arrive * Math.PI) / 2);
        for (const c of cities) {
          for (let k = 0; k < c.lamps.length; k++) {
            const l = c.lamps[k]!;
            const kept = io.density >= 1 || (k * 0.37 + c.s) % 1 <= io.density;
            const s = l.x * cos + l.y * sin;
            // Lit while it is night ahead of the dawn edge, out as dawn passes, lit again behind the dusk edge.
            const before = ramp01((s - (q + lw)) / 0.12 + 0.5);
            const after = ramp01((q - s - c.delay) / 0.4);
            const on = Math.max(before, after);
            const twinkle = 0.88 + 0.12 * Math.sin(t * 3 + l.ph);
            const size = (l.big ? 0.09 : 0.06) * lampSize * (soft ? 1 : 0.75) * (flat ? 0.4 + 0.6 * on : 0.55 + 0.45 * on) * twinkle;
            if (kept && on >= 0.03) {
              pen.mark({
              x: l.x * grown, y: l.y * grown, size: size * shut * arrive, sprite: 'mote', color: l.big ? 'core' : k % 3 === 0 ? 'accent' : k % 3 === 1 ? 'core' : 'primary',
              alpha: flat ? 1 : Math.min(1, on * 1.4), glow: 1, rand: l.ph / 6.28,
              });
            }
          }
        }
      },
    });

    fx.light({ name: 'light', color: 'secondary', radius: 3 * R, intensity: keys([0, 0.5], [0.5, 0.8], [1, 0.5]), close: { alpha: keys([0, 1], [0.5, 0]) } });
    fx.sound('rise', { volume: 0.25 });
  },
});

function ramp01(v: number): number {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
}
