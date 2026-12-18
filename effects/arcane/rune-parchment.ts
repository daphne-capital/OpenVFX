import { defineEffect, ease, keys, clamp01, type Fx } from '../../core/index.ts';
import { vellum, inscription, scrollAura } from '../../shapes/rune-parchment.ts';

function reveal(fx: Fx, calm: boolean) {
  const { width, length, curl, opening, weight, count, radiance } = fx.p as Record<'width' | 'length' | 'curl' | 'opening' | 'weight' | 'count' | 'radiance', number>;
  const reach = Math.sqrt(fx.intensity);
  const envelope = keys([0, 0], [0.08, 1], [0.79, 1], [0.92, 0.77], [0.98, 0]);
  const size = (u: number) => 2 * reach * envelope(u);
  const spread = (u: number) => {
    const progress = clamp01(u / opening);
    const roll = calm ? 0.7 + 0.3 * progress : ease.inOut(progress);
    return (0.085 + (length - 0.085) * roll) * (1 - 0.88 * ease.inOut(clamp01((u - 0.73) / 0.2)));
  };
  const body = { dur: fx.duration, size, glow: 0 };
  const p = { span: width, roll: spread, curl };
  fx.shape(scrollAura, {
    ...body, name: 'aura', color: 'gold', color2: fx.recoloured('aura') ? 'accent' : 'gold',
    p: { ...p, rays: radiance }, glow: 0.75,
  });
  fx.shape(vellum, {
    ...body, name: 'parchment', color: 'gold', color2: 'secondary', color3: 'accent',
    p: { ...p, dyed: fx.recoloured('parchment') ? 1 : 0 },
  });
  fx.shape(inscription, {
    ...body, name: 'runes', color: 'gold', color2: 'core',
    color3: fx.recoloured('runes') ? 'accent' : 'gold',
    p: { ...p, weight, count: Math.round(count), height: length, rays: radiance,
      light: (u) => calm ? 1 : clamp01((u - opening * 0.4) / 0.48) },
  });
  fx.sound('whoosh', { volume: 0.32, pitch: 0.84 });
  fx.sound('sparkle', { at: opening * fx.duration, volume: 0.5, pitch: 1.12 });
}

export default defineEffect({
  id: 'arcane.rune-parchment',
  title: 'Golden rune parchment',
  category: 'arcane',
  use: 'Center this unwinding scroll over a newly learned spell or a deciphered quest item.',
  find: {
    en: ['glowing gold runes parchment', 'enchanted scroll', 'magic writing', 'illuminated manuscript'],
    zh: ['金色发光符文羊皮纸', '魔法卷轴', '古卷展开', '发光文字'],
  },
  events: ['spell.cast', 'pickup.key', 'achievement'],
  timing: 'once',
  duration: 2.4,
  extent: 2,
  extentMax: 2,
  kind: 'glow',
  objects: ['parchment'],
  params: {
    width: { default: 0.54, min: 0.42, max: 0.68, about: 'Width of the paper between the torn edges.' },
    length: { default: 0.69, min: 0.54, max: 0.76, about: 'Distance the paper unrolls from the center.' },
    curl: { default: 0.083, min: 0.052, max: 0.11, about: 'Thickness of the rolled paper at either end.' },
    opening: { default: 0.23, min: 0.12, max: 0.5, about: 'Fraction of the play spent opening the scroll.' },
    weight: { default: 0.018, min: 0.011, max: 0.027, about: 'Thickness of each luminous rune stroke.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of characters in each row of script.' },
    radiance: { default: 0.65, min: 0.21, max: 1, about: 'Reach and strength of the golden light.' },
  },
  variants: {
    unfurl: { about: 'A long scroll slowly unfurls in a strong golden glow.', speed: 0.78,
      params: { length: 0.76, opening: 0.5, curl: 0.108, radiance: 1, count: 3 } },
    frost: { about: 'A broad sheet of icy blue runes for a winter spell.', colors: ['#55cfff', '#3552ab', '#aafffb'],
      params: { width: 0.68, length: 0.56, count: 7, weight: 0.013 } },
    curse: { about: 'A narrow crimson curse with three heavy runes per line.', colors: ['#f72450', '#6a134a', '#ff9464'],
      speed: 1.32, params: { width: 0.42, weight: 0.026, count: 3, opening: 0.13 } },
  },
  build(fx) { reveal(fx, false); },
  reduced(fx) { reveal(fx, true); },
});
