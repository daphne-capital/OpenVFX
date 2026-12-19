import { defineEffect, ease, keys, type Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { husk, pond, quaver } from '../../shapes/water-chiming-seeds.ts';

function build(fx: Fx) {
  const { count, height, size, spread, flight, radius, depth, note } = fx.p as Record<
    'count' | 'height' | 'size' | 'spread' | 'flight' | 'radius' | 'depth' | 'note', number>;
  const k = Math.sqrt(fx.intensity);
  const calm = fx.reduced ? 0.48 : 1;
  const n = Math.max(2, Math.round(count * k));
  const phase = fx.rand.angle();
  const width = (spread + 0.93 * radius + 0.24) * k;
  const surface = keys([0, 0.24], [0.12, 1], [0.84, 1], [0.91, 0.83], [0.96, 0.32], [0.99, 0]);
  fx.shape(pond, {
    name: 'pool', space: 'ground', dur: fx.duration,
    size: [u => width * surface(u), u => k * depth * surface(u)],
    color: fx.look.solid > 0 && !fx.recoloured('pool') ? 'accent' : 'primary',
    color2: 'secondary', color3: 'accent', glow: 0,
    p: { phase: u => phase + 1.8 * calm * u },
  });

  // Two broken reflections follow the curved lip as the water spreads and recedes.
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'pool', space: 'ground', dur: 0.91 * fx.duration,
      path: (s, u) => {
        const a = 0.31 + s * 2.41 + 0.08 * Math.sin(phase + 4 * u);
        const scale = side * surface(0.91 * u) * (0.74 + 0.026 * Math.sin(11 * s + phase + 4 * u));
        return [width * scale * Math.cos(a), k * depth * scale * Math.sin(a)];
      },
      width: u => k * depth * 0.2 * surface(0.91 * u) * (1 - u ** 9), taper: s => Math.sin(Math.PI * s),
      color: side > 0 ? ['secondary', 'accent', 'secondary'] : ['secondary', 'secondary', 'accent'],
      glow: 0.12,
    });
  }

  for (let i = 0; i < n; i++) {
    const at = 1.12 * i / (n - 1);
    const start = spread * k * Math.cos(phase + i * 2.4);
    const lift = height * k * fx.rand.range(0.8, 1) * calm;
    const r = size * k * fx.rand.range(0.86, 1.1);
    const spin = fx.rand.range(-1.6, 1.6) * calm;
    const tilt = fx.rand.range(-0.42, 0.42);
    const travel = flight * fx.rand.range(0.94, 1.03);
    // Solve for the surface crossing before scheduling the sound and both wavefronts.
    const g = fx.look.gravity;
    const crossing = g > 0 ? travel / Math.sqrt(g) : Infinity;
    const dur = Math.min(0.68, crossing);
    const drift = 0.5 * fx.look.wind * dur * dur;
    const x = start + drift;
    const lands = crossing <= dur && Math.abs(x) < width * 0.88;
    const envelope = keys([0, 0], [0.16, 1], [0.8, 1], [1, lands ? 0.74 : 0]);
    fx.shape(husk, {
      name: 'seeds', at, dur,
      pos: u => [start + drift * u * u, lift * (1 - g * (dur * u / travel) ** 2)],
      size: u => r * envelope(u), rot: u => tilt + spin * (1 - u),
      color: 'accent', color2: 'secondary', color3: 'core', glow: 0.12,
      p: { turn: u => Math.sin(phase + i + u * spin * 2) },
    });
    if (lands) {
      const hit = at + dur;
      const pitch = [0.84, 1.06, 1.26, 1.12, 1.68, 1.41, 1.26][i % 7]!;
      fx.sound('chime', { at: hit, pitch, volume: 0.48 });
      for (let j = 0; j < 2; j++) {
        const reach = radius * k * (j ? 0.63 : 1) * (0.65 + 0.35 * calm);
        fx.shape(ring, {
          name: 'ripples', space: 'ground', pos: [x, 0], at: hit + j * 0.078, dur: 0.61 - j * 0.11,
          size: [reach, reach * 0.34], color: j ? 'accent' : 'core', color2: j ? 'primary' : 'secondary', glow: 0.28,
          alpha: u => 1 - u * u,
          p: { radius: u => 0.1 + 0.8 * ease.out(u), width: u => 0.18 * (1 - u) + 0.026, bloom: 0.35 },
        });
      }
      fx.sprites({
        name: 'spray', sprite: 'mote', from: { shape: 'point', at: [x, 0] }, at: hit,
        count: 6 * fx.intensity, dir: Math.PI / 2, spread: 2.5, speed: [1.8 * k * calm, 3.65 * k * calm],
        gravity: 16 * k * calm, life: [0.18, 0.33], size: [0.035 * k, 0.075 * k],
        sizeOver: u => 1 - u * u, color: ['core', 'primary', 'accent'], glow: 0.46,
      });
      const ringOut = keys([0, 0], [0.19, 1.1], [0.36, 1], [0.59, 0.91], [0.97, 0]);
      const side = i % 2 ? 1 : -1;
      fx.shape(quaver, {
        name: 'notes', at: hit, dur: 0.54,
        pos: u => [x + side * k * 0.28 * u * calm, k * (0.12 + note * pitch * ease.out(u) * calm)],
        size: u => 1.65 * r * ringOut(u), rot: u => -0.16 + side * 0.22 * u * calm,
        color: i % 2 ? 'accent' : 'secondary', color2: i % 2 ? 'secondary' : 'accent', glow: 0.4,
      });
    }
  }
}

