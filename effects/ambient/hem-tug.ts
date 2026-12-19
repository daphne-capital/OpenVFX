import { defineEffect, ease } from '../../core/index.ts';
import { pulledHem } from '../../shapes/pulled-hem.ts';

export default defineEffect({
  id: 'ambient.hem-tug', category: 'ambient', title: 'Cloth hem pulling straight down',
  use: 'Place at the resting lower edge of a garment or hanging cloth when a downward tug pulls the folds taut.',
  find: {
    en: ['cloth hem pulling straight down', 'tug skirt hem down', 'fabric pulled taut', 'straighten hanging drape', 'downward pull on a stitched edge'],
    zh: ['布料下摆向下拉直', '向下扯衣角', '拉紧裙摆', '布边绷直', '垂布褶皱拉平'],
  },
  events: ['hit.light'], timing: 'once', duration: 1.5, extent: 1.65, extentMax: 2.15,
  kind: 'deform', objects: ['cloth'],
  params: {
    span: { default: 1.6, min: 1.05, max: 2.1, about: 'Half-width of the hanging fabric in units.' },
    length: { default: 1.55, min: 1.1, max: 2.05, about: 'Vertical scale of the panel and its travel.' },
    pull: { default: 0.73, min: 0.4, max: 0.86, about: 'Downward stroke as a fraction of the vertical scale.' },
    beat: { default: 0.34, min: 0.2, max: 0.47, about: 'Share of the play spent drawing the hem down.' },
    folds: { default: 5, min: 3, max: 8, about: 'Number of pleats across the cloth.' },
    slack: { default: 0.12, min: 0.055, max: 0.17, about: 'Depth of the loose scallops before tension reaches the corners.' },
    binding: { default: 0.18, min: 0.11, max: 0.24, about: 'Depth of the folded border relative to the panel scale.' },
    stitches: { default: 19, min: 10, max: 28, about: 'Number of visible running stitches along the binding.' },
  },
  variants: {
    linen: { about: 'A wide linen sheet straightens slowly in three broad folds.', colors: ['#e8d5ac', '#826451', '#af6046'], params: { span: 2.05, folds: 3, beat: 0.46, binding: 0.12 } },
    pennant: { about: 'A long narrow pennant snaps down with a heavy contrasting edge.', colors: ['#be3042', '#501938', '#f7b94c'], params: { span: 1.08, length: 2, binding: 0.21, beat: 0.22, pull: 0.85 } },
    pleated: { about: 'A short pleated skirt opens out of tight ripples with fine stitching.', colors: ['#428a9b', '#173a63', '#a7eadb'], params: { folds: 8, slack: 0.16, length: 1.18, stitches: 26, pull: 0.51 } },
  },
  build(fx) {
    const { span, length, pull, beat, folds, slack, binding, stitches } = fx.p as Record<
      'span' | 'length' | 'pull' | 'beat' | 'folds' | 'slack' | 'binding' | 'stitches', number>;
    const phase = fx.rand.angle();
    const skew = fx.rand.range(-0.12, 0.12);
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const progress = (u: number) => Math.min(1, Math.max(0, (u - 0.095) / beat));
    const draw = (u: number) => calm ? 0.54 + 0.46 * ease.smooth(progress(u)) : ease.smooth(progress(u));
    const relax = (u: number) => Math.max(0, (u - 0.095 - beat) / 0.22);
    const settle = (u: number) => calm ? 0 : Math.sin(6.28 * relax(u)) * Math.exp(-3.2 * relax(u));
    const close = (u: number) => ease.smooth(Math.min(1, Math.max(0, (u - 0.71) / 0.265)));
    // Close into the lower seam, not back up towards the fixed corners.
    const panel = {
      size: [(u: number) => span * k * (1 - close(u) ** 3), (u: number) => length * k * (1 - close(u))] as const,
      pos: (u: number): [number, number] => [0, -pull * length * k * close(u)],
      dur: fx.duration, glow: 0,
    };
    const p = {
      phase, skew, draw, settle, pull, folds: Math.round(folds), slack, stitches: Math.round(stitches),
      binding: (u: number) => binding * (1 + 2.4 * close(u) ** 2),
    };
    fx.shape(pulledHem, { ...panel, name: 'cloth', color: 'primary', color2: 'secondary', color3: 'core', p: { ...p, layer: 0 } });
    fx.shape(pulledHem, { ...panel, name: 'pleats', color: 'secondary', color2: 'primary', color3: 'core', p: { ...p, layer: 1 } });
    fx.shape(pulledHem, { ...panel, name: 'binding', color: 'accent', color2: 'secondary', color3: 'primary', p: { ...p, layer: 2 } });
    fx.shape(pulledHem, { ...panel, name: 'stitches', color: 'core', color2: 'accent', p: { ...p, layer: 3 } });
    fx.sound('hit', { at: (0.095 + beat) * fx.duration, pitch: 0.85, volume: 0.12 });
  },
});
