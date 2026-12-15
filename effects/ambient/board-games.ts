import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { die, pegTower } from '../../shapes/ambient-tabletop.ts';

type Params = 'pegs' | 'spacing' | 'dropHeight' | 'bounceLoss' | 'tumble' | 'dieSize' | 'skid' | 'sparks';

const DURATION = 2.4;
/** The die is at rest by this share of the play; the rest is a held beat and the tray clearing away. */
const MOVE = 0.7;
/** Height of each step, and the radius of a peg. */
const STEP = 0.45;
const PEG = 0.13;

interface Leg {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Height of the arc above the straight line between the ends; a fall (arc 0 with `fall`) speeds up instead. */
  arc: number;
  fall: boolean;
  slide: boolean;
  dur: number;
}

/** Both versions share one builder; `calm` is the reduced-motion one: no knock sparks or camera shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const n = Math.round(p.pegs);
  const dh = p.dieSize;
  const k = fx.intensity;
  const loss = p.bounceLoss;
  const sp = p.spacing;

  // ---- the layout, in a frame where the first peg's step top is the origin; shifted to centre at the end.
  const stepTop = (i: number): number => -i * STEP;
  const stepX = (i: number): number => i * sp;
  const floorY = -n * STEP;
  const landX = stepX(n - 1) + sp * 0.5 + 0.4 * sp;
  const restX = landX + p.skid;
  const trayX1 = restX + 0.55;
  const startY = stepTop(0) + PEG + dh + p.dropHeight;
  const minX = -sp * 0.5;
  const minY = floorY - 0.24;
  const maxY = startY + dh + 0.2;
  const cx = (minX + trayX1) / 2;
  const cy = (minY + maxY) / 2;
  const halfW = (trayX1 - minX) / 2 + 0.3;
  const halfH = (maxY - minY) / 2 + 0.3;

  // ---- the die's journey as legs: a fall onto the first peg, an arc from peg to peg with each bounce lower than the
  // last, a leap onto the tray, two small hops and a skid.
  const a0 = 0.3 * p.dropHeight + 0.28;
  const arcAt = (j: number): number => Math.max(0.1, a0 * (1 - loss) ** j);
  const legs: Leg[] = [];
  legs.push({ x0: 0, y0: startY, x1: 0, y1: stepTop(0) + PEG + dh, arc: 0, fall: true, slide: false, dur: 0.13 * Math.sqrt(p.dropHeight + 0.3) });
  for (let i = 0; i < n - 1; i += 1) {
    const arc = arcAt(i);
    legs.push({
      x0: stepX(i), y0: stepTop(i) + PEG + dh, x1: stepX(i + 1), y1: stepTop(i + 1) + PEG + dh, arc, fall: false, slide: false,
      dur: 0.1 + 0.14 * Math.sqrt(arc + 0.5 * STEP),
    });
  }
  const restY = floorY + dh;
  const leap = arcAt(n - 1);
  legs.push({ x0: stepX(n - 1), y0: stepTop(n - 1) + PEG + dh, x1: landX, y1: restY, arc: leap, fall: false, slide: false, dur: 0.1 + 0.14 * Math.sqrt(leap + 0.9 * STEP) });
  const hop1 = Math.max(0.08, leap * (1 - loss) * 0.7);
  const hop2 = Math.max(0.05, hop1 * (1 - loss) * 0.7);
  const x1 = landX + 0.28 * p.skid;
  const x2 = x1 + 0.2 * p.skid;
  legs.push({ x0: landX, y0: restY, x1, y1: restY, arc: hop1, fall: false, slide: false, dur: 0.1 + 0.14 * Math.sqrt(hop1) });
  legs.push({ x0: x1, y0: restY, x1: x2, y1: restY, arc: hop2, fall: false, slide: false, dur: 0.1 + 0.14 * Math.sqrt(hop2) });
  legs.push({ x0: x2, y0: restY, x1: restX, y1: restY, arc: 0, fall: false, slide: true, dur: 0.3 });
  const total = legs.reduce((a, l) => a + l.dur, 0);
  const ends: number[] = [];
  let run = 0;
  for (const l of legs) {
    run += l.dur / total;
    ends.push(run);
  }

  /** Where the die is at move time t (0..1): x and y in the centred frame, and how far into the journey. */
  const dieAt = (t: number): readonly [number, number] => {
    let start = 0;
    for (let j = 0; j < legs.length; j += 1) {
      const l = legs[j];
      const end = ends[j];
      if (l && end !== undefined && (t <= end || j === legs.length - 1)) {
        const s = clamp01((t - start) / Math.max(1e-6, end - start));
        if (l.fall) return [l.x0 - cx, l.y1 + (l.y0 - l.y1) * (1 - s * s) - cy];
        if (l.slide) return [l.x0 + (l.x1 - l.x0) * ease.out(s) - cx, l.y0 - cy];
        return [l.x0 + (l.x1 - l.x0) * s - cx, l.y0 + (l.y1 - l.y0) * s + 4 * l.arc * s * (1 - s) - cy];
      }
      start = end ?? start;
    }
    return [restX - cx, restY - cy];
  };
  const tOf = (u: number): number => clamp01(u / MOVE);
  const dieOf = (u: number): readonly [number, number] => dieAt(tOf(u));

  const turns = Math.round(p.tumble * 4);
  const spinTotal = -turns * (Math.PI / 2);
  const rotOf = (u: number): number => spinTotal * (1 - (1 - Math.min(1, tOf(u) / 0.86)) ** 2);

  // ---- colours: a plain play is a white die with red pips on a green tray; a recolour reaches the roles it should.
  const own = (part: string, plain: Role, painted: Role): Role => (fx.recoloured(part) ? painted : plain);
  const face = 1 + Math.floor(fx.rand.next() * 6);

  // ---- the tower of steps, its pegs and the tray, shown from the start and cleared away at the end.
  fx.shape(pegTower, {
    name: 'tower', pos: [0, 0], size: [halfW, halfH], color: own('tower', 'gold', 'accent'), color2: own('tower', 'bad', 'primary'),
    color3: own('tower', 'good', 'secondary'), glow: 0,
    alpha: (u) => (u < 0.88 ? 1 : 1 - ease.smooth(clamp01((u - 0.88) / 0.12))),
    p: {
      n, x0: -cx, sp, top: stepTop(0) - cy, sh: STEP, floor: floorY - cy, pr: PEG, tx0: stepX(n - 1) + sp * 0.5 - cx, tx1: trayX1 - cx,
    },
  });

  // ---- its shadow, thrown ahead of the die across the tray; it darkens and tightens as the die comes down to it.
  const leadIn = (u: number): number => 1.4 * (1 - ease.smooth(tOf(u)));
  const shadowX = (u: number): number => {
    const x = dieOf(u)[0] + leadIn(u);
    return Math.min(restX - cx, Math.max(stepX(n - 1) + sp * 0.5 + 0.2 - cx, x));
  };
  const height = (u: number): number => clamp01((dieOf(u)[1] + cy - restY) / Math.max(1, startY - restY));
  fx.shape(disc, {
    name: 'shadow', pos: (u) => [shadowX(u), floorY - cy + 0.02],
    size: [(u) => dh * (1.5 - 0.6 * height(u)), (u) => dh * (0.42 - 0.12 * height(u))],
    color: fx.recoloured('shadow') ? 'secondary' : 'dark', color2: fx.recoloured('shadow') ? 'secondary' : 'dark', glow: 0,
    alpha: (u) => (0.62 - 0.3 * height(u)) * (u < 0.76 ? 1 : 1 - ease.smooth(clamp01((u - 0.76) / 0.1))),
    p: { radius: 0.9, hole: -1 },
  });

  // ---- the streak the die leaves as it tumbles: it follows the path a short way behind and gathers in at rest.
  const LAG = 0.13;
  fx.ribbon({
    name: 'trail', path: (s, u) => dieAt(clamp01(tOf(u) - (1 - s) * LAG)), head: 1, tail: 0,
    width: (u) => 0.55 * dh * (u < 0.74 ? 1 : 1 - ease.smooth(clamp01((u - 0.74) / 0.08))), color: ['accent', 'primary'],
    alpha: (u) => (u < 0.74 ? 0.8 : 0.8 * (1 - ease.smooth(clamp01((u - 0.74) / 0.08)))), glow: 0.5,
    taper: (s) => s,
  });

  // ---- the die itself, tumbling, coming to rest square on the tray, and then clearing away with the tower.
  fx.shape(die, {
    name: 'die', pos: dieOf, size: dh / 0.72, rot: rotOf, color: own('die', 'core', 'primary'), color2: own('die', 'bad', 'secondary'),
    color3: own('die', 'secondary', 'accent'), glow: 0, p: { face },
    alpha: (u) => (u < 0.82 ? 1 : 1 - ease.smooth(clamp01((u - 0.82) / 0.08))),
  });

  // ---- a knock of sparks off each peg as the die strikes it, and dust where it lands on the tray.
  if (!calm) {
    for (let i = 0; i < n; i += 1) {
      const hitU = (ends[i] ?? 0) * MOVE;
      const power = (1 - 0.55 * (i / Math.max(1, n - 1)));
      fx.sprites({
        name: 'sparks', at: hitU * DURATION, sprite: 'spark', count: p.sparks * power * k, life: [0.14, 0.3],
        from: { shape: 'point', at: [stepX(i) - cx, stepTop(i) + PEG + 0.4 * dh - cy] }, dir: Math.PI / 2, spread: 2.4, speed: [1.6, 3.8], drag: 4, gravity: 5,
        size: [0.04, 0.08], aspect: [2, 3.5], sizeOver: keys([0, 1], [1, 0]), color: ['core', 'accent', 'primary'], glow: 1,
      });
    }
    const landU = (ends[n] ?? 0) * MOVE;
    fx.sprites({
      name: 'dust', at: landU * DURATION, sprite: 'puff', count: Math.max(3, Math.round(p.sparks * 0.5)) * k, life: [0.3, 0.5],
      from: { shape: 'line', from: [landX - 0.3 - cx, restY - dh - cy + 0.05], to: [landX + 0.3 - cx, restY - dh - cy + 0.05] },
      dir: Math.PI / 2, spread: 1.3, speed: [0.3, 1], drag: 3, size: [0.1, 0.2], sizeOver: keys([0, 0.5], [0.4, 1], [1, 0]),
      color: fx.recoloured('dust') ? ['secondary', 'primary'] : ['secondary', 'primary'], alpha: 0.5, alphaOver: fade(0.1, 0.6), glow: 0.1,
    });
  }

  // ---- sounds: a click at each peg, a thud on the tray.
  for (let i = 0; i < n; i += 1) fx.sound('hit', { at: (ends[i] ?? 0) * MOVE * DURATION, volume: 0.28, pitch: 1.5 - 0.06 * i });
  fx.sound('pop', { at: (ends[n] ?? 0) * MOVE * DURATION, volume: 0.5, pitch: 0.8 });
  if (!calm) fx.feel({ at: (ends[n] ?? 0) * MOVE * DURATION, shake: 0.05 });
}

