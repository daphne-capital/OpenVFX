import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { acidType } from '../../shapes/acid-type.ts';

type Controls = 'size' | 'weight' | 'grain' | 'delay' | 'reach' | 'bubbles' | 'dropSize';

export default defineEffect({
  id: 'poison.acid-letter-melt',
  title: 'Acid melting painted letters',
  category: 'poison',
  kind: 'glyph',
  objects: ['paint'],
  use: 'Play at the centre of a warning sign to dissolve the painted word ACID into bubbling runs; choose greenAcid for lime solvent.',
  find: {
    en: ['green acid melting painted letters', 'corroding sign', 'acid eats paint', 'dissolving graffiti', 'dripping toxic lettering', 'melting word'],
    zh: ['绿色酸液融化油漆字', '腐蚀字母', '融化的涂鸦', '酸液滴落', '溶解文字'],
  },
  events: ['level.start', 'checkpoint'],
  timing: 'once', duration: 2.4, elemental: true,
  extent: 2.8, extentMax: 3.65,
  params: {
    size: { default: 1, min: 0.72, max: 1.3, about: 'Size of the whole painted word and the runs hanging from it.' },
    weight: { default: 0.16, min: 0.115, max: 0.195, about: 'Brush radius of the four capitals and thickness of the attached acid.' },
    grain: { default: 0.055, min: 0.01, max: 0.12, about: 'Depth of the bristle marks along each painted contour.' },
    delay: { default: 0.35, min: 0.12, max: 0.7, about: 'Seconds the paint holds before the solvent starts biting.' },
    reach: { default: 0.87, min: 0.4, max: 1.12, about: 'Length of the wet fingers drawn out from the feet of the letters.' },
    bubbles: { default: 7, min: 3, max: 14, about: 'Number of fizzing bubbles released along each dissolving stroke.' },
    dropSize: { default: 0.094, min: 0.055, max: 0.14, about: 'Radius of the drops that break free and the largest bubbles.' },
  },
  variants: {
    greenAcid: { about: 'Lime solvent cuts long runs into dark green paint on a toxic warning sign.',
      colors: ['#93f529', '#14592b', '#dfff91'], params: { bubbles: 11, reach: 1.1, grain: 0.09 } },
    inkBleed: { about: 'Heavy violet ink bleeds out slowly in fat drops with very little foam.',
      colors: ['#ac76fa', '#36135c', '#ffacd9'], speed: 0.78, params: { dropSize: 0.135, bubbles: 3, weight: 0.19, delay: 0.62 } },
    quickEtch: { about: 'A fast orange etch scours thin, dry lettering down to short stubs.',
      colors: ['#ff7627', '#992840', '#ffe594'], speed: 1.4, params: { reach: 0.42, weight: 0.12, grain: 0.11, delay: 0.16 } },
  },
  build(fx) {
    const { size, weight, grain, delay, reach, bubbles, dropSize } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const s = size * (0.85 + 0.15 * k);
    const radius = dropSize * s;
    const dur = 2.14;
    // Use the theme's green for fresh solvent unless an element or a game palette takes over.
    const liquid = (name: string) => fx.look.element || fx.recoloured(name) ? 'primary' as const : 'good' as const;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.3 * s;
      const seed = fx.rand.next();
      const start = delay + 0.08 * i + 0.075 * seed;
      const life = dur - start;
      const bite = (u: number) => clamp01((u * dur - start) / life);
      const p = { letter: i, weight, grain, reach, seed, bite };
      const end = fall(0.91, ease.out);
      const pos = [x, -0.2 * s] as const;
      const box = [0.8 * s, 1.68 * s] as const;
      fx.shape(acidType, { name: 'paint', pos, dur, size: box, color: 'accent', color2: 'secondary', color3: 'primary',
        alpha: end, p: { ...p, coat: 0 } });
      fx.shape(acidType, { name: 'solvent', pos, dur, size: box, color: liquid('solvent'), color2: 'secondary', color3: 'core',
        alpha: end, glow: 0.23, p: { ...p, coat: 1 } });

      // Bubbles break first along the cap, then at the lower, wetter half of the stroke.
      for (let row = 0; row < 2; row++) {
        const y = (0.85 - row * 0.68) * s;
        fx.sprites({ name: 'fizz', sprite: 'ring', at: start + life * (0.1 + row * 0.29), emit: life * 0.23,
          from: { shape: 'line', from: [x - 0.37 * s, y], to: [x + 0.37 * s, y] },
          count: bubbles * 0.5 * fx.intensity, life: [0.24, 0.43], gravity: -4 * s, speed: [0.08 * s, 0.42 * s],
          size: [radius * 0.83, radius * 1.62], sizeOver: keys([0, 0.25], [0.52, 1], [0.83, 0.93], [1, 0]),
          color: [liquid('fizz'), 'core', liquid('fizz')], glow: 0.42 });
      }
      const left = i === 0 ? -0.48 : -0.31;
      const right = i === 0 ? 0.32 : 0.13;
      for (let j = 0; j < 2; j++) {
        const tip = (j === 0 ? 0.68 + 0.55 * seed : 1.21 - 0.54 * seed) * reach;
        const phase = 0.52 + j * 0.09 + 0.085 * fx.rand.next();
        const y = (-0.32 - tip * ease.smooth((phase - 0.06) / 0.71)) * s;
        fx.sprites({ name: 'drops', sprite: 'mote', at: start + life * phase, count: fx.intensity,
          from: { shape: 'point', at: [x + (j === 0 ? left : right) * s, y] }, life: 0.52,
          gravity: 8.3 * s, size: radius * (j === 0 ? 1.18 : 0.93), velocityStretch: 0.32,
          sizeOver: fall(0.44), color: [liquid('drops'), liquid('drops'), 'secondary'], glow: 0.18 });
      }
    }
    fx.sound('rain', { at: delay, volume: 0.38, pitch: 1.55 });
    fx.sound('pop', { at: delay + 0.43, volume: 0.28, pitch: 1.32 });
  },
});
