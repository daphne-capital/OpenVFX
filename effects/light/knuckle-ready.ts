import { defineEffect, ease } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { gauntlet, knuckleGuard, readyGlint, statusLens } from '../../shapes/knuckle-ready.ts';

function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export default defineEffect({
  id: 'light.knuckle-ready',
  title: 'Knuckle lights turning green',
  category: 'light',
  use: 'Place at the centre of a fist’s knuckle row when a powered glove finishes charging.',
  find: {
    en: ['flickering knuckle lights turning green', 'gauntlet charge ready', 'glove LEDs blinking amber to green', 'fist power indicators'],
    zh: ['指关节灯闪烁变绿', '拳套充能完成', '手甲就绪指示灯', '拳峰灯依次亮起'],
  },
  events: ['ui.ready', 'pickup.powerup'],
  timing: 'once', duration: 1.8, extent: 1.16, extentMax: 1.44, center: [0, -0.22],
  kind: 'glow', objects: ['glove', 'guards'],
  params: {
    spacing: { default: 0.43, min: 0.35, max: 0.51, about: 'Distance between adjacent knuckle lamps.' },
    arch: { default: 0.18, min: 0.06, max: 0.28, about: 'Height of the middle knuckle above the little finger.' },
    cuff: { default: 0.57, min: 0.46, max: 0.72, about: 'Half width of the armoured wrist band relative to the fist.' },
    lens: { default: 0.135, min: 0.092, max: 0.163, about: 'Radius of each indicator glass at normal hand width.' },
    flicker: { default: 0.82, min: 0.25, max: 1, about: 'Depth of the two uneven dips in lamp power before lock.' },
    sweep: { default: 0.24, min: 0.08, max: 0.34, about: 'Fraction of the play between the first and last green lights.' },
    flare: { default: 0.34, min: 0.19, max: 0.49, about: 'Span from centre to tip of the glint on each newly lit lens.' },
  },
  variants: {
    quickCheck: { about: 'A compact glove gives a nearly simultaneous ready signal.', speed: 1.45, params: { spacing: 0.36, sweep: 0.08, flicker: 0.32, arch: 0.09 } },
    heavy: { about: 'Oversized work gloves with a wide cuff light up one finger at a time.', params: { spacing: 0.5, sweep: 0.34, cuff: 0.71, lens: 0.16, flare: 0.47 }, speed: 0.83 },
    frost: { about: 'A deep blue gauntlet lights up icy cyan with needle glints.', colors: { primary: '#3698ce', secondary: '#303476', accent: '#84d3ff', good: '#3ffff2', gold: '#f986ce' }, params: { arch: 0.25, lens: 0.11, flare: 0.49 } },
  },
  build(fx) {
    const { spacing, arch, cuff, lens, flicker, sweep, flare } = fx.p as Record<'spacing' | 'arch' | 'cuff' | 'lens' | 'flicker' | 'sweep' | 'flare', number>;
    const k = Math.sqrt(fx.intensity);
    const hand = spacing / 0.43;
    const show = (u: number) => k * ease.outCubic(Math.min(1, u / 0.14)) * (1 - smooth((u - 0.79) / 0.19));
    const base = -0.32;
    fx.shape(gauntlet, {
      name: 'glove', size: [u => 1.1 * hand * show(u), u => 1.07 * show(u)], pos: u => [0, base * show(u)],
      color: 'secondary', color2: 'primary', color3: 'accent', p: { cuff },
    });
    const knuckles = [-0.65, 0.05, 0.35, -0.04];
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * spacing;
      const y = knuckles[i]! * arch;
      const pos = (u: number): [number, number] => [x * show(u), y * show(u)];
      const offset = fx.rand.range(-0.032, 0.032);
      const lock = 0.34 + sweep * i / 3;
      const charge = (u: number) => smooth((u - lock + 0.042) / 0.084);
      const pulse = (u: number) => {
        const a = (u - 0.14 - offset) / 0.062;
        const b = (u - 0.31 + offset) / 0.055;
        return fx.reduced ? 0.83 + charge(u) * 0.17 : 1 - (1 - charge(u)) * flicker * (0.78 * Math.exp(-a*a) + Math.exp(-b*b));
      };
      const finish = (u: number) => smooth((u - lock + 0.02) / 0.06) * (1 - smooth((u - lock - 0.04) / 0.14));
      const r = lens * hand * fx.rand.range(0.96, 1.04);
      const width = spacing * (i === 0 ? 0.49 : 0.55);
      fx.shape(knuckleGuard, {
        name: 'guards', pos, size: [u => width * show(u), u => 0.43 * show(u)], rot: (1.5 - i) * 0.045,
        color: 'secondary', color2: 'primary', color3: 'accent', p: { aspect: 0.43 / width },
      });
      fx.shape(statusLens, {
        name: 'lamps', pos, size: u => r * show(u) * (0.86 + 0.14 * pulse(u)),
        color: 'gold', color2: 'good', color3: 'core', p: { ready: charge, power: pulse },
      });
      if (fx.look.solid > 0) {
        fx.shape(ring, {
          name: 'halos', pos, size: u => r * show(u) * charge(u) * (1.34 + 0.35 * finish(u)),
          color: 'good', color2: 'good', p: { radius: 0.75, width: 0.18, bloom: 0 },
        });
      } else {
        fx.shape(glow, {
          name: 'halos', pos, size: u => r * show(u) * (1.2 + 1.15 * pulse(u) + 0.65 * finish(u)),
          color: 'good', color2: 'good', glow: 0.96, alpha: u => charge(u) * (0.47 + 0.38 * finish(u)), p: { power: 1.75 },
        });
      }
    }
    // One travelling reflection follows the four locks, dwelling on each lens.
    const travel = (u: number) => Math.min(3, Math.max(0, (u - 0.36) * 3 / sweep));
    const gleam = (u: number) => flare * show(u) * smooth((u - 0.32) / 0.04)
      * (1 - smooth((u - 0.36 - sweep) / 0.14)) * (0.65 + 0.35 * Math.cos(travel(u) * 2 * Math.PI));
    const tilt = fx.rand.range(0.08, 0.24);
    if (!fx.reduced) {
      fx.shape(readyGlint, {
        name: 'glints', size: [gleam, u => 0.64 * gleam(u)], rot: tilt,
        pos: u => {
          const s = travel(u);
          const i = Math.min(2, Math.floor(s));
          const f = smooth(s - i);
          const y = knuckles[i]! * (1 - f) + knuckles[i + 1]! * f;
          return [(i + f - 1.5) * spacing * show(u), y * arch * show(u)];
        },
        color: 'good', color2: 'core', glow: 0.43,
      });
    }
    fx.sound('zap', { at: 0.13 * fx.duration, pitch: 1.45, volume: 0.12 });
    fx.sound('charge', { at: 0.29 * fx.duration, pitch: 1.32, volume: 0.25 });
    fx.signal('ready', (0.382 + sweep) * fx.duration);
  },
});
