import { defineEffect, fade } from '../../core/index.ts';
import { palmContact } from '../../shapes/fading-palm-mark.ts';

export default defineEffect({
  id: 'light.fading-palm-mark',
  title: 'Faint glowing palm mark',
  category: 'light',
  kind: 'glow',
  objects: [],
  use: 'Place at the point of touch on a sealed door or wall to leave a luminous handprint that slowly wears away.',
  find: {
    en: ['faint glowing palm mark fading', 'vanishing handprint', 'ghostly hand print', 'luminous touch residue', 'palm imprint afterglow'],
    zh: ['逐渐消失的微光掌印', '发光手印', '幽灵掌痕', '触碰余光'],
  },
  events: ['hit.light'],
  timing: 'once',
  elemental: true,
  duration: 1.65,
  extent: 1.38,
  extentMax: 1.76,
  params: {
    radius: { default: 1, min: .72, max: 1.25, about: 'Size of the whole imprint including the light around it.' },
    reach: { default: 1, min: .76, max: 1.17, about: 'Length of the fingers relative to the palm.' },
    fan: { default: 1, min: .68, max: 1.36, about: 'How far the thumb and fingers spread apart.' },
    pressure: { default: 1, min: .76, max: 1.13, about: 'Width of the finger pads pressed against the surface.' },
    grain: { default: 1, min: .25, max: 2, about: 'Roughness of the impressions and ridges.' },
    aura: { default: .14, min: .055, max: .24, about: 'Distance the glow bleeds beyond the hand.' },
    linger: { default: .23, min: .09, max: .46, about: 'Fraction of the impression left intact before it begins to crumble.' },
  },
  variants: {
    apparition: { about: 'A long, thin spectral print that stays on a haunted wall.', colors: ['#76eaca', '#4253ae', '#d4ffec'], speed: .72, params: { reach: 1.15, pressure: .79, linger: .42, aura: .22 } },
    ember: { about: 'A broad burnt touch that quickly crumbles into hot flecks.', colors: ['#ff7829', '#b12c38', '#ffe28c'], speed: 1.36, params: { grain: 2, fan: 1.34, pressure: 1.1, linger: .1 } },
    smallHand: { about: 'A small close-fingered handprint with a clean edge for a hidden clue.', params: { radius: .74, fan: .72, reach: .79, aura: .06, grain: .32 } },
  },
  build(fx) {
    const { radius, reach, fan, pressure, grain, aura, linger } = fx.p;
    const size = radius * 1.34 * Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const rot = fx.rand.range(-.13, .13);
    const loss = (u: number) => Math.pow(Math.max(0, (u - linger) / (1 - linger)), 1.52) * 1.85;
    const p = { reach, fan, pressure, grain, aura, loss };
    const dim = fade(.06, linger);
    fx.shape(palmContact, {
      name: 'afterglow', dur: 1.52, size, rot, color: 'secondary', color2: 'primary', glow: .84,
      alpha: flat ? 1 : u => .34 * dim(u), p: { ...p, band: 0 },
    });
    fx.shape(palmContact, {
      name: 'imprint', dur: 1.58, size, rot, color: 'primary', color2: 'secondary', color3: 'accent', glow: .32,
      alpha: flat ? 1 : u => .73 * dim(u), p: { ...p, band: 1 },
    });
    fx.shape(palmContact, {
      name: 'ridges', dur: 1.44, size, rot, color: 'core', color2: 'accent', glow: .66,
      alpha: flat ? 1 : u => .65 * fade(.12, linger + .04)(u), p: { ...p, band: 2 },
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0]);
  },
});
