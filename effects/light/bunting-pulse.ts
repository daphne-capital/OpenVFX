import { defineEffect, keys, TAU } from '../../core/index.ts';
import { buntingBulbs, buntingCord, pennant } from '../../shapes/bunting-pulse.ts';

export default defineEffect({
  id: 'light.bunting-pulse',
  title: 'Fast light pulses on bunting',
  category: 'light',
  use: 'Centre above a festival entrance or finish line to send quick waves of light along a string of pennants.',
  find: {
    en: ['fast light pulses on bunting', 'chasing lights on party flags', 'blinking pennant garland', 'festival string lights', 'illuminated finish line flags'],
    zh: ['彩旗灯光快速脉冲', '三角旗流水灯', '节日彩旗灯串', '终点线彩旗闪光'],
  },
  events: ['objective'],
  timing: 'loop', duration: 2, release: 0.54,
  extent: 3.3, extentMax: 4.3,
  kind: 'glow', objects: ['cord', 'flags'],
  elemental: true,
  params: {
    span: { default: 5.6, min: 4.2, max: 7.2, about: 'Distance in units between the two ends of the string.' },
    sag: { default: 0.85, min: 0.24, max: 1.36, about: 'Drop in units from the anchors to the middle of the cord.' },
    count: { default: 7, min: 4, max: 10, about: 'Number of pennants with a light at each seam.' },
    length: { default: 1.02, min: 0.63, max: 1.42, about: 'Length of each flag from its hem to the tip in units.' },
    breadth: { default: 0.87, min: 0.55, max: 0.98, about: 'Share of each gap filled by the flag fabric.' },
    beats: { default: 5, min: 2, max: 6, about: 'Pulses passing each bulb every two seconds.' },
    radius: { default: 0.62, min: 0.38, max: 0.88, about: 'Reach of the rays around each light in units.' },
    waves: { default: 1.6, min: 0.68, max: 2.45, about: 'Number of light waves stretched along the garland.' },
  },
  variants: {
    market: {
      about: 'A deep swag of long saffron and rose flags with a leisurely wave for a night market.',
      colors: ['#ffb628', '#b52b56', '#ff7041', '#fff4bb'],
      params: { count: 5, sag: 1.3, length: 1.35, beats: 2, waves: 0.76 },
    },
    finishLine: {
      about: 'A taut band of short alternating flags with a double chase for a race finish.',
      colors: ['#30c9ff', '#3249b7', '#fff675', '#ffffff'],
      params: { span: 7, sag: 0.25, count: 10, length: 0.68, beats: 6, waves: 2 },
    },
    fairyLights: {
      about: 'Bare lights trace a dense teal and violet swag over existing decorations.',
      colors: ['#8d47ef', '#442494', '#0caa9e', '#e5ffff'],
      params: { span: 5.8, count: 10, radius: 0.85, waves: 1.8, sag: 1.14 }, parts: { flags: { off: true } },
    },
  },
  build(fx) {
    const { span, sag, count, length, breadth, beats, radius, waves } = fx.p as Record<
      'span' | 'sag' | 'count' | 'length' | 'breadth' | 'beats' | 'radius' | 'waves', number>;
    const n = Math.round(count);
    const step = span / n;
    const start = fx.rand.next();
    const cycles = fx.reduced ? 1 : Math.round(beats);
    const curve = (s: number) => length * 0.5 + sag * ((2 * s - 1) ** 2 - 0.5);
    const dim = keys([0, 1], [0.4, 0], [1, 0]);
    const fold = keys([0, 1], [0.15, 0.98], [0.76, 0], [1, 0]);
    const power = Math.sqrt(fx.intensity);
    const colors = ['primary', 'accent', 'secondary'] as const;
    const lamps = Array.from({ length: n }, (_, i) => {
      const s = (i + 0.5) / n;
      const phase = fx.rand.angle();
      const pulse = (u: number) => {
        const crest = 0.5 + 0.5 * Math.cos(TAU * (cycles * u + start - s * waves));
        return fx.reduced ? 0.38 + 0.25 * crest : crest ** 2;
      };
      return { s, x: span * (s - 0.5), y: curve(s), phase, pulse };
    });

    for (const [i, { s, x, y, phase, pulse }] of lamps.entries()) {
      const drop = length * (0.94 + 0.12 * fx.rand.next());
      const height = drop * 1.05 + 0.45 * sag / n;
      fx.shape(pennant, {
        name: 'flags', pos: [x, y], size: [step / 2, height],
        color: colors[i % 3]!, color2: colors[(i + 2) % 3]!, color3: 'core', glow: 0,
        p: {
          slope: 2 * sag * (2 * s - 1) / (n * height), bend: sag / (n * n * height),
          drop: drop / height, breadth, pulse,
          flutter: u => (fx.reduced ? 0.03 : 0.16) * Math.sin(TAU * u + phase),
        },
        close: { size: fold, p: { pulse: dim } },
      });
    }
    const phase = (u: number) => cycles * u + start;
    const reach = radius * power;
    fx.shape(buntingCord, {
      name: 'cord', pos: [0, length / 2], size: [span * 0.56, sag / 2 + 0.25],
      color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
      p: { span, sag, phase, waves, gauge: (fx.look.theme.pixel > 0 ? 0.15 : 0.105) * breadth },
      close: { size: fold, p: { gauge: fold } },
    });
    fx.shape(buntingBulbs, {
      name: 'lights', pos: [0, length / 2], size: [span / 2 - step / 2 + reach, sag / 2 + reach],
      color: 'primary', color2: fx.look.backdrop === 'light' ? 'accent' : 'core', color3: 'secondary',
      glow: fx.look.solid ? 0 : 0.84,
      p: { span, sag, phase, waves, count: n, radius: reach, calm: fx.reduced ? 1 : 0 },
      close: { size: dim, p: { radius: dim } },
    });
    fx.sound('sparkle', { volume: 0.16, pitch: 1.2 });
  },
});
