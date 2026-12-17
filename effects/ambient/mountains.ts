import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Params = 'flagLength' | 'flagHeight' | 'gustSpeed' | 'snowCount' | 'flutter' | 'waves' | 'streaks' | 'sag';

const D = 1.8;
/** Share of the effect at which the flag tears free of the cord. */
const TEAR = 0.38;
/** Cord length and the height it is strung at, in units; the post stands under its left end. */
const CORD = 2.6;
const CORD_Y = 0.25;
/** Where along the cord the flag is tied. */
const TIE = 1;

/** The ribbons end here (a share of the effect), once their width has shrunk to nothing. */
const SPAN = 0.9;

const unit = (x: number): number => Math.max(0, Math.min(1, x));

/** Both versions share one builder; `calm` is the reduced-motion one: the cloth streams with a gentler ripple. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const L = fx.p.flagLength;
  const H = fx.p.flagHeight;
  const g = fx.p.gustSpeed;
  const amp = (calm ? 0.3 : 1) * fx.p.flutter;
  const sag = fx.p.sag;

  const cordAt = (x: number): Vec2 => [x, CORD_Y - sag * Math.sin((Math.PI * x) / CORD)];
  const tie = cordAt(TIE);
  /** 0 until the flag tears, then 1 as it is gone. */
  const torn = (u: number): number => ease.in(unit((u - TEAR) / 0.4));
  /** Where the flag's tied end is: on the cord, then thrown down the wind and up. */
  const anchor = (u: number): Vec2 => [tie[0] + 1.1 * g * torn(u), tie[1] + 0.6 * torn(u)];
  /** The angle of the cloth: hanging at first, flung flat by the gust, then tipped up as it flies. */
  const angle = (u: number): number => -1.35 + 1.4 * ease.outBack(unit((u - 0.1) / 0.24)) + 0.45 * torn(u);
  /** How hard the wind works the cloth: a little at first, a lot once the gust arrives. */
  const wind = (u: number): number => 0.2 + 0.8 * unit((u - 0.1) / 0.15);
  /** A point on the cloth: s from the tied end (0) to the free end (1). */
  const flag = (s: number, u: number): Vec2 => {
    const a = anchor(u);
    const th = angle(u);
    const along = L * s;
    const ripple = amp * 0.1 * s * wind(u) * Math.sin(2 * Math.PI * (fx.p.waves * s - 1.4 * g * u * D));
    return [a[0] + along * Math.cos(th) - ripple * Math.sin(th), a[1] + along * Math.sin(th) + ripple * Math.cos(th)];
  };
  const gone = keys([0, 1], [0.72, 1], [0.9, 0]);

  // ---- the post and the cord, which stay where they are and shrink out at the end
  fx.ribbon({
    name: 'cord', dur: D * SPAN, path: (s) => cordAt(CORD * s), taper: () => 1, width: (u) => 0.06 * chunk * gone(u * SPAN), color: 'secondary', glow: 0.4, segments: 24,
  });
  fx.ribbon({
    name: 'cord', dur: D * SPAN, path: (s) => [0, -0.95 + (CORD_Y + 0.95 + 0.05) * s], taper: () => 1, width: (u) => 0.15 * chunk * gone(u * SPAN), color: ['secondary', 'primary'], glow: 0.4,
  });

  // ---- the gust: pale streaks of wind racing along the cord, one rush as the cloth lifts and a harder one as it tears
  for (const [at, count, speed] of [[0.08, 1, 1], [TEAR - 0.05, 0.7, 1.3]] as const) {
    fx.sprites({
      name: 'gust', at: D * at, sprite: 'spark', count: fx.p.streaks * count * k, emit: 0.3, life: [0.3, 0.5],
      from: { shape: 'line', from: [-0.8, -0.7], to: [-0.8, 1.3] }, dir: 0, spread: 0.06, speed: [5 * speed * g, 9 * speed * g], drag: 0,
      size: [0.02, 0.035], aspect: [7, 14], alpha: soft ? 0.7 : 1, sizeOver: keys([0, 0.4], [0.2, 1], [1, 0.2]), color: ['core', 'accent'], glow: 0.8,
    });
  }

  // ---- the flag: tied by its end, thrown flat by the gust, torn away down the wind, and unravelled into spray as it goes
  fx.ribbon({
    name: 'flag', dur: D * SPAN, path: (s, u) => flag(s, u * SPAN), segments: 40,
    width: (u) => H * keys([0, 0.9], [0.1, 1], [0.5, 1], [0.8, 0.12], [0.88, 0])(u * SPAN),
    taper: (s) => (s < 0.7 ? 1 : 1 - 0.6 * ((s - 0.7) / 0.3) * (0.7 + 0.3 * Math.sin(s * 40))),
    color: ['accent', 'primary', 'secondary'], glow: 0.5,
  });

  // ---- the spray: from the free end and lower edge as the cloth unravels, in a run of bursts along the flag
  const bursts = 7;
  for (let j = 0; j < bursts; j += 1) {
    const u = 0.44 + 0.04 * j;
    const p = flag(0.35 + 0.09 * j, u);
    const n = (fx.p.snowCount / bursts) * k;
    fx.sprites({
      name: 'snow', at: D * u, sprite: 'shard', count: n * 0.6, emit: 0.05, life: [0.3, 0.55],
      from: { shape: 'line', from: [p[0] - 0.25, p[1] - 0.05], to: [p[0] + 0.25, p[1] - 0.05] }, dir: -0.25, spread: 0.9,
      speed: [1.2 * g, 3.5 * g], gravity: 1.2, drag: 1.1, size: [0.07 * chunk * 0.7, 0.13 * chunk * 0.7], aspect: [1, 1.8], rot: [0, 6.28], spin: calm ? 0 : [-6, 6],
      sizeOver: ramp(1, 0.15), alphaOver: soft ? fade(0.05, 0.6) : undefined, color: ['core', 'accent'], glow: 1,
    });
    fx.sprites({
      name: 'snow', at: D * u, sprite: 'flare', count: n * 0.4, emit: 0.05, life: [0.25, 0.5],
      from: { shape: 'line', from: [p[0] - 0.25, p[1] - 0.05], to: [p[0] + 0.25, p[1] - 0.05] }, dir: -0.2, spread: 1,
      speed: [0.8 * g, 2.5 * g], gravity: 0.8, drag: 1.4, size: [0.09, 0.17], sizeOver: ramp(1, 0.1), alphaOver: soft ? fade(0.1, 0.5) : undefined,
      color: ['core', 'secondary'], glow: 1,
    });
  }

  fx.sound('whoosh', { at: D * 0.08, volume: 0.6 });
  fx.sound('slash', { at: D * TEAR, volume: 0.5, pitch: 1.3 });
  fx.sound('sparkle', { at: D * 0.55, volume: 0.35 });
  if (!calm) fx.feel({ at: D * TEAR, shake: 0.05 });
}

