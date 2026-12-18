import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { tallyBell } from '../../shapes/tally-bell.ts';

export default defineEffect({
  id: 'text.chiming-bell-score',
  title: 'Chiming bell with rising numbers',
  category: 'text',
  use: 'Play at a reward counter to ring a bell and send a score upward on each strike; pass text to show the same award each time.',
  find: {
    en: ['chiming bell with rising numbers', 'ringing score bell', 'bonus tally chimes', 'bell with floating points', 'reward bell count up'],
    zh: ['铃铛响起数字上浮', '奖励铃声', '加分飘字', '摇铃计分', '钟声与上升数字'],
  },
  events: ['ui.ready'],
  timing: 'once', duration: 2, extent: 2.35, extentMax: 3.25, center: [0, .68],
  kind: 'glyph', objects: ['bell'], needs: ['text'],
  params: {
    strikes: { default: 3, min: 2, max: 4, about: 'Number of chimes in the tally.' },
    radius: { default: 1.08, min: .78, max: 1.3, about: 'Size of the bell and its hanging loop.' },
    swing: { default: .41, min: .14, max: .59, about: 'How far the bell rocks to each side in radians.' },
    flare: { default: .24, min: .13, max: .33, about: 'How far the rolled rim flares out from the dome.' },
    reach: { default: .9, min: .48, max: 1.35, about: 'Distance the ringing arcs travel beyond the bell.' },
    rise: { default: 1.48, min: 1, max: 1.95, about: 'Height each award climbs above the crown.' },
    numberSize: { default: .71, min: .42, max: .86, about: 'Cap height of the floating numbers.' },
    spread: { default: .52, min: .24, max: .88, about: 'Sideways separation of successive awards from the centre line.' },
    life: { default: .82, min: .62, max: .92, about: 'Seconds each award stays in view.' },
  },
  variants: {
    jackpot: { about: 'Four exuberant gold strikes for a jackpot.', colors: ['#ffbc21', '#be470d', '#fff393'], params: { strikes: 4, swing: .57, spread: .78, reach: 1.24, flare: .31 } },
    reminder: { about: 'Two small blue chimes for a quiet reminder.', colors: ['#72dffa', '#3557c6', '#86ffe2'], params: { strikes: 2, radius: .81, swing: .18, reach: .52, numberSize: .42 }, speed: 1.18 },
    highScore: { about: 'Large pink scores float high above a narrow silver bell.', colors: ['#cedbff', '#6944ac', '#ff568e'], params: { flare: .14, rise: 1.94, numberSize: .7, life: .91 }, speed: .86 },
  },
  build(fx) {
    const { strikes, radius, swing, flare, reach, rise, numberSize, spread, life } = fx.p as Record<
      'strikes' | 'radius' | 'swing' | 'flare' | 'reach' | 'rise' | 'numberSize' | 'spread' | 'life', number>;
    const calm = fx.reduced === true;
    const n = Math.round(strikes);
    const k = Math.sqrt(fx.intensity);
    const side = fx.rand.sign();
    const beat = .94 / (n - 1);
    const first = .1;
    const last = first + .94;
    const duration = last + .74;
    const strength = swing * fx.rand.range(.92, 1.06) * (calm ? .16 : 1);
    const wave = (t: number) => side * Math.cos(Math.PI * (t - first) / beat)
      * Math.exp(-5 * Math.max(0, t - last));
    const tilt = (u: number) => strength * wave(u * duration);
    const size = (u: number) => radius * k * ease.outBack(clamp01(u * duration / .17))
      * (1 - ease.smooth(clamp01((u * duration - last - .31) / .42)));

    // Rotate around the hanging loop, not the centre of the casting.
    fx.shape(tallyBell, {
      name: 'bell', dur: duration, size, rot: tilt,
      pos: u => [.7 * size(u) * Math.sin(tilt(u)), .7 * size(u) * (1 - Math.cos(tilt(u)))],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: .06,
      p: { flare, hammer: u => -.32 * wave(u * duration - .035) * (calm ? .15 : 1), sheen: u => -.56 * tilt(u) },
    });

    for (let i = 0; i < n; i++) {
      const at = first + beat * i;
      const dir = side * (i % 2 ? -1 : 1);
      // Separate opposite beats laterally when there is not enough vertical travel between them.
      const climb = rise * (calm ? .58 : 1);
      const packed = clamp01((.84 - climb * beat / life) / .5);
      const lane = dir * (spread + packed * (.84 - .5 * spread)) * fx.rand.range(.97, 1.04);
      const award = fx.label || `+${(i + 1) * 10}`;
      const height = k * Math.min(numberSize, 2.65 / Math.max(1, Array.from(award).length));
      const pop = keys([0, 0], [.15, calm ? 1 : 1.12], [.26, 1], [.74, 1], [.89, .77], [1, 0]);
      fx.text({
        name: 'numbers', text: award, at, dur: life, color: 'accent',
        size: u => height * pop(u),
        pos: u => [k * lane * (1 - (.55 - .48 * packed) * (1 - u) ** 2),
          k * (.93 * radius + climb * (.35 * u + .65 * ease.out(u)))],
        rot: u => calm ? 0 : dir * .13 * (1 - u) ** 3,
        alpha: fx.look.solid > 0 ? 1 : u => 1 - ease.in(clamp01((u - .72) / .28)),
      });
      for (const flank of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          const halfAngle = fx.rand.range(.38, .5) * (j === 0 ? 1 : .83);
          fx.ribbon({
            name: 'chimes', at: at + j * .082, dur: .36, segments: 14,
            path: (s, u) => {
              const a = (2 * s - 1) * halfAngle;
              const r = k * (radius * (.84 + flare * .5 + .66 * Math.max(0, flank * tilt((at + j * .082 + u * .36) / duration)))
                + reach * (calm ? .42 : 1) * ease.out(u));
              return [flank * r * Math.cos(a), r * Math.sin(a)];
            },
            width: u => k * (j === 0 ? .125 : .085) * (1 - u * u),
            taper: s => Math.sin(Math.PI * s) ** .55,
            color: j === 0 ? ['secondary', 'primary', 'secondary'] : ['primary', 'core', 'primary'], glow: .4,
          });
        }
      }
      fx.sound('coin', { at, pitch: .74 + .13 * i, volume: .68 });
      fx.sound('sparkle', { at: at + .04, pitch: .89 + .13 * i, volume: .22 });
    }
  },
});
