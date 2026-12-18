import { defineEffect, keys } from '../../core/index.ts';
import { cleftWood, firstTongue } from '../../shapes/split-log-ignition.ts';

export default defineEffect({
  id: 'fire.split-log-ignition',
  title: 'Split log ignition',
  category: 'fire',
  use: 'Place at the middle of a split log as the first flame catches at the cut end and climbs the grain.',
  find: {
    en: ['first flame climbs split log', 'kindling catches fire', 'light firewood', 'campfire ignition', 'flame creeps along wood'],
    zh: ['第一缕火苗沿劈柴爬升', '引燃木柴', '点燃篝火', '火苗沿木纹蔓延', '劈开的原木着火'],
  },
  events: ['spawn'],
  timing: 'once', duration: 1.8, elemental: true,
  extent: 1.58, extentMax: 2.05, center: [0, 0.43],
  kind: 'flame', objects: ['log'],
  params: {
    length: { default: 1.42, min: 1, max: 1.82, about: 'Half the length of the billet, including its cut end.' },
    rise: { default: 0.4, min: 0.17, max: 0.54, about: 'Slope of the cleft from the sawn end to the far tip.' },
    split: { default: 0.055, min: 0.025, max: 0.095, about: 'Opening of the split and thickness of the hot seam.' },
    height: { default: 1.18, min: 0.72, max: 1.55, about: 'Full reach of the leading flame above the wood.' },
    width: { default: 0.43, min: 0.25, max: 0.56, about: 'Half width of the curling flame at its fullest.' },
    climb: { default: 0.63, min: 0.42, max: 0.75, about: 'Fraction of the play before the flame reaches the far tip.' },
    curl: { default: 0.33, min: 0.09, max: 0.52, about: 'Sideways bend of the flame tip as it flickers.' },
    sparks: { default: 12, min: 4, max: 28, about: 'Number of flecks released as the split catches.' },
  },
  variants: {
    tinder: {
      about: 'A low, slow flame tests a short stick of tinder with only a few sparks.',
      params: { length: 1.05, height: 0.73, width: 0.26, climb: 0.75, sparks: 4 }, speed: 0.83,
    },
    resin: {
      about: 'Resin catches in a quick tall flare that spits a spray of gold sparks.',
      colors: ['#ff941d', '#ac3410', '#ffd766', '#fffbd0'], speed: 1.25,
      params: { climb: 0.43, height: 1.53, width: 0.53, sparks: 26, curl: 0.48 },
    },
    witchfire: {
      about: 'A narrow green tongue threads a wide glowing cleft in enchanted wood.',
      colors: ['#38ea96', '#284575', '#87fbd9', '#d8ffbb'],
      params: { width: 0.28, height: 1.42, rise: 0.52, split: 0.09, curl: 0.51 },
    },
  },
  build(fx) {
    const { length, rise, split, height, width, climb, curl, sparks } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const depth = 0.84;
    const close = keys([0, 1], [0.78, 1], [0.88, 0.64], [0.96, 0], [1, 0]);
    const progress = (u: number) => {
      const t = Math.max(0, Math.min(1, (u - 0.035) / (climb - 0.035)));
      return t * t * (3 - 2 * t);
    };
    const along = (s: number) => -0.59 + 1.27 * s;
    const line = (s: number) => depth * (0.115 + rise * along(s) + 0.022 * Math.sin(9 * along(s) + phase));
    fx.shape(cleftWood, {
      name: 'log', dur: fx.duration, size: [u => length * close(u), u => depth * close(u)],
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p: { rise, split, phase },
    });
    fx.ribbon({
      name: 'seam', dur: fx.duration * 0.92, segments: 24,
      path: (s, u) => [length * along(s) * close(u * 0.92), line(s) * close(u * 0.92)],
      head: u => 0.055 + 0.945 * progress(u * 0.92),
      tail: u => Math.max(0.74 * progress(u * 0.92) ** 2, (u - 0.8) * 5),
      width: u => (0.046 + split * 1.35) * k * close(u), taper: s => 0.45 + 0.62 * s,
      color: ['secondary', 'primary', 'accent', 'core'], glow: 0.65,
    });
    // A short second lick stays in the hot groove, trailing the moving front.
    for (const trailing of [true, false]) {
      const envelope = trailing
        ? keys([0, 0], [0.15, 0], [0.33, 0.52], [0.57, 0.38], [0.69, 0.6], [0.83, 0], [1, 0])
        : keys([0, 0.08], [0.1, 0.28], [0.2, 0.55], [0.29, 0.42], [0.49, 0.86], [0.63, 1], [0.77, 0.77], [0.91, 0], [1, 0]);
      const reach = (u: number) => height * 0.5 * k * envelope(u) * (1 + 0.08 * Math.sin(34 * u + phase));
      const breadth = (u: number) => width * k * Math.sqrt(envelope(u)) * (trailing ? 0.76 : 1);
      // Keep room for the soft edge even when the last lick is smaller than a pixel.
      const box = (r: number) => r > 0 ? r * 1.24 + 0.105 : 0;
      const padding = (r: number) => box(r) / Math.max(0.0001, r);
      fx.shape(firstTongue, {
        name: trailing ? 'lick' : 'flame', dur: fx.duration,
        pos: u => {
          const s = progress(u) * (trailing ? 0.68 : 1);
          return [length * along(s) * close(u), line(s) * close(u) + 0.86 * reach(u)];
        },
        size: [u => box(breadth(u)), u => box(reach(u))],
        color: 'secondary', color2: 'primary', color3: trailing ? 'accent' : 'core', glow: 0.32,
        p: {
          curl, phase: u => phase + (trailing ? 2 : 0) + u * 21,
          padX: u => padding(breadth(u)), padY: u => padding(reach(u)),
        },
      });
    }
    // Release loose flecks at the moving front, not all from the same point.
    const fleck = 1 / Math.sqrt(fx.look.chunk);
    for (let i = 0; i < 4; i++) {
      const s = progress(climb * (i + 1) / 4);
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: climb * fx.duration * (i + 1) / 4,
        from: { shape: 'disc', r: width * 0.48, at: [length * along(s), line(s) + height * 0.28] },
        count: sparks * fx.intensity / 4, emit: 0.12, life: [0.19, 0.3],
        dir: 1.58, spread: 2.12, speed: [1.6, 3.2], drag: 1.3, gravity: -3.4,
        size: [0.054 * fleck, 0.091 * fleck], aspect: [1.35, 2.45], sizeOver: keys([0, 0.4], [0.28, 1], [0.65, 0.75], [1, 0]),
        color: ['core', 'accent', 'primary'], glow: 0.85,
      });
    }
    fx.sound('pop', { at: 0.1, pitch: 1.32, volume: 0.32 });
    fx.sound('whoosh', { at: climb * 0.86, pitch: 0.83, volume: 0.25 });
  },
});
