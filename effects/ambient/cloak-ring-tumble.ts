import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { rollingBrass, sweepingCloak } from '../../shapes/cloak-ring-tumble.ts';

export default defineEffect({
  id: 'ambient.cloak-ring-tumble',
  title: 'Brass ring tumbling beneath a cloak',
  category: 'ambient',
  use: 'Place at the feet of a cloaked figure when a loose brass hoop rolls under the hem and tips onto its side.',
  find: {
    en: ['brass ring tumbles beneath cloak', 'hoop rolling under a cape', 'loose brass clasp', 'ring wobbling under fabric', 'tumbling metal band'],
    zh: ['黄铜环在斗篷下翻滚', '金属圆环滚入披风下', '斗篷下摆掀起', '铜环摇晃倒下'],
  },
  events: ['item.drop'],
  timing: 'once', duration: 1.5, extent: 1.65, extentMax: 2.1,
  kind: 'rings', objects: ['cloak'],
  params: {
    radius: { default: 0.56, min: 0.42, max: 0.72, about: 'Radius of the moving hoop in units.' },
    gauge: { default: 0.12, min: 0.085, max: 0.17, about: 'Thickness of the rounded brass section relative to the hoop.' },
    travel: { default: 1.55, min: 0.9, max: 2.05, about: 'Distance rolled from left to right under the cloak.' },
    turns: { default: 1.35, min: 0.65, max: 2.1, about: 'Number of turns before the ring comes to rest.' },
    folds: { default: 5, min: 3, max: 8, about: 'Number of folds fanning out from the shoulder.' },
    spread: { default: 1.46, min: 1.12, max: 1.86, about: 'Half span of the unfurled cloak panel.' },
    lift: { default: 0.4, min: 0.15, max: 0.68, about: 'How far the rolling hoop lifts the hem.' },
    braid: { default: 0.1, min: 0.065, max: 0.16, about: 'Width and inset of the two lines of woven trim.' },
  },
  variants: {
    heavyClasp: { about: 'A thick, slow buckle rocks beneath a broad mantle.', speed: 0.78,
      params: { gauge: 0.17, radius: 0.7, travel: 1.1, turns: 0.72, spread: 1.8, folds: 3 } },
    silverLoop: { about: 'A narrow silver loop skitters quickly under a blue cape.', speed: 1.24,
      colors: ['#c5e6ff', '#1d285d', '#447bb3', '#fffaff'], params: { radius: 0.45, turns: 2, gauge: 0.09, travel: 2 } },
    royalMantle: { about: 'A high sweep of wine red velvet reveals the band under a deep embroidered border.',
      colors: ['#ffbf55', '#4b103f', '#c02652', '#ffefd4'], params: { folds: 7, lift: 0.66, braid: 0.16, spread: 1.72 } },
  },
  build(fx) {
    const { radius, gauge, travel, turns, folds, spread, lift, braid } = fx.p as
      Record<'radius' | 'gauge' | 'travel' | 'turns' | 'folds' | 'spread' | 'lift' | 'braid', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const calm = fx.reduced;
    const dur = fx.duration;
    const open = keys([0, 0.14], [0.1, 1], [0.72, 1], [0.82, 0.82], [0.95, 0]);
    const unfold = keys([0, 0.25], [0.14, 1], [0.68, 1], [0.78, 0.9], [0.94, 0]);
    const settle = (u: number) => ease.smooth(Math.min(1, Math.max(0, (u - 0.5) / 0.28)));
    const roll = (u: number) => ease.out(Math.min(1, u / 0.8));
    const angle = (u: number) => (calm ? 0.3 : turns) * TAU * roll(u) + 0.25 * Math.sin(phase);
    const x = (u: number) => k * travel * (roll(u) - 0.54) * (calm ? 0.32 : 1);
    const depth = (u: number) => 0.31 + (1 - settle(u)) * (calm ? 0.52 : 0.65 * Math.cos(angle(u)) ** 2);
    const tilt = (u: number) => (1 - settle(u)) * (calm ? 0.18 : 0.88) * Math.sin(angle(u) + 0.55);
    const size = (u: number) => k * radius * open(u) / 0.78;
    const ground = -0.94 * k;
    // Support the tilted ellipse at its lowest point throughout the wobble.
    const height = (u: number) => size(u) * (gauge + 0.78 * Math.hypot(Math.sin(tilt(u)), depth(u) * Math.cos(tilt(u))));
    fx.shape(disc, {
      name: 'contact', dur, pos: u => [x(u), ground],
      size: [u => size(u) * (0.74 + 0.36 * settle(u)), u => size(u) * 0.135],
      color: 'dark', color2: 'secondary', glow: 0, p: { radius: 0.88, hole: -0.1, bloom: 0 },
    });
    fx.shape(rollingBrass, {
      name: 'hoop', dur, pos: u => [x(u), ground + height(u)], size, rot: tilt,
      color: fx.recoloured('hoop') ? 'primary' : 'gold', color2: 'core', color3: 'secondary', glow: 0,
      p: { gauge, depth, phase: u => phase + angle(u) },
    });
    fx.shape(sweepingCloak, {
      name: 'cloak', dur, pos: u => {
        const cover = 1 - unfold(u);
        return [cover * x(u), ground + k * (1.28 - 0.28 * settle(u)) * unfold(u)];
      },
      size: [u => spread * k * unfold(u), u => k * 1.22 * unfold(u)],
      color: 'secondary', color2: 'accent', color3: fx.recoloured('cloak') ? 'primary' : 'gold', glow: 0,
      p: {
        folds: Math.round(folds), braid,
        billow: u => (calm ? 0.025 : 0.11) * Math.sin(phase + 5 * u),
        pass: u => x(u) / (spread * k),
        lift: u => lift * (0.32 + 0.68 * Math.sin(Math.PI * roll(u))),
      },
    });
    fx.sound('hit', { at: dur * 0.19, pitch: 1.65, volume: 0.23 });
    fx.sound('hit', { at: dur * 0.68, pitch: 1.42, volume: 0.16 });
  },
});
