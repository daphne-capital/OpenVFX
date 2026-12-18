import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { glow, disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { glint } from '../../shapes/shadow-chivalry.ts';

type Params =
  | 'helm' | 'visorAngle' | 'flashWidth' | 'sweepTime' | 'fadeTime' | 'trail' | 'glitter' | 'rays' | 'glare' | 'ghosts' | 'flecks';

/** One automatic turn of the head. 2 s is a whole number of drawings at 12 and 15 a second, so stepped styles loop exactly. */
const PERIOD = 2;
/** Where the glint is born on the helm (the brow, up and back) and where it dies (the cheek plate), in radians. */
const BROW = 2.45;
const CHEEK = -0.45;
/** Share of the sweep the glint takes to flare up. */
const RISE = 0.07;
/** A glint star's reach inside its quad (the shape's own `reach`). */
const REACH = 0.78;

/** Both versions share one builder; `calm` is the reduced-motion one: no flecks, no spin, the star only grows and goes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { helm, visorAngle, flashWidth, sweepTime, fadeTime, trail, rays } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const turn = (visorAngle * Math.PI) / 180;
  const fadeShare = Math.min(0.95, Math.max(0.05, fadeTime / sweepTime));

  // How far through its sweep the glint is, 0 at the brow, 1 at the end of the cheek plate. A game that turns the
  // head itself sets `angle` (0 to 1) live; without it the head turns by itself, once every period.
  const phase = (u: number): number => {
    const a = fx.input('angle', -1);
    return a >= 0 ? clamp01(a) : (u * PERIOD) / sweepTime;
  };
  // How bright it is: flares up fast over the brow, then dims away down the cheek.
  const env = (t: number): number => {
    if (t <= 0 || t >= 1) return 0;
    return ease.smooth(Math.min(1, t / RISE)) * ease.smooth(Math.min(1, (1 - t) / fadeShare));
  };
  // Where it is: fast across the brow, slower down the cheek plate.
  const spot = (t: number): Vec2 => {
    const s = 1 - (1 - clamp01(t)) ** 1.7;
    const a = BROW + (CHEEK - BROW) * s + turn;
    return [helm * Math.cos(a), helm * Math.sin(a)];
  };
  const bright = (u: number): number => env(phase(u));
  // Between sweeps it waits at the brow, so the loop closes on the spot it opens from.
  const rest = (t: number): Vec2 => spot(t >= 1 ? 0 : t);
  const where = (u: number): Vec2 => rest(phase(u));
  const tiny = 1e-4;
  // Flat styles draw a thin arm as a hairline or not at all, so their arms and hub are fatter.
  const fat = flat ? fx.look.chunk * 0.8 : 1;

  // ---- The glare: a pool of light on the plate under the star. Soft styles get a halo, flat ones a solid spot.
  if (flat) {
    fx.shape(disc, {
      name: 'glare', pos: where, size: (u) => Math.max(tiny, flashWidth * 0.5 * fx.p.glare * k * bright(u) ** 0.6),
      color: 'secondary', color2: 'secondary', glow: 0, close: { size: fall(0) },
    });
  } else {
    fx.shape(glow, {
      name: 'glare', pos: where, size: (u) => Math.max(tiny, flashWidth * 1.5 * fx.p.glare * k * bright(u) ** 0.7),
      color: 'secondary', color2: 'primary', glow: 1, alpha: (u) => 0.75 * bright(u), p: { power: 1.4 }, close: { size: fall(0) },
    });
  }

  // ---- The streak: the glint's wake along the plate, hottest at the head.
  fx.ribbon({
    name: 'streak', segments: 24,
    path: (s, u) => spot(Math.max(0, phase(u) - trail * (1 - s))),
    width: (u) => 0.16 * flashWidth * k * bright(u) ** 0.8 * Math.min(1, trail * 4),
    taper: (s) => s ** 0.7,
    color: ['secondary', 'accent', 'primary'], glow: 1, alpha: flat ? (u) => (bright(u) > 0.02 ? 1 : 0) : (u) => 0.9 * Math.min(1, bright(u) * 1.5),
    close: { size: fall(0), alpha: keys([0, 1], [0.7, 0]) },
  });

  // ---- The ghosts: faint rings of light mirrored through the helm, the glint bouncing round inside the visor.
  const ghostAt = (m: number): ((u: number) => Vec2) => (u) => {
    const p = where(u);
    return [-m * p[0], -m * p[1]];
  };
  for (const [m, size] of [[0.5, 0.09], [0.95, 0.14]] as const) {
    const grow = (u: number): number => Math.max(tiny, flashWidth * size * 2 * fx.p.ghosts * k * bright(u));
    if (flat) {
      fx.shape(solidRing, {
        name: 'ghosts', pos: ghostAt(m), size: grow, color: 'accent', color2: 'secondary', glow: 0,
        p: { radius: 0.55, width: 0.4 }, close: { size: fall(0) },
      });
    } else {
      fx.shape(ring, {
        name: 'ghosts', pos: ghostAt(m), size: grow, color: 'accent', color2: 'secondary', glow: 0.8,
        alpha: (u) => 0.5 * bright(u), p: { radius: 0.55, width: 0.16 }, close: { size: fall(0) },
      });
    }
  }

  // ---- The glitter: little stars that wink behind the big one as it slides.
  const count = Math.round(fx.p.glitter);
  for (let i = 0; i < count; i += 1) {
    const lag = 0.06 + 0.055 * i;
    const side = (i % 2 === 0 ? 1 : -1) * (0.05 + 0.025 * i);
    const at = (u: number): Vec2 => {
      const t = Math.max(0, phase(u) - lag);
      const p = rest(t);
      const n = Math.hypot(p[0], p[1]) || 1;
      return [p[0] + (p[0] / n) * side * helm, p[1] + (p[1] / n) * side * helm];
    };
    fx.shape(glint, {
      name: 'glitter', pos: at, rot: (u) => turn + phase(u) * 1.2 + i,
      size: (u) => Math.max(tiny, flashWidth * 0.34 * k * env(phase(u) - lag) ** 0.8 * (0.35 + 0.65 * Math.max(0, Math.sin(phase(u) * 34 + i * 2.3))) / REACH),
      color: 'accent', color2: 'core', color3: 'secondary', glow: 1, close: { size: fall(0) },
      p: { reach: REACH, thick: 0.08 * fat, diag: 0.3, sharp: 1.6, hub: 0.1 * fat },
    });
  }

  // ---- The star: the glint itself, on top. Long arms in the main colour, a hot hub, short diagonals.
  fx.shape(glint, {
    name: 'star', pos: where, rot: (u) => turn + (calm ? 0 : phase(u) * 0.9),
    size: (u) => Math.max(tiny, (flashWidth * k * bright(u) ** 0.55) / REACH),
    color: 'primary', color2: 'core', color3: 'accent', glow: 1, alpha: flat ? 1 : (u) => Math.min(1, bright(u) * 3),
    p: { reach: REACH, thick: 0.075 * fat, diag: rays, sharp: 1.8, hub: 0.1 * fat }, close: { size: fall(0) },
  });

  // ---- The flecks: sparks that jump off the brow as the star leaps (when the head turns by itself: a game that turns
  // it live drives the star, and the flecks stay home).
  if (!calm) {
    const born = spot(0);
    fx.sprites({
      name: 'flecks', at: RISE * sweepTime, dur: PERIOD, sprite: 'flare', count: fx.p.flecks * fx.intensity, life: [0.22, 0.5],
      from: { shape: 'disc', r: 0.06, at: born }, speed: [0.5, 1.8], drag: 4, size: [0.05, 0.1], sizeOver: fall(0.3),
      color: ['core', 'accent', 'primary'], glow: 1, close: { size: fall(0) },
      each: (p) => {
        if (fx.input('angle', -1) >= 0) p.size = 0;
      },
    });
  }

  fx.sound('sparkle', { volume: 0.5, at: RISE * sweepTime });
}

export default defineEffect({
  id: 'shadow.chivalry',
  title: 'Helm flash',
  category: 'shadow',
  kind: 'sweep',
  objects: [],
  use: 'A knight turns his visor to the sun: a star of light leaps across the brow and slides down the cheek plate. Play it on the head, and drive it with the head turn.',
  find: {
    en: ['helm flash', 'helmet glint', 'visor glint', 'armor glint', 'sun on steel', 'knight', 'sun glare', 'lens flare', 'metal shine'],
    zh: ['头盔闪光', '盔甲反光', '骑士', '阳光反射', '金属闪光', '面甲'],
  },
  events: ['buff.defense'],
  timing: 'reactive',
  duration: PERIOD,
  release: 0.4,
  extent: 1.6,
  extentMax: 3.6,
  params: {
    helm: { default: 0.55, min: 0.3, max: 1, about: 'Radius of the helm the glint travels round, in units; 0.55 fits a knight one unit wide.' },
    visorAngle: { default: 0, min: -60, max: 60, about: 'Degrees the visor is turned: tilts the route of the glint up or down the face.' },
    flashWidth: { default: 0.75, min: 0.3, max: 1.1, about: 'Reach of the glint star\'s long arms, in units.' },
    sweepTime: { default: 1.2, min: 0.6, max: 1.8, about: 'Seconds the glint takes to cross the brow and slide down the cheek when the head turns by itself.' },
    fadeTime: { default: 0.45, min: 0.1, max: 1, about: 'Seconds the glint takes to die away at the end of its slide.' },
    trail: { default: 0.3, min: 0, max: 0.5, about: 'Length of the bright streak the glint drags along the plate, as a share of its route; 0 for none.' },
    glitter: { default: 3, min: 0, max: 6, about: 'Small stars that wink behind the big one; 0 for none. Rounded to a whole number.' },
    rays: { default: 0.55, min: 0, max: 1, about: 'Length of the short diagonal arms of the star; 0 leaves a plain four-point star.' },
    glare: { default: 1, min: 0.4, max: 2, about: 'Size of the pool of light on the plate under the star.' },
    ghosts: { default: 1, min: 0, max: 2, about: 'Size of the faint rings that bounce through the visor opposite the glint; 0 for none.' },
    flecks: { default: 8, min: 0, max: 20, about: 'Sparks thrown off as the star leaps (only when the head turns by itself); 0 for none.' },
  },
  variants: {
    holy: {
      about: 'A golden dazzle with extra winking stars, for a paladin or a blessed helm.',
      colors: ['#ffd54a', '#ff9a2b', '#fff6d0'], params: { glitter: 5, ghosts: 1.6, flashWidth: 0.75 },
    },
    moonlit: {
      about: 'A cold silver glint that drifts slowly down a long streak, for a night watch.',
      colors: ['#4f7dff', '#2438c8', '#c9dcff'], params: { sweepTime: 1.8, fadeTime: 0.9, trail: 0.5, flecks: 3, ghosts: 0.5 },
    },
    mini: {
      about: 'A small quick glint for a page, a distant knight or a helm seen from far off.',
      params: { helm: 0.38, flashWidth: 0.6, glitter: 2, flecks: 3, glare: 2 }, volume: 0.6,
    },
    blinding: {
      about: 'A huge, quick flash with wide rays and big ghost rings, as the sun hits polished plate full on.',
      params: { flashWidth: 1.1, glare: 2, rays: 1, ghosts: 2, sweepTime: 0.8, fadeTime: 0.4, glitter: 6, flecks: 16 }, pitch: 1.2,
    },
    visorWaterline: {
      about: 'A bright aqua waterline sweeps around the curved rim of the visor.',
      colors: ['#b9ffff', '#0365b9', '#00c9ed'], scale: 1.5, glow: 1.35,
      params: { helm: 0.95, visorAngle: 12, flashWidth: 1, trail: 0.5, sweepTime: 1.8, fadeTime: 0.5, glitter: 0, flecks: 0 },
      parts: { star: { off: true }, glare: { off: true }, ghosts: { off: true } }, volume: 0,
    },
    warmVisorTrail: {
      about: 'A warm glint slides across the helmet glass, leaving a curved amber trail behind it.',
      colors: ['#fff1ad', '#ed5722', '#ffa334'], glow: 1.15,
      params: {
        helm: 0.84, visorAngle: 16, flashWidth: 0.98, sweepTime: 1.65, fadeTime: 0.55,
        trail: 0.5, glare: 0.86, ghosts: 0.6, rays: 0.12, glitter: 0, flecks: 0,
      },
      parts: { star: { size: 0.23 } }, volume: 0,
    },
    matte: {
      about: 'A worn plate: just a thin star and a short streak, with no glare, rings, glitter or sparks.',
      params: { rays: 0, trail: 0.15, flashWidth: 0.95 }, parts: { glare: { off: true }, ghosts: { off: true }, glitter: { off: true }, flecks: { off: true } }, volume: 0.4,
    },
  },
  source: 'chivalry/helm-flash',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
