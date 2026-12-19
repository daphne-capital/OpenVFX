import { defineEffect, ease, fade } from '../../core/index.ts';
import { midairCloth } from '../../shapes/midair-cloth.ts';

const duration = 2.4;
const smooth = (v: number) => ease.smooth(Math.min(1, Math.max(0, v)));

export default defineEffect({
  id: 'wind.midair-cloth-dye',
  title: 'Cloth changing colour in midair',
  category: 'wind',
  use: 'Place at the centre of a silk toss when a spell dyes the fabric as it floats, using blue for a blue handkerchief trick.',
  find: {
    en: ['cloth turning blue in air', 'silk handkerchief colour change', 'dye swept across floating fabric', 'magic scarf trick', 'fluttering cloth changing color'],
    zh: ['布在空中变蓝', '丝巾变色魔术', '飘动的手帕染色', '染料浸透布料'],
  },
  events: ['spell.cast'],
  timing: 'once', duration, extent: 2.35, extentMax: 3.15,
  kind: 'sweep', objects: ['cloth'], elemental: true,
  params: {
    span: { default: 1.47, min: 0.96, max: 1.8, about: 'Half span of the billowing silk in units.' },
    depth: { default: 0.91, min: 0.54, max: 1.15, about: 'Depth of the cloth relative to its span.' },
    curl: { default: 1, min: 0.38, max: 1.3, about: 'Depth of the waves travelling through the hem.' },
    flutter: { default: 1.36, min: 0.55, max: 2.1, about: 'Number of ripples passing a corner during the toss.' },
    sway: { default: 0.43, min: 0.12, max: 0.74, about: 'Sideways excursion of the floating silk in units.' },
    soak: { default: 0.44, min: 0.24, max: 0.58, about: 'Fraction of the toss spent spreading the dye.' },
    seam: { default: 0.093, min: 0.055, max: 0.18, about: 'Inset of the woven border from the cloth edge.' },
    flecks: { default: 24, min: 8, max: 48, about: 'Number of loose dye flecks shaken off the silk.' },
  },
  variants: {
    blue: { about: 'A pale silk square turns deep blue for a sleight of hand reveal.',
      colors: ['#196fff', '#112e98', '#ffca80', '#fff9ee'], params: { depth: 1.1, soak: 0.34, curl: 1.18 } },
    sash: { about: 'A narrow sash dances briskly through a spray of dye.',
      speed: 1.27, params: { span: 1.76, depth: 0.54, sway: 0.68, flutter: 2, flecks: 42 } },
    slowWash: { about: 'A broad, gently rocking cloth absorbs a slow wash of jade.',
      speed: 0.79, colors: ['#18bf99', '#074755', '#e78577', '#fff1db'], params: { curl: 0.51, flutter: 0.68, soak: 0.58, flecks: 9 } },
  },
  build(fx) {
    const { span, depth, curl, flutter, sway, soak, seam, flecks } = fx.p as
      Record<'span' | 'depth' | 'curl' | 'flutter' | 'sway' | 'soak' | 'seam' | 'flecks', number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.2 : 1;
    const start = fx.rand.range(-1.1, 1.1);
    const phase = (u: number) => start + u * flutter * motion * 2 * Math.PI;
    const open = (u: number) => smooth(u / 0.15) * smooth((0.96 - u) / 0.2);
    const size = (u: number) => span * k * open(u);
    const fold = (u: number) => 1 - 0.64 * motion * smooth((u - 0.74) / 0.17);
    const centre = (u: number): [number, number] => [
      sway * motion * Math.sin(6.28 * u + start),
      motion * (0.72 * Math.sin(Math.PI * u) - 0.43 + 0.09 * Math.sin(phase(u))),
    ];
    const front = (u: number) => 3 * smooth((u - 0.17) / soak) - 1.5;
    for (const dyed of [0, 1]) {
      fx.shape(midairCloth, {
        name: dyed ? 'dye' : 'cloth', dur: duration, pos: centre,
        size: [size, u => size(u) * depth * fold(u) * (0.93 + 0.07 * Math.cos(phase(u)))],
        rot: u => 0.18 + motion * (0.33 * Math.sin(u * 7.6 + start) - 0.16 * Math.cos(phase(u))),
        color: 'primary', color2: dyed ? 'secondary' : 'accent', color3: 'core', glow: 0,
        p: { phase, curl, dyed, front, seam },
      });
    }

    // Three small puffs trail the advancing wash rather than the centre of the toss.
    for (let i = 0; i < 3; i++) {
      const u = 0.17 + soak * (0.31 + 0.19 * i);
      const [x, y] = centre(u);
      fx.sprites({
        name: 'flecks', at: u * duration, emit: 0.11, count: fx.intensity * flecks / 3,
        from: { shape: 'disc', at: [x + (i - 1) * span * 0.51, y], r: span * 0.44 },
        sprite: 'mote', life: [0.34, 0.62], speed: [0.74, 1.86], drag: 1.2, gravity: 1.5,
        size: [0.038 * k, 0.078 * k], sizeOver: fade(0.13, 0.56),
        color: ['core', 'primary', 'primary', 'secondary'], glow: 0.34,
      });
    }
    fx.sound('whoosh', { at: 0.07, volume: 0.26, pitch: 1.24 });
    fx.sound('whoosh', { at: duration * (0.17 + 0.56 * soak), volume: 0.18, pitch: 1.75 });
  },
});
