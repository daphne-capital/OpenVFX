import { defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import { iceWall } from '../../shapes/ice-wall-breach.ts';

export default defineEffect({
  id: 'water.ice-wall-breach',
  title: 'Ice wall breach',
  category: 'water',
  kind: 'liquid',
  objects: ['wall'],
  use: 'Place at the fracture point as an ice wall splits open and a torrent of water bursts through.',
  find: {
    en: ['cracking frozen wall water burst', 'ice dam break', 'water bursting through ice', 'flood breach', 'shattering ice wall'],
    zh: ['冰墙破裂喷水', '冰坝决堤', '水流冲破冰墙', '冰墙碎裂'],
  },
  events: ['water.splash', 'hit.heavy'],
  timing: 'once',
  duration: 1.25,
  extent: 2.55,
  extentMax: 3.3,
  elemental: true,
  params: {
    radius: { default: 1.74, min: 1.1, max: 2.3, about: 'Half the width of the frozen wall.' },
    delay: { default: .24, min: .14, max: .37, about: 'Seconds for cracks to spread before the water breaks through.' },
    cracks: { default: 7, min: 4, max: 11, about: 'Number of faults spreading from the breach.' },
    width: { default: .36, min: .2, max: .56, about: 'Thickness of each surging stream.' },
    reach: { default: 1.98, min: 1.35, max: 2.7, about: 'Distance the outermost streams fan out.' },
    drops: { default: 42, min: 16, max: 78, about: 'Number of airborne water droplets.' },
    shards: { default: 17, min: 6, max: 30, about: 'Number of ice splinters thrown out at the break.' },
  },
  variants: {
    darkWater: {
      about: 'A broad surge of inky water breaks through a pale wall in a flooded vault.',
      colors: ['#183854', '#0a112a', '#346087', '#83bacf'],
      parts: { wall: { colors: ['#85bece', '#345574', '#d3f4fb'] } },
      params: { width: .54, delay: .33, shards: 8 },
    },
    springThaw: {
      about: 'A small turquoise freshet slips through a thin shelf of melting ice.',
      colors: ['#22cbb7', '#186a9b', '#b4f6e8'],
      params: { radius: 1.22, reach: 1.5, cracks: 4, width: .21, drops: 21 },
    },
    flashFlood: {
      about: 'A sudden pressure surge tears open a large dam and sends spray flying wide.',
      params: { delay: .14, radius: 2.12, cracks: 10, drops: 72, reach: 2.58 },
      speed: 1.24,
    },
    meltingSnow: {
      about: 'A white snow wall softens and slumps open as thin streams of meltwater trickle down.',
      colors: ['#4da8dc', '#246696', '#9cd7f5', '#f5fafe'],
      glow: .12,
      speed: .62,
      intensity: .72,
      params: { radius: 1.56, delay: .36, cracks: 5, width: .2, reach: 1.4, drops: 30, shards: 6 },
      parts: {
        wall: { colors: ['#e2eef7', '#9bb9d4', '#ffffff'] },
        cracks: { colors: ['#7baed4', '#4d82ab', '#d8ecf8'], size: .65 },
        water: { stretch: [.74, 1.12] },
        foam: { colors: ['#e3f3fc'], size: .55, stretch: [.74, 1.12] },
        shards: { off: true },
        spray: { colors: ['#d8f0ff', '#4da8dc', '#ffffff'], size: .95 },
      },
    },
  },
  build(fx) {
    const { radius, delay, cracks, width, reach, drops, shards } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const wallLife = delay + .57;
    const breakAt = delay / wallLife;
    fx.shape(iceWall, {
      name: 'wall', dur: wallLife, size: [radius, radius * .76],
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { hole: keys([0, -.12], [breakAt, -.03], [breakAt + .13, .44], [.76, .68], [1, 1.48]) },
    });

    const count = Math.round(cracks);
    for (let i = 0; i < count; i++) {
      const angle = (i + fx.rand.range(-.23, .23)) * TAU / count;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const len = radius * fx.rand.range(.73, .9) / Math.max(Math.abs(dx), Math.abs(dy));
      const bends = [0, .053, -.036, .072, -.021, .012, 0].map(v => v * fx.rand.range(.6, 1.5));
      fx.ribbon({
        name: 'cracks', dur: delay + .2, segments: 6,
        path: s => {
          const j = Math.min(5, Math.floor(s * 6));
          const a = bends[j] ?? 0;
          const b = a + ((bends[j + 1] ?? 0) - a) * (s * 6 - j);
          return [len * (dx * s - dy * b), len * .76 * (dy * s + dx * b)];
        },
        head: ramp(0, 1, u => ease.outCubic(Math.min(1, u * (delay + .2) / delay))),
        tail: keys([0, 0], [delay / (delay + .2), 0], [1, 1]),
        width: .103 * radius, taper: s => 1 - .88 * s, color: ['core', 'core', 'accent'], glow: .14,
      });
    }

    fx.ribbon({
      name: 'water', at: delay, dur: .67, segments: 20,
      path: (s, u) => [.09 * k * Math.sin(s * 7 - u * 8), -s * reach * .91 * k],
      width: keys([0, 0], [.23, 3.7 * width * k], [.61, 4.25 * width * k], [1, 0]),
      taper: s => .5 + .9 * Math.sin(s * 2.85),
      head: ramp(0, 1, ease.outCubic), tail: keys([0, 0], [.55, 0], [1, 1]),
      color: ['secondary', 'primary', 'accent'], glow: 0,
    });
    for (let i = -3; i <= 3; i++) {
      const side = i / 3;
      const x = side * reach * k;
      const y = reach * (fx.rand.range(-.87, -.57) + .48 * Math.abs(side)) * k;
      const crest = reach * fx.rand.range(.87, 1.24) * k;
      const start = delay + fx.rand.range(0, .052);
      const dur = fx.rand.range(.44, .62);
      for (const foam of [false, true]) {
        fx.ribbon({
          name: foam ? 'foam' : 'water', at: start, dur, segments: 18,
          path: (s, u) => [
            x * s + .06 * k * Math.sin(12 * s - 7 * u) * s,
            y * s + crest * s * (1 - s) - .34 * reach * u * u * s + (foam ? .32 * width : 0),
          ],
          head: u => ease.outCubic(Math.min(1, u * 2.3)),
          tail: keys([0, 0], [.4, 0], [1, 1]),
          width: ramp(width * k * (foam ? .23 : 1.36), 0, u => Math.max(0, (u - .55) / .45)),
          taper: s => .72 + .92 * Math.sin(Math.PI * s) - .5 * s,
          color: foam ? 'core' : ['secondary', 'primary', 'accent'], glow: foam ? .25 : 0,
        });
      }
    }
    fx.sprites({
      name: 'shards', at: delay, sprite: 'shard', count: shards * fx.intensity,
      life: [.29, .53], speed: [4 * k, 7 * k], drag: 3.2, gravity: 6,
      size: [.07, .15], aspect: [1.4, 2.4], spin: [-7, 7], sizeOver: fall(.36),
      color: ['core', 'accent', 'secondary'], glow: .1,
    });
    fx.sprites({
      name: 'spray', at: delay, emit: .18, sprite: 'mote', count: drops * fx.intensity,
      life: [.32, .66], dir: Math.PI / 2, spread: 3.8, speed: [3 * k, 6 * k], drag: 2.2,
      gravity: 9, size: [.048, .105], aspect: [1.2, 2.2], rot: 'velocity',
      sizeOver: fall(.42), color: ['core', 'primary', 'accent'], glow: .26,
    });
    fx.feel({ at: delay, shake: .21, hitstop: 28 });
    fx.sound('hit', { pitch: 1.65, volume: .5 });
    fx.sound('heavy', { at: delay, volume: .56 });
    fx.sound('whoosh', { at: delay, pitch: .81, volume: .72 });
    fx.sound('rain', { at: delay + .08, volume: .43 });
  },
});
