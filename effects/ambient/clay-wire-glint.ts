import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { clayWire } from '../../shapes/ambient-clay-wire-glint.ts';

export default defineEffect({
  id: 'ambient.clay-wire-glint',
  title: 'Wire gleams through shifting clay',
  category: 'ambient',
  use: 'Play at a flexing clay joint as the surface draws apart and briefly reveals the twisted wire inside.',
  find: {
    en: ['wire gleams through shifting clay', 'exposed armature glint', 'modeling clay stretches over wire', 'metal glint under clay'],
    zh: ['黏土移开露出闪光的铁丝', '泥塑骨架反光', '黏土下的金属丝'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.8, extent: 1.65, extentMax: 2.15,
  kind: 'glow', objects: ['clay', 'wire'],
  params: {
    radius: { default: 1.6, min: 1.15, max: 2.1, about: 'Half-size of the area being kneaded.' },
    gap: { default: 0.17, min: 0.105, max: 0.26, about: 'How far each bank of clay pulls back.' },
    gauge: { default: 0.035, min: 0.023, max: 0.055, about: 'Thickness of each armature strand.' },
    turns: { default: 3.6, min: 1.6, max: 6, about: 'Twists per unit of exposed wire.' },
    bend: { default: 0.085, min: 0.025, max: 0.145, about: 'Depth of the curve in the buried wire.' },
    grain: { default: 0.72, min: 0.15, max: 1.25, about: 'Strength of fingerprint ridges and grit in the clay.' },
    travel: { default: 0.39, min: 0.18, max: 0.53, about: 'Distance the opening slides from the centre in either direction.' },
    shine: { default: 0.21, min: 0.12, max: 0.31, about: 'Length of the reflected star on the wire.' },
    hold: { default: 0.33, min: 0.16, max: 0.48, about: 'Fraction of the play spent with the seam fully open.' },
  },
  variants: {
    terracotta: { about: 'A thick brass twist shines through coarse red potting clay.', colors: ['#ef9359','#7a3426','#ffcd77','#fff5cd'], params: { grain: 1.2, gauge: 0.052, gap: 0.23, turns: 2.3 } },
    porcelain: { about: 'A hairline of silver slides under smooth, pale slip.', colors: ['#eee5d4','#627189','#9fd9fb','#ffffff'], params: { bend: 0.032, grain: 0.18, gauge: 0.024, gap: 0.11, travel: 0.5 }, speed: 0.82 },
    quickPeek: { about: 'A small joint flexes just long enough to catch one sharp glint.', params: { radius: 1.18, hold: 0.16, shine: 0.3, turns: 5.6, bend: 0.13 }, speed: 1.38 },
  },
  build(fx) {
    const { radius, gap, gauge, turns, bend, grain, travel, shine, hold } = fx.p as Record<
      'radius' | 'gap' | 'gauge' | 'turns' | 'bend' | 'grain' | 'travel' | 'shine' | 'hold', number>;
    const phase = fx.rand.range(-0.8, 0.8);
    const rot = fx.rand.range(0.19, 0.43);
    const calm = fx.reduced;
    const span = radius * Math.sqrt(fx.intensity);
    const size = (u: number) => span * ease.outCubic(clamp01(u / 0.16)) * ease.smooth(clamp01((0.97 - u) / 0.2));
    const pressure = (u: number) => ease.smooth(clamp01((0.39 - Math.abs(u - 0.48)) / (0.39 - hold / 2)));
    const reach = (u: number) => travel * (calm ? 0.28 : 1) * (2 * ease.smooth(clamp01((u - 0.17) / 0.61)) - 1);
    const p = { gap, gauge, turns, bend, grain, phase, pressure, reach, shine: (u: number) =>
      shine * (calm ? 0.55 : 0.34 + 0.66 * ease.smooth(clamp01(1 - Math.abs(u - 0.48) / 0.19))) };
    fx.shape(clayWire, { name: 'clay', size, rot, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { ...p, pass: 0 } });
    fx.shape(clayWire, { name: 'wire', size, rot, color: 'accent', color2: fx.recoloured('wire') ? 'primary' : 'light', color3: 'core', glow: 0, p: { ...p, pass: 1 } });
    fx.shape(clayWire, { name: 'gleam', size, rot, color: 'accent', color2: fx.recoloured('gleam') ? 'primary' : 'light', color3: 'core', glow: 0.42, p: { ...p, pass: 2 } });
    fx.sound('hit', { at: 0.23, volume: 0.16, pitch: 0.68 });
  },
});
