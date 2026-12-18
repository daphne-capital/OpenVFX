import { defineEffect, keys } from '../../core/index.ts';
import { copperCatch, copperFlecks, copperRound } from '../../shapes/copper-disc-flash.ts';

const flight = 0.96;
const apex = flight / 2;

function toss(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { radius, height, flips, rim, reach, sparkCount, glintTime } = fx.p as Record<'radius' | 'height' | 'flips' | 'rim' | 'reach' | 'sparkCount' | 'glintTime', number>;
  const k = Math.sqrt(fx.intensity);
  const travel = calm ? 0.1 : 1;
  const top = calm ? height * 0.72 : height;
  const tilt = fx.rand.range(-0.28, 0.28);
  const y = (u: number) => top - height * travel * (2 * u - 1) ** 2;
  const turn = (u: number) => (u - 0.5) * 2 * Math.PI * flips * travel;
  const open = keys([0, 0], [0.1, 0.9], [0.21, 1], [0.76, 1], [0.91, 0.55], [1, 0]);
  const warm = !fx.recoloured('disc');
  fx.shape(copperRound, {
    name: 'disc', dur: flight, pos: u => [0, y(u)], size: u => radius * k * open(u),
    rot: u => tilt + (u - 0.5) * 0.54 * travel,
    color: warm ? 'gold' : 'primary', color2: warm ? 'bad' : 'secondary', color3: warm ? 'core' : 'accent', glow: 0,
    p: { turn, lip: rim, polish: u => Math.max(0, 1 - Math.abs(u - 0.5) * flight * 2 / glintTime) },
  });

  // The catch rides the upper-left lip; it peaks just as the face opens flat.
  const a = tilt + 2.36;
  const x = radius * k * 0.72 * Math.cos(a);
  const high = top + radius * k * 0.72 * Math.sin(a);
  const gleam = keys([0, 0], [0.23, 0.35], [0.4, 1], [0.57, 0.72], [0.79, 0.24], [1, 0]);
  fx.shape(copperCatch, {
    name: 'flash', at: apex - glintTime * 0.4, dur: glintTime,
    pos: u => {
      const t = 0.5 + (u - 0.4) * glintTime / flight;
      const angle = tilt + (t - 0.5) * 0.54 * travel;
      const localX = -0.51 * radius * k;
      const localY = radius * k * (0.51 * Math.abs(Math.cos(turn(t))) + 0.105 * Math.abs(Math.sin(turn(t))));
      return [localX * Math.cos(angle) - localY * Math.sin(angle), y(t) + localX * Math.sin(angle) + localY * Math.cos(angle)];
    },
    size: u => reach * k * gleam(u) * (calm ? 0.56 : 1), rot: u => tilt + 0.12 + u * 0.28 * travel,
    color: 'core', color2: 'primary', glow: 0.75, p: { weight: 0.32 },
  });
  const count = Math.ceil(sparkCount * k * (calm ? 0.4 : 1));
  for (let first = 0; first < count; first += 6) {
    fx.shape(copperFlecks, {
      name: 'flecks', at: apex - 0.02, dur: 0.37, pos: () => [x, high],
      size: k * (calm ? 0.54 : 1), p: { first, total: count, angle: a },
      color: fx.recoloured('flecks') ? 'accent' : 'gold', color2: 'core', glow: 0.65,
    });
  }
  fx.signal('apex', apex);
  fx.sound('coin', { at: apex });
}

export default defineEffect({
  id: 'pickup.copper-disc-flash',
  title: 'Copper disc flash',
  category: 'pickup',
  use: 'Play at a coin toss or pickup point to flip a copper disc and flash its rim at the top of the arc.',
  find: {
    en: ['copper disc flash apex', 'tossed copper coin glint', 'flipping penny catches the light', 'metal token sparkle at peak'],
    zh: ['铜片在最高点闪光', '抛铜币', '硬币翻转反光', '金属圆片闪亮'],
  },
  events: ['pickup.coin'],
  timing: 'once', duration: 1.04,
  center: [0, 1.05], extent: 1.8, extentMax: 2.55,
  kind: 'glints', objects: ['disc'],
  params: {
    radius: { default: 0.62, min: 0.4, max: 0.83, about: 'Size of the turning metal blank.' },
    height: { default: 1.55, min: 0.85, max: 2.05, about: 'Height of the apex above the toss point.' },
    flips: { default: 1.3, min: 0.55, max: 2.1, about: 'Number of turns over the flight, always face-on at the peak.' },
    rim: { default: 0.15, min: 0.08, max: 0.29, about: 'Width of the raised lip around the recessed face.' },
    reach: { default: 0.88, min: 0.48, max: 1.16, about: 'Length of the four reflected rays.' },
    glintTime: { default: 0.32, min: 0.2, max: 0.46, about: 'Seconds the rim catches the light.' },
    sparkCount: { default: 9, min: 3, max: 18, about: 'Number of bright flecks shed from the lip.' },
  },
  variants: {
    penny: { about: 'A small quick flip with only a few sparks for loose change.', scale: 0.72, speed: 1.35, params: { sparkCount: 4, rim: 0.1, reach: 0.58 } },
    silver: { about: 'A broad silver medal turns slowly and holds the reflection.', colors: ['#b2d3eb', '#405977', '#e4fbff'], params: { radius: 0.79, flips: 0.64, glintTime: 0.45 } },
    jackpot: { about: 'A high double flip throws a long star and a shower of gilded sparks.', colors: ['#ffb325', '#ad4414', '#fff29d'], params: { height: 1.96, flips: 2, reach: 1.1, sparkCount: 18 } },
  },
  build(fx) { toss(fx, false); },
  reduced(fx) { toss(fx, true); },
});