export default defineEffect({
  id: 'water.chiming-seeds', category: 'water', title: 'Chiming seeds falling into water',
  use: 'Play at the surface of a wishing pool as each falling seed strikes a note and sends out two ripples.',
  find: {
    en: ['chiming seeds falling into water', 'musical seeds', 'seeds dropping into a pond', 'chime on each ripple', 'singing wishing pool'],
    zh: ['种子落水发出铃声', '种子落入池塘', '音符涟漪', '许愿池叮咚声', '音乐种子'],
  },
  events: ['water.splash'], timing: 'once', duration: 2.48,
  kind: 'rings', objects: ['pool'], center: [0, 0.95], extent: 2.15, extentMax: 2.95,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of seeds in the phrase.' },
    height: { default: 2.53, min: 1.45, max: 3.22, about: 'Release height above the water.' },
    size: { default: 0.23, min: 0.16, max: 0.32, about: 'Half-length of a seed and scale of its note.' },
    spread: { default: 1.04, min: 0.5, max: 1.42, about: 'Half-width of the landing pattern.' },
    flight: { default: 0.52, min: 0.35, max: 0.64, about: 'Seconds of descent at normal gravity.' },
    radius: { default: 0.88, min: 0.54, max: 1.3, about: 'Reach of the outer ripple at each landing.' },
    depth: { default: 0.49, min: 0.32, max: 0.73, about: 'Apparent front-to-back half-depth of the pond.' },
    note: { default: 0.85, min: 0.5, max: 1.36, about: 'Rise of a middle note above the water.' },
  },
  variants: {
    lullaby: { about: 'Three large seeds sound low notes over a quiet indigo pool.',
      params: { count: 3, flight: 0.63, size: 0.31, note: 0.56, spread: 0.7 },
      colors: ['#7894ed', '#302a77', '#fbc887'], speed: 0.8, pitch: 0.78 },
    silverRain: { about: 'A quick run of tiny bright seeds plays high across the shallows.',
      params: { count: 7, flight: 0.38, size: 0.17, spread: 1.4, depth: 0.34 },
      colors: ['#50bccb', '#23597b', '#e4fff3'], speed: 1.2, pitch: 1.28 },
    lotus: { about: 'Pink notes climb above broad rings on a deep green pond.',
      params: { height: 1.85, radius: 1.24, depth: 0.71, note: 1.3 },
      colors: ['#46dca1', '#16505b', '#ff94bc'] },
  },
  build, reduced: build,
});
