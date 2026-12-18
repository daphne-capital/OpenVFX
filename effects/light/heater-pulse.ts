import { defineEffect } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';

const tau = 2 * Math.PI;

// One soft crest with a shorter warm-up than cool-down.
function heat(u: number, peak: number) {
  const t = Math.max(0, Math.min(1, u < peak ? u / peak : (1 - u) / (1 - peak)));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'light.heater-pulse',
  title: 'Glowing circular heater pulse',
  category: 'light',
  kind: 'glow',
  objects: ['rim', 'coil'],
  use: 'Place at the centre of a burner trap as its hot spiral pulses and deals a heavy contact hit.',
  find: {
    en: ['glowing circular heater pulse', 'electric stove burner', 'hot plate coil warming up', 'radiant heating element', 'spiral filament glow'],
    zh: ['圆形加热器脉冲发光', '电炉盘升温', '螺旋电热丝发光', '加热盘热浪'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.6,
  extent: 1.72,
  extentMax: 2.42,
  elemental: true,
  params: {
    radius: { default: 1.14, min: 0.78, max: 1.48, about: 'Radius of the circular burner in game units.' },
    turns: { default: 3, min: 2, max: 4, about: 'Number of windings in the heating element.' },
    gauge: { default: 0.63, min: 0.38, max: 0.84, about: 'Fraction of the pitch occupied by the wire.' },
    peak: { default: 0.36, min: 0.23, max: 0.56, about: 'Fraction of the pulse spent heating the inner winding.' },
    spread: { default: 0.36, min: 0.16, max: 0.54, about: 'Distance the radiant wave travels beyond the rim in burner radii.' },
    ripple: { default: 0.08, min: 0.045, max: 0.14, about: 'Thickness of the heat wave relative to the burner radius.' },
    sparks: { default: 9, min: 3, max: 18, about: 'Number of flecks of hot scale lifted from the wire.' },
  },
  variants: {
    cooktop: { about: 'A wide red hob with four fine windings heats slowly for cooking.', colors: ['#ff4519', '#98142b', '#ffb52d'], params: { turns: 4, gauge: 0.48, peak: 0.55 }, speed: 0.8 },
    pilot: { about: 'A compact two-turn heater gives a short blue pulse with no flying flecks.', colors: ['#32bcff', '#374fba', '#83ffff'], scale: 0.72, speed: 1.35, params: { turns: 2, spread: 0.2 }, parts: { flecks: { off: true } } },
    overload: { about: 'A heavy filament throws a broad gold heat wave and a shower of scale.', colors: ['#ffad21', '#e74c12', '#fff08d'], params: { gauge: 0.82, spread: 0.53, ripple: 0.13, sparks: 18, peak: 0.25 } },
  },
  build(fx) {
    const { radius, turns, gauge, peak, spread, ripple, sparks } = fx.p;
    const r = radius * Math.sqrt(fx.intensity);
    const n = Math.round(turns);
    const pitch = 0.74 / n;
    const wire = r * pitch * gauge;
    const soft = fx.look.edge > 0.2;
    const body = (u: number) => Math.min(1, 2.6 * heat(u / 0.94, 0.27));
    const casing = (u: number) => Math.max(0, (body(u) - 0.16) / 0.84);

    fx.shape(ring, {
      name: 'rim', size: 1.3 * r, color: 'secondary', color2: 'primary', glow: 0.2,
      p: { radius: 0.76, width: u => 0.076 * casing(u) }, alpha: casing,
    });

    // Split at whole turns so each winding can come up to temperature in sequence.
    for (let i = 0; i < n; i++) {
      const path = (s: number): [number, number] => {
        const a = tau * s - Math.PI / 2;
        const d = r * (0.13 + pitch * (i + s));
        return [d * Math.cos(a), d * Math.sin(a)];
      };
      const current = (u: number) => body(u) * heat(u, peak + 0.13 * i / (n - 1));
      fx.ribbon({
        name: 'coil', path, dur: 1.48, alpha: body, head: 1, tail: 0, taper: () => 1, width: u => wire * body(u),
        color: 'secondary', glow: 0.12,
      });
      fx.ribbon({
        name: 'filament', path, dur: 1.48, alpha: body, head: 1, tail: 0, taper: () => 1, width: u => wire * 0.82 * current(u),
        color: ['primary', 'accent', 'primary'], glow: 0.65,
      });
      fx.ribbon({
        name: 'hotLine', path, dur: 1.48, alpha: body, head: 1, tail: 0, taper: () => 1, width: u => wire * 0.32 * current(u) ** 3,
        color: ['accent', 'core', 'accent'], glow: 0.8,
      });
    }

    const wave = (u: number) => heat(u / 0.94, 0.28);
    fx.shape(ring, {
      name: 'radiance', at: peak * 1.18, dur: 0.82, size: r * (1.32 + spread),
      color: 'accent', color2: 'primary', glow: 0.78,
      p: { radius: u => (0.95 + spread * (1 - (1 - u) ** 2)) / (1.32 + spread),
        width: u => ripple * (soft ? wave(u) : 0.78 + 0.22 * wave(u)) / (1.32 + spread) },
      alpha: wave,
    });
    fx.sprites({
      name: 'flecks', sprite: 'mote', count: sparks * fx.intensity, at: peak * 1.12, emit: 0.24,
      from: { shape: 'disc', r: r * 0.78 }, life: [0.32, 0.64], speed: [0.08 * r, 0.38 * r],
      gravity: -1.8 * r, size: [0.035 * r, 0.07 * r], sizeOver: u => heat(u, 0.2),
      color: ['core', 'accent', 'primary'], glow: 0.8,
    });
    fx.sound('hum' as Parameters<typeof fx.sound>[0]);
  },
});
