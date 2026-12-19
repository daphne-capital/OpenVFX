import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { feltFriend, toyTable } from '../../shapes/felt-figure-tumble.ts';

const duration = 2.16;
const smooth = (x: number) => ease.smooth(clamp01(x));

export default defineEffect({
  id: 'ambient.felt-figure-tumble', category: 'ambient', title: 'Felt figures tumbling onto a table',
  use: 'Place at the centre of a craft table when a handful of stitched toy animals spills out of a bag.',
  find: {
    en: ['felt figures tumbling onto table', 'soft toys falling on a tabletop', 'stuffed animal dolls bouncing', 'hand sewn wool plushies spilling out'],
    zh: ['毛毡小动物翻滚落到桌上', '布偶掉在桌面上', '毛绒玩具弹跳', '手缝玩偶散落'],
  },
  events: ['item.drop', 'land'], timing: 'once', duration, center: [0, 1.16], extent: 2.78, extentMax: 3.42,
  kind: 'figure', objects: ['table'],
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of stuffed figures in the handful.' },
    size: { default: 1.09, min: 0.72, max: 1.2, about: 'Size of each toy before the squeeze on landing.' },
    width: { default: 2.66, min: 2.21, max: 3.18, about: 'Half width of the table and space available to scatter.' },
    drop: { default: 2.26, min: 1.21, max: 2.75, about: 'Height of the tumble above the seated position.' },
    stagger: { default: 0.43, min: 0.13, max: 0.66, about: 'Seconds between the first and last toys leaving the bag.' },
    turns: { default: 0.79, min: 0.31, max: 1.22, about: 'Turns each figure makes on the way down.' },
    bounce: { default: 0.31, min: 0.12, max: 0.44, about: 'Fraction of the downward speed retained on the first hop.' },
    stitch: { default: 1, min: 0.58, max: 1.46, about: 'Density of the stitches around each face and bib.' },
    nap: { default: 1, min: 0.3, max: 1.65, about: 'Roughness of the felt surface and its fuzzy edge.' },
    grain: { default: 1, min: 0.48, max: 1.65, about: 'Frequency of the wavy grain on the tabletop.' },
  },
  variants: {
    nurseryPair: { about: 'Two big pastel playmates land side by side with barely a hop.',
      colors: ['#ed847e', '#6984b3', '#f6c46f', '#fff1cb'], params: { count: 2, size: 1.15, drop: 1.54, bounce: 0.16, turns: 0.37 } },
    toyBox: { about: 'Four small animals spin out of a toy box in quick succession.',
      params: { count: 4, size: 0.73, stagger: 0.28, turns: 1.15, bounce: 0.41, width: 3 }, speed: 1.15 },
    handmade: { about: 'Coarse wool figures with broad stitches tumble one by one onto a walnut bench.',
      colors: ['#78bfa3', '#b75350', '#f3ba57', '#fff1da'], parts: { table: { colors: ['#87432e', '#e4a057', '#fcc693'] } },
      params: { stitch: 0.62, nap: 1.59, grain: 0.64, stagger: 0.65, turns: 0.54 }, speed: 0.87 },
  },
  build(fx) {
    const { count, size, width, drop, stagger, turns, bounce, stitch, nap, grain } = fx.p as
      Record<'count' | 'size' | 'width' | 'drop' | 'stagger' | 'turns' | 'bounce' | 'stitch' | 'nap' | 'grain', number>;
    const calm = !!fx.reduced;
    const floor = fx.look.floor;
    const level = floor?.y ?? 0;
    const gravity = 16 * fx.look.gravity;
    const n = Math.round(count);
    const scale = Math.pow(fx.intensity, 0.18);
    const board = (u: number) => smooth(u * duration / 0.16) * smooth((duration - 0.09 - u * duration) / 0.34);
    fx.shape(toyTable, { name: 'table', dur: duration, pos: [0, level - 0.1],
      size: [u => width * board(u), u => 1.34 * board(u)], color: 'secondary', color2: 'primary', color3: 'accent',
      p: { grain }, glow: 0 });

    // Each toy has one flight clock: the silhouette, the squish and the shadow cannot drift apart.
    const toys = Array.from({ length: n }, (_, i) => {
      const lane = (i % 2 ? -1 : 1) * (1 - 2 * Math.floor(i / 2) / (n - 1));
      const at = stagger * i / (n - 1);
      const dur = duration - at;
      const radius = size * scale * Math.min(1, 3.25 / n) * fx.rand.range(0.93, 1.04);
      const h = drop * (calm ? 0.26 : 1) * fx.rand.range(0.9, 1.04);
      const stop = gravity > 0 ? Math.sqrt(2*h / gravity) : Infinity;
      const rebound = (calm ? 0.08 : floor?.bounce ?? bounce);
      const hop = Number.isFinite(stop) ? 2 * stop * rebound : 0;
      const drift = fx.rand.range(-0.09, 0.09);
      const rest = (i === 0 ? 1.25 : i === 1 ? -0.55 : 0.14) + fx.rand.range(-0.19, 0.19);
      const angle = (i % 2 ? -1 : 1) * turns * (calm ? 0.41 : 6.283) * fx.rand.range(0.84, 1.08);
      const landing = lane * (width * 0.86 - radius * 0.66) + drift;
      const base = level + (i % 2 ? 0.075 : -0.045);
      const shrink = (u: number) => smooth(u*dur / 0.12) * smooth((duration - 0.28 - at - u*dur) / 0.36);
      const height = (t: number) => {
        if (t < stop) return h - 0.5 * gravity * t*t;
        const s = t - stop;
        if (s < hop) return 0.5 * gravity * s * (hop - s);
        const r = s - hop;
        return 0.5 * gravity * r * Math.max(0, hop * rebound - r);
      };
      const x = (t: number) => {
        const flight = Math.min(t,stop);
        const glide = smooth((t - stop) / 0.31) * (1 - (floor?.friction ?? 0.28));
        return landing * (1 - (calm ? 0.09 : 0.34) * (1 - flight / stop) - 0.11 * (1 - glide))
          + 0.5 * fx.look.wind * flight * flight;
      };
      const squash = (t: number) => (calm ? 0.2 : 1) * (Math.max(0,1 - Math.abs(t-stop-0.024)/0.081)
        + rebound*Math.max(0,1 - Math.abs(t-stop-hop-0.02)/0.075));
      const turn = (t: number) => rest + angle*(1 - Math.min(1,t/stop))
        - Math.sign(angle) * (calm ? 0.05 : 0.49) * Math.sin(Math.PI * clamp01((t - stop) / Math.max(0.1,hop)));
      return { i, at, dur, radius, stop, base, x, height, squash, turn, shrink };
    });
    for (const { at, dur, radius, base, x, height, shrink } of toys) {
      const pool = (u: number) => radius * shrink(u) / (1 + Math.abs(height(u*dur)) * 0.85);
      fx.shape(disc, { name: 'shadows', at, dur, pos: u => [x(u*dur), base],
        size: [u => 0.76 * pool(u), u => 0.15 * pool(u)], color: 'dark', color2: 'dark',
        p: { radius: 0.9, hole: -0.1, bloom: 0 }, alpha: 0.54, glow: 0 });
    }
    for (const { i, at, dur, radius, base, stop, x, height, turn, squash, shrink } of toys) {
      fx.shape(feltFriend, { name: i % 2 ? 'playmates' : 'figures', at, dur,
        pos: u => [x(u*dur), base + height(u*dur) + radius*shrink(u)*(0.695 - 0.2*Math.sin(turn(u*dur))**2 - 0.16*squash(u*dur))],
        size: u => radius*shrink(u), glow: 0,
        color: i % 3 === 0 ? 'primary' : i % 3 === 1 ? 'accent' : 'core',
        color2: i % 3 === 0 ? 'accent' : 'primary', color3: i % 3 === 2 ? 'secondary' : 'core',
        p: { animal: i % 3, stitch, nap, turn: u => turn(u*dur), press: u => squash(u*dur) } });
      if (at + stop < duration - 0.28) {
        fx.sound('hit', { at: at + stop, volume: 0.21, pitch: 0.77 + 0.1*i });
        if (i === 0 && !calm) fx.feel({ at: at + stop, shake: 0.035 });
      }
    }
  },
});
