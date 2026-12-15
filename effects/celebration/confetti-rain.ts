import { bump, clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';

type Params = 'density' | 'area' | 'height' | 'drift' | 'fall' | 'size' | 'sway' | 'ribbons';

/** Three seconds: a whole number of drawings in toon (45 at 15 fps) and pixel (36 at 12 fps), so loops never stutter. */
const PERIOD = 3;
/** Seconds after stop() for bits already in the air to flutter down and clear cleanly. */
const RELEASE = 1.2;
/** Default half-height in units; wider areas stay at least 0.56 of their width tall so full-screen rain fills 16:9. */
const BASE_TOP = 5.5;
/** Drag keeping falling paper at a gentle terminal velocity; Styling.gravity scales the downward pull directly. */
const DRAG = 3.2;
/** Soft particle cap at intensity 1 (scales up to 2x at intensity 3) to stay cleanly inside frame budgets. */
const MOST = 1050;

/** Festive paper roles: all reached by Styling.colors, while giving rich multi-colour variety in every theme. */
const PAPER_ROLES: readonly Role[] = ['primary', 'accent', 'gold', 'good', 'secondary', 'bad'];
const FOIL_ROLES: readonly Role[] = ['gold', 'accent', 'primary'];
const FAR_ROLES: readonly Role[] = ['primary', 'accent', 'secondary'];
const RIBBON_ROLES: readonly Role[] = ['accent', 'gold', 'primary', 'good', 'secondary'];
const TWINKLE_ROLES: readonly (readonly Role[])[] = [['core', 'gold'], ['core', 'accent']];

/** Shared builder for normal and reduced-motion confetti rain. */
function make(fx: Fx<Params>, calm: boolean): void {
  const half = fx.p.area / 2;
  const top = Math.max(fx.p.height / 2, fx.p.area * 0.28);
  const pace = top / BASE_TOP;
  const up = fx.look.gravity < 0 ? -1 : 1;
  const fallSpeed = 4.9 * pace * fx.p.fall * (calm ? 0.76 : 1);
  const drift = fx.p.drift;
  const swayScale = calm ? fx.p.sway * 0.28 : fx.p.sway;
  const sz = fx.p.size;
  const coarse = fx.look.theme.pixel > 0;
  const solid = fx.look.solid;
  const soft = fx.look.edge > 0.2;
  // Soft themes blur mark edges inward and keep chunk = 1, so paper bits are scaled up there to hold the same bold
  // graphic weight as toon (chunk 1.7) and pixel (chunk 1.5).
  const weight = sz * (1 + 0.62 * fx.look.edge) * (calm ? 1.12 : 1);

  // Horizontal drift across the full height so bits entering upwind fill the area evenly.
  const driftSpan = drift * 2 * top;
  const spawnW = fx.p.area + Math.abs(driftSpan) + 0.9 * swayScale;
  const side = Math.min(0.95, half * 0.26);
  const margin = 0.34 * sz;

  // Particle budget scaling: keep density and intensity lively while respecting single-frame and max-intensity budgets.
  const basePaperPerUnit = calm ? 9.2 : 13.5;
  const baseFoilPerUnit = calm ? 2.8 : 4.2;
  const baseFarPerUnit = calm ? 0 : 5.0;
  const baseTwinklePerUnit = calm ? 0 : 2.5;
  const estMarks = (
    (basePaperPerUnit + baseFoilPerUnit + baseFarPerUnit) * PERIOD +
    baseTwinklePerUnit * 0.5
  ) * spawnW * fx.p.density * fx.intensity;
  const cap = MOST * Math.min(2, Math.max(1, fx.intensity));
  const k = fx.p.density * fx.intensity * Math.min(1, cap / Math.max(1e-6, estMarks));

  // On stop(), no new bits appear; bits already falling continue down and shrink cleanly before release ends.
  const closeBits = solid > 0
    ? { size: keys([0, 1], [0.52, 0.9], [0.84, 0]) }
    : { alpha: keys([0, 1], [0.52, 1], [0.88, 0]), size: keys([0, 1], [0.66, 1], [0.9, 0]) };

  const dir = Math.atan2(-up, drift);
  const stretch = Math.hypot(1, drift);
  const gVec = (v: number): readonly [number, number] => [
    Math.cos(dir) * v * stretch * DRAG * up,
    Math.sin(dir) * v * stretch * DRAG * up,
  ];

  // Soft boundary clipping plus authentic paper sway, 3D tumble foreshortening and flip twinkle.
  const flutter = (swayAmt: number, flipMult: number, glintBoost: number) => (p: Particle): void => {
    const swayFreq = 1.7 + 1.3 * p.r[2];
    const swayPhase = p.age * swayFreq + p.r[0] * TAU;
    p.x += swayAmt * Math.sin(swayPhase);
    p.rot += 0.45 * Math.min(1.5, swayScale) * Math.cos(swayPhase);

    if (!calm && flipMult > 0) {
      const flipFreq = (3.6 + 3.2 * p.r[3]) * flipMult;
      const face = Math.abs(Math.cos(p.age * flipFreq + p.r[1] * TAU));
      const minFace = coarse ? 0.52 : soft ? 0.42 : 0.3;
      const f = minFace + (1 - minFace) * face;
      p.size *= f;
      p.aspect /= f;
      const glint = Math.max(0, (face - 0.8) / 0.2) ** 2 * glintBoost;
      if (glint > 0) {
        p.glow = Math.min(1, p.glow + glint * 0.5 * fx.look.glow);
        if (fx.look.backdrop !== 'light') {
          const lift = glint * (coarse ? 0.2 : 0.38);
          p.rgb[0] += (1 - p.rgb[0]) * lift;
          p.rgb[1] += (1 - p.rgb[1]) * lift;
          p.rgb[2] += (1 - p.rgb[2]) * lift;
        }
      }
    }

    const y = up * p.y;
    const topF = ease.smooth(clamp01((top + 0.25 - y) / 0.85));
    const botF = ease.smooth(clamp01((y + top - margin) / 1.0));
    const sideF = ease.smooth(clamp01((half - margin - Math.abs(p.x)) / side));
    const clip = topF * botF * sideF;
    if (solid > 0) {
      if (clip <= 0.08) p.alpha = 0;
      else p.size *= clip ** 0.65;
    } else {
      p.alpha *= clip;
    }
  };

  // ---- 1. Distant confetti dots for gentle depth (skipped in reduced motion to avoid parallax).
  if (!calm && baseFarPerUnit > 0) {
    const farSpeed = fallSpeed * 0.72;
    const farRate = (baseFarPerUnit / FAR_ROLES.length) * spawnW * k;
    const farEach = flutter(0.24 * swayScale, 0, 0);
    for (const role of FAR_ROLES) {
      fx.sprites({
        name: 'farConfetti',
        sprite: 'mote',
        rate: farRate,
        life: [2.4, PERIOD],
        from: { shape: 'box', w: spawnW, h: 0.7, at: [-driftSpan * 0.45, up * (top + 0.2)] },
        dir,
        spread: 0.1,
        speed: [farSpeed * stretch * 0.85, farSpeed * stretch * 1.15],
        drag: DRAG,
        gravity: gVec(farSpeed),
        size: [0.095 * weight, 0.135 * weight],
        aspect: [1.1, 1.45],
        rot: [0, TAU],
        spin: [-1.5, 1.5],
        color: role,
        alpha: coarse ? 1 : 0.68,
        alphaOver: 1,
        glow: 0.4,
        depth: 1.5,
        each: farEach,
        close: closeBits,
      });
    }
  }

  // ---- 2. Long curling ribbons spiralling down among the confetti.
  const ribbonCount = calm ? Math.min(3, Math.round(fx.p.ribbons)) : Math.round(fx.p.ribbons);
  const ribbonPace = fx.p.fall / 0.7;
  // Whole passes per 3 s period so fast showers stay full of ribbons while remaining 100% seamless at period edges.
  const ribbonPasses = Math.max(1, Math.floor(ribbonPace));
  const passPace = ribbonPace / ribbonPasses;
  const gMag = Math.abs(fx.look.gravity);
  const windShift = fx.look.wind * 0.14;
  // Width shrinks to 0 at 0.82 while alpha stays 1 (no grey ghost in toon or checker in pixel); alpha then drops to 0
  // so no zero-width ribbon vertices remain on the final frame.
  const ribbonClose = {
    size: keys([0, 1], [0.5, 0.85], [0.82, 0]),
    alpha: keys([0, 1], [0.82, 1], [0.86, 0]),
  };
  for (let j = 0; j < ribbonCount; j += 1) {
    const lane = (j + 0.5) / ribbonCount - 0.5;
    const jitter = (fx.rand.next() - 0.5) * (0.6 / Math.max(1, ribbonCount));
    const phase0 = (j / ribbonCount + fx.rand.next() * 0.2) % 1;
    const spinDir = j % 2 === 0 ? 1 : -1;
    const coilR = (0.38 + 0.24 * fx.rand.next()) * (0.45 + 0.55 * Math.min(1.6, swayScale)) * (0.72 + 0.28 * sz);
    const coils = 2.4 + 1.2 * fx.rand.next();
    const lenFrac = 0.27 + 0.09 * fx.rand.next();
    // Keep the entire drifted helix inside the shower width so ribbons never flatten against a side wall.
    const rawDriftHalf = drift * top + windShift;
    const driftHalf = Math.sign(rawDriftHalf) * Math.min(Math.max(0, half - coilR - margin - 0.55), Math.abs(rawDriftHalf));
    const safeHalf = Math.max(0.2, half - coilR - margin - 0.3 - Math.abs(driftHalf));
    const xBase = clamp01(lane + jitter + 0.5) * 2 * safeHalf - safeHalf;
    const baseW = (0.22 + 0.08 * fx.rand.next()) * sz * (soft ? 1.28 : 1.05);
    const role = RIBBON_ROLES[j % RIBBON_ROLES.length] ?? 'accent';
    const paint: Role | readonly Role[] = soft && fx.look.backdrop !== 'light' ? [role, 'core', role, 'core', role] : role;

    const spanOf = (u: number): { head: number; tail: number; t: number } => {
      const cycle = ((u + phase0) * ribbonPasses) % 1;
      const localT = cycle * passPace;
      if (localT >= 1) return { head: 1, tail: 1, t: 1 };
      const head = clamp01(localT * (1 + lenFrac));
      const tail = clamp01(localT * (1 + lenFrac) - lenFrac);
      return { head, tail, t: localT };
    };

    fx.ribbon({
      name: 'ribbons',
      dur: PERIOD,
      segments: 26,
      head: (u) => spanOf(u).head,
      tail: (u) => spanOf(u).tail,
      width: (u) => {
        const sp = spanOf(u);
        const vis = sp.head - sp.tail;
        if (vis <= 1e-4) return 0;
        const cap = Math.min(1, vis / (lenFrac * 0.35));
        return baseW * cap;
      },
      taper: (q) => Math.sin(Math.PI * q) ** 0.35 * (0.42 + 0.58 * Math.abs(Math.sin(q * 3.0 * Math.PI))),
      path: (s, u) => {
        const sp = spanOf(u);
        const travel = lerp(0.15, 1, clamp01(gMag));
        const y = up * lerp(top - 0.15, top - 0.15 - (2 * top - 0.3) * travel, s);
        const angle = s * coils * TAU * spinDir - sp.t * (calm ? 0.55 : 1.35) * TAU * spinDir + phase0 * TAU;
        const xDrift = driftHalf * (2 * s - 1) * travel;
        const x = xBase + xDrift + coilR * Math.cos(angle);
        return [x, y + coilR * 0.24 * Math.sin(angle)];
      },
      color: paint,
      alpha: 1,
      glow: soft ? 0.48 : 0.05,
      close: ribbonClose,
    });
  }

  // ---- 3. Main paper confetti bits: tumbling rectangles in many festive roles.
  const paperRate = (basePaperPerUnit / PAPER_ROLES.length) * spawnW * k;
  const paperEach = flutter(0.46 * swayScale, 1.0, 1.0);
  for (const role of PAPER_ROLES) {
    fx.sprites({
      name: 'confetti',
      sprite: 'square',
      rate: paperRate,
      life: [2.4, PERIOD],
      from: { shape: 'box', w: spawnW, h: 0.75, at: [-driftSpan * 0.45, up * (top + 0.2)] },
      dir,
      spread: 0.14,
      speed: [fallSpeed * stretch * 0.82, fallSpeed * stretch * 1.18],
      drag: DRAG,
      gravity: gVec(fallSpeed),
      size: [0.165 * weight, 0.245 * weight],
      aspect: [1.5, 2.3],
      rot: [0, TAU],
      spin: calm ? [-0.85, 0.85] : [-3.2 * Math.max(0.35, swayScale), 3.2 * Math.max(0.35, swayScale)],
      color: role,
      alpha: 1,
      alphaOver: 1,
      glow: soft ? 0.56 : 0.06,
      depth: 1.2,
      each: paperEach,
      close: closeBits,
    });
  }

  // ---- 4. Shaped foil confetti (diamonds in neon, triangles in toon, pixel squares in pixel).
  const foilRate = (baseFoilPerUnit / FOIL_ROLES.length) * spawnW * k;
  const foilEach = flutter(0.38 * swayScale, 1.2, 1.3);
  for (const role of FOIL_ROLES) {
    fx.sprites({
      name: 'foil',
      sprite: 'shard',
      rate: foilRate,
      life: [2.4, PERIOD],
      from: { shape: 'box', w: spawnW, h: 0.75, at: [-driftSpan * 0.45, up * (top + 0.2)] },
      dir,
      spread: 0.16,
      speed: [fallSpeed * stretch * 0.88, fallSpeed * stretch * 1.24],
      drag: DRAG,
      gravity: gVec(fallSpeed * 1.06),
      size: [0.15 * weight, 0.22 * weight],
      aspect: [1.15, 1.65],
      rot: [0, TAU],
      spin: calm ? [-0.95, 0.95] : [-4.0 * Math.max(0.35, swayScale), 4.0 * Math.max(0.35, swayScale)],
      color: role,
      alpha: 1,
      alphaOver: 1,
      glow: soft ? 0.72 : 0.12,
      depth: 1.0,
      each: foilEach,
      close: closeBits,
    });
  }

  // ---- 5. Crisp twinkling star glints sparkling across the falling shower (skipped in reduced motion).
  if (!calm && baseTwinklePerUnit > 0) {
    const twinkleRate = (baseTwinklePerUnit / TWINKLE_ROLES.length) * fx.p.area * k;
    const twinkleEach = (p: Particle): void => {
      const y = up * p.y;
      if (Math.abs(p.x) > half - margin || y > top - 0.25 || y < -top + 0.25) p.alpha = 0;
    };
    for (const roles of TWINKLE_ROLES) {
      fx.sprites({
        name: 'twinkles',
        sprite: 'flare',
        rate: twinkleRate,
        life: [0.25, 0.5],
        from: { shape: 'box', w: Math.max(1, fx.p.area - 0.8), h: Math.max(1, 2 * top - 0.8), at: [0, 0] },
        dir,
        spread: 0.2,
        speed: [fallSpeed * 0.35, fallSpeed * 0.55],
        drag: DRAG,
        gravity: gVec(fallSpeed * 0.45),
        size: [0.14 * weight, 0.22 * weight],
        sizeOver: bump(0.35),
        rot: [0, TAU],
        spin: [-1.5, 1.5],
        color: roles,
        alpha: coarse ? 1 : 0.92,
        alphaOver: fade(0.15, 0.35),
        glow: 0.85,
        each: twinkleEach,
        close: closeBits,
      });
    }
  }

  // ---- Audio: bright festive shimmer looping gently while the confetti falls, with a light pop on start.
  const vol = Math.min(0.85, 0.35 + 0.18 * fx.p.density);
  fx.sound('pop', { at: 0, volume: vol * 0.65, pitch: 1.25 });
  fx.sound('sparkle', { at: 0, loop: true, volume: vol * 0.7, pitch: 1.05 });
}

export default defineEffect({
  id: 'celebration.confetti-rain',
  title: 'Confetti rain',
  category: 'celebration',
  use: 'Confetti and curling ribbons keep falling over the whole view while a celebration lasts: play it centred on the area and stop it when the party ends.',
  find: {
    en: ['confetti rain', 'confetti shower', 'confetti', 'party', 'celebration', 'victory', 'streamers', 'falling confetti', 'ticker tape'],
    zh: ['彩带雨', '彩纸雨', '庆祝', '派对', '胜利', '撒花', '礼花彩纸', '飘落彩纸'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 6.5,
  // At area 26 and height 16, the shower covers a full 24 by 13.5 unit view with its soft edges inside 13.5 units.
  extentMax: 13.5,
  params: {
    density: { default: 1, min: 0.25, max: 2.5, about: 'How thickly the confetti falls: 0.25 is a light sprinkle, 1 a steady shower, 2.5 a dense celebration.' },
    area: { default: 12, min: 4, max: 26, about: 'Width of the confetti shower in units; 26 spans a full 24 by 13.5 unit screen.' },
    height: { default: 11, min: 5, max: 16, about: 'Height of the falling area in units from top entry to bottom fade; wide areas grow proportionally.' },
    drift: { default: 0.18, min: -0.8, max: 0.8, about: 'Sideways breeze slant in horizontal units per unit of fall; negative drifts left.' },
    fall: { default: 1, min: 0.7, max: 1.8, about: 'How fast the confetti and ribbons descend: 0.7 is dreamy slow motion, 1.8 a brisk cascade.' },
    size: { default: 1, min: 0.55, max: 1.8, about: 'Size of the confetti pieces and ribbon width: 0.55 fine glitter, 1.8 chunky paper.' },
    sway: { default: 1, min: 0, max: 2.2, about: 'How widely each piece rocks side to side and tumbles as it flutters; 0 falls straight.' },
    ribbons: { default: 5, min: 0, max: 10, about: 'Number of long curling ribbons spiralling down among the confetti; 0 leaves paper bits only. Rounded to a whole number.' },
  },
  variants: {
    golden: {
      about: 'A warm champagne-and-gold gala shower with extra shimmering ribbons and a gentle flutter.',
      colors: ['#ffd24a', '#e69a1e', '#fff0a8', '#fffbe6'],
      glow: 1.3,
      params: { ribbons: 8, fall: 0.85, sway: 1.3 },
    },
    tickerTape: {
      about: 'A dense parade of crisp paper slips and wide drifting streamers with no sparkle glints.',
      colors: ['#f5f7ff', '#c9d6f2', '#ffe066', '#ffffff'],
      params: { density: 2, drift: 0.45, size: 1.25, ribbons: 8 },
      parts: { twinkles: { off: true }, foil: { density: 0.5 } },
    },
    pastel: {
      about: 'Soft, slow-drifting pastel confetti in gentle waves with delicate ribbons.',
      colors: ['#ff9ec7', '#9ee6ff', '#ffe599', '#fff7fb'],
      speed: 0.7,
      params: { fall: 0.75, sway: 1.6, size: 0.9, ribbons: 4 },
    },
    partyStorm: {
      about: 'A wild, high-energy cascade of oversized neon confetti and fast-whirling streamers.',
      colors: ['#ff2d95', '#7a3dff', '#3cf0ff', '#fff6e0'],
      params: { density: 2.2, fall: 1.55, drift: -0.55, size: 1.35, ribbons: 9 },
      volume: 1.3,
    },
    fullScreen: {
      about: 'Steady festive confetti spread across a whole 24 by 13.5 unit screen: play it at the centre of the view.',
      params: { area: 26, height: 15, ribbons: 8 },
    },
  },
  source: 'parties/confetti-shower-loop',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
