import { defineEffect, ease, keys, lerp } from '../../core/index.ts';
import type { Fx, ShapeSpec } from '../../core/index.ts';
import { rafterBeam, spiderBody, spiderThread } from '../../shapes/ambient-thread.ts';

type Param = 'length' | 'drop' | 'coil' | 'spin' | 'width' | 'glow' | 'sway' | 'glint' | 'motes' | 'spider';

/** One round, in seconds: the sway and the winding of the thread repeat every round, so the loop joins up. */
const ROUND = 2;
/** Where the thread hangs from, in units over the effect's origin. */
const ATTACH = 0.4;
/** Room the quad leaves above the attachment point for the rafter, and under the thread's end for the spider. */
const ABOVE = 0.45;
const BELOW = 0.6;
/** Seconds the stop takes to reel the thread back up. */
const RELEASE = 0.8;

/**
 * The thread. A spider pays out a single silver strand from a rafter; as it sinks the thread winds up into two fibres
 * that cross, and a bead of light catches at every crossing. The payout takes `drop` seconds; the thread then hangs,
 * swaying, and when the game stops the effect the spider climbs back up, reeling it in. `calm` is the reduced-motion
 * version: the thread still pays out, but does not sway or turn and nothing twinkles.
 */
function thread(fx: Fx<Param>, calm: boolean): void {
  const L = fx.p.length;
  const n = fx.intensity;
  const drop = fx.p.drop;
  const hh = (L + ABOVE + BELOW) / 2;
  const centre = ATTACH + ABOVE - hh;
  const sway = calm ? 0 : fx.p.sway;
  const spin = calm ? 0 : Math.round(fx.p.spin);
  const chunk = Math.sqrt(fx.look.chunk);
  const base = {
    coil: fx.p.coil, amp: 0.07 * Math.min(1.4, 1 + 0.4 * (chunk - 1)), width: 0.04 * fx.p.width * chunk * Math.sqrt(n), spin, sway,
    bloom: fx.p.glow, size: fx.p.spider, wide: 1.5, glint: fx.p.glint * (calm ? 0.6 : 1),
  };
  const quad = { size: [1.3, hh] as const, pos: [0, centre] as const };
  const parts = (spec: Pick<ShapeSpec, 'at' | 'dur' | 'loop' | 'close'>, len: ShapeSpec['p'], off: number): void => {
    const p = (extra: Record<string, number | ((u: number) => number)>): Record<string, number | ((u: number) => number)> => ({
      ...base, ...extra, off, len: len?.len ?? L,
    });
    fx.shape(spiderThread, { ...quad, ...spec, name: 'thread', color: 'primary', color2: 'core', color3: 'accent', p: p({ mode: 0 }) });
    if (!calm) fx.shape(spiderThread, { ...quad, ...spec, name: 'glints', color: 'core', p: p({ mode: 1 }) });
    fx.shape(spiderBody, { ...quad, ...spec, name: 'spider', color: 'secondary', color2: 'core', color3: 'accent', p: p({}) });
  };
  // Reeling in: the thread's length runs back up over the release, ending with the spider at the rafter.
  // Everything is gone by 0.75 of the release; the size then closes the layer for certain.
  const gone = keys([0, 1], [0.78, 1], [1, 0]);
  const reel = { size: gone, alpha: gone, p: { len: (e: number): number => 1 - ease.inOut(Math.min(1, e / 0.75)) } };
  // Paying out: the thread lengthens over `drop` seconds, slowing as it hangs; a loop of its own never starts over.
  parts({ loop: false, dur: drop }, { len: (u: number): number => L * ease.out(Math.min(1, u)) } as ShapeSpec['p'], 0);
  parts({ at: drop, close: reel }, undefined, drop);

  // The rafter has a quad of its own and shortens to nothing at the end, so it stays where it hangs.
  fx.shape(rafterBeam, {
    size: [1.3, ABOVE], pos: [0, ATTACH], name: 'rafter', color: 'secondary', color2: 'accent', p: { ...base, len: L, off: 0 },
    close: { size: gone, alpha: gone, p: { wide: (e: number): number => 1 - ease.in(Math.min(1, e / 0.7)) } },
  });
  if (!calm) {
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: fx.p.motes * n, life: [0.6, 1], at: drop * 0.5,
      from: { shape: 'box', w: 1.6, h: L, at: [0, ATTACH - L / 2] }, speed: [0.05, 0.25], dir: Math.PI / 2, spread: 3,
      size: [0.03, 0.07], sizeOver: keys([0, 0], [0.3, 1], [0.7, 1], [1, 0]), color: ['core', 'accent', 'primary'], glow: 1,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }
  fx.sound('rise', { pitch: lerp(1.3, 0.8, Math.min(1, L / 4.5)), volume: 0.5 });
}

