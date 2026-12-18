import { defineEffect, keys } from '../../core/index.ts';
import { trickSleeve } from '../../shapes/trick-sleeve.ts';

export default defineEffect({
  id: 'reward.sleeve-spill',
  title: 'Coins spilling from sleeve',
  category: 'reward',
  use: 'Place the origin at the wrist when a trickster tips a sleeve and a stream of loose change tumbles out.',
  find: {
    en: ['coins spilling from sleeve', 'loose change falling from a cuff', 'magician sleeve trick', 'hidden coin spill', 'shake money out of a sleeve'],
    zh: ['袖口掉金币', '从袖子里抖出硬币', '袖里藏钱', '魔术师变金币'],
  },
  events: ['pickup.coin'],
  timing: 'once',
  duration: 1.45,
  extent: 2.05,
  extentMax: 2.7,
  center: [0.12, -0.45],
  kind: 'debris',
  objects: ['sleeve'],
  params: {
    count: { default: 13, min: 6, max: 21, about: 'Number of coins shaken out of the cuff.' },
    size: { default: 0.19, min: 0.135, max: 0.235, about: 'Radius of a coin seen face on.' },
    cuff: { default: 1, min: 0.76, max: 1.25, about: 'Width of the sleeve opening and the folds above it.' },
    spread: { default: 1.45, min: 0.65, max: 2.1, about: 'Width of the fan of coins leaving the sleeve.' },
    gravity: { default: 9, min: 6, max: 12, about: 'Acceleration pulling the coins down after release.' },
    pour: { default: 0.66, min: 0.38, max: 0.74, about: 'Seconds between the first and last coins.' },
    spin: { default: 6, min: 2, max: 11, about: 'Turning speed of the coins as they fall.' },
  },
  variants: {
    silver: { about: 'A few heavy silver pieces drop slowly from a narrow blue cuff.', colors: ['#cdeeff', '#293766', '#729ace'], speed: 0.8, params: { size: 0.21, count: 6, cuff: 0.8, spread: 0.75 } },
    jackpot: { about: 'A wide red sleeve empties a fistful of gold in a single flourish.', colors: ['#ffbd39', '#8a2050', '#f34851'], params: { count: 21, cuff: 1.25, spread: 2.05, pour: 0.42 } },
    pocketChange: { about: 'Small copper coins trickle from a green coat with little sparkle.', colors: ['#e99454', '#154744', '#31ad85'], params: { size: 0.14, spin: 3, count: 9, pour: 0.74 }, parts: { glints: { off: true } } },
  },
  build(fx) {
    const { count, size, cuff, spread, gravity, pour, spin } = fx.p;
    const k = Math.sqrt(fx.intensity);
    // Thin complete coins in reduced motion: each individual layer has only one mark.
    const n = Math.max(2, Math.round(count * fx.intensity * ((fx as typeof fx & { reduced?: boolean }).reduced ? 0.4 : 1)));
    const shake = (fx as typeof fx & { reduced?: boolean }).reduced ? 0 : 1;
    fx.shape(trickSleeve, {
      name: 'sleeve', dur: pour + 0.42,
      size: keys([0, 0], [0.12, 1.86*k], [0.22, 1.73*k], [0.78, 1.73*k], [1, 0]),
      color: 'secondary', color2: 'accent', color3: 'gold', glow: 0,
      rot: u => shake * 0.095 * Math.sin(15*u),
      p: { width: cuff, bend: u => 0.09 * shake * Math.sin(15*u - 0.6) },
    });
    // Each coin's rim, inset face and stamp share a launch vector and lifetime.
    for (let i = 0; i < n; i++) {
      const at = 0.105 + pour * i / (n-1);
      const angle = -0.53 + spread * ((i * 0.618 + 0.5) % 1 - 0.5);
      const pace = fx.rand.range(1.55, 2.67) * ((fx as typeof fx & { reduced?: boolean }).reduced ? 0.55 : 1);
      const radius = size * fx.rand.range(0.88, 1.16) * k * (1 + 0.24 * fx.look.edge) / fx.look.chunk;
      const tilt = fx.rand.range(0.5, 1);
      const flight = {
        name: 'coins', at, count: 1, life: 0.56, dir: angle, spread: 0, speed: pace,
        gravity, rot: fx.rand.range(0, Math.PI), spin: (i % 2 ? -1 : 1) * spin * shake,
        sizeOver: keys([0, 0.15], [0.12, 1], [0.73, 1], [1, 0]), glow: 0,
      };
      fx.sprites({ ...flight, sprite: 'disc', size: radius, aspect: tilt, color: 'gold' });
      fx.sprites({ ...flight, sprite: 'disc', size: radius * 0.78, aspect: tilt, color: 'secondary' });
      fx.sprites({ ...flight, sprite: 'disc', size: radius * 0.58, aspect: tilt, color: 'gold' });
      if (i % 3 === 0) {
        fx.sprites({ ...flight, name: 'glints', sprite: 'flare', color: 'core', size: radius * 1.65, glow: 0.7,
          sizeOver: keys([0, 0], [0.25, 0], [0.39, 1], [0.56, 0], [1, 0]) });
      }
    }
    fx.sound('coin', { at: 0.12 });
    fx.sound('coin', { at: 0.12 + pour * 0.46, pitch: 1.18 });
    fx.sound('coin', { at: 0.12 + pour, pitch: 1.42 });
  },
});
