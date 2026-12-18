import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { sideWindow } from '../../shapes/side-window.ts';

export default defineEffect({
  id: 'vehicle.car-window-pop',
  title: 'Car window popping out',
  category: 'vehicle',
  use: 'Play at the centre of a car side window when an impact pops the glass out of its seal in one piece.',
  find: {
    en: ['car window popping out', 'side glass pops free', 'car door window blowout', 'ejected window pane', 'auto glass coming loose'],
    zh: ['车窗弹出', '汽车侧窗玻璃脱落', '车门玻璃整块飞出', '车窗被撞飞'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.92,
  extent: 3.36,
  extentMax: 3.36,
  kind: 'debris',
  objects: ['door'],
  params: {
    height: { default: 0.24, min: 0.18, max: 0.3, about: 'Half the height of the glass relative to the door.' },
    rake: { default: 0.88, min: 0.36, max: 1.08, about: 'Slope of the front pillar and the matching edge of the pane.' },
    trim: { default: 0.057, min: 0.036, max: 0.092, about: 'Thickness of the painted frame around the glass.' },
    travel: { default: 1.12, min: 0.94, max: 1.32, about: 'How far the pane springs clear of the opening.' },
    tumble: { default: 2.95, min: 0.65, max: 3.35, about: 'Angle in radians through which the loose glass flips.' },
    launch: { default: 0.31, min: 0.18, max: 0.48, about: 'Fraction of the play taken to clear the seal after impact.' },
    chips: { default: 16, min: 6, max: 32, about: 'Number of glass chips blown through the opening.' },
    chipSize: { default: 0.065, min: 0.045, max: 0.1, about: 'Typical half width of the tumbling glass chips.' },
  },
  variants: {
    coupe: { about: 'A low sports window spins clear in a quick shower of glass.', speed: 1.25, params: { height: 0.18, rake: 1.08, tumble: 3.3, chips: 26 } },
    van: { about: 'A tall square van window rolls out slowly with a heavy rim.', speed: 0.8, params: { height: 0.3, rake: 0.36, trim: 0.085, tumble: 0.93 } },
    cleanRelease: { about: 'The safety pane lifts away with the seal intact and no chips.', parts: { chips: { off: true } }, params: { launch: 0.44, travel: 0.97, tumble: 0.7 }, hue: 85 },
  },
  build(fx) { pop(fx, false); },
  reduced(fx) { pop(fx, true); },
});

function pop(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { height, rake, trim, travel, tumble, launch, chips, chipSize } = fx.p as Record<'height' | 'rake' | 'trim' | 'travel' | 'tumble' | 'launch' | 'chips' | 'chipSize', number>;
  const scale = 2.1 * Math.sqrt(fx.intensity);
  const profile = { height, rake, rim: trim };
  const leave = keys([0, 1], [0.62, 1], [0.76, 0.85], [0.91, 0.22], [0.98, 0]);
  const lift = (u: number) => ease.outCubic(Math.max(0, Math.min(1, (u - 0.12) / (calm ? 0.5 : launch))));
  fx.shape(sideWindow, {
    name: 'door', dur: 0.92, size: u => scale * leave(u), color: 'accent', color2: 'secondary', color3: 'core',
    p: { ...profile, layer: 0 },
  });
  fx.shape(sideWindow, {
    name: 'seal', at: 0.11, dur: 0.23, size: scale, color: 'primary', color2: 'core', glow: 0.5,
    p: { ...profile, layer: 1, kick: u => 0.12 * ease.outCubic(u), rim: u => 0.054 * (1-u) },
  });
  fx.shape(sideWindow, {
    name: 'pane', dur: 0.92, size: u => 1.6 * scale * leave(u), color: 'primary', color2: 'secondary', color3: 'core',
    p: {
      ...profile, layer: 2,
      kick: u => lift(u) * travel * (calm ? 0.56 : 1),
      turn: u => tumble * (calm ? 0.14 : 1) * (0.36 * lift(u) + 0.64 * Math.max(0, u - 0.12) / 0.88),
      sweep: u => -0.38 + 0.56 * lift(u) + 0.19 * u,
    },
  });
  for (const side of [-1, 1]) {
    fx.sprites({
      name: 'chips', at: 0.115, emit: 0.07, sprite: 'shard', count: chips * fx.intensity / 2,
      dir: side > 0 ? 0.53 : 2.61, spread: 1.42,
      speed: calm ? [1.1, 2.1] : [2.8, 6], gravity: 8, drag: 1.9, life: [0.29, 0.64],
      size: [chipSize * 0.75, chipSize * 1.4], aspect: [1.3, 2.4], sizeOver: fall(0.28),
      color: ['core', 'primary', 'accent'], glow: 0.3,
    });
  }
  fx.feel({ at: 0.11, shake: 0.14, hitstop: 24 });
  fx.sound('hit', { at: 0.11 });
}
