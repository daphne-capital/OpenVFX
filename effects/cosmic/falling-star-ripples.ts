import { defineEffect, ease, keys } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { wishStar, starlitCrest } from '../../shapes/falling-star-ripples.ts';

export default defineEffect({
  id: 'cosmic.falling-star-ripples',
  title: 'Falling star makes glowing ripples',
  category: 'cosmic',
  use: 'Place at the waterline where a single shooting star lands and sends rings of light across the surface.',
  find: {
    en: ['falling star makes glowing ripples', 'shooting star lands in water', 'starlight pond ripples', 'single star splash', 'meteor trailing light into luminous rings'],
    zh: ['流星落水泛起发光涟漪', '星星坠入湖面', '星光波纹', '流星溅起光环'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.65, elemental: true,
  extent: 2.5, center: [0, 0.62], extentMax: 3.35,
  kind: 'rings', objects: [],
  params: {
    height: { default: 2.4, min: 1.4, max: 3.1, about: 'Height of the star above the surface at first light.' },
    drift: { default: 1.28, min: -1.9, max: 1.9, about: 'Horizontal distance from the launch point to the landing.' },
    fallTime: { default: 0.52, min: 0.34, max: 0.65, about: 'Seconds until the star touches the water.' },
    starSize: { default: 0.46, min: 0.28, max: 0.65, about: 'Half-size of the falling star and its reflection.' },
    tail: { default: 0.56, min: 0.25, max: 0.86, about: 'Fraction of the flight traced by the streaming tail.' },
    radius: { default: 2.1, min: 1.3, max: 2.8, about: 'Reach of the first luminous crest.' },
    depth: { default: 0.4, min: 0.26, max: 0.68, about: 'Depth of the ripples relative to their width.' },
    count: { default: 3, min: 2, max: 5, about: 'Number of successive rings from the one impact.' },
    width: { default: 0.068, min: 0.04, max: 0.1, about: 'Relative thickness of the bright water crests.' },
    sparks: { default: 12, min: 5, max: 24, about: 'Number of star fragments thrown up at contact.' },
  },
  variants: {
    wishingWell: { about: 'A star slips straight down into two broad amber rings with plum shadows.', colors: ['#e88812', '#6c2854', '#ffb437'], params: { drift: 0, height: 1.65, starSize: 0.54, radius: 2.25, depth: 0.55, width: 0.096, count: 2, sparks: 5 } },
    moonPool: { about: 'A slow silver star lights a broad pool with five fine blue waves.', colors: ['#63deff', '#3553db', '#d3fffb'], speed: 0.8, params: { depth: 0.6, count: 5, radius: 2.65, width: 0.042, fallTime: 0.62 } },
    emberSkip: { about: 'A fast red star dives from the right with a long tail and a shower of embers.', colors: ['#ff5832', '#bb225b', '#ffbf46'], params: { drift: -1.85, fallTime: 0.37, tail: 0.84, sparks: 23, depth: 0.28, starSize: 0.57 } },
  },
  build(fx) {
    const { height, drift, fallTime, starSize, tail, radius, depth, count, width, sparks } = fx.p as Record<
      'height' | 'drift' | 'fallTime' | 'starSize' | 'tail' | 'radius' | 'depth' | 'count' | 'width' | 'sparks', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const tilt = (fx.rand.next() - 0.5) * 0.55;
    const size = starSize * k;
    const starBox = size * 1.35; // Match the margin around the five tips in wishStar.
    const flight = (u: number): [number, number] => [
      -drift * (1 - u) * k * (calm ? 0.25 : 1),
      height * (1 - u * (0.48 + 0.52 * u)) * k * (calm ? 0.38 : 1),
    ];
    // Each crest travels farther than the one behind it. Bright sections outlive the troughs.
    const n = Math.round(count);
    const settle = 1.54 - fallTime;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const radiusAt = (u: number) => radius * k * (1 - 0.48 * f) * (calm ? 0.76 : 1) * (0.09 + 1.23 * ease.out(u));
      // Leave room for filtering even when a newly forming crest is only a few pixels deep.
      const box = (u: number) => Math.max(1.5 * k, radiusAt(u) * 1.12);
      fx.shape(starlitCrest, {
        name: 'ripples', space: 'ground', at: fallTime + settle * 0.35 * f, dur: settle * (1 - 0.4 * f),
        size: [box, u => depth * box(u)],
        color: i % 2 ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: 0.84,
        alpha: fx.look.solid > 0 ? 1 : u => 1 - u ** 3,
        p: {
          phase: phase + 2.4 * i, span: u => radiusAt(u) / Math.max(0.001, box(u)),
          width: u => width * (1.65 - 1.32 * u), ebb: u => 1.16 * ease.smooth(Math.max(0, (u - 0.45) / 0.55)),
        },
      });
    }
    if (fx.look.edge > 0.2) {
      fx.shape(glow, { name: 'reflection', space: 'ground', at: fallTime * 0.5, dur: fallTime * 0.5 + settle * 0.67,
        size: [radius * k * 0.86, radius * k * depth * 0.95], color: 'secondary', color2: 'accent', glow: 0.78,
        alpha: keys([0, 0], [fallTime / (fallTime + settle * 1.34), 0.88], [1, 0]) });
    }
    fx.shape(wishStar, { name: 'reflection', space: 'ground', at: fallTime, dur: settle * 0.61,
      size: [u => starBox * 1.65 * (1 - u), u => starBox * 0.64 * (1 - u)],
      color: 'primary', color2: 'accent', color3: 'core', glow: 0.9 });

    // Run the trailing clock past contact, letting the tail catch the stationary head.
    const lag = tail * (calm ? 0.5 : 1);
    const catchUp = Math.min(0.16, fallTime * lag);
    for (const side of [-1, 0, 1]) {
      fx.ribbon({ name: 'tail', dur: fallTime + catchUp, segments: 24,
        path: (s, u) => {
          const age = u * (fallTime + catchUp);
          const t = Math.min(1, age / fallTime);
          const back = Math.max(0, t - lag * Math.min(1, (fallTime + catchUp - age) / catchUp));
          const [x, y] = flight(back + (t - back) * s);
          return [x + side * size * 0.52 * Math.sin(Math.PI * s) * Math.min(1, (t - back) / lag), y];
        },
        width: u => size * (side ? 0.11 : 0.46) * Math.min(1, (1 - u) * 4), taper: s => s ** 0.8,
        color: side ? ['secondary', 'accent'] : ['secondary', 'primary', 'core'], glow: 0.8,
      });
    }
    if (fx.look.edge > 0.2) {
      fx.shape(glow, { name: 'star', pos: flight, dur: fallTime, size: u => size * (1 + 0.85 * u),
        color: 'secondary', color2: 'primary', alpha: 0.74, glow: 0.9 });
    }
    fx.shape(wishStar, { name: 'star', pos: flight, dur: fallTime, size: u => starBox * (0.75 + u * 0.38),
      rot: u => tilt + (calm ? 0 : (1 - u) * 0.85), color: 'accent', color2: 'primary', color3: 'core', glow: 0.66 });
    fx.shape(wishStar, { name: 'star', at: fallTime, dur: settle * 0.34, rot: tilt,
      size: u => starBox * (1.13 + (calm ? 0 : 0.38 * Math.sin(u * Math.PI * 2))) * (1 - u),
      color: 'accent', color2: 'primary', color3: 'core', glow: 0.84 });
    const spray = (calm ? 1.3 : 3.9) * k;
    fx.sprites({ name: 'sparks', sprite: 'mote', at: fallTime, count: sparks * fx.intensity,
      from: { shape: 'disc', r: 0.24 * size },
      life: [settle * 0.22, settle * 0.46], dir: Math.PI / 2, spread: 2.5,
      speed: [spray * 0.5, spray], drag: 1.8, gravity: 11 * k,
      size: [0.046 * k, 0.085 * k], sizeOver: u => 1 - u * u,
      color: ['core', 'accent', 'primary'], glow: 0.76 });
    fx.signal('impact', fallTime);
    fx.sound('pop', { at: fallTime, pitch: 1.35, volume: 0.65 });
    fx.feel({ at: fallTime, shake: 0.05 });
  },
});
