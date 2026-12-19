import { defineEffect } from '../../core/index.ts';
import { lensConfetti } from '../../shapes/lens-confetti.ts';

export default defineEffect({
  id: 'screen.lens-confetti',
  title: 'Fading confetti on the lens',
  category: 'screen',
  use: 'Play over the camera after a victory burst to leave flecks of paper on the glass that fade in place.',
  find: {
    en: ['fading confetti flecks on lens', 'paper confetti stuck to camera', 'victory screen paper scraps', 'confetti lens overlay'],
    zh: ['镜头上渐隐的彩纸屑', '彩纸贴在镜头上', '胜利彩屑屏幕特效'],
  },
  events: ['victory'],
  timing: 'once',
  duration: 1.6,
  extent: 4,
  kind: 'motes',
  objects: [],
  params: {
    density: { default: 0.62, min: 0.3, max: 0.95, about: 'Share of landing spots that catch a piece of paper.' },
    size: { default: 1, min: 0.72, max: 1.35, about: 'Length of the paper cuts relative to their spacing.' },
    width: { default: 0.5, min: 0.32, max: 0.68, about: 'Width of the paper across the cut.' },
    curl: { default: 0.26, min: 0.04, max: 0.48, about: 'Bow of the paper along its long edge.' },
    hold: { default: 0.28, min: 0.14, max: 0.49, about: 'Fraction of the play before the first flecks begin to fade.' },
    flutter: { default: 0.85, min: 0.15, max: 1.2, about: 'Amount the pieces turn and unfold as they meet the glass.' },
  },
  variants: {
    tissue: { about: 'A few broad pastel squares cling to the camera after a gentle pop.',
      colors: ['#ff84a9', '#88e9ce', '#ffc34f'], params: { density: 0.35, width: 0.66, size: 1.28, flutter: 0.3 } },
    streamers: { about: 'Long narrow foil curls in jewel colours linger after a parade.',
      colors: ['#ff306e', '#407aff', '#ffcd36'], params: { width: 0.32, size: 1.32, curl: 0.48, hold: 0.46 } },
    quickCut: { about: 'Fine paper chaff clears quickly so play can resume.',
      speed: 1.45, params: { density: 0.92, size: 0.75, hold: 0.15, curl: 0.06 } },
  },
  build(fx) {
    const { density, size, width, curl, hold, flutter } = fx.p as Record<
      'density' | 'size' | 'width' | 'curl' | 'hold' | 'flutter', number>;
    const weight = Math.sqrt(fx.intensity);
    // Fade the whole sheet as the last pieces let go, independently of the staggered per-cut masks.
    const alpha = (u: number): number => {
      const t = Math.max(0, Math.min(1, (u - hold - 0.24) / (0.72 - hold)));
      return 1 - t * t * (3 - 2 * t);
    };
    const paper = { density: Math.min(1, density * weight), size: size * Math.sqrt(weight),
      width, curl, hold, flutter: fx.reduced ? 0 : flutter, flat: fx.look.solid };
    fx.post(lensConfetti, {
      name: 'snips', color: 'secondary', color2: 'accent', color3: 'core', dur: 1.29,
      alpha, p: { ...paper, seed: fx.rand.range(1, 57), rows: 7.6, size: paper.size * 1.04, width: width * 1.1 },
    });
    fx.post(lensConfetti, {
      name: 'strips', color: 'accent', color2: 'secondary', color3: 'core', at: 0.065, dur: 1.44,
      alpha, p: { ...paper, seed: fx.rand.range(1, 57), rows: 5.1, width: width * 0.78, curl: curl * 1.45 },
    });
    fx.post(lensConfetti, {
      name: 'chips', color: 'primary', color2: 'secondary', color3: 'core', at: 0.12, dur: 1.48,
      alpha, p: { ...paper, seed: fx.rand.range(1, 57), rows: 4.3, width: width * 1.08 },
    });
    fx.sound('pop', { volume: 0.32, pitch: 1.38 });
  },
});