export default defineEffect({
  id: 'ambient.african-folklore',
  title: 'Spider thread',
  category: 'ambient',
  kind: 'cord',
  objects: ['spider', 'rafter'],
  use: 'A spider lowers a single silver thread from a rafter: a storytelling beat, a trickster\'s entrance, a magical clue or an object to climb. Play it where the thread should hang from, and stop it to reel the thread back in.',
  find: {
    en: ['spider thread', 'silk strand', 'spider lowering', 'anansi', 'trickster spider', 'folktale', 'hanging thread', 'silver thread', 'web strand'],
    zh: ['蜘蛛丝', '蜘蛛', '银线', '垂丝', '民间故事', '梁上垂线'],
  },
  events: ['objective', 'ui.target'],
  timing: 'sustained',
  duration: ROUND,
  release: RELEASE,
  attack: 0.2,
  extent: 2.5,
  center: [0, -1.6],
  // The thread at its longest hangs 4.5 units from 0.4 above the origin, with the spider 0.6 below its end.
  extentMax: 3.2,
  params: {
    length: { default: 3, min: 1.5, max: 4.5, about: 'How far the thread hangs below the rafter, in units: 1.5 a short drop, 4.5 a long one.' },
    drop: { default: 1.4, min: 0.6, max: 2.4, about: 'Seconds the spider takes to pay the thread out: 0.6 a quick drop, 2.4 a slow descent.' },
    coil: { default: 1.6, min: 0.8, max: 3, about: 'How tightly the two fibres wind round each other, in turns per unit: 0.8 loose, 3 tight.' },
    spin: { default: 1, min: 0, max: 4, about: 'Turns the winding makes each 2 seconds, rounded to a whole number; 0 holds the thread still.' },
    width: { default: 1, min: 0.5, max: 2.5, about: 'Thickness of the thread, as a share of the usual: 0.5 a hair, 2.5 a cord.' },
    glow: { default: 1, min: 0, max: 2, about: 'Strength of the soft glow round the thread and its beads of light in soft styles; 0 for none.' },
    sway: { default: 1, min: 0, max: 2, about: 'How far the thread swings from side to side as it hangs; 0 holds it straight.' },
    glint: { default: 1, min: 0.5, max: 2.2, about: 'Size of the beads of light where the fibres cross.' },
    motes: { default: 10, min: 0, max: 30, about: 'Specks of dust catching the light round the thread, per second; 0 for none.' },
    spider: { default: 1, min: 0, max: 2, about: 'Size of the spider on the end of the thread; 0 for none.' },
  },
  variants: {
    moonlit: {
      about: 'A pale thread in cold moonlight: blue-white silk and a long, glowing, slow descent.',
      colors: ['#bcd4ff', '#2c3f78', '#e6f0ff', '#ffffff'], params: { glow: 1.6, drop: 2.2, sway: 0.5 },
    },
    gold: {
      about: 'A golden thread of legend: a thick, brightly beaded strand with a big gold spider.',
      colors: ['#ffc83a', '#7a4a10', '#fff0a0', '#ffffff'], params: { width: 1.8, glint: 1.8, spider: 1.5, coil: 1.2 },
    },
    swift: {
      about: 'A quick drop on a long, fine line: the spider falls fast and the thread winds tight and fast.',
      params: { drop: 0.6, length: 4.2, coil: 2.6, spin: 3, width: 0.6 }, speed: 1.2,
    },
    ghost: {
      about: 'A ghost thread: no spider, no rafter, just a faint cold line swaying in a drift of dust.',
      colors: ['#9ad9d0', '#2e5a55', '#d8fff8', '#ffffff'], params: { motes: 30, sway: 1.6, spider: 0 }, parts: { rafter: { off: true } },
    },
    crimsonCobweb: {
      about: 'Delicate silver cobweb threads swaying without spider or rafter, traced by bright red sparkles chasing along the silk.',
      colors: ['#9aa4b6', '#4a5262', '#ff3434', '#e81c1c'],
      speed: 1.25,
      params: { drop: 0.6, length: 3.9, coil: 1.5, spin: 3, width: 0.85, glow: 1.0, sway: 1.5, glint: 2.2, motes: 30, spider: 0 },
      parts: {
        rafter: { off: true },
        spider: { off: true },
        thread: { colors: ['#949eb0', '#485060', '#c4ccd8', '#dce2ec'] },
        glints: { colors: ['#e81c1c', '#8c0000', '#ff5252', '#f02424'] },
        motes: { colors: ['#e61c1c', '#980000', '#ff5252', '#ff2e2e'] },
      },
    },
    risingLight: {
      about: 'A glowing pale line of light rising smoothly up to overhead rafters with drifting luminous motes and no spider.',
      colors: ['#fff3c4', '#4d3826', '#fffbe6', '#ffffff'],
      glow: 1.8,
      params: { length: 3.4, drop: 2.3, coil: 0.8, spin: 1, width: 1.1, glow: 2, sway: 0.25, glint: 1.6, motes: 24, spider: 0 },
      parts: {
        spider: { off: true },
        thread: { rotation: Math.PI, offset: [0, -2.6], stretch: [0.6, 1] },
        glints: { rotation: Math.PI, offset: [0, -2.6], stretch: [0.6, 1] },
        rafter: { colors: ['#6e5038', '#382618', '#b89468', '#fff4d6'], stretch: [1.35, 1] },
      },
    },
    glowingRopeGrip: {
      about: 'A thick, brightly glowing braided rope line hanging taut with luminous grip highlights and no spider or rafter.',
      colors: ['#ffcf66', '#8a5618', '#fff0b3', '#ffffff'],
      glow: 1.8,
      params: { length: 3.6, drop: 0.6, coil: 2.8, spin: 0, width: 2.4, glow: 2, sway: 0.15, glint: 1.5, motes: 12, spider: 0 },
      parts: {
        rafter: { off: true },
        spider: { off: true },
      },
    },
    electricBlueRope: {
      about: 'Two electric blue strands twist into a rope with cyan sparks shimmering at the crossings.',
      colors: ['#1044ff', '#0b3d91', '#008aff', '#32bcff'],
      glow: 1.3,
      speed: 1.25,
      params: { length: 3.8, drop: 0.6, coil: 1.8, spin: 3, width: 1.8, glow: 1.5, sway: 0.9, glint: 1.6, motes: 22, spider: 0 },
      parts: {
        glints: { colors: ['#86eeff', '#0b3d91', '#008aff', '#b4faff'] },
        rafter: { off: true },
        spider: { off: true },
      },
    },
    dustyCobweb: {
      about: 'Loose strands of cobweb sway gently and shed fine grey dust between the silk loops.',
      colors: ['#787875', '#454548', '#a8a8a6', '#d4d4d1'],
      speed: 0.8,
      glow: 0.55,
      density: 1.55,
      params: { length: 3, drop: 0.6, coil: 0.8, spin: 0, width: 0.95, glow: 0.65, sway: 2, glint: 0.5, motes: 30, spider: 0 },
      parts: {
        spider: { off: true },
        rafter: { off: true },
        glints: { off: true },
        thread: { stretch: [1.8, 1] },
        motes: {
          colors: ['#999999', '#626262', '#bbbbbb', '#d0d0d0'],
          rotation: Math.PI, offset: [0, -2.75], stretch: [0.58, 1.08], size: 1.85, speed: 1.5,
        },
      },
    },
    dewyFenceThreads: {
      about: 'Two fine silk threads sway beneath a wooden fence rail with beads of dew glinting where they cross.',
      colors: ['#8dc6cf', '#795239', '#c3e8e9', '#f3ffff'],
      speed: 0.75,
      params: { length: 2.8, drop: 0.6, coil: 0.8, spin: 0, width: 0.65, glow: 0.3, sway: 2, glint: 1.4, motes: 0, spider: 0 },
      parts: {
        thread: { stretch: [1.45, 1] },
        glints: { stretch: [1.45, 1] },
        spider: { off: true },
        motes: { off: true },
        rafter: { colors: ['#976a46', '#67452f', '#cfa87a', '#ffe7bf'], stretch: [1.85, 1.2], offset: [0, -0.18] },
      },
    },
  },
  source: 'african-folklore/thread-paid-out',
  build(fx) {
    thread(fx, false);
  },
  reduced(fx) {
    thread(fx, true);
  },
});
