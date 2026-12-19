import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';

type Control = 'radius' | 'depth' | 'draw' | 'span' | 'width' | 'rolls' | 'bank' | 'flecks' | 'travel';

export default defineEffect({
  id: 'impact.bowstring-recoil-dust-circle',
  title: 'Bowstring recoil dust circle',
  category: 'impact',
  use: 'Play at the bow grip on release to send an air ring downrange and roll dust out across the ground.',
  find: {
    en: ['bowstring recoil dust circle', 'archery release air ring', 'bow string snap with trailing flecks', 'arrow shot ground dust wave'],
    zh: ['弓弦回弹扬尘圈', '射箭松弦气环', '弓箭发射尘浪', '弓弦振动飞尘'],
  },
  events: ['attack.shoot', 'projectile.fire'],
  timing: 'once', duration: 0.88, center: [0, -0.28], extent: 2.25, extentMax: 3.25,
  kind: 'rings', objects: ['bow'], elemental: true,
  params: {
    radius: { default: 1.95, min: 1.38, max: 2.62, about: 'Outer reach of the rolling dust in units.' },
    depth: { default: 0.47, min: 0.29, max: 0.8, about: 'Front-to-back depth of the dust circle relative to its width.' },
    draw: { default: 0.84, min: 0.42, max: 1.2, about: 'Distance the nock springs forward from full draw.' },
    span: { default: 1.14, min: 0.8, max: 1.54, about: 'Distance from the grip to each bow tip.' },
    width: { default: 0.1, min: 0.052, max: 0.16, about: 'Thickness of the leading air rim in units.' },
    rolls: { default: 11, min: 6, max: 18, about: 'Number of curling dust banks on the outer circle.' },
    bank: { default: 0.19, min: 0.11, max: 0.28, about: 'Size of each rolling crest of loose dust.' },
    flecks: { default: 8, min: 3, max: 16, about: 'Loose flecks that follow the snap of the string.' },
    travel: { default: 0.42, min: 0.29, max: 0.54, about: 'Seconds the smooth air ring travels before thinning away.' },
  },
  variants: {
    shortbow: { about: 'A quick compact snap throws a thin ring and very little dust.', speed: 1.27, params: { span: 0.84, draw: 0.48, radius: 1.4, rolls: 6, flecks: 4, width: 0.06 } },
    duneShot: { about: 'A heavy draw kicks up broad curls of ochre sand.', colors: ['#e89e54', '#934535', '#ffda89'], params: { radius: 2.52, bank: 0.27, rolls: 16, flecks: 14, draw: 1.14 } },
    silentRelease: { about: 'A pale lingering wake for a bow already drawn by the game.', colors: ['#81e0df', '#487da6', '#d4fadb'], parts: { bow: { off: true } }, params: { travel: 0.53, depth: 0.32, bank: 0.12, width: 0.14 } },
  },
  build(fx) {
    const { radius, depth, draw, span, width, rolls, bank, flecks, travel } = fx.p as Record<Control, number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const floor = -span * 0.69;
    const start = calm ? 0.65 : 0.14;
    const w = width * k * 1.55;
    const pinch = (s: number) => Math.sin(Math.PI * s) ** 0.6;

    // A second, slower ridge follows under the curls as the string rebounds.
    for (const echo of [false, true]) {
      const reach = radius * (echo ? 0.72 : 0.96);
      fx.ribbon({ name: echo ? 'dustEcho' : 'dustRing', space: 'ground',
        at: echo ? 0.123 : 0.045, dur: echo ? 0.41 : 0.57, segments: 48,
        path(s, u) {
          const a = TAU * s;
          const r = reach * (start + (1 - start) * ease.outCubic(u));
          return [r * Math.cos(a), floor + depth * r * Math.sin(a)];
        },
        width: u => w * (echo ? 0.65 : 1.16) * (1 - u ** 1.5),
        taper: s => 0.8 + 0.22 * Math.cos(TAU * 3 * s + phase),
        color: echo ? ['secondary', 'primary', 'secondary'] : ['primary', 'accent', 'secondary', 'accent', 'primary'],
        glow: echo ? 0.08 : 0.24,
      });
    }

    // Each bank follows a different stretch of the rim. Its lip turns back toward the centre as it rolls.
    const count = Math.round(rolls);
    const banks = Array.from({ length: count }, (_, i) => {
      const a = phase + (i + fx.rand.range(-0.2, 0.2)) * TAU / count;
      const dx = Math.cos(a), dy = Math.sin(a);
      const reach = radius * fx.rand.range(0.84, 1.02);
      const size = bank * fx.rand.range(0.7, 1.22) * k;
      const at = fx.rand.range(0.045, 0.12);
      const dur = fx.rand.range(0.53, 0.72);
      return { dx, dy, reach, size, at, dur };
    });
    // Keep the powder in a single sprite batch beneath all the curled edges.
    for (const { dx, dy, reach, size, at, dur } of banks) {
      const speed = (1 - start) * reach * Math.hypot(dx, dy * depth) * 4.7 / dur;
      fx.sprites({ name: 'powder', sprite: 'puff', space: 'ground', at, count: 3 * fx.intensity,
        from: { shape: 'point', at: [dx * reach * start, floor + dy * depth * reach * start] },
        dir: Math.atan2(depth * dy, dx), spread: 0.14, speed: [speed * 0.89, speed], drag: 4.65 / dur,
        life: [0.65 * dur, dur], size: [size * 0.52, size * 1.15], spin: calm ? 0 : [-3, 3],
        sizeOver: keys([0, 0], [0.4, 1], [0.65, 0.82], [1, 0]), alphaOver: fade(0.1, 0.53),
        color: ['secondary', 'primary', 'secondary'], alpha: fx.look.solid ? 0.75 : 0.55, glow: 0,
      });
    }
    for (const { dx, dy, reach, size, at, dur } of banks) {
      fx.ribbon({ name: 'rollers', space: 'ground', at, dur, segments: 14,
        path(s, u) {
          const angle = -0.8 + s * (3.8 + (calm ? 0.4 : 1.9 * u));
          const roll = size * (1.28 - 0.96 * s) * (0.3 + 0.7 * ease.outCubic(u));
          const r = reach * (start + (1 - start) * ease.outCubic(u)) + roll * Math.sin(angle);
          const along = 1.65 * roll * Math.cos(angle);
          return [dx * r - dy * along, floor + depth * (dy * r + dx * along)];
        },
        taper: pinch, width: keys([0, 0], [0.26, size * 1.12], [0.54, size * 0.84], [1, 0]),
        color: ['secondary', 'primary', 'accent', 'secondary'], glow: 0.08,
      });
    }

    // Both limbs and the string share their tips through the recoil, then withdraw together.
    const tip = (u: number) => -0.34 * span - (calm ? 0 : 0.09 * draw * Math.cos(13 * u) * (1 - u) ** 2);
    const length = (u: number) => span * (1 - u ** 4);
    for (const limb of [true, false]) {
      fx.ribbon({ name: 'bow', dur: 0.4, segments: 40,
        path(s, u) {
          const t = 2 * s - 1;
          const release = Math.max(0, u - 0.095);
          const displacement = calm ? 0.12 : Math.cos(17 * release) * Math.exp(-6 * release);
          const x = limb ? tip(u) * (1 - Math.cos(Math.PI * t)) * 0.5
            : tip(u) - draw * displacement * (1 - Math.abs(t));
          return [x, length(u) * t];
        },
        width: u => (limb ? 0.18 : 0.085) * k * (1 - u ** 3),
        taper: s => limb ? 0.28 + 0.72 * Math.sin(Math.PI * s) : 1,
        color: limb ? ['secondary', 'primary', 'accent', 'primary', 'secondary'] : ['primary', 'core', 'primary'], glow: 0.32,
      });
    }

    // The ring is seen edge-on down the shot axis, not in the plane of the dust.
    fx.ribbon({ name: 'airRing', at: 0.032, dur: travel, segments: 72,
      path(s, u) {
        const a = s * TAU;
        const r = span * (start + (1 - start) * ease.outCubic(u));
        return [radius * (calm ? 0.23 : 0.55 * ease.out(u)) + 0.41 * r * Math.cos(a), r * Math.sin(a)];
      },
      width: u => w * (1 - u * u), taper: s => 0.85 + 0.35 * Math.cos(TAU * s),
      color: ['accent', 'primary', 'secondary', 'primary', 'accent'], glow: 0.62,
    });
    fx.sprites({ name: 'flecks', sprite: 'shard', count: flecks * fx.intensity, at: 0.04, emit: 0.085,
      from: { shape: 'disc', at: [-0.18, 0], r: 0.2 * span },
      life: [0.32, 0.55], speed: [1.7, calm ? 2.1 : 5.3], dir: 0, spread: 1.32, gravity: 3.6, drag: 3.1,
      size: [0.048, 0.092], aspect: [1.3, 2.8], sizeOver: u => 1 - u * u, alphaOver: fade(0.06, 0.38),
      color: ['core', 'accent', 'primary'], glow: 0.34,
    });
    fx.feel({ shake: 0.055 });
    fx.sound('pop', { pitch: 1.54, volume: 0.54 });
    fx.sound('whoosh', { at: 0.042, pitch: 1.3, volume: 0.38 });
  },
});
