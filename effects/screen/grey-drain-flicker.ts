import { defineEffect, ease } from '../../core/index.ts';
import { silverFrame } from '../../shapes/grey-drain-flicker.ts';

function smooth(x: number): number {
  return ease.smooth(Math.max(0, Math.min(1, x)));
}

// The shutter drops quickly, lingers open on the original picture, then catches again.
function dropout(u: number, start: number, span: number): number {
  const t = (u - start) / span;
  return smooth(t * 4) * smooth((1 - t) * 3);
}

export default defineEffect({
  id: 'screen.grey-drain-flicker',
  title: 'Color draining to grey flicker',
  category: 'screen', kind: 'wash', objects: [],
  use: 'Play across the screen as consciousness fades, letting the scene show through twice before the grey film lifts.',
  find: {
    en: ['color draining to grey flicker', 'colour drains to gray then flickers', 'flickering monochrome veil', 'fading vision', 'film exposure dropout'],
    zh: ['画面褪色变灰后闪烁', '灰白闪烁', '色彩流失', '视野忽明忽暗'],
  },
  events: ['player.death', 'game.over'],
  timing: 'once', duration: 3.2, extent: 4, elemental: true,
  params: {
    strength: { default: 0.87, min: 0.45, max: 1, about: 'Density of the exposed film over the scene.' },
    drain: { default: 0.49, min: 0.32, max: 0.56, about: 'Fraction of the play until the last strip loses its color.' },
    flicker: { default: 0.88, min: 0.35, max: 1, about: 'Depth of the two gaps in the grey exposure.' },
    shutter: { default: 0.1, min: 0.065, max: 0.12, about: 'Fraction of the play that the second dropout lasts.' },
    grain: { default: 0.085, min: 0.02, max: 0.26, about: 'Contrast of the silver grain in the film.' },
    falloff: { default: 0.68, min: 0.14, max: 0.94, about: 'How much darker the corners get than the center.' },
  },
  variants: {
    newsreel: { about: 'A faded sepia print turns grainy and skips two long exposures.', colors: ['#cf974e', '#653e2d', '#f6ddac'], params: { grain: 0.26, drain: 0.36, shutter: 0.115, falloff: 0.92 } },
    frost: { about: 'A thin blue frost slowly bleaches the view with a soft tremor.', colors: ['#84dbea', '#536da2', '#d4fafa'], speed: 0.78, params: { drain: 0.56, strength: 0.63, flicker: 0.44, falloff: 0.19, grain: 0.035 } },
    blackout: { about: 'A deep violet tunnel collapses early and stutters sharply at the end.', colors: ['#663672', '#191832', '#aa739c'], params: { drain: 0.32, falloff: 0.94, strength: 1, flicker: 1, shutter: 0.065 } },
  },
  build(fx) {
    const { strength, drain, flicker, shutter, grain, falloff } = fx.p as Record<'strength' | 'drain' | 'flicker' | 'shutter' | 'grain' | 'falloff', number>;
    const calm = fx.reduced;
    const phase = fx.rand.angle();
    const first = fx.rand.range(0.557, 0.578);
    const second = fx.rand.range(0.699, 0.72);
    const density = Math.min(1, strength * Math.sqrt(fx.intensity));
    const expose = (u: number) => density * smooth(u / (calm ? 0.32 : 0.16)) * smooth((0.98 - u) / (calm ? 0.32 : 0.165));
    const loss = (u: number) => smooth((u - 0.07) / (drain - 0.07));
    const skip = (u: number) => 0.86 * dropout(u, first, shutter * 0.79) + dropout(u, second, shutter);
    for (const [layer, name] of ['dye', 'silver', 'flicker'].entries()) {
      const local = fx.recoloured(name, true);
      const tint = local ? 1 : fx.recoloured(name) ? 0.23 : 0;
      fx.post(silverFrame, {
        name, color: 'primary', color2: local ? 'primary' : 'secondary', color3: local ? 'primary' : 'accent',
        flash: layer === 2,
        p: { layer, phase, grain, falloff, tint, drain: loss, still: calm ? 1 : 0 },
        alpha: u => expose(u) * (layer === 0 ? (calm ? 0.46 : 1) : layer === 1 ? (calm ? 0.5 : 0.29) : 0.76 * (1 - flicker * skip(u))),
      });
    }
    fx.sound('sweep', { pitch: 0.66, volume: 0.38 });
    fx.sound('hit', { at: first * fx.duration, pitch: 0.68, volume: 0.14 });
    fx.sound('hit', { at: second * fx.duration, pitch: 0.54, volume: 0.1 });
  },
});
