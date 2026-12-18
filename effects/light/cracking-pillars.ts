import { defineEffect, fall } from '../../core/index.ts';
import { failingColonnade } from '../../shapes/failing-colonnade.ts';

export default defineEffect({
  id: 'light.cracking-pillars',
  title: 'Cracking pillars losing light',
  category: 'light',
  use: 'Place at the centre of a failing ward as three stone pillars split in turn and their glowing inlays go dark.',
  find: {
    en: ['cracking pillars losing light', 'fracturing stone columns', 'dying pillar glow', 'ward pylons powering down', 'shattered temple seal'],
    zh: ['石柱开裂光芒消退', '神殿石柱破裂', '能量柱熄灭', '结界崩坏'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.8,
  extent: 2.15,
  extentMax: 2.7,
  kind: 'glow',
  objects: ['pillars'],
  params: {
    spacing: { default: 0.54, min: 0.47, max: 0.65, about: 'Distance from the centre pillar to each outer pillar as a share of the frame radius.' },
    height: { default: 0.8, min: 0.48, max: 0.94, about: 'Height of the central capital above the centre of the frame.' },
    girth: { default: 0.156, min: 0.115, max: 0.186, about: 'Thickness of the stone shafts and the steps at their feet.' },
    stagger: { default: 0.095, min: 0.025, max: 0.13, about: 'Delay between fractures as a fraction of the whole play.' },
    split: { default: 0.018, min: 0.01, max: 0.036, about: 'Width of the branching fissures once the stone has gone dark.' },
    jewel: { default: 0.078, min: 0.048, max: 0.1, about: 'Half width of the diamond of light below each capital.' },
    drain: { default: 0.315, min: 0.15, max: 0.41, about: 'Fraction of the play it takes the light to recede down a pillar.' },
    chips: { default: 7, min: 3, max: 15, about: 'Number of chips knocked loose from each shaft.' },
  },
  variants: {
    sunTemple: { about: 'Wide sandstone pillars bleed gold slowly as a solar ward fails.', colors: ['#dc9349', '#69364b', '#ffcf56', '#fff6c5'], params: { girth: 0.185, drain: 0.41, spacing: 0.63 }, speed: 0.82 },
    frostSnap: { about: 'Thin ice spires split almost together and throw a shower of ice chips.', colors: ['#66dffb', '#2e4997', '#a7fcff'], params: { girth: 0.12, stagger: 0.03, split: 0.032, chips: 15, drain: 0.16 }, speed: 1.28 },
    buriedSeal: { about: 'Low violet stumps with broad gems wink out one after another in a quiet shrine.', colors: ['#b293fb', '#512075', '#ff83cf'], params: { height: 0.48, spacing: 0.48, stagger: 0.13, jewel: 0.1 }, parts: { chips: { off: true } } },
  },
  build(fx) {
    const { spacing, height, girth, stagger, split, jewel, drain, chips } = fx.p;
    // Let the last fragments shrink away as the fracture reaches the base.
    const lifetime = { dur: 1.8, alpha: fall(0.85) };
    const size = 2 * Math.sqrt(fx.intensity);
    const p = { spacing, height, girth, stagger, split, jewel, drain };
    fx.shape(failingColonnade, {
      name: 'pillars', ...lifetime, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...p, layer: 0 },
    });
    fx.shape(failingColonnade, {
      name: 'inlays', ...lifetime, size, color: 'primary', color2: 'core', color3: 'accent', glow: 0.85,
      p: { ...p, layer: 1 },
    });
    fx.shape(failingColonnade, {
      name: 'cracks', ...lifetime, size, color: 'core', color2: 'secondary', color3: 'accent', glow: 0,
      p: { ...p, layer: 2 },
    });
    for (let i = -1; i <= 1; i++) {
      const at = (0.2 + (i + 1) * stagger) * 1.8;
      const y = (height * (1 - Math.abs(i) * 0.18 + i * 0.028) + 0.78) * 0.58 - 0.78;
      fx.sprites({
        name: 'chips', at, sprite: 'shard', count: chips * fx.intensity, emit: 0.12,
        from: { shape: 'point', at: [i * spacing * size, y * size] }, life: [0.32, 0.54], speed: [1.35, 2.65],
        gravity: 6, drag: 1.8, size: [0.058, 0.098], aspect: [1.1, 1.85], sizeOver: fall(0.48),
        color: ['core', 'accent', 'primary', 'secondary'], glow: 0.32,
      });
      fx.sound('hit', { at });
    }
    fx.feel({ shake: 0.085 });
  },
});
