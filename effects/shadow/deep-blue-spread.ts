import { defineEffect, ease, fall } from '../../core/index.ts';
import { bluePenumbra } from '../../shapes/blue-penumbra.ts';

const duration = 1.8;

function spread(u: number, opening: number, lag: number) {
  const t = Math.min(1, u / (opening + lag));
  const retreat = Math.max(0, Math.min(1, (u - 0.65 + lag * 0.4) / 0.29));
  return (1 - (1 - t) ** 2) * (1 - ease.smooth(retreat));
}

export default defineEffect({
  id: 'shadow.deep-blue-spread',
  title: 'Deep blue shadow spreading',
  category: 'shadow',
  use: 'Place at the feet of a target as a deep shadow creeps across the ground and draws back into itself.',
  find: {
    en: ['deep blue shadow spreading', 'creeping ground shadow', 'expanding pool of darkness', 'navy penumbra', 'shadow spreading outwards'],
    zh: ['深蓝色阴影蔓延', '地面暗影扩散', '蓝黑色阴影', '暗影侵蚀'],
  },
  events: ['spell.cast'],
  timing: 'once', duration, extent: 2.5, extentMax: 3.4,
  kind: 'shadow', objects: [],
  params: {
    radius: { default: 2.5, min: 1.6, max: 3.4, about: 'Reach of the advancing shadow on the ground.' },
    depth: { default: 0.64, min: 0.38, max: 0.98, about: 'Front to back depth relative to the width.' },
    fingers: { default: 7, min: 4, max: 13, about: 'Number of broad fingers along the leading edge.' },
    reach: { default: 0.15, min: 0.06, max: 0.2, about: 'How far the fingers reach past the body.' },
    opening: { default: 0.52, min: 0.32, max: 0.64, about: 'Fraction of the play spent spreading across the floor.' },
    fringe: { default: 0.13, min: 0.07, max: 0.21, about: 'Width of the outer band of half shadow.' },
    drift: { default: 1.3, min: 0.3, max: 2.6, about: 'How far the edges curl as darkness wells up.' },
  },
  variants: {
    midnight: { about: 'A broad, slow midnight shadow blankets an open space.', colors: ['#184da6', '#091540', '#3a67bc'], params: { depth: 0.88, fingers: 5, opening: 0.64, reach: 0.09 }, speed: 0.75 },
    eclipse: { about: 'A narrow violet shadow races beneath a passing creature.', colors: ['#56359b', '#221345', '#9e71da'], params: { depth: 0.38, fingers: 4, opening: 0.33 }, speed: 1.4 },
    blight: { about: 'A jagged green stain crawls over cursed ground.', colors: ['#227d72', '#0a303a', '#77bd85'], params: { reach: 0.2, fingers: 13, drift: 2.5, fringe: 0.2 } },
  },
  build(fx) {
    const { radius, depth, fingers, reach, opening, fringe, drift } = fx.p;
    const span = radius * Math.sqrt(fx.intensity);
    const soft = fx.look.solid === 0;
    const front = { depth, fingers: Math.round(fingers), reach, drift: (u: number) => drift * u };
    fx.shape(bluePenumbra, {
      name: 'penumbra', space: 'ground', dur: duration,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      size: u => span * spread(u, opening, 0), alpha: soft ? fall(0.61) : 1,
      p: { ...front, feather: fringe, shade: fx.recoloured('penumbra') ? 1 : 0.51, tint: soft || fx.recoloured('penumbra') ? 0 : 0.94 },
    });
    fx.shape(bluePenumbra, {
      name: 'front', space: 'ground', at: 0.045, dur: duration - 0.045,
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      size: u => span * spread(u, opening, 0.045), alpha: soft ? fall(0.67) : 1,
      p: { ...front, inset: fringe, feather: 0.09, shade: fx.recoloured('front') ? 1 : 0.34, tint: soft || fx.recoloured('front') ? 0 : 0.91 },
    });
    fx.shape(bluePenumbra, {
      name: 'umbra', space: 'ground', at: 0.11, dur: duration - 0.11,
      color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
      size: u => span * spread(u, opening, 0.085), alpha: soft ? fall(0.68) : 1,
      p: { ...front, inset: fringe + 0.17, reach: reach * 0.72, feather: 0.12, shade: fx.recoloured('umbra') ? 0.75 : 0.13 },
    });
    fx.sound('whoosh', { pitch: 0.6, volume: 0.45 });
  },
});
