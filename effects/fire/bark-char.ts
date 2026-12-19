import { defineEffect, fade, keys } from '../../core/index.ts';
import { barkChar } from '../../shapes/bark-char.ts';

export default defineEffect({
  id: 'fire.bark-char', title: 'Fire charring bark lines', category: 'fire',
  use: 'Place on a tree trunk where a creeping burn blackens the furrows between plates of bark.',
  find: {
    en: ['fire charring bark lines', 'embers running up wood grain', 'blackened tree bark grooves', 'scorching a trunk', 'smouldering bark cracks'],
    zh: ['火焰沿树皮纹路烧焦', '树皮裂缝冒火', '树干焦痕', '木纹阴燃'],
  },
  events: ['spell.cast'], timing: 'once', duration: 2.5, elemental: true,
  kind: 'flame', objects: ['bark'], extent: 2.05, extentMax: 2.5,
  params: {
    radius: { default: 1.85, min: 1.38, max: 2.25, about: 'Half height of the patch of wood in units.' },
    grain: { default: 3.7, min: 2.2, max: 5.4, about: 'Number of deep grooves per half width of bark.' },
    bend: { default: 1, min: 0.35, max: 1.6, about: 'How far the grain wanders around the knot.' },
    depth: { default: 0.19, min: 0.12, max: 0.26, about: 'Share of each ridge cut away on either side by fire.' },
    climb: { default: 1.28, min: 0.86, max: 1.55, about: 'Seconds for the burning edge to cross the bark.' },
    heat: { default: 0.58, min: 0.32, max: 0.85, about: 'Length of the orange coal bed trailing the flame front.' },
    count: { default: 7, min: 2, max: 13, about: 'Sparks released at each stage of the burn.' },
  },
  variants: {
    tinder: { about: 'Fine dry fibers catch quickly and throw a shower of bright sparks.', params: { climb: 0.87, grain: 5.1, heat: 0.4, count: 12 }, colors: ['#ff862a', '#873714', '#ffdc5a', '#fffae3'] },
    hardwood: { about: 'A slow burn cuts broad winding channels through deeply ridged wood.', params: { depth: 0.25, climb: 1.54, bend: 1.48, grain: 2.5, count: 3 }, colors: ['#ed4e19', '#85351b', '#ffa53b', '#ffec99'] },
    ghostWood: { about: 'Long trails of pale green coals smoulder in a small patch of haunted bark.', colors: ['#44db9d', '#254759', '#befb70', '#edffca'], params: { heat: 0.84, radius: 1.45, bend: 0.55 }, parts: { sparks: { off: true } } },
  },
  build(fx) {
    const { radius, grain, bend, depth, climb, heat, count } = fx.p as Record<'radius' | 'grain' | 'bend' | 'depth' | 'climb' | 'heat' | 'count', number>;
    const seed = fx.rand.range(1, 23);
    const dur = 2.4;
    const reveal = keys([0, 0], [0.085, 1], [0.79, 1], [0.98, 0]);
    const front = (u: number) => -0.93 + (dur*u - 0.08)*2.1/climb;
    const size = [0.83*radius, radius] as const;
    const p = { grain, bend, depth, heat, seed, front, reveal, flicker: fx.reduced ? 0.1 : 1 };
    fx.shape(barkChar, { name: 'bark', size, dur, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { ...p, pass: 0 } });
    fx.shape(barkChar, { name: 'bark', size, dur, color: 'accent', glow: 0, p: { ...p, pass: 3 } });
    fx.shape(barkChar, { name: 'char', size, dur, color: 'accent', color2: 'secondary', glow: 0, p: { ...p, pass: 1 } });
    fx.shape(barkChar, { name: 'fire', size, dur, color: 'accent', color2: 'primary', color3: 'core', glow: 0.42, p: { ...p, pass: 2 } });
    // Hot flakes break free in short spurts as the leading edge reaches each height.
    for (let i = 0; i < 4; i++) {
      const y = -0.58 + i*0.33;
      const at = 0.08 + (y + 1.06)*climb/2.1;
      fx.sprites({
        name: 'sparks', at, emit: 0.16, count: count*fx.intensity, sprite: 'spark',
        from: { shape: 'box', at: [0, y*radius], w: radius*1.23, h: 0.18*radius },
        life: [0.26, 0.44], gravity: -4.2, speed: [0.55, 1.56], drag: 1.6,
        size: [0.054, 0.09], aspect: [1.3, 2.3], sizeOver: fade(0.1, 0.62),
        color: ['core', 'accent', 'accent', 'secondary'], glow: 0.7,
      });
    }
    fx.sound('whoosh', { at: 0.1, volume: 0.42, pitch: 0.76 });
    fx.sound('sparkle', { at: 0.12 + 0.5*climb, volume: 0.18, pitch: 0.65 });
  },
});
