import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Vec2 } from '../../core/types.ts';
import { disc } from '../../shapes/basic.ts';
import { splitLedge } from '../../shapes/cave-rock-jet.ts';

export default defineEffect({
  id: 'water.cave-rock-jet', title: 'Cave rock water jet', category: 'water',
  use: 'Place the origin on a cave wall crack when trapped water spits out to the right in a short pressure burst.',
  find: {
    en: ['cave rock spitting water jet', 'water spurting from a rocky fissure', 'pressurized spring in a cavern wall', 'sideways grotto splash trap', 'burst of water from split stone'],
    zh: ['洞穴岩石喷水', '岩缝喷出水柱', '洞壁突然涌水', '岩洞侧向喷水陷阱', '石缝泉水喷溅'],
  },
  events: ['water.splash'], kind: 'liquid', objects: ['rock'], elemental: true,
  timing: 'once', duration: 1.18, extent: 2.34, extentMax: 3.31, center: [1.04, 0],
  params: {
    rock: { default: 0.91, min: 0.6, max: 1.17, about: 'Size of the fractured rock around the spring.' },
    reach: { default: 3, min: 1.75, max: 3.85, about: 'Distance the pressurized tongue of water projects.' },
    width: { default: 0.32, min: 0.17, max: 0.5, about: 'Thickness of the jet at full pressure.' },
    rise: { default: 0.47, min: 0.12, max: 0.88, about: 'Upward bend in the main jet as it clears the lower ledge.' },
    pulse: { default: 0.32, min: 0.18, max: 0.44, about: 'Seconds the fissure stays under pressure.' },
    count: { default: 30, min: 12, max: 55, about: 'Number of droplets torn from the stream.' },
    spread: { default: 0.71, min: 0.3, max: 1.05, about: 'Opening angle of the spray around the jet in radians.' },
  },
  variants: {
    pinhole: { about: 'A long narrow jet shoots from a hairline crack.', speed: 1.25,
      params: { width: 0.18, spread: 0.31, reach: 3.8, rise: 0.16, count: 16 } },
    blowout: { about: 'A heavy fan of water bursts through a large block of stone.',
      params: { width: 0.49, spread: 1.03, pulse: 0.43, count: 54, rock: 1.15 }, speed: 0.89 },
    sputter: { about: 'A small pocket coughs a short upward splash and a few drips.',
      params: { rise: 0.83, reach: 1.76, rock: 0.7, count: 13, pulse: 0.19 }, scale: 0.84 },
  },
  build(fx) {
    const { rock, reach, width, rise, pulse, count, spread } = fx.p as Record<
      'rock' | 'reach' | 'width' | 'rise' | 'pulse' | 'count' | 'spread', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const drive = k * (calm ? 0.7 : 1);
    const length = reach * drive;
    const w = width * k;
    const seed = fx.rand.angle();
    const stone = keys([0, 0.54], [0.09, 1], [0.73, 1], [0.84, 0.78], [0.98, 0], [1, 0]);
    const block = (u: number) => rock * k * stone(u);
    const pressure = keys([0, 0], [0.105, 1], [pulse + 0.11, 0.87], [pulse + 0.26, 0], [1, 0]);
    fx.shape(splitLedge, { name: 'rock', dur: 1.08, size: [u => block(u) * 0.89, block],
      pos: u => [-0.4 * block(u), 0], color: 'secondary', color2: 'accent', color3: 'primary',
      p: { offset: fx.rand.range(-0.09, 0.08), joint: u => 0.027 + pressure(u) * width * 0.23, wet: pressure } });

    // The front outruns the feed. When the crack shuts, a second edge chases it down the path.
    const flight = calm ? 0.43 : 0.35;
    const dur = pulse + flight;
    const head = (u: number) => ease.out(Math.min(1, u * dur / flight));
    const tail = (u: number) => ease.out(Math.max(0, (u * dur - pulse) / flight));
    const flow = keys([0, 0.19], [0.16, 1], [0.37, 0.94], [0.53, 0.77], [0.68, 0.85], [0.87, 0.42], [1, 0]);
    const path = (s: number, u: number, lane: number): Vec2 => {
      const riffle = Math.sin(seed + 17 * s - u * (calm ? 3 : 13));
      return [length * s, drive * (rise * s * (2.85 - 2.3 * s) + lane * spread * s * s)
        + w * (0.068 + 0.09 * s) * riffle * s];
    };
    for (const lane of [-0.67, 0.47, 0]) {
      const main = lane === 0;
      const distance = main ? 1 : fx.rand.range(0.68, 0.86);
      const breadth = main ? 1 : 0.34;
      const at = main ? 0.095 : 0.125;
      const ribbon = (s: number, u: number) => path(s * distance, u, lane);
      const taper = (s: number) => (0.66 + s * 0.52 + 0.11 * Math.sin(s * 22 + seed)) * (1 - s ** 12);
      fx.ribbon({ name: main ? 'jet' : 'forks', at, dur, path: ribbon, head, tail, segments: 34,
        width: u => w * breadth * flow(u), taper, color: ['primary', 'accent', 'primary', 'secondary'], glow: 0.08 });
      if (main) {
        fx.ribbon({ name: 'crest', at, dur, head, tail, segments: 34, taper,
          path: (s, u) => {
            const [x, y] = ribbon(s, u);
            return [x, y + 0.19 * w * flow(u) * Math.cos(9 * s - 6 * u)];
          }, width: u => 0.33 * w * flow(u), color: ['core', 'primary', 'core'], glow: 0.18 });
      }
    }
    const bead = keys([0, 0.08], [0.19, 1], [0.6, 0.68], [1, 0]);
    fx.shape(disc, { name: 'foam', at: 0.025, dur: pulse + 0.23, size: [u => bead(u) * w, u => bead(u) * w * 0.77],
      pos: [0.04 * k, 0], color: 'primary', color2: 'core', p: { hole: -0.1, radius: 0.9, bloom: 0.12 } });
    const flat = fx.look.solid > 0;
    const drop = w * (flat ? 0.21 : 0.3);
    fx.sprites({ name: 'spray', sprite: 'mote', at: 0.11, emit: pulse, count: count * fx.intensity,
      from: { shape: 'disc', r: 0.29 * w }, dir: Math.atan2(1.7 * rise, reach), spread,
      speed: [1.2 * length, 2.34 * length], gravity: 6.4 * drive, drag: 1.36, life: [0.34, 0.61],
      size: [0.49 * drop, drop], rot: 'velocity', aspect: [1.06, 1.53], velocityStretch: 0.105,
      sizeOver: keys([0, 0.45], [0.23, 1], [0.62, 0.87], [1, 0]),
      color: ['core', 'primary', 'accent', 'secondary'], glow: 0.23 });
    // The pressure front shreds into a wider fan some distance from the wall.
    for (const s of [0.68, 0.87]) {
      const t = (1 - Math.sqrt(1 - s)) * flight;
      fx.sprites({ name: 'spray', sprite: 'mote', at: 0.095 + t, emit: pulse * 0.88,
        count: 0.39 * count * fx.intensity, from: { shape: 'disc', at: path(s, t / dur, 0), r: w * 0.27 },
        dir: -0.05, spread: 2.2 * spread, speed: [0.32 * length, (1.47 - s) * length],
        gravity: 8.6 * drive, drag: 1.8, life: [0.23, 0.48], size: [0.66 * drop, 1.34 * drop],
        sizeOver: keys([0, 0.35], [0.24, 1], [0.59, 0.82], [1, 0]), aspect: [1, 1.65], rot: 'velocity',
        color: ['primary', 'core', 'primary', 'accent'], glow: 0.15 });
    }
    fx.sprites({ name: 'foam', sprite: 'mote', at: 0.067, emit: pulse + 0.11, count: 0.62 * count * fx.intensity,
      from: { shape: 'disc', r: 0.43 * w }, dir: 0.26, spread: 2.4 * spread, speed: [0.62 * drive, 2.65 * drive],
      gravity: 8 * drive, drag: 1.9, life: [0.24, 0.51], size: [0.65 * drop, 1.29 * drop],
      sizeOver: keys([0, 0.64], [0.19, 1], [0.6, 0.73], [1, 0]), color: ['core', 'accent', 'primary'], glow: 0.13 });
    fx.sprites({ name: 'foam', sprite: 'mote', at: pulse + 0.22, emit: 0.11, count: 3 * fx.intensity,
      from: { shape: 'point', at: [0.19 * rock * k, 0] }, dir: 0.05, spread: 0.42,
      speed: [0.38 * drive, 0.91 * drive], gravity: 9.6 * drive, life: [0.27, 0.39],
      size: [drop * 0.8, drop * 1.34], sizeOver: bead, rot: 'velocity', aspect: 1.37,
      color: ['primary', 'core', 'accent'], glow: 0.12 });
    fx.sound('pop', { at: 0.065, pitch: 0.75, volume: 0.36 });
    fx.sound('splash', { at: 0.105, pitch: 1.15, volume: 0.72 });
    fx.feel({ at: 0.095, shake: 0.065 });
  },
});
