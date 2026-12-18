import { defineEffect, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { clinkGlint, forgedLink } from '../../shapes/chain-clink.ts';

function clink(fx: Fx, calm: boolean) {
  const { reach, gauge, slack, tilt, glint, grain, drop, strike } = fx.p as Record<'reach' | 'gauge' | 'slack' | 'tilt' | 'glint' | 'grain' | 'drop' | 'strike', number>;
  const power = Math.sqrt(fx.intensity);
  const lean = tilt + fx.rand.range(-0.07, 0.07);
  const kick = fx.rand.range(-0.68, 0.68);
  const duration = 0.78;
  const contact = strike / duration;
  const size = reach * power;
  const curl = slack * (calm ? 0.24 : 1);
  const bow = (u: number) => {
    if (u < contact) return curl * (1 - (u / contact) ** 2);
    const t = (u - contact) * duration;
    return curl * (0.56 * (1 - Math.exp(-8 * t)) - 0.45 * Math.sin(32 * t) * Math.exp(-7 * t));
  };
  const close = keys([0, 0.76], [contact, 1], [0.59, 1], [0.72, 0.84], [0.88, 0.36], [0.99, 0]);
  const angle = (u: number, arm: number) => lean + arm * bow(u);

  // A pair of articulated arms share the strike point. Draw the far halves
  // first so that each return rail threads through the next opening.
  for (const pass of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const arm = i < 2 ? -1 : 1;
      const edgeOn = i % 2 === 0;
      const side = edgeOn ? -pass : pass;
      const distance = (i - 1.5) * 1.15 * size;
      fx.shape(forgedLink, {
        name: 'chain', dur: duration,
        pos: u => {
          const a = angle(u, arm);
          const x = distance * close(u);
          return [x * Math.cos(a), x * Math.sin(a)];
        },
        size: u => size * close(u), rot: u => angle(u, arm),
        color: edgeOn ? 'accent' : 'primary', color2: 'secondary', color3: 'core', glow: 0,
        p: {
          radius: edgeOn ? 0.255 : 0.445, gauge, side,
          shine: u => i * 1.6 + bow(u) * 4 + u * (calm ? 0.5 : 2),
        },
      });
    }
  }

  fx.shape(clinkGlint, {
    name: 'glint', at: strike, dur: 0.21, color: 'core', color2: 'accent', glow: 0.65,
    size: u => glint * power * keysGlint(u), rot: u => lean + 0.23 + u * (calm ? 0 : 0.38),
  });
  // The glint is fixed to the joint; only the released grain feels wind.
  fx.sprites({
    name: 'spark', at: strike, sprite: 'spark', count: 1, life: 0.56,
    dir: kick < 0 ? Math.PI : 0, spread: 0, speed: Math.abs(kick), gravity: drop * (calm ? 0.32 : 1),
    color: ['accent', 'core', 'accent'], glow: 0.55, size: grain * power,
    aspect: 1.85, sizeOver: keys([0, 0.62], [0.24, 1], [0.68, 0.94], [1, 0]), alphaOver: fall(0.7),
  });
  fx.sound('hit', { at: strike, pitch: 1.65, volume: 0.35 });
  fx.sound('coin', { at: strike + 0.014, pitch: 1.36, volume: 0.28 });
}

const keysGlint = keys([0, 0.72], [0.11, 1], [0.38, 0.88], [1, 0]);

export default defineEffect({
  id: 'impact.chain-clink',
  title: 'Chain clink',
  category: 'impact',
  use: 'Place the origin at the joint where a slack metal chain snaps taut and drops a single spark.',
  find: {
    en: ['clinking chain dropping single spark', 'metal links clank', 'chain pulled taut', 'shackle rattle', 'one falling spark'],
    zh: ['铁链碰撞掉落一颗火星', '锁链叮当', '链条绷紧', '金属链环碰撞'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 0.84,
  extent: 1.87, extentMax: 2.36, center: [0, -0.25],
  kind: 'spray', objects: ['chain'],
  params: {
    reach: { default: 0.66, min: 0.48, max: 0.81, about: 'Size of each link and the span of the chain.' },
    gauge: { default: 0.13, min: 0.095, max: 0.16, about: 'Thickness of the stock bent into each link.' },
    slack: { default: 0.53, min: 0.18, max: 0.82, about: 'Bend on each side before the links pull straight.' },
    tilt: { default: 0.1, min: -0.42, max: 0.42, about: 'Angle of the taut chain in radians.' },
    glint: { default: 0.75, min: 0.34, max: 0.98, about: 'Reach of the four points of contact light.' },
    grain: { default: 0.124, min: 0.065, max: 0.16, about: 'Width of the lone falling spark.' },
    drop: { default: 12, min: 7, max: 16, about: 'Downward acceleration of the spark after release.' },
    strike: { default: 0.16, min: 0.09, max: 0.22, about: 'Seconds of tension before the metal rings.' },
  },
  variants: {
    anchor: { about: 'A heavy anchor chain takes up a deep loop of slack with a slow knock.', speed: 0.8, params: { reach: 0.8, gauge: 0.16, slack: 0.78, strike: 0.22 }, colors: ['#99b6c7', '#344763', '#f8a347'] },
    trinket: { about: 'A fine gold bracelet gives a short high tick and sheds a tiny fleck.', speed: 1.3, pitch: 1.35, colors: ['#ffce56', '#9e512d', '#ffe9a6'], params: { reach: 0.5, gauge: 0.1, grain: 0.07, glint: 0.36, slack: 0.21 } },
    forge: { about: 'A hot diagonal chain throws a fat ember down from a brilliant weld.', colors: ['#ff6726', '#912541', '#ffd05b'], params: { tilt: -0.4, grain: 0.14, glint: 0.87, drop: 15 } },
  },
  build(fx) { clink(fx, false); },
  reduced(fx) { clink(fx, true); },
});
