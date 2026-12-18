import { defineEffect } from '../../core/index.ts';
import { canvasSack } from '../../shapes/canvas-sack.ts';

export default defineEffect({
  id: 'pickup.canvas-sack-fill',
  title: 'Canvas sack filling up slowly',
  category: 'pickup',
  use: 'Place the grain source over a harvest reward to show a crumpled canvas sack filling beneath it.',
  find: {
    en: ['canvas sack filling up slowly', 'grain pouring into a bag', 'burlap sack swelling', 'wheat harvest reward', 'fill a cloth pouch'],
    zh: ['帆布袋慢慢装满', '谷物倒入麻袋', '粮袋鼓起', '小麦丰收', '装满布袋'],
  },
  events: ['pickup.coin'],
  timing: 'once',
  duration: 4,
  center: [0, -1.41],
  extent: 1.65,
  extentMax: 1.85,
  kind: 'grains',
  objects: ['canvas', 'opening'],
  params: {
    count: { default: 112, min: 56, max: 192, about: 'Number of kernels in the pour.' },
    kernel: { default: 0.055, min: 0.038, max: 0.078, about: 'Half-width of each tumbling kernel.' },
    mouth: { default: 0.39, min: 0.31, max: 0.47, about: 'Width of the rolled opening relative to the sack.' },
    girth: { default: 0.61, min: 0.51, max: 0.77, about: 'How far the bottom spreads under the load.' },
    rise: { default: 0.48, min: 0.32, max: 0.6, about: 'How far the folds straighten as the bag fills.' },
    heap: { default: 0.21, min: 0.12, max: 0.29, about: 'Height of grain heaped above the rim.' },
    pour: { default: 2.65, min: 1.85, max: 2.85, about: 'Seconds spent pouring before the last kernels settle.' },
  },
  variants: {
    harvest: { about: 'A broad golden wheat sack with a high crown of grain for a bumper crop.', colors: ['#d9a965', '#77422b', '#ffcf4b', '#fff1b5'], params: { girth: 0.75, heap: 0.28, count: 170 } },
    seedPouch: { about: 'A small green seed pouch receiving a quick measure of fine seeds.', scale: 0.76, colors: ['#76b583', '#235451', '#ffda88'], params: { kernel: 0.041, mouth: 0.32, girth: 0.53, pour: 1.95 } },
    coffee: { about: 'A tall narrow canvas bag filling with a sparse stream of large coffee beans.', colors: ['#e4c49c', '#995438', '#572d25', '#cb8858'], params: { rise: 0.59, count: 67, kernel: 0.076, heap: 0.13 } },
  },
  build(fx) {
    const { count, kernel, mouth, girth, rise, heap, pour } = fx.p;
    const unfold = (u: number) => {
      const enter = Math.min(1, u / 0.066);
      const exit = Math.min(1, (1 - u) / 0.135);
      return 1.75 * (1 - (1 - enter) ** 3) * exit * exit * (3 - 2 * exit);
    };
    const load = (u: number) => Math.min(1, Math.max(0, (4 * u - 0.42) / pour));
    const fabric = { load, mouth, girth, rise, heap, lean: (u: number) => -0.075 * (1 - load(u)) };
    fx.shape(canvasSack, {
      name: 'opening', dur: 4, pos: [0, -1.41], size: unfold, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { ...fabric, pass: 0 },
    });
    fx.shape(canvasSack, {
      name: 'heap', dur: 4, pos: [0, -1.41], size: unfold, color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      p: { ...fabric, pass: 1 },
    });
    // The lip rises during the pour. Shorten each successive fall so the stream
    // finishes just inside the bag rather than carrying on through its base.
    for (let i = 0; i < 8; i++) {
      const fraction = i / 8;
      const life = Math.sqrt(2 * (1.83 - 1.75 * rise * fraction) / 19);
      fx.sprites({
        name: 'kernels', sprite: 'mote', at: 0.11 + fraction * pour, emit: pour / 8,
        dir: 0, spread: Math.PI * 2,
        count: count * fx.intensity / 8, life, speed: [0.12, 0.53], gravity: 19,
        size: [kernel * 0.76, kernel * 1.21], sizeOver: u => Math.min(1, u * 8, (1 - u) * 9),
        aspect: [1.1, 1.8], color: ['core', 'accent', 'accent'], glow: 0.08,
      });
    }
    fx.shape(canvasSack, {
      name: 'canvas', dur: 4, pos: [0, -1.41], size: unfold, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...fabric, pass: 2 },
    });
    fx.sound('pickup' as Parameters<typeof fx.sound>[0], { at: 0.42 + pour });
  },
});
