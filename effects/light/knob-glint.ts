import { defineEffect, keys } from '../../core/index.ts';
import { knobMetal, knobSpark, knobSweep } from '../../shapes/knob-glint.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function dial(fx: Builder, calm: boolean) {
  const { radius, teeth, bevel, pointer, span, glint, offset, pace } = fx.p as Record<'radius' | 'teeth' | 'bevel' | 'pointer' | 'span' | 'glint' | 'offset' | 'pace', number>;
  const phase = offset + fx.rand.range(-0.18, 0.18);
  const angle = (u: number) => {
    const turn = 2 * Math.PI * u;
    return phase - (calm ? 0.07 * Math.sin(turn) : turn - pace * Math.sin(turn));
  };
  const orbit = 0.68 * (0.94 - bevel * 0.46);
  const size = radius * Math.sqrt(fx.intensity) / 0.68;
  const close = { size: keys([0, 1], [0.22, 0.94], [0.68, 0.14], [0.84, 0], [1, 0]) };
  const base = { dur: 2, size, close };
  fx.shape(knobMetal, {
    ...base, name: 'knob', color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
    p: { teeth: Math.round(teeth), bevel, pointer, angle },
  });
  fx.shape(knobSweep, {
    ...base, name: 'reflection', color: 'primary', color2: 'accent', color3: 'core', glow: 0.34,
    p: { angle, span, radius: orbit, width: bevel * 0.52 },
  });
  fx.shape(knobSpark, {
    ...base, name: 'glint', color: 'primary', color2: 'core', color3: fx.recoloured('glint') ? 'primary' : 'light', glow: 0.48,
    p: {
      angle, radius: orbit, haze: fx.look.solid > 0 ? 0 : 0.62,
      reach: u => glint * (calm ? 0.66 + 0.08 * Math.cos(2 * Math.PI * u)
        : 0.86 + 0.14 * Math.cos(4 * Math.PI * u)),
    },
  });
  fx.sound('sparkle');
}

export default defineEffect({
  id: 'light.knob-glint',
  title: 'Circling glint on a metal knob',
  category: 'light',
  use: 'Place at the centre of a rotary control to draw attention to a knob the player can turn.',
  find: {
    en: ['circling glint on metal knob', 'rotary dial highlight', 'chrome volume control', 'shine around a bevel', 'polished knob sparkle'],
    zh: ['金属旋钮环绕闪光', '音量旋钮高光', '表盘边缘反光', '镀铬旋钮闪亮'],
  },
  events: ['ui.ready'],
  timing: 'loop', duration: 2, release: 0.4,
  extent: 1.35, extentMax: 1.9,
  kind: 'sweep', objects: ['knob'],
  params: {
    radius: { default: 1, min: 0.68, max: 1.32, about: 'Radius of the knurled outside edge in game units.' },
    teeth: { default: 32, min: 12, max: 48, about: 'Number of grip ridges cut around the skirt.' },
    bevel: { default: 0.15, min: 0.09, max: 0.24, about: 'Fraction of the radius polished into a sloping rim.' },
    pointer: { default: 1.22, min: -0.65, max: 3.85, about: 'Indicator angle in radians measured from the right.' },
    span: { default: 1.45, min: 0.55, max: 2.8, about: 'Length of the trailing reflection in radians.' },
    glint: { default: 0.26, min: 0.16, max: 0.34, about: 'Reach of the four points of the glint relative to its frame.' },
    offset: { default: 2.28, min: 0, max: 5.8, about: 'Starting angle of the highlight in radians.' },
    pace: { default: 0.32, min: 0.02, max: 0.72, about: 'How much the reflection slows as it returns to its starting point.' },
  },
  variants: {
    brass: { about: 'A broad brass bevel and slow gleam for an old radio.', colors: ['#e4a952', '#693911', '#ffedaf'], speed: 0.64, params: { bevel: 0.23, teeth: 18, span: 2.45 } },
    steel: { about: 'A fine steel grip and short sharp reflection for an instrument panel.', colors: ['#9cb8cc', '#25354b', '#ebfaff'], params: { teeth: 46, bevel: 0.1, glint: 0.18, span: 0.75, pointer: 2.7 } },
    spotlight: { about: 'A large sparkling sweep without the knob for highlighting an existing control.', parts: { knob: { off: true } }, params: { glint: 0.34, span: 2.65, bevel: 0.21 }, speed: 1.24 },
  },
  build(fx) { dial(fx, false); },
  reduced(fx) { dial(fx, true); },
});
