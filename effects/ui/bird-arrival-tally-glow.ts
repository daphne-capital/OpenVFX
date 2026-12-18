import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { tallyBird, tallyLight } from '../../shapes/bird-arrival-tally-glow.ts';

type Pen = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function draw(fx: Pen, calm: boolean) {
  const k = Math.sqrt(fx.intensity);
  const { land, reach, spacing, height, weight, radius, sparks } = fx.p as Record<'land' | 'reach' | 'spacing' | 'height' | 'weight' | 'radius' | 'sparks', number>;
  const flat = fx.look.solid > 0;
  const travel = calm ? 0 : 1;
  const settle = land / 1.16;
  const size = keys([0, 0.12], [0.12, 1], [0.76, 1], [0.83, 0.94], [0.97, 0]);
  const stroke = keys([0, 0], [0.12, 1], [0.72, 1], [0.84, 0.88], [0.97, 0]);
  const span = spacing * 2.04;
  const y = -height * 0.5 - 0.02;

  fx.shape(tallyLight, {
    name: 'halo', at: land - 0.07, dur: 0.63, color: 'secondary', color2: 'accent',
    size: 1.5 * k, glow: flat ? 0 : 0.85,
    alpha: keys([0, 0], [0.17, 1], [0.38, 0.84], [0.94, 0]),
    p: {
      radius: ramp(radius * (calm ? 0.92 : 0.62), radius, ease.outCubic),
      sweep: ramp(-span, span, ease.outCubic), flat: flat ? 1 : 0, level: y,
    },
  });

  // The four old scores form a perch. The new score ties them together.
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * spacing;
    const slant = fx.rand.range(0.024, 0.066);
    fx.ribbon({
      name: 'tally', at: i * 0.026, dur: 1.16 - i * 0.026, color: ['secondary', 'primary', 'primary'],
      width: u => weight * k * stroke(u), glow: 0.14,
      path: s => [k * (x + slant * (s - 0.5)), k * (y + (s - 0.5) * height)],
      taper: s => 0.78 + Math.sin(s * Math.PI) * 0.26,
      head: u => ease.outCubic(Math.min(1, u / 0.18)), tail: 0,
    });
  }
  const slash = (s: number): [number, number] => [k * span * (2 * s - 1), k * (y + height * (s - 0.5) * 0.78)];
  const write = (u: number) => ease.outCubic(Math.min(1, u * 3.8));
  fx.ribbon({
    name: 'newMark', at: land, dur: 1.13 - land, path: slash, head: write, tail: 0,
    width: u => k * weight * 1.27 * stroke(u), taper: s => 1 - 1.22 * (s - 0.5) ** 2,
    color: 'accent', glow: 0.25,
  });
  fx.ribbon({
    name: 'newMark', at: land, dur: 1.13 - land, path: slash, head: write, tail: 0,
    width: u => k * weight * 0.47 * stroke(u), color: ['accent', 'core', 'core'], glow: 0.72,
  });

  fx.shape(tallyBird, {
    name: 'bird', dur: 1.16, size: u => k * 1.5 * size(u), color: 'primary', color2: 'secondary', color3: 'accent',
    glow: 0.06,
    p: {
      approach: u => travel * 0.56 * (1 - ease.outCubic(Math.min(1, u / settle))),
      lift: u => travel * (0.30 * Math.max(0, 1 - (u / settle) ** 2) - 0.035 * Math.max(0, 1 - Math.abs(u - settle - 0.035) / 0.035)),
      wing: u => travel * Math.max(0, 1 - u / (settle + 0.09)) * (0.64 + 0.36 * Math.cos(3 * Math.PI * u / settle)),
      reach,
    },
  });
  const count = Math.max(2, Math.round(sparks * fx.intensity));
  const [tipX, tipY] = slash(1);
  for (let i = 0; i < count; i++) {
    const a = -1.14 + 2.64 * (i + fx.rand.range(0.12, 0.88)) / count;
    const length = fx.rand.range(0.29, 0.52) * (calm ? 0.55 : 1) * k;
    fx.ribbon({
      name: 'glints', at: land + 0.12 + fx.rand.range(0, 0.052), dur: fx.rand.range(0.26, 0.43),
      path: s => [tipX + Math.cos(a) * length * s, tipY + Math.sin(a) * length * s],
      color: ['core', 'accent', 'primary'], glow: 0.55,
      head: ramp(0.14, 1, ease.outCubic), tail: u => 0.06 + 0.94 * u ** 1.4,
      width: u => k * 0.096 * Math.sin(Math.PI * Math.sqrt(u)), taper: s => 1.1 - s * 0.68,
    });
  }
  fx.sound('pickup' as Parameters<typeof fx.sound>[0], { at: land });
}

export default defineEffect({
  id: 'ui.bird-arrival-tally-glow',
  title: 'Bird arrival tally glow',
  category: 'ui',
  use: 'Play at the roost counter when a returning bird lands and lights the fifth stroke of a tally.',
  find: {
    en: ['bird arrival tally glow', 'bird lands on counter', 'flock homecoming score', 'count rescued birds', 'glowing fifth tally mark'],
    zh: ['小鸟归巢计数发光', '飞鸟落下计分', '鸟群归来', '第五笔计数亮光'],
  },
  events: ['pickup.coin'],
  timing: 'once', duration: 1.25, extent: 1.5, extentMax: 1.65,
  kind: 'glyph', objects: ['bird'],
  params: {
    land: { default: 0.35, min: 0.25, max: 0.49, about: 'Seconds before the bird touches down and draws the final stroke.' },
    reach: { default: 1, min: 0.73, max: 1.17, about: 'Length of the folding flight feathers.' },
    spacing: { default: 0.30, min: 0.24, max: 0.37, about: 'Distance between neighbouring tally strokes.' },
    height: { default: 0.71, min: 0.54, max: 0.83, about: 'Height of the four upright strokes.' },
    weight: { default: 0.123, min: 0.085, max: 0.16, about: 'Thickness of the painted tally lines.' },
    radius: { default: 1.01, min: 0.82, max: 1.26, about: 'Reach of the light around the tally.' },
    sparks: { default: 6, min: 3, max: 12, about: 'Number of glints at the end of the new stroke.' },
  },
  variants: {
    chick: { about: 'A small quick count with short wings for a hatchling.', scale: 0.75, speed: 1.32, params: { reach: 0.75, spacing: 0.25, weight: 0.14, height: 0.55 } },
    sunset: { about: 'A long, warm landing for the last bird home at dusk.', colors: ['#ffab35', '#ae3561', '#ffed88'], speed: 0.82, params: { land: 0.49, reach: 1.16, radius: 1.21 } },
    milestone: { about: 'A heavy bright count with extra glints for a flock milestone.', scale: 1.2, colors: ['#29d2b2', '#3669be', '#e9ff69'], params: { sparks: 12, weight: 0.16, spacing: 0.37, height: 0.8 } },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});