export default defineEffect({
  id: 'ambient.board-games',
  title: 'Dice tumble',
  category: 'ambient',
  use: 'A die tumbles down a stepped peg tower, knocking each peg in turn, and skids to rest on the tray: play it where a dice roll, a random draw or a tabletop turn is being decided.',
  find: {
    en: ['dice', 'dice roll', 'die', 'roll the dice', 'board game', 'tabletop', 'dice tower', 'peg board', 'random roll', 'tumble', 'craps'],
    zh: ['骰子', '掷骰子', '桌游', '骰塔', '棋盘游戏', '随机', '滚动'],
  },
  events: ['pickup.item'],
  source: 'board-games/peg-ladder-tumble',
  timing: 'once',
  duration: DURATION,
  extent: 3.2,
  // Six steps 0.95 units apart with the longest skid and the highest drop.
  extentMax: 4.7,
  params: {
    pegs: { default: 5, min: 3, max: 6, about: 'Number of stepped pegs the die knocks against on its way down, as a whole number.' },
    spacing: { default: 0.75, min: 0.5, max: 0.95, about: 'Distance between one peg and the next: 0.5 a tight ladder of short hops, 0.95 long leaps.' },
    dropHeight: { default: 1.3, min: 0.4, max: 2.6, about: 'Height the die is dropped from above the first peg, and with it how lively the first bounces are.' },
    bounceLoss: { default: 0.35, min: 0.1, max: 0.7, about: 'Share of its bounce the die loses at every knock: 0.1 keeps bouncing high, 0.7 dies away at once.' },
    tumble: { default: 1.5, min: 0.5, max: 3, about: 'Turns the die tumbles through on its way down, in quarter turns; it always lands flat.' },
    dieSize: { default: 0.38, min: 0.26, max: 0.65, about: 'Half-width of the die in units, with its pips and shadow.' },
    skid: { default: 1.4, min: 0.6, max: 2.4, about: 'How far the die hops and skids along the tray after its last knock.' },
    sparks: { default: 7, min: 0, max: 18, about: 'Sparks knocked off each peg when the die strikes it; 0 for none.' },
  },
  variants: {
    casino: {
      about: 'A crimson die on emerald felt that drops from high and bounces lively, for a gambling table.',
      colors: ['#ff2a4a', '#10a04a', '#ffd23a', '#fff4e0'], params: { dropHeight: 2.2, bounceLoss: 0.2, sparks: 12 },
    },
    gentle: {
      about: 'A slow, soft tumble over close pegs with little bounce, for a calm family game night.',
      params: { spacing: 0.55, dropHeight: 0.6, bounceLoss: 0.6, tumble: 0.75, sparks: 3 }, speed: 0.8,
    },
    longshot: {
      about: 'A tall tower of six wide leaps and a long skid, a big dice roll that builds up suspense.',
      params: { pegs: 6, spacing: 0.95, dropHeight: 2.4, skid: 2.3, tumble: 2.5, sparks: 14 }, scale: 0.85,
    },
    mini: {
      about: 'A small die rattling down three pegs, quick and quiet, for a corner of the screen.',
      params: { pegs: 3, dieSize: 0.28, sparks: 2, tumble: 1 }, volume: 0.6, shake: 0, speed: 1.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
