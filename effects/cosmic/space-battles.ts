import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { wedge } from '../../shapes/cosmic-wedge.ts';

type Param = 'rollRate' | 'chaseGap' | 'trailLength' | 'radius' | 'tighten' | 'fighterSize' | 'trailWidth' | 'burn' | 'sparks' | 'reach';

/** One pass of the chase, in seconds: a multiple of a third of a second, so the stepped themes loop exactly. */
const PERIOD = 3;
/** Seconds the whole chase takes to end after stop(). */
const RELEASE = 0.5;
/** The share of a pass the fighter takes to cross; the rest is the trail drawing in after it has gone. */
const FLIGHT = 0.86;
/** How much of a pass the craft take to grow to full size and to shrink away at either end of the crossing. */
const EDGE = 0.1;

/** The flight, worked out from the parameters alone. */
interface Chase {
  L: number;
  r0: number;
  rolls: number;
  tight: number;
  gap: number;
}

/** Radius of the spiral at w (0 at the start of the crossing, 1 at its end): it closes in as the pursuer gains. */
const radiusAt = (c: Chase, w: number): number => c.r0 * (1 - 0.7 * c.tight * w);

/** Turn of the spiral at w, in radians: it winds faster and faster as it tightens. */
const phaseAt = (c: Chase, w: number): number => 2 * Math.PI * c.rolls * (w + 0.3 * c.tight * w * w);

/** The fighter's place on its spiral at w, in effect units. */
function spiral(c: Chase, w: number): Vec2 {
  return [-c.L + 2 * c.L * w + c.gap / 2, radiusAt(c, w) * Math.sin(phaseAt(c, w))];
}

/** Where the fighter is along its crossing at layer time u: 0 before it enters, 1 once it has left. */
const crossing = (u: number): number => clamp01(u / FLIGHT);

