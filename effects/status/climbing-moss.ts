import { defineEffect, ease, keys } from '../../core/index.ts';
import { mossGaiter, mossTips } from '../../shapes/climbing-moss.ts';

const smooth = (t: number) => ease.smooth(Math.min(1, Math.max(0, t)));

export default defineEffect({
  id: 'status.climbing-moss',
  title: 'Green moss climbing up legs',
  category: 'status',
  use: 'Place between the feet when creeping moss slows a character, hiding the boots over existing leg art.',
  find: {
    en: ['green moss climbing up legs', 'moss creeping over boots', 'overgrown ankles', 'forest snare', 'mossy shins', 'plant slow debuff'],
    zh: ['绿苔爬上双腿', '青苔蔓延', '靴子长满苔藓', '苔藓缠脚', '植物减速'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: 2.4,
  extent: 1.24,
  extentMax: 1.58,
  center: [0, 0.92],
  kind: 'creep',
  objects: ['boots'],
  params: {
    stance: { default: 0.44, min: 0.39, max: 0.64, about: 'Distance from each shin to the centre of the stance.' },
    height: { default: 1, min: 0.76, max: 1.24, about: 'Height of the legs measured from the soles in half lengths.' },
    reach: { default: 0.79, min: 0.46, max: 0.97, about: 'Fraction of the boots that the moss covers at its peak.' },
    climb: { default: 1.26, min: 0.86, max: 1.55, about: 'Seconds for the growing front to reach its highest point.' },
    pile: { default: 0.065, min: 0.03, max: 0.105, about: 'Thickness of the moss cushions around the boot edges.' },
    grain: { default: 7, min: 4, max: 12, about: 'Number of moss clumps per unit of surface.' },
    shoots: { default: 4, min: 2, max: 5, about: 'Number of new tufts unfurling along each shin.' },
    leafSize: { default: 0.15, min: 0.08, max: 0.17, about: 'Half length of the longest leaf on a new tuft.' },
    spores: { default: 10, min: 4, max: 18, about: 'Number of spores shaken loose on each side.' },
  },
  variants: {
    bog: { about: 'A deep green ankle mat with broad tufts for a shallow swamp.',
      colors: ['#87bd34', '#245338', '#d4dd63'], params: { reach: 0.47, grain: 4, pile: 0.1, leafSize: 0.16, shoots: 4 } },
    frost: { about: 'Fine icy lichen rapidly covers the whole leg in a winter trap.',
      colors: ['#64d9df', '#324478', '#c0faff'], params: { reach: 0.96, climb: 0.9, grain: 12, leafSize: 0.085 }, parts: { spores: { off: true } } },
    bloom: { about: 'Thick amber growth releases a cloud of spores as a fungal curse takes hold.',
      colors: ['#e6912a', '#64294d', '#fff085'], params: { shoots: 5, spores: 18, leafSize: 0.165, pile: 0.1, climb: 1.5 } },
  },
  build(fx) {
    const { stance, height, reach, climb, pile, grain, shoots, leafSize, spores } = fx.p as
      Record<'stance' | 'height' | 'reach' | 'climb' | 'pile' | 'grain' | 'shoots' | 'leafSize' | 'spores', number>;
    const k = Math.sqrt(fx.intensity);
    const h = height * k;
    const duration = fx.duration;
    const life = (u: number) => smooth(u / 0.085) * smooth((0.95 - u) / 0.19);
    const count = Math.round(shoots);
    for (const side of [-1, 1]) {
      const mid = side * stance * k;
      const phase = fx.rand.range(0.1, 14);
      const lag = side > 0 ? 0.105 : 0.025;
      const crown = reach * 1.8 * fx.rand.range(0.93, 1.02);
      const front = (u: number) => -1.29 + (crown + 0.37) * smooth((u * duration - lag) / climb) * smooth((0.91 - u) / 0.18);
      const width = (u: number) => 0.68 * k * life(u);
      const length = (u: number) => h * life(u);
      const position = (u: number): [number, number] => [mid, length(u) * 0.926];
      fx.shape(mossGaiter, {
        name: 'boots', pos: position, size: [width, length], color: 'secondary', color2: 'accent', color3: 'core',
        p: { side, coat: 0 },
      });
      fx.shape(mossGaiter, {
        name: 'carpet', pos: position, size: [width, length], color: fx.recoloured('carpet') ? 'primary' : 'good',
        color2: 'secondary', color3: 'accent', p: { side, coat: 1, front, pile, grain, phase },
      });
      for (let i = 0; i < count; i++) {
        const level = (i + fx.rand.range(0.22, 0.77)) / count;
        const y = -0.85 + level * (crown - 0.15);
        const sign = i % 2 === 0 ? 1 : -1;
        const x = -0.09 * y - 0.035 + sign * fx.rand.range(0.11, 0.2) + (i === 0 ? 0.11 : 0);
        const angle = -sign * side * fx.rand.range(0.32, 1.02);
        const radius = leafSize * k * fx.rand.range(0.7, 1.13);
        const size = (u: number) => radius * smooth((front(u) - y + 0.13) / 0.29) * life(u);
        fx.shape(mossTips, {
          name: 'shoots', size, rot: angle,
          pos: u => [mid + x * side * k * life(u) - Math.sin(angle) * size(u) * 0.87,
            (y + 0.926) * length(u) + Math.cos(angle) * size(u) * 0.87],
          color: fx.recoloured('shoots') ? 'primary' : 'good', color2: 'secondary', color3: 'core',
          p: { lean: fx.rand.range(-0.25, 0.25) },
        });
      }
      for (const level of [0.26, 0.66]) {
        fx.sprites({
          name: 'spores', sprite: 'mote', from: { shape: 'disc', r: 0.15 * k, at: [mid, h * level * crown] },
          at: lag + climb * (level * 0.7 + 0.2), emit: 0.22, life: [0.32, 0.65], count: Math.ceil(spores * fx.intensity * 0.5),
          dir: side > 0 ? 0.45 : Math.PI - 0.45, spread: 1.3, speed: [0.22 * k, 0.8 * k], gravity: -1.1 * k, drag: 1.4,
          size: [0.026 * k, 0.056 * k], sizeOver: keys([0, 0], [0.22, 1], [0.55, 0.84], [1, 0]),
          color: ['core', 'accent', 'primary'], glow: 0.38,
        });
      }
    }
    fx.sound('hit', { at: 0.18, pitch: 0.72, volume: 0.22 });
  },
});
