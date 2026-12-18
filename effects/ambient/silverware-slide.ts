import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { placeSetting, servingTray } from '../../shapes/silverware-slide.ts';

type Controls = 'width' | 'tilt' | 'length' | 'rim' | 'travel' | 'slideTime' | 'bounce' | 'rays';

function smooth(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function build(calm: boolean) {
  return (fx: Fx<Controls>) => {
    const { width, tilt, length, rim, travel, slideTime, bounce, rays } = fx.p as Record<Controls, number>;
    const scale = width * Math.sqrt(fx.intensity);
    const radius = (u: number) => scale * (0.45 + 0.55 * smooth(u / 0.12)) * (1 - smooth((u - 0.74) / 0.235));
    const angle = (u: number) => -tilt * (calm ? 0.58 : 0.08 + 0.92 * smooth((u - 0.07) / 0.28) - 0.25 * smooth((u - 0.55) / 0.19));
    const place = (x: number, y: number, u: number): [number, number] => {
      const a = angle(u), r = radius(u);
      return [r * (x * Math.cos(a) - y * Math.sin(a)), r * (x * Math.sin(a) + y * Math.cos(a))];
    };
    fx.shape(servingTray, {
      name: 'tray', size: [u => 1.12 * radius(u), u => 0.68 * radius(u)], rot: angle,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { rim, sheen: u => 0.9 + 4.6 * angle(u) },
    });

    // The leading knife taps the rolled edge first. The spoon and fork catch up in turn.
    const pieces = [['knife', 2, 0.16], ['spoon', 0, 0.41], ['fork', 1, 0.65]] as const;
    for (let i = 0; i < pieces.length; i++) {
      const [name, utensil, inset] = pieces[i]!;
      const start = 0.14 + 0.045 * i + fx.rand.range(-0.012, 0.012);
      const hit = start + slideTime;
      const end = 0.86 - rim - inset;
      const clearance = 0.86 - rim - length * 0.39;
      const distance = Math.min(end + clearance, travel + 0.012 * i + fx.rand.range(-0.02, 0.02)) * (calm ? 0.26 : 1);
      const lean = fx.rand.range(-0.14, 0.14);
      const lift = fx.rand.range(-0.018, 0.018);
      const approach = (u: number) => Math.min(1, Math.max(0, (u - start) / slideTime)) ** 2;
      const recoil = (u: number) => {
        const t = Math.max(0, u - hit);
        return calm ? 0 : bounce * Math.sin(42 * t) * Math.exp(-19 * t);
      };
      const x = (u: number) => end - distance * (1 - approach(u)) - Math.abs(recoil(u));
      const y = (u: number) => lift + (i - 1) * 0.018 * approach(u);
      fx.shape(placeSetting, {
        name, pos: u => place(x(u), y(u), u), size: u => radius(u) * length,
        rot: u => angle(u) + lean * (1 - approach(u)) + 1.9 * recoil(u) + (i - 1) * 0.045,
        color: 'core', color2: 'secondary', color3: 'accent', glow: 0,
        p: { utensil, shine: u => -0.19 + 0.37 * approach(u) + recoil(u) },
      });
      fx.sound('hit', { at: hit * fx.duration, pitch: 1.85 - 0.24 * i, volume: 0.18 - 0.035 * i });
      if (i === 0 && !calm) {
        const count = Math.round(rays * Math.sqrt(fx.intensity));
        for (let j = 0; j < count; j++) {
          const a = (j / Math.max(1, count - 1) - 0.5) * 1.96 + fx.rand.range(-0.07, 0.07);
          const reach = fx.rand.range(0.115, 0.20);
          fx.ribbon({
            name: 'clink', at: hit * fx.duration, dur: 0.18,
            path: (s, u) => {
              const r = reach * (0.16 + 0.86 * u + s * (1 - u));
              return place(0.995 + r * Math.cos(a), 0.11 + r * Math.sin(a), hit + 0.18 * u / fx.duration);
            },
            width: u => scale * 0.036 * (1 - u * u), taper: s => Math.sin(Math.PI * s),
            color: ['accent', 'core'], glow: 0.38,
          });
        }
      }
    }
  };
}

export default defineEffect({
  id: 'ambient.silverware-slide',
  title: 'Silverware sliding on a tilted tray',
  category: 'ambient', kind: 'jolt', objects: ['tray', 'fork', 'spoon', 'knife'],
  use: 'Place at the centre of a serving tray when a stumble sends the cutlery skidding against its lower rim.',
  find: {
    en: ['silverware sliding on tilted tray', 'cutlery clatter', 'slipping fork spoon and knife', 'tipping serving tray', 'flatware skid'],
    zh: ['托盘倾斜餐具滑动', '银餐具滑落', '刀叉碰撞', '勺子滑动', '餐盘倾斜'],
  },
  events: ['hit.light'], timing: 'once', duration: 1.65, extent: 2.18, extentMax: 2.78,
  params: {
    width: { default: 1.85, min: 1.3, max: 2.35, about: 'Half the span of the tray including its handles, in units.' },
    tilt: { default: 0.39, min: 0.19, max: 0.61, about: 'Steepest downhill angle of the tray in radians.' },
    length: { default: 0.425, min: 0.32, max: 0.445, about: 'Utensil length as a fraction of the tray span before rounding the ends.' },
    rim: { default: 0.08, min: 0.05, max: 0.11, about: 'Width of the rolled edge relative to the tray half-span.' },
    travel: { default: 0.67, min: 0.42, max: 0.715, about: 'Slide distance relative to the tray half-span.' },
    slideTime: { default: 0.31, min: 0.2, max: 0.4, about: 'Fraction of the play spent accelerating down the tray.' },
    bounce: { default: 0.095, min: 0.035, max: 0.15, about: 'Strength of the recoil after each piece strikes its neighbour.' },
    rays: { default: 5, min: 3, max: 8, about: 'Number of short lines marking the first clink.' },
  },
  variants: {
    stumble: { about: 'A steep lurch sends the cutlery sharply into the rim with a big rebound.', params: { tilt: 0.61, slideTime: 0.21, bounce: 0.15, rays: 8 }, speed: 1.25 },
    teaService: { about: 'Short dessert utensils drift across a small rose and brass tea tray.', scale: 0.8, colors: ['#dda459', '#692c42', '#ffe2a7', '#fffae7'], params: { length: 0.335, tilt: 0.21, slideTime: 0.39, travel: 0.46 } },
    steel: { about: 'A broad steel cafeteria tray with a deep lip and a muted knock.', colors: ['#91afc9', '#293e59', '#c1def0', '#f9fdff'], params: { width: 2.14, rim: 0.11, bounce: 0.04, rays: 3 } },
  },
  build: build(false), reduced: build(true),
});
