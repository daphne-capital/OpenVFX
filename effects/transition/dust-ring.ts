import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dustBank, dustRoll, dustGrit } from '../../shapes/transition-dust-ring.ts';

type Param = 'hold' | 'width' | 'billows' | 'tumble' | 'grain' | 'balance';

function sweep(fx: Fx<Param>, calm: boolean) {
  const { hold, width, billows, tumble, grain, balance } = fx.p;
  const shut = balance * (1 - hold);
  const lift = shut + hold;
  const cover = (u: number) => clamp01(Math.min(u / shut, (1 - u) / (1 - lift)));
  // Both fronts travel outwards. The opaque bank stays put between the two passes.
  const phase = (x: number) => ease.smooth(clamp01((x - 0.08) / 0.84));
  const front = (u: number) => phase(u < lift ? u / shut : (u - lift) / (1 - lift));
  const across = (u: number) => 4 * front(u) * (1 - front(u));
  const p = {
    travel: calm ? 1 : front,
    opening: (u: number) => !calm && u >= lift ? 1 : 0,
    roll: calm ? 0 : (u: number) => u * tumble,
    billows, width: width * Math.sqrt(fx.intensity),
  };
  const palette = { color: 'primary', color2: 'secondary', color3: 'accent' } as const;
  fx.post(dustBank, {
    name: 'cloud', ...palette, alpha: calm ? cover : 1,
    p: { ...p, shadeLevel: calm ? 0.24 : fx.recoloured('cloud') ? 1 : 0.46 },
  });
  if (!calm) {
    fx.post(dustRoll, { name: 'dustRing', ...palette, flash: true,
      p: { ...p, swell: across, shadeLevel: fx.recoloured('dustRing') ? 1 : 0.72 } });
    fx.post(dustGrit, { name: 'grit', color: 'accent', color2: 'secondary', flash: true,
      p: { travel: front, opening: p.opening, swell: across, grain, width: p.width } });
  }
  fx.signal('covered', (shut + hold / 2) * fx.duration);
  fx.sound('sweep', { pitch: 0.72 });
  fx.sound('sweep', { at: fx.duration * lift, pitch: 1.15 });
}

export default defineEffect({
  id: 'transition.dust-ring',
  title: 'Dust ring scene transition',
  category: 'transition',
  use: 'Send a rolling ring of dust out from screen center, change scenes on covered and let a second wave clear the air.',
  find: {
    en: ['dust ring scene transition', 'sand cloud wipe', 'dusty screen change', 'powder ring reveal'],
    zh: ['尘环转场', '沙尘幕', '烟尘扩散转场'],
  },
  events: ['scene.change', 'level.start', 'level.complete'],
  timing: 'transition',
  duration: 1.6,
  extent: 4,
  kind: 'transition',
  objects: [],
  params: {
    hold: { default: 0.16, min: 0.1, max: 0.32, about: 'Fraction of the transition spent under a full cloud.' },
    width: { default: 0.78, min: 0.44, max: 1.25, about: 'Half width of the rolling dust bank in effect units.' },
    billows: { default: 5, min: 2, max: 9, about: 'Number of cloud folds per half screen height.' },
    tumble: { default: 1.4, min: 0.2, max: 3.5, about: 'Distance the dust texture churns over the wipe.' },
    grain: { default: 0.38, min: 0.12, max: 0.7, about: 'Share of the grit field filled with flying sand.' },
    balance: { default: 0.46, min: 0.34, max: 0.63, about: 'Share of moving time spent filling the screen.' },
  },
  variants: {
    desert: { about: 'A broad ochre sandstorm sweeps across the dunes.', colors: ['#cc8543', '#875032', '#ffdc91'], params: { width: 1.2, grain: 0.62 } },
    ash: { about: 'Dark ash hangs in the air after a collapse.', colors: ['#524f55', '#26222c', '#a8a19c'], speed: 0.78, params: { hold: 0.29, billows: 3 } },
    chalk: { about: 'A quick puff of chalk dust wipes the board clean.', colors: ['#c6cecb', '#808d90', '#ffffff'], speed: 1.3, params: { width: 0.51, tumble: 2.7 } },
  },
  build(fx) { sweep(fx, false); },
  reduced(fx) { sweep(fx, true); },
});
