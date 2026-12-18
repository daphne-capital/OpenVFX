import { defineEffect, ease, type Fx } from '../../core/index.ts';
import { tunnelVision } from '../../shapes/tunnel-vision.ts';

type Param = 'radius' | 'onset' | 'feather' | 'strength' | 'pulse' | 'fibres';

function vision(calm: boolean) {
  return function build(fx: Fx<Param>): void {
    const { radius, onset, feather, strength, pulse, fibres } = fx.p as Record<Param, number>;
    const weight = Math.sqrt(fx.intensity);
    const density = Math.min(1, strength * weight);
    const breath = (u: number): number => calm ? 0 : pulse * radius * Math.sin(2 * Math.PI * u) ** 2;
    const base = { radius: radius / Math.max(0.85, weight), width: feather, onset, breath, fibres, calm: calm ? 1 : 0 };
    const close = { alpha: (u: number) => 1 - ease.smooth(Math.min(1, u / 0.91)) };
    fx.post(tunnelVision, {
      name: 'shadow', color: 'primary', color2: 'secondary', alpha: density, close,
      p: { ...base, coat: 0, tint: fx.recoloured('shadow') ? 1 : 0 },
    });
    fx.post(tunnelVision, {
      name: 'haze', color: 'accent', color2: 'secondary', alpha: 0.65 * density, close,
      p: { ...base, coat: 1, tint: fx.recoloured('haze') ? 1 : 0 },
    });
    fx.post(tunnelVision, {
      name: 'streaks', color: 'primary', color2: 'accent', alpha: 0.72 * density, close,
      p: { ...base, coat: 2, tint: fx.recoloured('streaks') ? 1 : 0 },
    });
    fx.sound('sweep', { volume: 0.28, pitch: 0.62 });
    fx.sound('whoosh', { when: 'stop', volume: 0.22, pitch: 0.9 });
  };
}

export default defineEffect({
  id: 'screen.tunnel-vision',
  title: 'Narrowing tunnel vision',
  category: 'screen',
  kind: 'wash',
  objects: [],
  use: 'Play over the screen as the player nears a blackout to constrict vision to a clear central circle, then stop to restore peripheral sight.',
  find: {
    en: ['narrowing tunnel vision circle', 'tunnel vision', 'shrinking field of view', 'peripheral vision loss', 'blackout vignette', 'fainting', 'low oxygen', 'closing dark edges'],
    zh: ['隧道视野', '视野逐渐缩小', '圆形视野收窄', '周边视野变暗', '缺氧黑视', '濒临昏厥'],
  },
  events: ['player.lowhealth', 'debuff.blind'],
  timing: 'sustained',
  duration: 3,
  attack: 1.5,
  release: 1,
  extent: 4,
  params: {
    radius: { default: 0.29, min: 0.12, max: 0.57, about: 'Clear circle diameter as a fraction of the shorter screen dimension.' },
    onset: { default: 1.5, min: 0.55, max: 2.5, about: 'Seconds for the field of view to narrow to its resting size.' },
    feather: { default: 0.36, min: 0.16, max: 0.56, about: 'Width of the hazy fringe in units of half the shorter screen dimension.' },
    strength: { default: 0.96, min: 0.55, max: 1, about: 'Opacity of the peripheral shadow, from dimmed sight to total loss at the edges.' },
    pulse: { default: 0.14, min: 0, max: 0.42, about: 'Fractional expansion of the opening with each breath; 0 holds the opening still.' },
    fibres: { default: 32, min: 12, max: 64, about: 'Density of radial streaks in the failing peripheral vision.' },
  },
  variants: {
    blackout: { about: 'Rapidly squeeze down to a small still peephole as the player passes out.', colors: ['#101222', '#02020a', '#493954'], params: { radius: 0.12, onset: 0.7, feather: 0.18, pulse: 0, strength: 1 } },
    wounded: { about: 'A ragged crimson pulse presses in around the sight of a badly wounded player.', colors: ['#560e1f', '#17020c', '#ee4933'], params: { pulse: 0.4, fibres: 16, feather: 0.44 } },
    thinAir: { about: 'A broad frosty veil develops slowly when air runs low at altitude.', colors: ['#527489', '#102237', '#b6ebf0'], params: { onset: 2.5, radius: 0.48, feather: 0.5, strength: 0.73, fibres: 58 } },
  },
  build: vision(false),
  reduced: vision(true),
});