/** The fighter's heading at w, along its spiral. */
function heading(c: Chase, w: number): number {
  const e = 0.004;
  const a = spiral(c, Math.max(0, w - e));
  const b = spiral(c, Math.min(1, w + e));
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

/** The pursuer's place: on the middle line, `gap` units behind the fighter, swaying a little toward the inside of each turn. */
function pursuer(c: Chase, w: number): Vec2 {
  const x = -c.L + 2 * c.L * w - c.gap / 2;
  return [x, 0.22 * radiusAt(c, w) * Math.sin(phaseAt(c, w) - 0.6)];
}

/** A craft grows from nothing as it enters and shrinks to nothing as it leaves. */
const enter = (u: number): number => ease.smooth(clamp01(u / (EDGE * FLIGHT))) * ease.smooth(clamp01((FLIGHT - u) / (EDGE * FLIGHT)));

/** The chase. `calm` is the reduced-motion version: fewer, slower turns and no sparks. */
function chase(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const c: Chase = {
    L: fx.p.reach, r0: fx.p.radius, rolls: calm ? Math.min(fx.p.rollRate, 1.5) : fx.p.rollRate, tight: fx.p.tighten, gap: fx.p.chaseGap,
  };
  const Sf = 1.0 * fx.p.fighterSize;
  const Sp = 1.05;
  const close = { size: ramp(1, 0, ease.in), alpha: ramp(1, 0) };
  // A band's own vertices carry its alpha: it leaves at the end of every pass by fading as well as by thinning.
  const seam = keys([0, 0], [0.04, 1], [0.94, 1], [1, 0]);

  // The pursuer: a larger dark wedge that holds the middle line, with a straight wake of engine light behind it.
  fx.ribbon({
    name: 'pursuer', color: ['secondary', 'accent'], glow: 0.5, alpha: seam, close,
    path: (s, u) => {
      const [x, y] = pursuer(c, crossing(u));
      return [x - Sp * 0.75 - 1.1 * (1 - s), y];
    },
    head: 1, tail: 0, width: (u) => 0.3 * enter(u), segments: 8,
  });
  fx.shape(wedge, {
    name: 'pursuer', size: (u) => Sp * enter(u), color: 'secondary', color2: 'core', color3: 'accent', glow: 0.5, close,
    pos: (u) => pursuer(c, crossing(u)),
    rot: (u) => 0.4 * heading(c, crossing(u)),
    p: { roll: 0, wing: 0.62, burn: (u) => 1.3 * enter(u) * fx.p.burn * (0.85 + 0.15 * Math.sin(u * 60)), notch: 0.34 },
  });

  // The spiral the fighter leaves: a band of light, hot at the fighter and cooling behind it.
  const len = fx.p.trailLength;
  const head = (u: number): number => crossing(u);
  const tail = (u: number): number => {
    if (u <= FLIGHT) return Math.max(0, crossing(u) - len);
    return (1 - len) + len * ease.smooth(clamp01((u - FLIGHT) / (1 - FLIGHT)));
  };
  fx.ribbon({
    name: 'spiral', color: ['accent', 'primary', 'core'], glow: 0.9, alpha: seam, close,
    path: (s) => spiral(c, s), head, tail, width: 0.75 * fx.p.trailWidth, segments: 140,
    // The band is a tube seen from the side: fat where it comes toward the viewer, thin where it passes behind.
    taper: (s) => (0.3 + 0.7 * s) * (0.4 + 0.6 * (0.5 + 0.5 * Math.cos(phaseAt(c, s)))),
  });

  // Glints thrown off the spiral where the fighter has passed.
  if (!calm) {
    const marks = 12;
    for (let i = 0; i < marks; i += 1) {
      const w = (i + 0.5) / (marks + 1);
      const at = spiral(c, w);
      fx.sprites({
        name: 'sparks', sprite: i % 2 === 0 ? 'spark' : 'mote', at: w * FLIGHT * PERIOD, count: (fx.p.sparks / marks) * k, emit: 0.1, life: [0.25, 0.45],
        from: { shape: 'point', at }, speed: [0.5, 2.2], drag: 2.2, size: [0.09, 0.16], aspect: i % 2 === 0 ? [2, 3.5] : 1,
        sizeOver: ramp(1, 0.2), color: ['core', 'accent', 'primary'], glow: 1, close,
      });
    }
  }

  // The fighter: rolls about its heading as it winds, so its wings flatten and edge on in turn.
  fx.shape(wedge, {
    name: 'fighter', size: (u) => Sf * (0.88 + 0.22 * Math.cos(phaseAt(c, crossing(u)))) * enter(u), color: 'primary', color2: 'core', color3: 'accent', glow: 0.8, close,
    pos: (u) => spiral(c, crossing(u)),
    rot: (u) => heading(c, crossing(u)),
    p: { roll: (u) => phaseAt(c, crossing(u)), wing: 0.5, burn: (u) => fx.p.burn * enter(u), notch: 0.3 },
  });

  fx.sound('whoosh', { pitch: 1.4, volume: 0.5 });
  fx.sound('sweep', { at: 0.5, pitch: 1.2, volume: 0.4 });
}

export default defineEffect({
  id: 'cosmic.space-battles',
  title: 'Corkscrew pursuit',
  category: 'cosmic',
  source: 'space-battles/corkscrew-pursuit',
  use: 'A fighter rolls around a pursuing craft and leaves a cyan spiral behind it, for a dogfight, a boss chase or a flyby; play it across the middle of the view while the chase lasts.',
  find: {
    en: ['space battle', 'dogfight', 'corkscrew', 'barrel roll', 'fighter pursuit', 'spiral trail', 'fleet combat', 'chase', 'starfighter'],
    zh: ['太空战', '空战', '螺旋追击', '桶滚', '战斗机', '舰队战斗'],
  },
  events: ['graze', 'buff.speed'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  extent: 5.8,
  center: [-0.4, 0],
  extentMax: 8,
  params: {
    rollRate: { default: 3.5, min: 1.5, max: 6, about: 'Rolls the fighter makes about the pursuer on each pass; more rolls wind the spiral tighter.' },
    chaseGap: { default: 2.4, min: 1.2, max: 4.5, about: 'Distance in units the pursuer trails behind the fighter.' },
    trailLength: { default: 0.45, min: 0.15, max: 0.8, about: 'How much of the spiral stays lit behind the fighter, as a share of its whole crossing.' },
    radius: { default: 1.1, min: 0.5, max: 1.8, about: 'Widest radius of the spiral in units, where the fighter starts its roll.' },
    tighten: { default: 0.85, min: 0, max: 1, about: 'How far the spiral closes in as the pursuer gains: 0 keeps one radius all the way, 1 draws it in to a third.' },
    fighterSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the fighter; the pursuer stays the same.' },
    trailWidth: { default: 1, min: 0.4, max: 2.2, about: 'Thickness of the spiral band of light.' },
    burn: { default: 1, min: 0.3, max: 2, about: 'Length of the engine flames of both craft.' },
    sparks: { default: 14, min: 4, max: 30, about: 'Glints thrown off the spiral as the fighter passes, per crossing.' },
    reach: { default: 3.3, min: 2.2, max: 4.6, about: 'Half the distance in units the fighter flies across the view on each pass.' },
  },
  variants: {
    tightCoil: {
      about: 'A hard coil: many fast rolls that close in tightly on a small radius.',
      params: { rollRate: 6, radius: 0.7, tighten: 1, trailWidth: 0.7, chaseGap: 1.6 },
    },
    lazyArc: {
      about: 'A slow, wide, lazy roll that leaves a long, thick ribbon behind it.',
      params: { rollRate: 1.5, radius: 1.8, trailLength: 0.8, trailWidth: 1.8, tighten: 0.2 }, speed: 0.75,
    },
    ember: {
      about: 'A red-hot pursuit: an orange fighter trailing a fiery spiral, its pursuer glowering close behind.',
      colors: { primary: '#ff7a2d', secondary: '#8a1f1f', accent: '#ffc247', core: '#fff1cf' },
      params: { chaseGap: 1.3, burn: 1.7, sparks: 28 },
    },
    scout: {
      about: 'A tiny scout, quick and nimble, with a thin trail and few glints.',
      colors: { primary: '#12b85c', secondary: '#0d4a2f', accent: '#7ad62a', core: '#d9ffe6' },
      params: { fighterSize: 0.9, trailWidth: 1.1, sparks: 6, chaseGap: 3.6, radius: 0.8 }, speed: 1.25,
    },
    void: {
      about: 'A phantom pursuit in violet, with the pursuer\'s wake drawn dark over a bright scene.',
      colors: { primary: '#b87bff', secondary: '#33114f', accent: '#ff7bd5', core: '#f6e8ff' },
      parts: { pursuer: { blend: 'multiply' } }, params: { trailLength: 0.7, trailWidth: 1.5 },
    },
  },
  build(fx) {
    chase(fx, false);
  },
  reduced(fx) {
    chase(fx, true);
  },
});