export default defineEffect({
  id: 'ambient.mountains',
  title: 'Prayer flag tear',
  category: 'ambient',
  kind: 'strips',
  objects: ['cord'],
  use: 'A gust tears a flag off its cord on a high summit and shreds it into snow. Play it at the foot of the post, with the wind blowing along +x.',
  find: {
    en: ['prayer flag', 'flag torn', 'summit wind', 'gust', 'wind tears flag', 'mountain top', 'high altitude', 'flag shred', 'snow spray', 'pennant'],
    zh: ['经幡', '风撕旗帜', '山顶大风', '阵风', '雪沫', '高山'],
  },
  events: ['spawn', 'hit.miss'],
  timing: 'once',
  duration: D,
  extent: 3,
  extentMax: 5.7,
  center: [1.5, 0.3],
  params: {
    flagLength: { default: 1.7, min: 0.9, max: 2.2, about: 'Length of the flag cloth in units.' },
    flagHeight: { default: 0.55, min: 0.3, max: 0.9, about: 'Width of the cloth, from edge to edge, in units.' },
    gustSpeed: { default: 1, min: 0.6, max: 1.5, about: 'How fiercely the wind blows: faster ripples, a flag flung further and a faster spray.' },
    snowCount: { default: 60, min: 8, max: 120, about: 'Crystals of snow the flag shreds into.' },
    flutter: { default: 1, min: 0, max: 1.6, about: 'How much the cloth ripples in the wind; 0 holds it flat and still.' },
    waves: { default: 1.5, min: 1, max: 4, about: 'How many ripples run along the cloth at once.' },
    streaks: { default: 14, min: 0, max: 30, about: 'Streaks of racing wind drawn along the cord; 0 for none.' },
    sag: { default: 0.14, min: 0, max: 0.4, about: 'How far the cord droops between the post and its far end, in units; 0 pulls it dead straight.' },
  },
  variants: {
    storm: {
      about: 'A violent gale: a long flag thrashing hard, torn off fast with a heavy spray and many wind streaks.',
      params: { gustSpeed: 1.5, flutter: 1.5, snowCount: 100, streaks: 28, flagLength: 2.1 }, speed: 1.2, shake: 1.5,
    },
    breeze: {
      about: 'A soft breeze lifting a short, calm flag that drifts off with only a little spray.',
      params: { gustSpeed: 0.7, flutter: 0.5, snowCount: 14, streaks: 5, flagLength: 1.1 }, speed: 0.85,
    },
    festival: {
      about: 'A broad bright pennant on a taut cord, in festival colours, rippling in a long wave.',
      colors: ['#ff4d6d', '#ffd23f', '#3ee6ff'], params: { flagHeight: 0.9, flagLength: 2.1, waves: 3, sag: 0.02 },
    },
    frost: {
      about: 'A pale ice-blue flag shredding into a thick cloud of snow, for a polar summit.',
      colors: ['#9fe8ff', '#2a5f9e', '#ffffff'], params: { snowCount: 85, waves: 3 },
    },
    bare: {
      about: 'Only the flag and its spray: no cord, no post and no wind streaks.',
      parts: { cord: { off: true }, gust: { off: true } },
    },
    sailTear: {
      about: 'A broad canvas sail ripped from its mast and rigging by a fierce squall, shredding into flying scraps.',
      colors: ['#efe2c4', '#b89668', '#fff5dc'],
      params: { flagHeight: 0.9, flagLength: 2.2, gustSpeed: 1.45, flutter: 1.45, waves: 2.2, streaks: 28, snowCount: 105, sag: 0.04 },
      parts: {
        cord: { colors: ['#7d5530', '#b58d5e'] },
        gust: { colors: ['#f5e6cc', '#d6bd96'], size: 1.15 },
        snow: { colors: ['#efe2c4', '#c29c68', '#fff4d9'], size: 1.35 },
      },
      glow: 0.85, speed: 1.1, shake: 1.3,
    },
    trailMarker: {
      about: 'A bright red cloth marker whipping on its post and line in heavy driving snow before tearing away.',
      colors: ['#e62e2d', '#8c1622', '#ff6b4a'],
      params: { flagHeight: 0.45, flagLength: 1.55, gustSpeed: 1.2, flutter: 1.45, waves: 2.8, streaks: 30, snowCount: 120, sag: 0.04 },
      parts: {
        cord: { colors: ['#607285', '#9db0c4'] },
        gust: { colors: ['#ffffff', '#cce8ff'], size: 1.25 },
        snow: { colors: ['#ffffff', '#dcf2ff', '#a8d8ff'], size: 1.35 },
      },
    },
  },
  source: 'mountains/prayer-flag-tear',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
