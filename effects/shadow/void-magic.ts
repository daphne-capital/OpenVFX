import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { shadowHand } from '../../shapes/shadow-hand.ts';

type Params = 'reach' | 'grip' | 'spread' | 'retractSpeed' | 'flutter' | 'crawl' | 'palm' | 'wisps' | 'wash';

/** The hand's half-size in units: the quad it is drawn in. The palm sits at the origin, the fingers reach along +x. */
const HALF = 1.6;
/** Where the palm lands in the quad: it is at -0.56 of the quad's half-size, so the quad is moved this far along x. */
const PALM_X = 0.56 * HALF;
/** The period of the standing hand. 2 s is a whole number of drawings at 12 and 15 a second only in thirds, so it stays 2. */
const PERIOD = 2;
const RELEASE = 0.6;
/** Where along the release the hand has shrunk away: it is gone by the end, curled and shrinking over the last quarter. */
const SHRINK = 0.75;

/** Both versions share one builder; `calm` is the reduced-motion one: the fingers keep still instead of waving and sliding. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  // The game tells the hand where the light is: 0 leaves it reaching, 1 curls and withdraws it. Read live.
  const lit = (): number => Math.max(0, Math.min(1, fx.input('light', 0)));
  const flutter = calm ? 0 : fx.p.flutter;
  const crawl = calm ? 0 : fx.p.crawl;
  // How long the fingers take to unfold when the effect starts: the same speed as they curl in at the end.
  const unfurl = Math.min(0.7, 0.5 / (fx.p.retractSpeed * 0.5));
  const pos: [number, number] = [PALM_X, 0];

  // The soft light on the plaster the shadow is thrown into: a pool behind the hand, wider than it is tall.
  if (soft) {
    fx.shape(glow, {
      name: 'wash', pos: [PALM_X + 0.3, 0], size: [1.7, 1.2], color: 'accent', color2: 'primary', glow: 1,
      alpha: 0.24 * fx.p.wash, close: { alpha: keys([0, 1], [0.6, 0]) }, p: { power: 1.5 },
    });
  }

  // The hand's own shape, from the palm out. `open` is the game's light turned over: it keeps the fingers reaching at 0
  // and curls them back into the palm at 1. The reach swells a little as the hand crawls along the wall, once a period.
  const crawlReach = (u: number): number => fx.p.reach * (1 - 0.2 * crawl * (0.5 - 0.5 * Math.cos(2 * Math.PI * u)));
  const common = {
    name: 'hand', pos, size: HALF, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.5,
  } as const;
  const base = { grip: fx.p.grip * (1 + 0.45 * (chunk - 1)), spread: fx.p.spread, flutter, palm: fx.p.palm, rim: 1, bloom: 1 };
  // The unfolding: fingers uncurl and slide out, ending exactly as the standing hand starts.
  fx.shape(shadowHand, {
    ...common, loop: false, dur: unfurl, alpha: soft ? ramp(0.2, 1, ease.out) : 1,
    p: { ...base, reach: fx.p.reach, open: (u) => ease.outCubic(u) * (1 - lit()) },
  });
  // The standing hand. Over the release the fingers curl and slide back first, then the whole shadow shrinks into the palm.
  const close = {
    size: keys([0, 1], [SHRINK, 1], [1, 0]),
    p: { open: (e: number) => 1 - ease.inOut(Math.min(1, e * fx.p.retractSpeed)) },
  };
  fx.shape(shadowHand, {
    ...common, at: unfurl, close,
    p: { ...base, reach: crawlReach, open: () => 1 - lit() },
  });

  // Dark threads that leak off the fingertips and drift up the wall, and thin out the more the hand is closed.
  const tipX = PALM_X + HALF * (-0.36 + 0.5 * fx.p.reach);
  fx.sprites({
    name: 'wisps', at: unfurl, sprite: 'puff', rate: fx.p.wisps * 0.5 * k, life: [0.7, PERIOD / 2],
    from: { shape: 'box', w: 0.9 * fx.p.reach + 0.4, h: 0.5 + 0.55 * fx.p.spread, at: [tipX, 0] }, dir: Math.PI / 2, spread: 1.4,
    speed: [0.1, 0.35], gravity: -0.25, drag: 0.4, size: [0.07 * chunk * 0.7, 0.13 * chunk * 0.7],
    sizeOver: keys([0, 0.2], [0.25, 1], [1, 0.1]), alphaOver: soft ? fade(0.2, 0.6) : undefined, color: ['secondary', 'accent'], glow: 0.3,
    each: (p) => { p.size *= 1 - 0.8 * lit(); },
    close: { size: keys([0, 1], [0.5, 0]) },
  });
  fx.sprites({
    name: 'wisps', at: unfurl, sprite: 'mote', rate: fx.p.wisps * 0.5 * k, life: [0.5, PERIOD / 2],
    from: { shape: 'box', w: 0.9 * fx.p.reach + 0.4, h: 0.5 + 0.55 * fx.p.spread, at: [tipX, 0] }, dir: Math.PI / 2, spread: 1.4,
    speed: [0.2, 0.5], gravity: -0.3, drag: 0.4, size: [0.04, 0.07], sizeOver: keys([0, 0.3], [0.3, 1], [1, 0]),
    alphaOver: soft ? fade(0.2, 0.5) : undefined, color: ['core', 'primary'], glow: 1,
    each: (p) => { p.size *= 1 - 0.9 * lit(); },
    close: { size: keys([0, 1], [0.4, 0]) },
  });

  // When the hand is stopped its threads are pulled in with the fingers, back to the palm.
  fx.sprites({
    name: 'wisps', when: 'stop', sprite: 'mote', count: fx.p.wisps * 0.8 * k, emit: 0.12, life: [0.22, 0.34],
    from: { shape: 'box', w: 1.2 * fx.p.reach + 0.4, h: 0.5 + 0.5 * fx.p.spread, at: [tipX, 0] }, speed: 0, drag: 0,
    pull: { to: [0, 0], over: ramp(0, 1, ease.in) }, size: [0.05, 0.09], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: ['core', 'accent'], glow: 1,
  });

  fx.light({ name: 'light', pos: [PALM_X + 0.4, 0], color: 'accent', intensity: (u) => (0.45 * fx.p.wash + 0.1) * (0.88 + 0.12 * Math.sin(2 * Math.PI * 2 * u)), radius: 3.4 });

  fx.sound('rise', { volume: 0.4 });
  fx.sound('whoosh', { when: 'stop', volume: 0.5, pitch: 0.7 });
  if (!calm) fx.feel({ when: 'stop', shake: 0.04 });
}

export default defineEffect({
  id: 'shadow.void-magic',
  title: 'Shadow hand',
  category: 'shadow',
  kind: 'shadow',
  objects: ['hand'],
  use: 'A creeping shadow hand thrown across a wall or floor by something unseen: place it at the wrist, set "light" to 1 to curl it back in, or stop it to have it withdraw.',
  find: {
    en: ['shadow hand', 'hand on the wall', 'dark hand', 'creeping hand', 'grasping shadow', 'shadow fingers', 'necromancy hand', 'curse reaching', 'void claw'],
    zh: ['影子手', '墙上的手', '黑暗之手', '暗影手', '阴影手指', '亡灵之手', '诅咒'],
  },
  events: ['debuff.curse', 'debuff.silence'],
  timing: 'reactive',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.1,
  extent: 2,
  center: [PALM_X, 0],
  params: {
    reach: { default: 1, min: 0.6, max: 1.5, about: 'How far the fingers stretch out from the palm, as a share of the usual length; 1.5 makes long, grasping fingers.' },
    grip: { default: 1, min: 0.5, max: 2, about: 'Thickness of the fingers: 0.5 draws thin bony fingers, 2 fat, heavy ones.' },
    spread: { default: 1, min: 0.4, max: 1.8, about: 'How wide the fingers fan: 0.4 holds them together, 1.8 splays them open.' },
    retractSpeed: {
      default: 2, min: 1.3, max: 4,
      about: 'How fast the fingers curl and slide back into the palm when the hand is stopped, and how fast they unfold when it starts: 4 snaps shut, 1.3 takes nearly the whole ending.',
    },
    flutter: { default: 0.6, min: 0, max: 1.5, about: 'How much the fingers wave, twice every 2 s; 0 holds them still.' },
    crawl: { default: 0.35, min: 0, max: 1, about: 'How far the whole hand slides back and forth along the wall each 2 s; 0 for none.' },
    palm: { default: 1, min: 0.6, max: 1.6, about: 'Size of the palm and wrist: 0.6 a small claw, 1.6 a broad hand.' },
    wisps: { default: 10, min: 0, max: 30, about: 'Dark threads and motes leaking off the fingertips each second; 0 for none.' },
    wash: { default: 1, min: 0, max: 1.6, about: 'Strength of the pool of light on the wall behind the hand; 0 for none.' },
  },
  variants: {
    crypt: {
      about: 'A sickly green skeletal hand with long, thin fingers, for a grave or a necromancer.',
      colors: ['#8dff6a', '#1f5a22', '#e6ffd0'], params: { reach: 1.4, grip: 0.6, flutter: 1.1, spread: 1.3 },
    },
    puppet: {
      about: 'A small hand-puppet shadow with short, plump fingers that waggle fast, for a toy or a shadow play.',
      params: { reach: 0.7, grip: 1.5, palm: 0.8, flutter: 1.4, wisps: 3 }, speed: 1.3,
    },
    clutch: {
      about: 'A heavy, wide-spread hand that crawls slowly along the wall with thick fingers, for a boss or a trap.',
      params: { grip: 1.8, spread: 1.7, palm: 1.4, flutter: 0.1, crawl: 0.9 }, speed: 0.8,
    },
    candle: {
      about: 'A warm candlelit hand with a big golden pool of light on the wall behind it.',
      colors: ['#ffb347', '#5a2a10', '#fff0c0'], params: { wash: 1.6, flutter: 1.2 },
    },
    flat: {
      about: 'A plain still silhouette with no threads, no light on the wall and no crawling.',
      params: { flutter: 0, crawl: 0, wisps: 0, wash: 0 }, parts: { wisps: { off: true }, wash: { off: true } },
    },
    counting: {
      about: 'An upright counting hand shadow with restless fingers cast across a warm lantern-lit canvas glow, with no wisps.',
      colors: ['#d98c32', '#1c1006', '#ebb254'],
      params: { reach: 0.78, grip: 1.45, spread: 1.45, palm: 1.15, flutter: 1.5, crawl: 0, wisps: 0, wash: 1.6 },
      speed: 1.3,
      parts: {
        wisps: { off: true },
        hand: { rotation: 1.52, size: 0.92, offset: [0.55, -0.55], colors: ['#9c6830', '#180d05', '#6e471e'] },
        wash: { size: 0.95, offset: [-0.25, 0.15], saturation: 1.2, brightness: 1.2 },
      },
    },
  },
  source: 'void-magic/shadow-hand-on-the-wall',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
