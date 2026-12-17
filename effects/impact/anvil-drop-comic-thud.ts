import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, disc, ring } from '../../shapes/basic.ts';
import { anvilBody, creakArc } from '../../shapes/impact-anvil-drop-comic-thud.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'hoistHeight'
  | 'ropeSway'
  | 'creakPitch'
  | 'hangBeat'
  | 'anvilSize'
  | 'squash'
  | 'starCount'
  | 'dustCount'
  | 'shockRadius';

const DURATION = 1.5;
const HOIST_END = 0.42;
const DROP_DUR = 0.18;
const UP = Math.PI / 2;

/** Shared builder for full and reduced-motion plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const H = fx.p.hoistHeight;
  const swayAmp = calm ? 0 : fx.p.ropeSway;
  const creak = fx.p.creakPitch;
  const hangBeat = fx.p.hangBeat;
  const S = fx.p.anvilSize * k;
  const squashAmt = calm ? fx.p.squash * 0.55 : fx.p.squash;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const dropStart = HOIST_END + hangBeat;
  const impactAt = dropStart + DROP_DUR;
  const postDur = DURATION - impactAt;
  const settleDur = Math.min(0.56, postDur - 0.14);
  const anvilDur = impactAt + settleDur;
  const anchorY = H + 0.76;
  // Base foot offset inside the anvil quad so the anvil rests squarely on y = 0.
  const footRatio = 0.48;

  // Deterministic per-play swing sign so seeds vary the hoist direction naturally.
  const swingSign = fx.rand.sign();
  const ratchetFreq = 2.0 + creak * 2.2;

  /** Anvil centre position at absolute time t in seconds. */
  const anvilPosAt = (t: number): Vec2 => {
    if (t < HOIST_END) {
      const p = clamp01(t / HOIST_END);
      // Steady winch climb with subtle rhythmic ratchet steps driven by creakPitch.
      const climb = lerp(p, ease.inOut(p), 0.3);
      const ratchet = calm ? 0 : (0.016 + 0.015 * creak) * Math.sin(p * TAU * ratchetFreq) * Math.sin(p * Math.PI);
      const y = lerp(S * footRatio + 0.04, H, clamp01(climb + ratchet));
      const x = swingSign * swayAmp * Math.sin(p * Math.PI * 2.05) * (1 - 0.22 * p);
      return [x, y];
    }
    if (t < dropStart) {
      const p = clamp01((t - HOIST_END) / Math.max(0.01, hangBeat));
      // Pendulum damps quickly at the top, followed by a tiny comic shiver right before release.
      const dampX = swingSign * swayAmp * 0.2 * Math.sin(p * Math.PI * 1.4) * (1 - p);
      const shiver = !calm && p > 0.55 ? Math.sin((p - 0.55) * 44) * 0.045 * (p - 0.55) : 0;
      return [dampX + shiver, H];
    }
    if (t < impactAt) {
      const p = clamp01((t - dropStart) / DROP_DUR);
      // Straight gravity drop: quadratic acceleration down to ground contact.
      const y = lerp(H, S * footRatio, ease.in(p));
      return [0, y];
    }
    // Planted on the ground; y tracks half-height so the feet stay locked on y = 0 through squash & shrink-out.
    const q = clamp01((t - impactAt) / Math.max(0.05, settleDur));
    const scaleY = anvilScaleY(q);
    return [0, S * footRatio * scaleY];
  };

  /** Vertical scale multiplier of the anvil after impact (q in 0..1). */
  const anvilScaleY = (q: number): number => {
    if (q < 0.24) {
      return lerp(1.12, 1 - 0.72 * squashAmt, ease.out(q / 0.24));
    }
    if (q < 0.74) {
      const r = (q - 0.24) / 0.5;
      const bounce = calm ? 0 : Math.sin(r * Math.PI * 2.5) * Math.exp(-r * 3.0) * 0.24 * squashAmt;
      return lerp(1 - 0.72 * squashAmt, 1, ease.outBack(Math.min(1, r * 1.18))) + bounce;
    }
    // Crisp comic pop-away shrink to zero before layer end: no ghosts in flat or pixel themes.
    const out = clamp01((q - 0.74) / 0.26);
    if (out < 0.2) return 1 + 0.07 * ease.out(out / 0.2);
    return 1.07 * (1 - ease.in((out - 0.2) / 0.8));
  };

  /** Horizontal scale multiplier of the anvil after impact (q in 0..1), conserving comic volume. */
  const anvilScaleX = (q: number): number => {
    if (q < 0.24) {
      return lerp(0.88, 1 + 0.86 * squashAmt, ease.out(q / 0.24));
    }
    if (q < 0.74) {
      const r = (q - 0.24) / 0.5;
      const bounce = calm ? 0 : -Math.sin(r * Math.PI * 2.5) * Math.exp(-r * 3.0) * 0.22 * squashAmt;
      return lerp(1 + 0.86 * squashAmt, 1, ease.outBack(Math.min(1, r * 1.18))) + bounce;
    }
    const out = clamp01((q - 0.74) / 0.26);
    if (out < 0.2) return 1 + 0.07 * ease.out(out / 0.2);
    return 1.07 * (1 - ease.in((out - 0.2) / 0.8));
  };

  // ---- 1. Sleek flat elliptical ground shadow tucked cleanly under the anvil's feet.
  const shadowWidth = (u: number): number => {
    const t = u * anvilDur;
    const [, ay] = anvilPosAt(t);
    if (t >= impactAt) {
      const q = clamp01((t - impactAt) / Math.max(0.05, settleDur));
      return S * 0.84 * anvilScaleX(q);
    }
    const heightFactor = 1 / (1 + Math.max(0, ay - S * footRatio) * 0.48);
    const intro = t < 0.05 ? ease.out(t / 0.05) : 1;
    return S * (0.36 + 0.44 * heightFactor) * intro;
  };
  fx.shape(disc, {
    name: 'shadow',
    dur: anvilDur,
    pos: (u) => {
      const t = u * anvilDur;
      const [ax] = anvilPosAt(t);
      return [ax * 0.85, -0.04];
    },
    size: [
      shadowWidth,
      (u) => shadowWidth(u) * 0.24,
    ],
    color: 'secondary',
    color2: 'secondary',
    alpha: flat ? 0.76 : 0.38,
    glow: 0,
    p: { radius: 0.88, hole: -0.5, bloom: 0 },
  });

  // ---- 2. Hoisting rope & comic creak arcs (one cohesive hoist rig under 'rope').
  const ropeUnwindDur = 0.2;
  const ropeDur = Math.min(DURATION - 0.14, dropStart + ropeUnwindDur);
  fx.ribbon({
    name: 'rope',
    dur: ropeDur,
    segments: 18,
    path: (s, u) => {
      const t = u * ropeDur;
      if (t < dropStart) {
        const [ax, ay] = anvilPosAt(t);
        const hookY = ay + S * 0.46;
        const bx = lerp(0, ax, s);
        const by = lerp(anchorY, hookY, s);
        // Clean taut rope with gentle plucked bow vibration during hoist, scaled by creakPitch.
        const hoistActive = t < HOIST_END ? Math.sin((t / HOIST_END) * Math.PI) : 0.14;
        const bow = calm ? 0 : (0.012 + 0.018 * creak) * hoistActive * Math.sin(s * Math.PI) * Math.sin(t * (14 + creak * 14));
        return [bx + bow, by];
      }
      // After release the loose rope curls into a playful cartoon coil as it whips upward.
      const rw = clamp01((t - dropStart) / ropeUnwindDur);
      const topHookY = H + S * 0.46;
      const y = lerp(anchorY, topHookY, s);
      const curl = calm ? 0 : Math.sin(s * (8 + creak * 5) + rw * 15) * (0.14 + 0.11 * rw) * s;
      return [curl, y];
    },
    tail: 0,
    // Close head back to 0 during unwind so the ribbon exits cleanly with zero see-through ghost.
    head: (u) => {
      const t = u * ropeDur;
      if (t < dropStart) return 1;
      const rw = clamp01((t - dropStart) / ropeUnwindDur);
      return 1 - ease.in(rw);
    },
    width: (u) => {
      const t = u * ropeDur;
      const baseW = (0.095 + 0.022 * fx.look.chunk) * k;
      if (t < dropStart) return baseW;
      const rw = clamp01((t - dropStart) / ropeUnwindDur);
      return baseW * (1 - ease.in(rw));
    },
    taper: (s) => 0.85 + 0.25 * (1 - s),
    color: ['accent', 'primary', 'core'],
    alpha: 1,
    glow: 0.22,
  });

  // Cartoon creak/squeak sound arcs framing the upper hoisting rope; strongly driven by creakPitch.
  const creakPulses = Math.max(1, Math.round(1.2 + creak * 1.8));
  const creakArcCount = Math.min(4, Math.max(1, Math.round(0.7 + creak * 1.9)));
  const creakDur = Math.max(0.24, dropStart - 0.04);
  fx.shape(creakArc, {
    name: 'rope',
    at: 0.02,
    dur: creakDur,
    pos: (u) => {
      const t = 0.02 + u * creakDur;
      const [ax, ay] = anvilPosAt(t);
      const midY = lerp(anchorY, ay + S * 0.5, 0.34);
      return [ax * 0.34, midY];
    },
    size: (0.38 + 0.24 * creak) * k,
    color: 'accent',
    color2: 'core',
    glow: 0.45,
    alpha: 1,
    p: {
      arcs: creakArcCount,
      spread: (u) => {
        const cyc = (u * creakPulses) % 1;
        return 0.42 + 0.54 * ease.out(cyc);
      },
      width: (u) => {
        const cyc = (u * creakPulses) % 1;
        const env = bump(0.32)(cyc) * fade(0.08, 0.16)(u);
        return (0.072 + 0.026 * fx.look.chunk) * env;
      },
      span: clamp01(1.1 - 0.32 * creak) * 0.68 + 0.3,
    },
  });

  // ---- 3. Vertical cartoon drop speed lines flanking the falling anvil.
  const speedDur = DROP_DUR + 0.08;
  for (const side of [-1, 1] as const) {
    const xOff = side * S * 0.82;
    const lenMul = side < 0 ? 1.0 : 0.85;
    fx.ribbon({
      name: 'speedLines',
      at: dropStart,
      dur: speedDur,
      segments: 12,
      path: (s, u) => {
        const t = dropStart + u * speedDur;
        const dropP = clamp01((t - dropStart) / DROP_DUR);
        const anvilY = lerp(H, S * footRatio, ease.in(dropP));
        const topY = Math.min(anchorY, anvilY + H * 0.82 * lenMul);
        const botY = Math.max(0.08, anvilY + S * 0.08);
        return [xOff, lerp(topY, botY, s)];
      },
      head: (u) => ease.out(clamp01(u / 0.38)),
      tail: (u) => (u < 0.32 ? 0 : ease.in(clamp01((u - 0.32) / 0.68))),
      width: (u) => (0.095 + 0.022 * fx.look.chunk) * k * (1 - ease.in(clamp01((u - 0.52) / 0.48))),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['core', 'primary', 'accent'],
      alpha: 1,
      glow: 0.7,
    });
  }

  // ---- 4. Ground shockwave ring racing outward from the thud (drawn beneath the anvil).
  const shockDur = Math.min(0.34, postDur * 0.65);
  const shockR = fx.p.shockRadius * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockwave',
      at: impactAt + 0.01,
      dur: shockDur,
      space: 'ground',
      pos: [0, -0.02],
      size: shockR * 1.05,
      color: 'primary',
      color2: 'accent',
      color3: 'core',
      glow: 0,
      p: {
        radius: ramp(0.26, 0.9, ease.outCubic),
        width: keys([0, 0.16 * fx.look.chunk], [0.58, 0.09 * fx.look.chunk], [0.85, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'shockwave',
      at: impactAt + 0.01,
      dur: shockDur,
      space: 'ground',
      pos: [0, -0.02],
      size: shockR * 1.1,
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      alpha: fall(0.18, ease.out),
      glow: 0.82,
      p: {
        radius: ramp(0.26, 0.86, ease.outCubic),
        width: ramp(0.15, 0.025, ease.out),
        bloom: 0.8,
      },
    });
  }

  // ---- 5. Comic impact starburst behind the squashed anvil + brief impact light.
  const burstDur = Math.min(0.22, postDur * 0.42);
  const burstMax = (1.1 + 0.68 * S + 0.35 * squashAmt) * k;
  fx.shape(burst, {
    name: 'starburst',
    at: impactAt,
    dur: burstDur,
    pos: [0, S * 0.28],
    size: (u) => {
      if (u < 0.36) return lerp(burstMax * 0.4, burstMax, ease.outExpo(u / 0.36));
      return burstMax * (1 - ease.in((u - 0.36) / 0.64));
    },
    rot: fx.rand.angle(),
    color: 'accent',
    color2: 'core',
    alpha: flat ? 1 : (u) => 0.82 * fall(0.42, ease.out)(u),
    glow: 0.65,
    p: {
      spikes: 9,
      sharp: 1.85,
      inner: ramp(0.36, 0.16),
      jitter: 0.38,
    },
  });
  fx.light({
    name: 'starburst',
    at: impactAt,
    dur: Math.min(0.26, postDur * 0.48),
    pos: [0, 0.3],
    color: 'accent',
    intensity: ramp(2.1, 0, ease.out),
    radius: 3.4 * k,
  });

  // ---- 6. Cartoon dust puffs billowing sideways out from under the squashed anvil (drawn behind anvil so anvil stays crisp).
  if (fx.p.dustCount >= 1) {
    const dustMinLife = Math.min(0.26, postDur * 0.46);
    const dustMaxLife = Math.min(0.44, postDur - 0.14);
    const halfDust = fx.p.dustCount * 0.5 * fx.intensity;
    for (const dirAngle of [0.24, Math.PI - 0.24] as const) {
      const sideX = dirAngle < 1 ? S * 0.68 : -S * 0.68;
      fx.sprites({
        name: 'dust',
        at: impactAt,
        sprite: 'puff',
        count: halfDust,
        emit: 0.04,
        life: [dustMinLife, Math.max(dustMinLife + 0.04, dustMaxLife)],
        from: { shape: 'box', w: S * 0.45, h: 0.16, at: [sideX, 0.12] },
        dir: dirAngle,
        spread: 0.62,
        speed: [2.8 * k, 5.4 * k],
        gravity: -1.6,
        drag: 3.2,
        size: [0.16 * k, 0.29 * k],
        sizeOver: keys([0, 0.35], [0.18, 1], [0.68, 0.82], [1, 0]),
        rot: [0, TAU],
        spin: calm ? [-0.8, 0.8] : [-3, 3],
        alphaOver: pix ? undefined : fade(0.08, 0.35),
        color: ['primary', 'secondary'],
        glow: 0.12,
      });
    }
  }

  // ---- 7. The cast-iron anvil itself: hoist, hang beat, drop smear, comic squash-flat thud, rebound, pop-out.
  fx.shape(anvilBody, {
    name: 'anvil',
    dur: anvilDur,
    pos: (u) => anvilPosAt(u * anvilDur),
    size: [
      (u) => {
        const t = u * anvilDur;
        if (t < 0.04) return S * (0.45 + 0.55 * ease.out(t / 0.04));
        if (t < dropStart) return S;
        if (t < impactAt) {
          const p = clamp01((t - dropStart) / DROP_DUR);
          return S * lerp(1, calm ? 0.94 : 0.82, ease.in(p));
        }
        return S * anvilScaleX(clamp01((t - impactAt) / Math.max(0.05, settleDur)));
      },
      (u) => {
        const t = u * anvilDur;
        if (t < 0.04) return S * (0.45 + 0.55 * ease.out(t / 0.04));
        if (t < dropStart) return S;
        if (t < impactAt) {
          const p = clamp01((t - dropStart) / DROP_DUR);
          return S * lerp(1, calm ? 1.08 : 1.26, ease.in(p));
        }
        return S * anvilScaleY(clamp01((t - impactAt) / Math.max(0.05, settleDur)));
      },
    ],
    rot: (u) => {
      const t = u * anvilDur;
      if (calm || swayAmp <= 0) return 0;
      if (t < HOIST_END) {
        const p = clamp01(t / HOIST_END);
        return -swingSign * swayAmp * 0.4 * Math.sin(p * Math.PI * 2.05) * (1 - 0.22 * p);
      }
      if (t < dropStart) {
        const p = clamp01((t - HOIST_END) / Math.max(0.01, hangBeat));
        return -swingSign * swayAmp * 0.14 * Math.sin(p * Math.PI * 1.4) * (1 - p);
      }
      return 0;
    },
    color: 'secondary',
    color2: 'primary',
    color3: 'core',
    alpha: 1,
    glow: 0.18,
    p: {
      bulge: (u) => {
        const t = u * anvilDur;
        if (t < impactAt) return 0;
        const q = clamp01((t - impactAt) / Math.max(0.05, settleDur));
        return squashAmt * 1.35 * bump(0.22)(clamp01(q / 0.56));
      },
      gleam: (u) => {
        const t = u * anvilDur;
        // Bright comic gleam during the hang beat at the top and right on thud impact.
        if (t >= HOIST_END && t < dropStart) {
          const p = clamp01((t - HOIST_END) / Math.max(0.01, hangBeat));
          return 0.45 + 0.55 * bump(0.45)(p);
        }
        if (t >= impactAt && t < impactAt + 0.18) {
          return 0.45 + 0.55 * fall(0.2)(clamp01((t - impactAt) / 0.18));
        }
        return 0.42;
      },
      hook: (u) => {
        const t = u * anvilDur;
        if (t < dropStart) return 1;
        return 1 - ease.out(clamp01((t - dropStart) / 0.08));
      },
    },
  });

  // ---- 8. Bold spinning comic stars bursting high above the anvil in a real gravity arc on impact.
  if (fx.p.starCount >= 1) {
    const starMinLife = Math.min(0.32, postDur * 0.52);
    const starMaxLife = Math.min(0.5, postDur - 0.12);
    fx.sprites({
      name: 'stars',
      at: impactAt,
      sprite: 'star',
      count: fx.p.starCount * fx.intensity,
      emit: 0.04,
      life: [starMinLife, Math.max(starMinLife + 0.04, starMaxLife)],
      from: { shape: 'arc', r: S * 0.62, a0: 0.25, a1: Math.PI - 0.25, at: [0, S * 0.42] },
      dir: UP,
      spread: 1.95,
      speed: [3.6 * k, 5.9 * k],
      gravity: 10.5,
      drag: 1.0,
      size: [0.22 * k, 0.34 * k],
      sizeOver: keys([0, 0.25], [0.14, 1], [0.74, 0.86], [1, 0]),
      rot: [0, TAU],
      spin: calm ? [-1.5, 1.5] : [-8.5, 8.5],
      alphaOver: pix ? undefined : fade(0.06, 0.24),
      color: ['core', 'accent', 'primary'],
      glow: 0.9,
    });
  }

  // ---- Signals, camera feel and timed comic sounds.
  fx.signal('release', dropStart);
  fx.signal('impact', impactAt);
  fx.feel({ at: impactAt, shake: 0.42, hitstop: 55, zoom: 0.04 });

  fx.sound('rise', { at: 0.02, pitch: 0.9 * creak, volume: 0.55 });
  fx.sound('pop', { at: Math.max(0.05, dropStart - 0.02), pitch: 1.05 * creak, volume: 0.6 });
  fx.sound('whoosh', { at: dropStart, pitch: 0.85, volume: 0.65 });
  fx.sound('heavy', { at: impactAt, pitch: 0.85, volume: 1.0 });
  if (fx.p.starCount >= 1) {
    fx.sound('sparkle', { at: impactAt + 0.04, pitch: 1.15, volume: 0.6 });
  }
}

