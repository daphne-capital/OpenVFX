import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { roastPan, beanHeap } from '../../shapes/ambient-roasting.ts';

type Params = 'roast' | 'panHeat' | 'beanCount' | 'beanSize' | 'tumble' | 'panSize' | 'smoke' | 'crackle';

// One batch takes six seconds: 36 drawings a second in a whole number in both stepped themes (90 and 72). The beans
// are in the pan from START to END; in the last of the period the batch is tipped out (the heap shrinks away) and the
// next one, green again, is poured in, so the loop closes on an empty pan, not a jump of colour.
const PERIOD = 6;
const START = 0.3;
const END = 5.6;
// The shape's quad half-size per unit of pan size: the pan's rim is 0.78 of it wide.
const QUAD = 1.2;
const G = 12;

/** Both versions share one builder; `calm` is the reduced-motion one: the beans rest and nothing hops. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const S = QUAD * fx.p.panSize;
  const roast = fx.p.roast;
  const heat = fx.p.panHeat;
  const thin = fx.look.backdrop === 'light' ? 'dark' : 'core';
  const smokeRole: Role = thin;

  // ---- The coals under the pan: a warm light (soft themes) and embers rising off them.
  if (soft) {
    fx.shape(glow, {
      name: 'coals', dur: PERIOD, size: S * (0.85 + 0.25 * heat), pos: [0, -0.4 * S], color: 'secondary', color2: 'accent', glow: 1,
      alpha: (u) => Math.min(1, (0.28 + 0.22 * heat) * (1 + 0.15 * Math.sin(u * 6.2831853 * 6))), p: { power: 1.5 },
      close: { alpha: fall(0) },
    });
    fx.light({ name: 'coals', dur: PERIOD, color: 'secondary', intensity: 0.45 * heat, radius: 3 * S, pos: [0, -0.3 * S] });
  }
  const embers = fx.p.panHeat * (calm ? 5 : 9) * fx.intensity;
  fx.sprites({
    name: 'coals', sprite: 'mote', rate: embers, life: [0.5, 1], from: { shape: 'box', w: 1.3 * S, h: 0.12 * S, at: [0, -0.55 * S] },
    dir: Math.PI / 2, spread: 0.7, speed: [0.3, 1.1], drag: 0.8, gravity: -1.2, size: [0.045, 0.085],
    sizeOver: flat ? keys([0, 0.8], [0.6, 1], [0.8, 0.5], [0.801, 0]) : bump(0.3), color: ['core', 'primary', 'secondary', 'accent'], glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  // ---- The pan, and the beans lying in it. The heap's colour is one stage along the roast, and the stage goes from
  // green to the roast's own end over the batch.
  const batch = (u: number): number => {
    const t = u * PERIOD;
    return Math.min(1, Math.max(0, (t - START) / (END - START)));
  };
  const size = (u: number): number => {
    // Poured in over the first 0.2 s, tipped out over the last 0.35 s.
    const up = Math.min(1, u * PERIOD / 0.2);
    const down = Math.min(1, (PERIOD - u * PERIOD) / 0.35);
    return S * Math.min(up, down);
  };
  fx.shape(roastPan, {
    name: 'pan', dur: PERIOD, size: S, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.3,
    close: { size: ramp(1, 0, ease.in) },
  });
  fx.shape(beanHeap, {
    name: 'beans', dur: PERIOD, size, color: 'good', color2: 'gold', color3: 'secondary', glow: 0.2,
    p: { stage: (u) => roast * batch(u), spread: 0.3, rate: calm ? 0 : 12, mound: 1 },
    close: { size: ramp(1, 0, ease.in) },
  });

  // ---- Beans that hop and tumble. Three populations, by the roast: green ones early, gold ones through the middle,
  // brown ones at the end; each is thrown for part of the batch and they overlap, so the pan turns colour as a whole.
  const when = (stage: number): number => START + Math.min(1, stage / roast) * (END - START);
  const hops = fx.p.beanCount * (calm ? 0 : 1) * fx.intensity;
  const v0 = 2.6 * fx.p.tumble;
  const bean = fx.p.beanSize * 0.065 * fx.p.panSize;
  const throwBeans = (color: Role, from: number, to: number): void => {
    const span = to - from;
    if (span < 0.15 || hops <= 0) return;
    fx.sprites({
      name: 'beans', sprite: 'disc', at: from, dur: PERIOD, emit: span, count: hops * span, life: [(1.75 * v0) / G, (1.95 * v0) / G],
      from: { shape: 'line', from: [-0.5 * S, 0.1 * S], to: [0.5 * S, 0.14 * S] }, dir: Math.PI / 2, spread: 0.55,
      speed: [0.9 * v0, v0], gravity: G, size: [bean * 0.9, bean * 1.15], aspect: [1.4, 1.6], rot: [0, 6.28], spin: calm || pixel ? 0 : [-6, 6],
      sizeOver: keys([0, 1], [0.86, 1], [1, 0.3]), color, glow: 0,
      close: { size: keys([0, 1], [0.5, 0]) },
    });
  };
  throwBeans('good', START, when(0.42));
  throwBeans('gold', when(0.3), when(0.8));
  throwBeans('secondary', when(0.7), END);

  // ---- First crack: bright little pops over the heap as the beans heat.
  fx.sprites({
    name: 'crackle', sprite: 'flare', rate: fx.p.crackle * fx.intensity * (calm ? 0.4 : 1), life: [0.2, 0.4],
    from: { shape: 'box', w: 1.1 * S, h: 0.2 * S, at: [0, 0.14 * S] }, dir: Math.PI / 2, spread: 1, speed: [0.3, 1.2], drag: 3,
    size: [0.1, 0.17], sizeOver: bump(0.3), color: ['core', 'gold', 'accent'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
  });

  // ---- Smoke: a thin pale wisp (a dark one over a light background) climbing off the heap.
  fx.sprites({
    name: 'smoke', sprite: 'puff', rate: fx.p.smoke * (calm ? 1.5 : 2.5) * fx.intensity, life: [0.8, 1],
    from: { shape: 'box', w: 1.0 * S, h: 0.1 * S, at: [0, 0.2 * S] }, dir: Math.PI / 2, spread: 0.4, speed: [0.4, 0.9], drag: 0.6,
    gravity: -0.4, size: [0.09, 0.15], sizeOver: ramp(0.6, 1.5, ease.out), color: smokeRole, alpha: 0.5,
    alphaOver: flat ? 1 : keys([0, 0], [0.2, 1], [1, 0]), wobble: { amp: 0.12, freq: 1.5 }, glow: 0.3,
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.sound('rain', { loop: true, volume: 0.18 });
  fx.sound('pop', { when: 'stop', volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.ethiopian',
  title: 'Coffee roasting',
  category: 'ambient',
  use: 'Beans roasting in a shallow iron pan over charcoal: a hearth, a coffee ceremony or a market stall. Play it where the pan sits; one batch takes six seconds and then the next goes in.',
  find: {
    en: ['coffee roasting', 'roasting beans', 'coffee ceremony', 'pan over coals', 'beans turning brown', 'ethiopian coffee', 'charcoal', 'kitchen'],
    zh: ['烘焙咖啡', '咖啡豆', '咖啡仪式', '炭火', '炒豆', '埃塞俄比亚咖啡'],
  },
  source: 'ethiopian/beans-turning-brown',
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.5,
  attack: 0.1,
  extent: 2,
  // Pan size 1.6 makes the quad 1.92 units, and the smoke climbs about 1.4 more above it.
  extentMax: 3.4,
  params: {
    roast: { default: 0.8, min: 0.3, max: 1, about: 'How dark the batch gets by the end: 0.3 stays pale green, 0.6 reaches gold, 1 is deep brown.' },
    panHeat: { default: 1, min: 0.3, max: 2, about: 'Heat of the charcoal: the glow under the pan and how many embers rise.' },
    beanCount: { default: 8, min: 2, max: 20, about: 'Beans thrown up out of the heap each second.' },
    beanSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the beans thrown up; 1.6 is plump.' },
    tumble: { default: 1, min: 0.5, max: 1.6, about: 'How hard the beans hop: higher throws them higher and faster.' },
    panSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the pan and the heap, 1 is about two units wide.' },
    smoke: { default: 1, min: 0, max: 2, about: 'How much smoke climbs off the pan; 0 for none.' },
    crackle: { default: 2.5, min: 0, max: 8, about: 'Bright pops a second over the beans; 0 for none.' },
  },
  variants: {
    light: {
      about: 'A pale, quick roast that only gets as far as gold, with little smoke.',
      params: { roast: 0.5, smoke: 0.3, crackle: 1 },
    },
    dark: {
      about: 'A long roast to deep brown, with thick smoke, hot coals and loud crackle.',
      params: { roast: 1, smoke: 1.7, panHeat: 1.7, crackle: 6 }, volume: 1.2,
    },
    mini: {
      about: 'A small pan and a few light beans, for a stall at the edge of a busy scene.',
      params: { panSize: 0.65, beanCount: 4, beanSize: 0.9, smoke: 0.5 }, volume: 0.5,
    },
    ceremony: {
      about: 'A gentle, slow pan with warm gold coals and a long ribbon of smoke, for a coffee ceremony.',
      colors: ['#ffc23a', '#c4531c', '#6fd86a'], params: { tumble: 0.7, smoke: 1.8, beanCount: 5, panHeat: 0.7 }, speed: 0.8,
    },
    frantic: {
      about: 'Beans flung high and fast over fierce coals, for a rushed or comic kitchen.',
      params: { tumble: 1.5, beanCount: 18, panHeat: 1.9, crackle: 7 }, speed: 1.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
