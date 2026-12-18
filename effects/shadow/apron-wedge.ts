import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { apronWedge } from '../../shapes/apron-wedge.ts';

const params = {
  width: { default: 2.3, min: 1.7, max: 2.9, about: 'Half width of the paved apron in world units.' },
  length: { default: 2.1, min: 1.6, max: 3, about: 'Half length of the projected ground patch.' },
  spread: { default: 0.64, min: 0.32, max: 0.78, about: 'Width of the fully opened shadow at the near end.' },
  skew: { default: 0.08, min: -0.24, max: 0.24, about: 'Sideways displacement of the broad end of the wedge.' },
  approach: { default: 0.62, min: 0.38, max: 0.76, about: 'Fraction of the play before the shadow reaches its full spread.' },
  penumbra: { default: 0.095, min: 0.045, max: 0.19, about: 'Thickness of the lighter fringe at the moving edge.' },
  bays: { default: 5, min: 3, max: 9, about: 'Number of concrete bays along the apron.' },
  stripe: { default: 0.043, min: 0.024, max: 0.076, about: 'Thickness of the taxi lines and threshold paint.' },
};

function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function build(fx: Fx<keyof typeof params>, calm = false) {
  const { width, length, spread, skew, approach, penumbra, bays, stripe } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const angle = skew + fx.rand.sign() * 0.036;
  const open = (u: number) => smooth((u - 0.04) / (approach - 0.04));
  const presence = (u: number) => smooth(u / 0.15) * (1 - smooth((u - 0.72) / 0.22));
  const ground = {
    space: 'ground' as const, dur: fx.duration, glow: 0,
    size: [(u: number) => width * k * presence(u), (u: number) => length * k * presence(u)] as const,
  };
  const projection = {
    bays: Math.round(bays), paint: stripe, edgeSize: penumbra,
    depth: (u: number) => calm ? 1.1 : 0.035 + 1.1 * smooth((u - 0.055) / (approach * 0.78)),
    fan: (u: number) => spread * (calm ? 0.78 + 0.22 * open(u) : 0.09 + 0.91 * open(u)),
    drift: (u: number) => angle * (calm ? 1 : open(u)),
  };
  fx.shape(apronWedge, { ...ground, name: 'apron', color: 'primary', color2: 'secondary', color3: 'accent',
    p: { ...projection, layer: 0 } });
  fx.shape(apronWedge, { ...ground, name: 'penumbra', color: 'primary', color2: 'secondary', color3: 'accent',
    p: { ...projection, layer: 2, shade: 0.59 } });
  fx.shape(apronWedge, { ...ground, name: 'wedge', color: 'secondary', color2: 'primary', color3: 'accent',
    p: { ...projection, layer: 3, shade: 0.23 } });
  fx.shape(apronWedge, { ...ground, name: 'lines', color: 'accent', color2: 'core', color3: 'secondary',
    p: { ...projection, layer: 1 } });
  fx.sound('whoosh', { at: approach * fx.duration * 0.32, pitch: 0.68, volume: 0.38 });
}

export default defineEffect({
  id: 'shadow.apron-wedge',
  title: 'Widening apron shadow',
  category: 'shadow',
  use: 'Place at the center of a paved apron to warn of an incoming aircraft with a widening wedge of shade.',
  find: {
    en: ['dark wedge widening on apron', 'aircraft approach shadow', 'triangular shadow spreading across tarmac', 'runway flyover'],
    zh: ['停机坪上逐渐扩大的楔形暗影', '飞机接近的阴影', '跑道上的三角形投影'],
  },
  events: ['attack.warning'],
  timing: 'once', duration: 1.8, extent: 2.35, extentMax: 3.05,
  kind: 'shadow', objects: ['apron', 'lines'], params,
  variants: {
    lowPass: { about: 'A broad shadow sweeps quickly across a short landing pad.', speed: 1.35, params: { spread: 0.78, length: 1.6, approach: 0.4, penumbra: 0.05 } },
    crosswind: { about: 'A narrow, oblique approach drifts left over a long taxiway.', params: { skew: -0.24, spread: 0.36, length: 2.75, bays: 8 } },
    dusk: { about: 'A slow overflight casts a soft violet shadow across warm sunset pavement.', colors: ['#ffa965', '#6953ae', '#ffe6a5'], speed: 0.8, params: { penumbra: 0.18, approach: 0.74, stripe: 0.068 } },
  },
  build,
  reduced(fx) { build(fx, true); },
});
