import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { clickBeetle } from '../../shapes/click-beetle.ts';

type Controls = 'size' | 'height' | 'flight' | 'turn' | 'spots' | 'kick' | 'grit' | 'spread';

function smooth(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

function build(fx: Fx<Controls>): void {
  const { size, height, flight, turn, spots, kick, grit, spread } = fx.p as Record<Controls, number>;
  const calm = fx.reduced;
  const k = Math.sqrt(fx.intensity);
  const radius = size * k;
  const lift = height * k * (calm ? 0.32 : 1);
  const start = 0.24;
  const land = start + flight;
  const phase = fx.rand.range(0, Math.PI * 2);
  const drift = fx.rand.range(-0.17, 0.17) * radius;
  const progress = (u: number) => Math.min(1, Math.max(0, (u * fx.duration - start) / flight));
  const arc = (t: number) => 4 * t * (1 - t);
  const scale = (u: number) => radius * (1 - smooth((u - 0.8) / 0.175));
  const bend = (u: number) => {
    const time = u * fx.duration;
    const coil = smooth((time - 0.055) / 0.17) * (1 - smooth((time - start) / 0.075));
    const brace = smooth((time - land + 0.025) / 0.085) * (1 - smooth((time - land - 0.06) / 0.14));
    return coil + brace;
  };
  const angle = (u: number) => {
    const t = progress(u);
    if (calm) return 0.12 * arc(t);
    const rotation = smooth(t / turn);
    return Math.PI * (1 - rotation) - 0.17 * Math.sin(Math.PI * smooth((t - turn * 0.75) / (1 - turn * 0.75)));
  };
  const base = (u: number) => {
    const t = progress(u);
    const feet = calm ? 1 : smooth(t / turn);
    return scale(u) * (0.373 + 0.103 * feet - (calm ? 0.055 : 0.085) * bend(u));
  };

  // The contact patch pulls in as the beetle leaves the ground, then spreads under the landing.
  const shadow = (u: number) => scale(u) * (0.81 - 0.43 * arc(progress(u)) + 0.11 * bend(u));
  fx.shape(disc, {
    name: 'shadow', space: 'ground', dur: fx.duration, size: [u => 1.4 * shadow(u), u => 0.133 * shadow(u)],
    color: 'secondary', color2: 'secondary', alpha: 0.58, p: { radius: 0.66, hole: -0.3, bloom: 0 },
  });

  // Paired curved strokes peel away from the case during the snap, not during the descent.
  for (const side of [-1, 1]) {
    fx.ribbon({
      name: 'snap', at: start, dur: flight * 0.62, segments: 14,
      path: s => [side * radius * (0.56 + 0.25 * Math.sin(s * Math.PI)) + drift * s,
        radius * 0.13 + lift * s],
      width: u => radius * (calm ? 0.042 : 0.078) * Math.sin(Math.PI * u),
      head: u => 1 - (1 - u) ** 3, tail: u => u * u,
      taper: s => 0.18 + 0.82 * Math.sin(Math.PI * s), color: ['secondary', 'primary', 'accent'], glow: 0.18,
    });
    for (const arrival of [false, true]) {
      const v = spread * k * (arrival ? 0.72 : 1) * (calm ? 0.5 : 1);
      fx.sprites({
        name: 'grit', sprite: 'shard', at: arrival ? land : start, count: Math.ceil(grit * fx.intensity * (arrival ? 0.32 : 0.5)),
        from: { shape: 'point', at: [side * (arrival ? 0.52 : 0.4) * radius, 0.045 * radius] },
        dir: side > 0 ? 0.56 : Math.PI - 0.56, spread: 0.72, speed: [v * 0.55, v],
        life: [0.15, 0.32], gravity: 6.5 * k, drag: 1.6, spin: [-8, 8],
        size: [0.034 * radius, 0.076 * radius], sizeOver: u => 1 - u * u, aspect: [1, 1.65],
        color: ['accent', 'primary', 'secondary'],
      });
    }
  }

  // One pivot for the case, legs and feelers keeps the half-turn intact under wind and lift.
  fx.shape(clickBeetle, {
    name: 'beetle', dur: fx.duration, size: [scale, u => scale(u) * (1 - 0.19 * bend(u))],
    pos: u => [drift * arc(progress(u)), base(u) + lift * arc(progress(u))], rot: angle,
    color: 'primary', color2: 'secondary', color3: 'accent',
    p: {
      spot: spots,
      arch: u => -0.074 * bend(u),
      tuck: u => kick * (calm ? 0.25 : 1) * (0.61 * arc(progress(u)) +
        0.36 * (1 - smooth(progress(u) / 0.35)) * (1 + Math.sin(phase + 32 * u))),
      feeler: u => (calm ? 0.018 : 0.044) * Math.sin(phase + 21 * u) - 0.046 * arc(progress(u)),
    },
  });
  fx.signal('launch', start);
  fx.signal('land', land);
  fx.sound('hit', { at: start, pitch: 1.85, volume: 0.42 });
  fx.sound('hit', { at: land, pitch: 1.22, volume: 0.21 });
}

export default defineEffect({
  id: 'nature.click-beetle-flip', title: 'Click beetle flip', category: 'nature',
  use: 'Place at ground level when an overturned beetle springs off its back, flips upright in midair and lands on its feet.',
  find: {
    en: ['beetle springing upright midair', 'click beetle flip', 'upside down bug rights itself', 'beetle snaps into the air'],
    zh: ['叩甲弹跳翻身', '甲虫在半空翻正', '仰躺的甲虫弹起落地'],
  },
  events: ['jump'], timing: 'once', duration: 1.52, center: [0, 1.15], extent: 1.88, extentMax: 2.8,
  kind: 'figure', objects: ['beetle'], elemental: true,
  params: {
    size: { default: 1, min: 0.68, max: 1.24, about: 'Size of the shell, feet and contact shadow.' },
    height: { default: 1.5, min: 1.05, max: 2.08, about: 'Height of the leap above the resting position.' },
    flight: { default: 0.72, min: 0.52, max: 0.88, about: 'Seconds from the snap to touchdown.' },
    turn: { default: 0.68, min: 0.48, max: 0.86, about: 'Fraction of the flight needed to turn feet down.' },
    spots: { default: 1, min: 0.52, max: 1.26, about: 'Diameter of the three wing case markings.' },
    kick: { default: 1, min: 0.3, max: 1.42, about: 'How far the legs fold up against the belly.' },
    grit: { default: 12, min: 4, max: 24, about: 'Number of grains dislodged by the spring.' },
    spread: { default: 3.65, min: 2.1, max: 5, about: 'Outward speed of grit at launch and landing.' },
  },
  variants: {
    ladybird: { about: 'A small red beetle rights itself in a quick low hop.', colors: ['#f13824', '#292134', '#ffca61'],
      params: { size: 0.75, height: 1.12, flight: 0.54, spots: 1.24, grit: 6 } },
    jewel: { about: 'A metallic green beetle hangs high in the air after an early flip.', colors: ['#19cda2', '#153665', '#ffe385'],
      params: { height: 2, flight: 0.88, turn: 0.5, spots: 0.58 } },
    burrower: { about: 'A heavy amber beetle kicks up a wide spray of earth and turns late.', colors: ['#e28a36', '#612837', '#ffd282'],
      params: { size: 1.2, height: 1.28, turn: 0.85, grit: 24, spread: 4.8 } },
  },
  build, reduced: build,
});
