import { defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { coolTint } from '../../shapes/cool-blue-tint.ts';

type Param = 'strength' | 'rise' | 'hold' | 'glint' | 'depth';

function tint(fx: Fx<Param>, calm: boolean): void {
  const { strength, rise, hold, glint, depth } = fx.p;
  const weight = strength * Math.pow(fx.intensity, 0.25) * (calm ? 0.65 : 1);
  // A stepped style starts halfway through its first drawing.
  const peak = rise + (calm ? 0.18 : 0.095 * fx.look.solid);
  const span = fx.duration * 0.93;
  const drift = fx.rand.range(0.07, 0.14);

  // Stagger the three colour envelopes so the cool shade lingers after the light lifts.
  function envelope(top: number, level: number) {
    return (u: number): number => {
      if (u < top) return level * ease.smooth(u / top);
      const tail = Math.max(0, u - top - hold) / (1 - top - hold);
      return level * (1 - ease.smooth(tail));
    };
  }
  // Derive the channel order from the original palette, so tone controls still rotate it.
  const { theme, backdrop } = fx.look;
  const paint = (part: string, role: 'primary' | 'secondary' | 'accent') => {
    const base = (backdrop === 'light' && theme.onLight?.[role]) || theme.roles[role];
    if (fx.recoloured(part)) return { channel: 0 };
    const red = parseInt(base.slice(1, 3), 16);
    const green = parseInt(base.slice(3, 5), 16);
    const blue = parseInt(base.slice(-2), 16);
    return { channel: blue >= Math.max(red, green) ? 0 : red > green ? 1 : 2 };
  };
  fx.post(coolTint, {
    name: 'tint', color: 'primary', dur: span * 0.88,
    p: paint('tint', 'primary'),
    alpha: envelope(peak, weight * 0.52),
  });
  fx.post(coolTint, {
    name: 'afterglow', color: 'secondary', dur: span,
    p: paint('afterglow', 'secondary'),
    alpha: envelope(peak + drift, weight * depth),
  });
  fx.post(coolTint, {
    name: 'glint', color: 'accent', dur: span * (calm ? 0.85 : 0.51 + 0.09 * fx.look.solid),
    p: paint('glint', 'accent'),
    flash: !calm, alpha: envelope(peak, weight * glint * (calm ? 0.55 : 1)),
  });
  fx.sound('shield', { volume: 0.18, pitch: 1.25 });
}

export default defineEffect({
  id: 'screen.cool-blue-tint',
  title: 'Cool blue tint',
  category: 'screen',
  use: 'Tint the whole view briefly when a shield takes a hit or a chill sets in.',
  find: {
    en: ['brief cool blue screen tint', 'short blue wash', 'cold colour overlay', 'icy screen pulse'],
    zh: ['短暂的冷蓝色屏幕滤镜', '全屏蓝色染色', '冰冷色调'],
  },
  events: ['shield.hit'],
  timing: 'once',
  duration: 0.5,
  extent: 1,
  kind: 'wash',
  objects: [],
  params: {
    strength: { default: 0.5, min: 0.26, max: 0.68, about: 'How strongly the colour covers the scene.' },
    rise: { default: 0.17, min: 0.1, max: 0.34, about: 'Fraction of the pulse spent building up the tint.' },
    hold: { default: 0.08, min: 0.02, max: 0.28, about: 'Fraction of the pulse spent at full colour.' },
    glint: { default: 0.25, min: 0.1, max: 0.46, about: 'Weight of the first light on the screen.' },
    depth: { default: 0.4, min: 0.16, max: 0.62, about: 'Strength of the deeper shade that clears last.' },
  },
  variants: {
    glacial: {
      about: 'A slow pale blue chill for a freeze spell.',
      colors: ['#62beff', '#336bde', '#b3fdff'], speed: 0.7, params: { rise: 0.31, hold: 0.22 },
    },
    midnight: {
      about: 'A deep indigo shade for slipping into shadow.',
      colors: ['#3b39a1', '#17134d', '#8467ed'], params: { strength: 0.66, depth: 0.59, glint: 0.11 },
    },
    mint: {
      about: 'A quick green shimmer when protection returns.',
      colors: ['#2beaa0', '#058876', '#c8ffcb'], speed: 1.35, params: { glint: 0.44, depth: 0.2 },
    },
  },
  build(fx) { tint(fx, false); },
  reduced(fx) { tint(fx, true); },
});
