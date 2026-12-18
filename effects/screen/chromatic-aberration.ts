import { defineEffect, ease, type Fx } from '../../core/index.ts';
import { lateralColour, lensMargin } from '../../shapes/chromatic-aberration.ts';

type Param = 'split' | 'falloff' | 'squeeze' | 'attack' | 'width' | 'edgeLight';

function exposure(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { split, falloff, squeeze, attack, width, edgeLight } = fx.p as Record<Param, number>;
    const centre = 0.017 * Math.sin(fx.rand.angle());
    const gain = Math.sqrt(fx.intensity);
    const margin = calm ? 0.34 + 0.3 * edgeLight : edgeLight;
    const peak = calm ? 0.32 : attack;
    const envelope = (u: number) => u < peak ? ease.outCubic(u / peak) : 1 - ease.smooth((u - peak) / (1 - peak));
    const lens = { centre, falloff, squeeze };
    if (!calm) {
      fx.post(lateralColour, {
        name: 'dispersion', fallback: 'none',
        p: { ...lens, split: u => split * gain * envelope(u) },
      });
    }

    // Give transparent overlays a split contour without adding a second subject.
    for (const [name, color, side] of [
      ['outerFringe', 'accent', 1], ['innerFringe', 'primary', -1], ['dispersion', 'secondary', 0],
    ] as const) {
      fx.post(lensMargin, {
        name, color,
        alpha: u => margin * Math.min(1.2, gain) * envelope(u),
        p: { ...lens, width, offset: u => side * split * 2.6 * (calm ? 0.66 : gain * envelope(u)) },
      });
    }
    fx.sound('hit', { volume: 0.16, pitch: 1.4 });
  };
}

export default defineEffect({
  id: 'screen.chromatic-aberration', title: 'Chromatic aberration', category: 'screen',
  use: 'Play across the screen on a heavy hit to separate red and blue at the edges while keeping the centre in focus.',
  find: {
    en: ['chromatic aberration', 'screen RGB split', 'lens dispersion', 'radial color fringing', 'channel separation', 'chromatic distortion'],
    zh: ['色差', '镜头色散', '全屏色差', 'RGB通道分离', '边缘彩边', '径向色偏'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 0.84, extent: 1,
  kind: 'shimmer', objects: [], needs: ['scene-image'],
  params: {
    split: { default: 0.018, min: 0.005, max: 0.035, about: 'Offset of each outer channel at the side as a fraction of screen height.' },
    falloff: { default: 1.6, min: 0.6, max: 3.8, about: 'Larger exponents confine the separation to the periphery.' },
    squeeze: { default: 1, min: 0.22, max: 1.35, about: 'Vertical response relative to horizontal, low for an anamorphic lens.' },
    attack: { default: 0.15, min: 0.06, max: 0.45, about: 'Fraction of the exposure before the colours reach their widest spacing.' },
    width: { default: 0.04, min: 0.018, max: 0.085, about: 'Thickness of each coloured image margin in screen coordinates.' },
    edgeLight: { default: 0.68, min: 0, max: 0.95, about: 'Brightness of the peripheral traces; 0 for pure channel separation on hosts with a scene image only.' },
  },
  variants: {
    subtle: { about: 'A small, slowly developing lens error confined to the corners.', params: { split: 0.006, falloff: 3.5, attack: 0.4, width: 0.027, edgeLight: 0.46 }, speed: 0.74 },
    anamorphic: { about: 'A horizontal split with cyan and rose fringes on opposite sides of fine detail.', colors: ['#22ecff', '#7755c6', '#ff426a'], params: { squeeze: 0.23, split: 0.029, falloff: 0.85, width: 0.071, edgeLight: 0.91 } },
    impact: { about: 'A short, broad separation that reaches well into the frame on impact.', params: { split: 0.033, falloff: 0.78, attack: 0.08, width: 0.068, edgeLight: 0.89 }, speed: 1.5 },
  },
  build: exposure(false), reduced: exposure(true),
});
