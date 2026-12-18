import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { chalkTick } from '../../shapes/ui-dropping-chalk-ticks.ts';

const params = {
  count: { default: 3, min: 2, max: 5, about: 'Number of chalk ticks in the row.' },
  size: { default: 0.78, min: 0.56, max: 0.92, about: 'Half size of each hand-drawn mark.' },
  weight: { default: 0.16, min: 0.11, max: 0.21, about: 'Thickness of the chalk tip relative to the mark.' },
  height: { default: 1.66, min: 0.74, max: 2.25, about: 'Distance the ticks drop before sticking to the board.' },
  interval: { default: 0.14, min: 0.06, max: 0.2, about: 'Delay in seconds between the first and second tick in a trio.' },
  grain: { default: 0.8, min: 0.2, max: 1, about: 'Roughness of the broken edges and chalk grooves.' },
  powder: { default: 11, min: 4, max: 20, about: 'Grains of loose powder kicked out by each tick.' },
};

function makeBuild(calm: boolean) {
  return function build(fx: Fx<keyof typeof params>) {
    const { count, size, weight, height, interval, grain, powder } = fx.p;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const radius = size * k * Math.min(1, 3.25 / n);
    const flight = 0.36;
    const drop = height * k * (calm ? 0.09 : 1);
    const drift = fx.look.wind * flight * flight * 0.5 * (calm ? 0.09 : 1);
    const fall = drop * fx.look.gravity;
    const flat = fx.look.solid > 0;
    for (let i = 0; i < n; i++) {
      const start = interval * 2 * i / (n - 1);
      const dur = 1.06 + 0.55 * (2 * interval - start);
      const x = (i - (n - 1) / 2) * radius * 1.98;
      const y = radius * fx.rand.range(-0.06, 0.06);
      const lean = fx.rand.range(-0.12, 0.12);
      const turn = calm ? 0 : fx.rand.range(-0.36, 0.36);
      const r = radius * fx.rand.range(0.94, 1.04);
      const bend = fx.rand.range(-0.075, 0.075);
      const restX = x + drift;
      const restY = y + drop - fall;
      const t = (u: number) => Math.min(1, u * dur / flight);
      const bounce = (u: number) => {
        const a = Math.min(1, Math.max(0, (u * dur - flight) / 0.17));
        return 0.08 * fall * 4 * a * (1 - a);
      };
      fx.shape(chalkTick, {
        name: 'ticks', at: start, dur,
        pos: u => [x + drift * t(u) ** 2, y + drop - fall * t(u) ** 2 + bounce(u)],
        rot: u => lean + turn * (1 - ease.out(t(u))),
        size: keys([0, 0.34 * r], [0.12 / dur, r], [flight / dur, r], [(flight + 0.05) / dur, 1.08 * r], [0.53 / dur, r], [0.76, r], [0.9, 0.56 * r], [0.96, 0], [1, 0]),
        color: 'primary', color2: 'secondary', color3: 'accent',
        alpha: flat ? 1 : keys([0, 0.5], [0.1, 1], [0.71, 1], [1, 0]), glow: 0.04,
        p: { weight, bend, grain, draw: u => ease.out(Math.min(1, u / 0.23)) },
      });
      fx.sprites({
        name: 'crumbs', at: start + flight, from: { shape: 'disc', r: r * 0.13, at: [restX - 0.22 * r, restY - 0.5 * r] },
        sprite: 'shard', count: powder * fx.intensity * 0.48, life: [0.2, 0.39],
        speed: [r * 1.7, r * 3.35], dir: Math.PI / 2, spread: 3.9, gravity: 8 * k,
        rot: [0, Math.PI], spin: [-5, 5], size: [0.065 * r, 0.13 * r],
        sizeOver: keys([0, 1], [0.28, 0.9], [1, 0]), color: ['accent', 'primary', 'secondary'],
      });
      fx.sprites({
        name: 'powder', at: start + flight, emit: 0.07,
        from: { shape: 'line', from: [restX - 0.3 * r, restY - 0.54 * r], to: [restX + 0.72 * r, restY + 0.6 * r] },
        sprite: 'mote', count: powder * fx.intensity, life: [0.32, 0.59],
        gravity: 5 * k, speed: [0.6 * r, 1.9 * r], size: [0.052 * r, 0.115 * r],
        sizeOver: keys([0, 0.68], [0.18, 1], [1, 0]), color: ['core', 'accent', 'primary'], glow: 0.12,
      });
      fx.sound('pop', { at: start + flight, volume: 0.28, pitch: 0.94 + 0.09 * i });
    }
  };
}

export default defineEffect({
  id: 'ui.dropping-chalk-ticks',
  title: 'Dropping chalk tick marks',
  category: 'ui',
  use: 'Play at the centre of a completed checklist row to drop a sequence of chalk checks with a sprinkle of powder.',
  find: {
    en: ['dropping chalk tick marks', 'falling chalk checkmarks', 'blackboard checklist', 'hand drawn correct answers', 'chalk dust ticks'],
    zh: ['掉落的粉笔对勾', '黑板打勾', '粉笔勾选标记', '答对打勾', '粉笔灰掉落'],
  },
  events: ['ui.confirm'], timing: 'once', duration: 1.54,
  extent: 2.55, extentMax: 3.42, center: [0, 0.5], kind: 'glyph', objects: [],
  params,
  variants: {
    doubleCheck: { about: 'Two broad green ticks confirm a correct answer.', colors: ['#39ca80', '#14795c', '#adffbf'], params: { count: 2, weight: 0.2, size: 0.92, height: 1.05 } },
    quickQuiz: { about: 'Five fine pastel ticks fall in quick succession for a quiz streak.', colors: ['#ff939a', '#ac5994', '#ffd692'], speed: 1.32, params: { count: 5, interval: 0.09, weight: 0.13, powder: 6 } },
    dustyBoard: { about: 'Rough ivory chalk showers the board with loose dust after a long drop.', colors: ['#f8ebcf', '#aa916d', '#fffaf1'], speed: 0.85, params: { grain: 1, powder: 20, height: 2.2, interval: 0.19 } },
  },
  build: makeBuild(false),
  reduced: makeBuild(true),
});
