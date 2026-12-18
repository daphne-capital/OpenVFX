import { defineEffect, TAU } from '../../core/index.ts';
import { rimeFront, soapFilm } from '../../shapes/freezing-bubbles.ts';

function smooth(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'ice.freezing-bubbles',
  title: 'Freezing bubbles',
  category: 'ice',
  use: 'Play at the centre of a freeze spell as coloured bubbles swell and ice climbs across their shells.',
  find: {
    en: ['colored bubbles freezing growing', 'freezing soap bubbles', 'expanding ice bubbles', 'snowflakes in bubbles', 'frost spreading on orbs'],
    zh: ['彩色泡泡膨胀结冰', '冰冻肥皂泡', '冰晶气泡', '泡泡里长出雪花'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 2.1,
  extent: 2.05,
  extentMax: 3.05,
  kind: 'bubbles',
  objects: [],
  elemental: true,
  params: {
    count: { default: 6, min: 3, max: 8, about: 'Number of bubbles including the largest one in the middle.' },
    radius: { default: 0.84, min: 0.6, max: 1.07, about: 'Final radius of the central bubble in units; the smaller ones scale with it.' },
    spacing: { default: 1.04, min: 0.92, max: 1.28, about: 'Distance between the centres as a fraction of the two radii added together.' },
    growth: { default: 0.78, min: 0.42, max: 1.02, about: 'Seconds for each soap film to inflate to its full size.' },
    freeze: { default: 0.64, min: 0.32, max: 0.86, about: 'Seconds for frost to travel from one lip to the other.' },
    rim: { default: 0.1, min: 0.045, max: 0.19, about: 'Thickness of the rounded coloured lip relative to the bubble.' },
    veins: { default: 0.043, min: 0.024, max: 0.078, about: 'Thickness of each snow crystal branch relative to its shell.' },
    highlight: { default: 0.085, min: 0.04, max: 0.14, about: 'Width of the curved window reflection on the film.' },
  },
  variants: {
    sherbet: {
      about: 'Pack pink, lime and mango bubbles into a bright cluster for a puzzle combo.',
      colors: ['#ff4b9a', '#59e9af', '#ffb53a', '#fffce5'], params: { count: 8, spacing: 0.93, rim: 0.16 },
    },
    deepFreeze: {
      about: 'Three thick blue shells snap into chunky ice crystals for a heavy freeze.',
      colors: ['#3189ff', '#573ad9', '#62e6fa', '#efffff'], params: { count: 3, radius: 1.05, freeze: 0.32, veins: 0.074 },
    },
    dew: {
      about: 'Small glassy beads frost over slowly with delicate branches for a cold morning.',
      speed: 0.75, params: { radius: 0.63, spacing: 1.25, growth: 1, freeze: 0.86, veins: 0.027, rim: 0.055 },
    },
  },
  build(fx) {
    const p = fx.p;
    const count = Math.round(p.count);
    const flat = fx.look.solid > 0 ? 1 : 0;
    const radius = p.radius * Math.sqrt(fx.intensity);
    const phase = TAU * fx.rand.next();
    const tones = ['primary', 'secondary', 'accent'] as const;
    const chill = p.growth * 0.58;
    for (let i = 0; i < count; i++) {
      const angle = phase + (i - 1) * TAU / (count - 1);
      const r = radius * (i === 0 ? 1 : (i % 2 ? 0.55 : 0.35) + 0.09 * fx.rand.next());
      const gap = i === 0 ? 0 : (radius + r) * p.spacing;
      const pos: [number, number] = [gap * Math.cos(angle), gap * Math.sin(angle)];
      const at = i * 0.037;
      const dur = 2.02 - at - i * 0.013;
      const size = (u: number) => {
        const t = u * dur;
        const open = smooth(t / p.growth);
        return r / 0.9 * open * smooth((dur - t) / 0.39);
      };
      const frost = (u: number) => smooth((dur * u - chill) / p.freeze);
      const crystal = (u: number) => {
        const start = chill + p.freeze * 0.38;
        return smooth((dur * u - start) / (dur - 0.38 - start));
      };
      const bearing = (fx.rand.next() - 0.5) * 1.15;
      const color = tones[i % 3]!;
      const color2 = tones[(i + 1) % 3]!;
      const shell = { pos, at, dur, size, color, color2, color3: 'core' } as const;
      fx.shape(soapFilm, {
        ...shell, name: i === 0 ? 'centerBubble' : 'satellites', glow: 0.08,
        p: { lip: p.rim, flat, highlight: p.highlight, tilt: u => bearing * 0.36 * (1 - frost(u)) },
      });
      fx.shape(rimeFront, {
        ...shell, name: 'frost', color2: i % 3 === 2 ? 'primary' : 'accent',
        p: { bearing, frost, crystal, vein: p.veins, flat, lip: p.rim }, glow: 0.16,
      });
    }
    fx.sound('pop', { at: p.growth * 0.34 });
    fx.sound('sparkle', { at: chill + p.freeze * 0.52 });
  },
});