export default defineEffect({
  id: 'impact.anvil-drop-comic-thud',
  title: 'Anvil Drop Comic Thud',
  category: 'impact',
  kind: 'rings',
  objects: ['rope', 'anvil'],
  source: 'anvil-drop-comic-thud/anvil-rope-creak-hoist',
  use: 'A cartoon cast-iron anvil hoists up on a creaking rope, pauses for a comic beat, then drops straight down with a squashing thud, shockwave and star burst. Place at the landing point on the ground.',
  find: {
    en: ['anvil drop', 'comic thud', 'cartoon anvil', 'rope hoist', 'gag impact', 'heavy slam', 'dizzy stars', 'slapstick'],
    zh: ['铁砧砸落', '卡通重击', '喜剧铁砧', '绳索吊起', '头晕星星', '压扁落地', '搞笑砸击'],
  },
  events: ['hit.heavy', 'land.heavy', 'attack.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2.75,
  center: [0, 0.95],
  // At max params: hoistHeight 2.6 (rope top 3.36), shockRadius 2.3 (ring box to y -2.55), anvilSize 1.28 + sway 0.82.
  extentMax: 4.0,
  elemental: true,
  params: {
    hoistHeight: {
      default: 1.85, min: 1.0, max: 2.6,
      about: 'Height in units the anvil rises above the landing point before dropping.',
    },
    ropeSway: {
      default: 0.38, min: 0, max: 0.82,
      about: 'Side-to-side swing width in units while the anvil climbs on the rope; 0 hoists straight up.',
    },
    creakPitch: {
      default: 1.0, min: 0.5, max: 1.8,
      about: 'Pitch of the hoisting rope creak and tension of its visual squeak arcs and rope ripple.',
    },
    hangBeat: {
      default: 0.16, min: 0.08, max: 0.36,
      about: 'Seconds the anvil pauses at the top before the rope unwinds and it drops.',
    },
    anvilSize: {
      default: 0.94, min: 0.54, max: 1.28,
      about: 'Half-width of the cast-iron anvil in units.',
    },
    squash: {
      default: 0.46, min: 0.14, max: 0.68,
      about: 'How flat the anvil squashes on landing before springing back into shape.',
    },
    starCount: {
      default: 9, min: 0, max: 20,
      about: 'Number of spinning comic stars bursting from the anvil on impact; 0 for none.',
    },
    dustCount: {
      default: 14, min: 0, max: 30,
      about: 'Number of ground dust puffs kicked out by the thud; 0 for none.',
    },
    shockRadius: {
      default: 1.55, min: 0.75, max: 2.3,
      about: 'Radius in units of the ground shockwave ring on impact.',
    },
  },
  variants: {
    goldenGag: {
      about: 'A gilded jackpot drop: gold and amber iron with a big shower of spinning stars and a wide shockwave.',
      colors: ['#ffcf33', '#b86814', '#fff07c', '#ffffff'],
      params: { anvilSize: 1.08, starCount: 16, shockRadius: 2.0, squash: 0.56 },
    },
    tinyBonk: {
      about: 'A brisk miniature bonk: small anvil hoisted low with a short hang beat, fast playback and no speed lines.',
      speed: 1.35,
      shake: 0.45,
      params: { hoistHeight: 1.15, anvilSize: 0.58, hangBeat: 0.09, starCount: 5, dustCount: 6, shockRadius: 0.95 },
      parts: { speedLines: { off: true } },
    },
    loonyHeavy: {
      about: 'An extra-heavy cartoon drop: high swinging hoist, long comic pause, deep pancake squash and thick dust clouds.',
      colors: ['#ff5a36', '#3d485c', '#ffd93d'],
      shake: 1.8,
      params: { hoistHeight: 2.45, ropeSway: 0.72, hangBeat: 0.32, anvilSize: 1.18, squash: 0.65, dustCount: 26, shockRadius: 2.15 },
    },
    silentDrop: {
      about: 'A straight violet iron drop with tight creak lines, no sway, no ground shadow and no dust puffs.',
      colors: ['#9b6bff', '#3b2466', '#66f0ff'],
      params: { ropeSway: 0, creakPitch: 1.55, dustCount: 0, starCount: 14, hangBeat: 0.12 },
      parts: { shadow: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
