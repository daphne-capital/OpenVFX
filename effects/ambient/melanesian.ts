import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';

type Param = 'length' | 'drop' | 'gap' | 'marks' | 'sway' | 'stretch' | 'thick' | 'beam' | 'fibres';

/** The whole play, in seconds. The slowest payout (1.4 s) ends the play; the default one is gone by 2.5 s. */
const TOTAL = 2.8;
/** When the vine starts to pay out: the platform has grown by then. */
const START = 0.25;
/** Seconds the vine takes to tighten after it has paid out, then to hang before it is drawn up. */
const TIGHTEN = 0.4;
const HANG = 0.35;
/** Seconds it takes to draw up and go. */
const LEAVE = 0.4;
/** How far a full stretch lengthens the vine, as a share of its length. */
const GIVE = 0.08;

export default defineEffect({
  id: 'ambient.melanesian',
  title: 'Vine measure',
  category: 'ambient',
  kind: 'cord',
  objects: ['platform', 'ground'],
  use: 'A vine is paid out from a timber platform and measured against the drop, until its tip hangs just above the ground. Play it at the platform edge, the point the vine hangs from, to mark a measured jump or a tower drop.',
  find: {
    en: ['vine', 'land diving', 'tower jump', 'rope drop', 'measured drop', 'bungee', 'rope measure', 'platform', 'hanging vine', 'rope unrolls'],
    zh: ['藤蔓', '陆地跳水', '塔楼跳', '绳索下垂', '测量', '平台', '蹦极'],
  },
  events: ['jump', 'land', 'checkpoint'],
  timing: 'once',
  duration: TOTAL,
  extent: 2.8,
  // The origin is the platform's edge, where the vine hangs from; the vine hangs below it down to the ground.
  center: [-0.3, -2],
  // At length 5 the tip hangs 5.4 units below the edge (a full stretch) and the ground 1.2 units further.
  extentMax: 4.9,
  source: 'melanesian/vine-measure',
  params: {
    length: { default: 3, min: 1.5, max: 5, about: 'Length of the vine, in units: the height of the drop.' },
    drop: { default: 1.1, min: 0.5, max: 1.4, about: 'Seconds the vine takes to pay out down to its full length: low is a quick drop, high a slow, careful measure.' },
    gap: { default: 0.5, min: 0.15, max: 1.2, about: 'How far the tip hangs above the ground when the vine has tightened, in units.' },
    marks: { default: 5, min: 0, max: 10, about: 'Measuring marks across the vine, one for each stretch of the drop; 0 for none. Rounded to a whole number.' },
    sway: { default: 1, min: 0, max: 2, about: 'How much the vine swings sideways as it pays out before it hangs still; 0 drops it dead straight.' },
    stretch: { default: 1, min: 0, max: 2, about: 'How far the vine stretches and thins as it tightens, and how hard the pulse runs down it; 0 for none.' },
    thick: { default: 0.26, min: 0.1, max: 0.4, about: 'Thickness of the vine at its tip, in units; it grows thinner toward the platform.' },
    beam: { default: 1.8, min: 0.8, max: 3, about: 'Length of the timber platform behind the vine, in units.' },
    fibres: { default: 10, min: 0, max: 30, about: 'Loose fibres shed from the vine as it pays out and falling away; 0 for none.' },
  },
  variants: {
    taut: {
      about: 'A steel-tight measure: a thin vine that barely sways and stretches hard, with a close gap above the ground.',
      params: { sway: 0.1, stretch: 2, thick: 0.12, gap: 0.2, drop: 0.7 },
    },
    tower: {
      about: 'A very tall tower: a long vine paid out slowly past many marks.',
      params: { length: 4.8, marks: 10, drop: 1.4, beam: 2.6 },
    },
    dusk: {
      about: 'An evening measure: a warm gold vine, with no loose fibres.',
      colors: ['#ffb347', '#b4491f', '#ffe9a8', '#fff3d1'], parts: { fibres: { off: true } }, params: { marks: 7 },
    },
    lagoon: {
      about: 'A lagoon-green vine and pale marks over a short, slow drop.',
      colors: ['#2fc9a4', '#0e6b6b', '#b8ffe9', '#eafff8'], params: { length: 2, drop: 1.3, sway: 1.6, fibres: 20 },
    },
    quick: {
      about: 'A quick check: a short vine dropped in a flash with no marks or loose fibres.',
      speed: 1.4, params: { length: 2, marks: 0, fibres: 0 }, parts: { fibres: { off: true } },
    },
    hangingVine: {
      about: 'A lush green hanging vine unfurling in a slow, gentle wave with shedding leaf motes.',
      colors: ['#47b854', '#1b5e2e', '#9fe88a', '#e3ffd9'], speed: 0.75, glow: 0.3,
      params: { length: 4.1, drop: 1.25, marks: 0, sway: 2, stretch: 0, thick: 0.22, fibres: 18 },
      parts: { platform: { off: true }, ground: { off: true }, tip: { off: true } },
    },
    caveRoot: {
      about: 'A thick earthy brown cave root hanging and swaying gently while shedding fine dust.',
      colors: ['#8c6239', '#3d2614', '#c7a47c', '#ebd8be'], speed: 0.7, glow: 0.15,
      params: { length: 4.4, drop: 1.25, marks: 0, sway: 1.8, stretch: 0, thick: 0.34, fibres: 28 },
      parts: { platform: { off: true }, ground: { off: true }, tip: { off: true } },
    },
    budStrand: {
      about: 'A slender bright-green botanical strand unrolling smoothly from a glowing lime bud.',
      colors: ['#16b848', '#085926', '#22dd55', '#8fff73'], glow: 0.5,
      params: { length: 3.7, drop: 1.2, marks: 0, sway: 1.6, stretch: 0, thick: 0.22, fibres: 14 },
      parts: { platform: { off: true }, ground: { off: true }, tip: { size: 1.05 } },
    },
  },
  build(fx) {
    const L = fx.p.length;
    const D = fx.p.drop;
    const stretch = fx.p.stretch;
    const w = fx.p.thick;
    const flat = fx.look.solid > 0;
    const phase = fx.rand.range(0, TAU);
    const swing = fx.p.sway * fx.rand.sign();
    const m = Math.round(fx.p.marks);
    // The seconds each phase begins.
    const tight = START + D;
    const leave = tight + TIGHTEN + HANG;
    const out = leave + LEAVE;

    /** How far the vine has paid out, 0..1, at time t: fast off the platform, slowing as it comes to its length. */
    const paid = (t: number): number => ease.out(clamp01((t - START) / D));
    /** The time at which `paid` reaches q (its inverse). */
    const reached = (q: number): number => START + D * (1 - Math.sqrt(1 - q));
    /** How tight the vine has drawn, 0..1. */
    const tense = (t: number): number => ease.outBack(clamp01((t - tight) / TIGHTEN));
    /** Length of the vine at time t, with its give. */
    const Lt = (t: number): number => L * (1 + GIVE * stretch * tense(t));
    /** Sideways swing at time t, 0 once it has settled. */
    const swung = (t: number): number => swing * 0.6 * (1 - ease.smooth(clamp01((t - START) / (D + 0.55)))) * Math.cos(clamp01((t - START) / (D + 0.55)) * 1.5);
    /** The vine's point at place s (0 platform edge, 1 tip) at time t. */
    const V = (s: number, t: number): Vec2 => [swung(t) * s * Math.sin(s * 4.4 - (t - START) * 7 + phase), -s * Lt(t)];
    const ground = -(L * (1 + GIVE * stretch) + fx.p.gap);

    // The timber platform: a beam with two posts, growing out from the vine's side.
    const beamEnd = -fx.p.beam;
    const grow = (dur: number, from = 0.0) => (u: number): number => ease.outCubic(clamp01((u * dur - from) / 0.25));
    const drawn = (dur: number) => keys([0, 0], [(out - 0.0) / dur, 0], [Math.min(1, (out + 0.0001) / dur), 0], [1, 0]);
    const gone = (at: number, dur: number) => (u: number): number => 1 - ease.in(clamp01((at + u * dur - leave) / LEAVE));
    void drawn;
    fx.ribbon({
      name: 'platform', dur: TOTAL, path: (s) => [0.35 + (beamEnd - 0.35) * s, 0.12], head: (u) => 1 - 0 * u, tail: (u) => 1 - grow(TOTAL)(u),
      width: (u) => 0.26 * gone(0, TOTAL)(u), taper: () => 1, color: ['secondary', 'secondary', 'accent'], alpha: 1, glow: 0.3, segments: 8,
    });
    for (const [px, ph] of [[beamEnd * 0.15 - 0.1, 0.95], [beamEnd * 0.85 + 0.1, 0.95]] as const) {
      fx.ribbon({
        name: 'platform', at: 0.08, dur: TOTAL - 0.08, path: (s) => [px - 0.1 * s, 0.12 - ph * s], head: grow(TOTAL - 0.08), tail: 0,
        width: (u) => 0.2 * gone(0.08, TOTAL - 0.08)(u), taper: () => 1, color: ['secondary', 'secondary'], alpha: 1, glow: 0.2, segments: 4,
      });
    }

    // The ground the drop is measured against: a short line that draws in, with a pulse of dust at the tip's place.
    fx.ribbon({
      name: 'ground', at: 0.1, dur: TOTAL - 0.1, path: (s) => [-1.3 + 2.6 * s, ground], head: grow(TOTAL - 0.1), tail: (u) => 1 - gone(0.1, TOTAL - 0.1)(u),
      width: 0.1, taper: (s) => Math.min(1, s * 6) * Math.min(1, (1 - s) * 6), color: ['secondary', 'primary', 'secondary'], alpha: 1, glow: 0.3, segments: 16,
    });

    // The vine: it pays out from the platform's edge, swings, tightens and thins, then is drawn up.
    const vineDur = TOTAL - START;
    const head = (u: number): number => paid(START + u * vineDur);
    const widthOver = (u: number): number => {
      const t = START + u * vineDur;
      return w * (1 - 0.25 * stretch * tense(t)) * (1 - ease.in(clamp01((t - leave) / LEAVE)) * 0.4);
    };
    fx.ribbon({
      name: 'vine', at: START, dur: vineDur, path: (s, u) => V(s, START + u * vineDur), head,
      tail: (u) => ease.in(clamp01((START + u * vineDur - leave) / LEAVE)) * head(u),
      width: widthOver, taper: (s) => 0.5 + 0.5 * ease.smooth(clamp01(s * 1.3)),
      color: flat ? 'primary' : ['secondary', 'primary', 'primary'], alpha: 1, glow: 0.7, segments: 40,
    });

    // Measuring marks: a short pale bar across the vine at each stretch of the drop, put on as the vine reaches it.
    for (let i = 0; i < m; i += 1) {
      const s = (i + 1) / (m + 1);
      const born = reached(s);
      const dur = TOTAL - born;
      fx.ribbon({
        name: 'marks', at: born, dur,
        path: (q, u) => {
          const t = born + u * dur;
          const c = V(s, t);
          return [c[0] + (q - 0.5) * 0.5 * (1 + 0.6 * w / 0.26), c[1]];
        },
        head: (u) => ease.outCubic(clamp01((u * dur) / 0.12)), tail: (u) => ease.in(clamp01((born + u * dur - leave) / LEAVE)),
        width: Math.max(0.1, w * 0.5), taper: () => 1, color: ['core', 'core'], alpha: 1, glow: 0.8, segments: 4,
      });
    }

    // The pulse that runs down the pulled-tight vine: a pale band, once.
    const pulseAt = tight + 0.05;
    const pulseDur = Math.max(0.2, leave + 0.1 - pulseAt);
    if (stretch > 0) {
      fx.ribbon({
        name: 'pulse', at: pulseAt, dur: pulseDur,
        path: (s, u) => V(s, pulseAt + u * pulseDur),
        head: (u) => ease.in(clamp01(u * 1.6)), tail: (u) => Math.max(0, ease.in(clamp01(u * 1.6)) - 0.3),
        width: (u) => w * (0.9 + 0.35 * stretch) * (1 - ease.in(clamp01((u - 0.55) / 0.45))), taper: (s) => 0.3 + 0.7 * s,
        color: ['core', 'core', 'accent'], alpha: 1, glow: 1, segments: 18,
      });
    }

    // The tip, where the feet hang: a bead of light riding the end of the vine.
    const tipAt = (u: number): Vec2 => {
      const t = START + u * vineDur;
      return V(head(u), t);
    };
    const tipSize = (u: number): number => {
      const t = START + u * vineDur;
      return (0.1 + 0.9 * w) * Math.min(1, (t - START) / 0.08) * (1 - ease.in(clamp01((t - leave) / LEAVE)));
    };
    fx.shape(glow, { name: 'tip', at: START, dur: vineDur, pos: tipAt, size: (u) => tipSize(u) * 2.4, color: 'accent', color2: 'primary', alpha: 0.8, glow: 1, p: { power: 2.2 } });
    fx.shape(disc, {
      name: 'tip', at: START, dur: vineDur, pos: tipAt, size: (u) => tipSize(u) * 1.2, color: 'core', color2: 'accent', glow: 0.9, p: { radius: 0.8, hole: -1, bloom: 0 },
    });

    // The vine, once tight, taps the measure: a ring rings out on the ground below the tip.
    fx.shape(ring, {
      name: 'ground', space: 'ground', at: tight + 0.12, dur: 0.5, pos: [V(1, tight + 0.2)[0], ground], size: 0.8 + 0.25 * stretch, color: 'accent', color2: 'core',
      alpha: (u) => 1 - u, glow: 0.7, p: { radius: ease.outCubic, width: (u) => 0.14 * (1 - u) + 0.02 },
    });

    // Loose fibres shed as the vine pays out, falling away.
    if (fx.p.fibres > 0) {
      fx.sprites({
        name: 'fibres', sprite: 'mote', at: START, count: fx.p.fibres * fx.intensity, emit: D, life: [0.5, 0.9],
        from: { shape: 'line', from: [0, -0.2], to: [0, -L * 0.9] }, dir: -Math.PI / 2, spread: 2.2, speed: [0.1, 0.6], gravity: 1.8, drag: 1.2,
        size: [0.04, 0.08], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: ['accent', 'secondary', 'primary'], glow: 0.2,
      });
    }

    fx.sound('sweep', { at: START, volume: 0.5 });
    fx.sound('shield', { at: tight, volume: 0.4 });
  },
});
