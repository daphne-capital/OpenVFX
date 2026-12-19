import { defineEffect } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';

const duration = 2.6;
const first = 0.12;
const pi = Math.PI;

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

function swing(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return fx => {
    const { span, length, gauge, beat, count, radius, depth, crest, life, braid } = fx.p as
      Record<'span' | 'length' | 'gauge' | 'beat' | 'count' | 'radius' | 'depth' | 'crest' | 'life' | 'braid', number>;
    const phase = fx.rand.range(0, 2 * pi);
    const weight = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const reach = span * (calm ? 0.36 : 1);
    const arc = (t: number) => pi * (t - first) / beat;
    const tip = (t: number) => -reach * Math.cos(arc(t));
    const ropeSize = (u: number) => smooth(u / 0.05) * smooth((0.9 - u) / 0.105);
    const lift = (u: number) => smooth((u - 0.76) / 0.14);
    const thickness = gauge * weight;
    // The anchor stays fixed. A travelling bow trails the end as the rope changes direction.
    const strand = (s: number, u: number, offset = 0): [number, number] => {
      const t = duration * u;
      s *= 1 - lift(u) * (calm ? 0.28 : 1);
      const bow = reach * 0.42 * Math.sin(arc(t) + 0.32 * s);
      const x = s * tip(t) + bow * Math.sin(pi * s);
      const slope = (tip(t) + pi * bow * Math.cos(pi * s)) / length;
      const side = offset * thickness * ropeSize(u) / Math.sqrt(1 + slope * slope);
      return [x + side, length * (1 - s) + slope * side];
    };

    // Emit at the turning points, leaving each wave in the water rather than towing it.
    for (let i = 0; i < Math.round(count); i++) {
      const at = first + i * beat;
      const dur = Math.min(life, duration - at - 0.09);
      const name = i % 2 === 0 ? 'leftWave' : 'rightWave';
      const x = tip(at);
      const radiusAt = (u: number) => radius * (calm ? 0.62 : 1) * (0.1 + 0.9 * (1 - (1 - u) ** 1.65));
      const fade = (u: number) => smooth(u / 0.09) * smooth((1 - u) / 0.44);
      const width = (u: number) => crest * weight * (flat ? 1.36 - 0.37 * u : 1 - 0.54 * u);
      const box = (u: number) => radiusAt(u) * (flat ? 1 : 1.08) + width(u) * (flat ? 1.35 : 3.8);
      fx.shape(ring, {
        name, space: 'ground', at, dur, pos: [x, 0], size: [box, u => depth * box(u)],
        color: 'primary', color2: 'secondary', glow: 0.46, alpha: fade,
        p: { radius: u => radiusAt(u) / box(u), width: u => width(u) / box(u), bloom: 1.4 },
      });
      // Broken reflections skate along opposite lips. Their centres track the actual wave radius.
      for (let j = 0; j < 4; j++) {
        const start = j * pi / 2 + phase + fx.rand.range(-0.18, 0.18);
        const sweep = fx.rand.range(0.54, 1.25);
        fx.ribbon({ name, at, dur, space: 'ground', head: 1, tail: 0, segments: 15,
          path: (s, u) => {
            const a = start + sweep * s + (calm ? 0 : 0.35 * u);
            const r = radiusAt(u) - width(u) * (j % 2 ? 0.82 : 0.12);
            return [x + r * Math.cos(a), r * depth * Math.sin(a)];
          },
          width: u => width(u) * fade(u) * (j % 2 ? 0.46 : 0.62),
          taper: s => Math.sin(s * pi) ** 0.6, color: ['primary', 'core', 'accent'], glow: 0.75,
        });
      }
      if (i > 0) fx.sound('splash', { at, volume: 0.18 });
    }

    // A narrow reflected gleam follows the wet end; the rings already shed stay put.
    const wet = (u: number) => ropeSize(u) * smooth((0.79 - u) / 0.055);
    fx.shape(glow, { name: 'gleam', space: 'ground', dur: duration,
      pos: u => [tip(u * duration), 0], size: [u => 4.4 * thickness * wet(u), u => 2 * thickness * wet(u)],
      alpha: flat ? 0.24 : 0.68, glow: 0.86, color: 'primary',
    });
    for (let j = 0; j < 4; j++) {
      const drift = fx.rand.range(-0.6, 0.6);
      fx.ribbon({ name: 'gleam', space: 'ground', dur: duration, head: wet, tail: 0, segments: 8,
        path: (s, u) => {
          const a = arc(u * duration) + phase + j * 2;
          return [tip(u * duration - j * 0.025) + thickness * (drift + (s - 0.5) * (3.8 - j * 0.59) + 0.4 * Math.sin(a)),
            -depth * thickness * (j * 1.16 + 0.22 * Math.cos(3 * s + a))];
        },
        width: u => thickness * (0.37 - j * 0.055) * wet(u), taper: s => Math.sin(pi * s),
        color: j % 2 ? 'primary' : 'core', glow: 0.65,
      });
    }

    for (const side of [0, -0.09]) {
      fx.ribbon({ name: 'rope', dur: duration, head: u => smooth((0.9 - u) / 0.027), tail: 0, segments: 30,
        path: (s, u) => strand(s, u, side), width: u => thickness * (side ? 0.68 : 1.1) * ropeSize(u),
        taper: () => 1, color: side ? 'accent' : 'secondary', glow: 0,
      });
    }
    const turns = Math.round(braid);
    for (let i = 0; i < turns; i++) {
      fx.ribbon({ name: 'rope', dur: duration, head: u => smooth((0.9 - u) / 0.027), tail: 0, segments: 5,
        path: (s, u) => strand((i + 0.1 + 0.79 * s) / turns, u, 0.43 * Math.cos(pi * s)),
        width: u => thickness * 0.36 * ropeSize(u), taper: s => 0.46 + 0.54 * Math.sin(pi * s),
        color: ['secondary', 'primary', 'core'], glow: 0.06,
      });
    }
    for (let i = 0; i < 3; i++) {
      fx.shape(disc, { name: 'rope', dur: duration, pos: u => strand(0.88 + i * 0.034, u, (i - 1) * 0.14),
        size: [u => thickness * 1.21 * ropeSize(u), u => thickness * 0.69 * ropeSize(u)],
        rot: u => 0.24 * (i - 1) + tip(u * duration) / length,
        color: 'secondary', color2: i === 1 ? 'core' : 'accent', glow: 0.06, p: { hole: -0.1, bloom: 0 },
      });
    }
  };
}

export default defineEffect({
  id: 'water.swaying-rope', title: 'Swaying rope and glowing ripples', category: 'water',
  use: 'Place at the waterline under a hanging rope to send out luminous ripples at each turn of its swing.',
  find: {
    en: ['swaying rope water ripples glow', 'hanging rope dipping in water', 'swinging rope on a luminous pond'],
    zh: ['绳索摇摆泛起发光涟漪', '垂绳轻扫水面', '绳头摆动水波纹'],
  },
  events: ['water.splash'], timing: 'once', duration, extent: 2.46, extentMax: 3.1, center: [0, 0.85],
  kind: 'rings', objects: ['rope'], elemental: true,
  params: {
    span: { default: 0.82, min: 0.46, max: 1.05, about: 'Horizontal distance to either turning point.' },
    length: { default: 2.68, min: 2, max: 3.2, about: 'Height of the fixed rope anchor above the pool.' },
    gauge: { default: 0.17, min: 0.12, max: 0.24, about: 'Thickness of the cord and its knotted end.' },
    beat: { default: 0.5, min: 0.39, max: 0.58, about: 'Seconds between the left and right turns.' },
    count: { default: 4, min: 2, max: 4, about: 'Number of turns that shed a fresh wave.' },
    radius: { default: 1.52, min: 1.12, max: 1.88, about: 'Outer reach of each expanding ripple.' },
    depth: { default: 0.45, min: 0.31, max: 0.81, about: 'Depth of the ellipses seen across the water.' },
    crest: { default: 0.14, min: 0.095, max: 0.2, about: 'Width of a newborn luminous crest.' },
    life: { default: 1.48, min: 1.05, max: 1.78, about: 'Seconds a wave spreads before it dies away.' },
    braid: { default: 15, min: 9, max: 22, about: 'Number of visible twists along the rope.' },
  },
  variants: {
    collision: {
      about: 'Two isolated ripples start together, meet in the middle and pass through one another.',
      params: { count: 2, beat: 0.5, depth: 0.76, life: 1.78, span: 0.77, radius: 1.61 },
      parts: { rope: { off: true }, gleam: { off: true }, leftWave: { delay: 0.5 } },
    },
    bellCord: {
      about: 'A thick gold cord swings slowly through a shallow pool of amber light.',
      colors: ['#ffb94e', '#813940', '#ffd682', '#fff7d8'], speed: 0.82,
      params: { gauge: 0.23, braid: 10, depth: 0.32, span: 0.56, beat: 0.58, crest: 0.19 },
    },
    moonThread: {
      about: 'A fine silver line sweeps wide over long blue moonlit waves.',
      colors: ['#59dfff', '#3744ac', '#adbfff', '#fcffff'],
      params: { span: 1.02, gauge: 0.12, radius: 1.81, crest: 0.105, beat: 0.41, life: 1.76 },
    },
  },
  build: swing(false), reduced: swing(true),
});
