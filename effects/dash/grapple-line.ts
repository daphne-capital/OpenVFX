import { defineEffect, ease, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { grappleHook } from '../../shapes/grapple-hook.ts';

type Params = 'reach' | 'speed' | 'lineWidth' | 'hookSize' | 'tension' | 'wobble' | 'ringSize' | 'sparks';

// Total play length in seconds: 0.12 s shot + 0.40 s pull + 0.11 s snap wobble at speed 1, ending cleanly by 0.63 s.
const DURATION = 0.72;

/** Shared builder for normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const reach = fx.p.reach;
  const spd = fx.p.speed;
  const lineW = fx.p.lineWidth;
  const hookR = fx.p.hookSize;
  const tensionAmt = fx.p.tension;
  const wobbleAmt = calm ? 0 : fx.p.wobble;
  const ringR = fx.p.ringSize;
  const sparkCount = fx.p.sparks;
  const n = fx.intensity;
  const k = Math.sqrt(fx.intensity);

  // Flat themes (toon, pixel) draw solid crisp marks with zero semi-transparent paint; end layers by width/size.
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const glowScale = flat ? 0 : 1;

  // Phase clocks in seconds, scaled by `speed`: exact 0.12 s shot + 0.40 s pull + 0.11 s snap wobble at speed 1.
  const tHit = Math.min(0.17, 0.12 / spd);
  const pullDur = Math.min(0.4, 0.4 / spd);
  const tPullEnd = tHit + pullDur;
  const snapDur = Math.min(0.11, 0.63 - tPullEnd);
  const tSnapEnd = tPullEnd + snapDur;

  // Target point in effect units: follows fx.target when given, else fires straight along +x.
  const goal = (): Vec2 => fx.target ?? [reach, 0];
  const initialGoal = goal();
  const initialDist = Math.max(0.25, Math.hypot(initialGoal[0], initialGoal[1]));
  const initialAngle = Math.atan2(initialGoal[1], initialGoal[0]);
  const phase = fx.rand.angle();

  // Normalized ribbon phase boundaries over [0, tSnapEnd].
  const uHit = tHit / tSnapEnd;
  const uPullEnd = tPullEnd / tSnapEnd;

  // Line endpoints over u in [0, 1]:
  // - Shoot (0..uHit): head races 0 -> 1, tail stays at 0.
  // - Pull (uHit..uPullEnd): head locked at 1, tail advances 0 -> 0.66 (visibly tightening & shortening toward target).
  // - Snap (uPullEnd..1): hook pops loose (head recoils 1 -> 0.80) while the remaining taut span wobbles and closes.
  const lineHead = (u: number): number => {
    if (u <= uHit) return ease.outCubic(u / Math.max(1e-4, uHit));
    if (u <= uPullEnd) return 1;
    const su = (u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd);
    return lerp(1, 0.78, ease.out(su));
  };
  const lineTail = (u: number): number => {
    if (u <= uHit) return 0;
    if (u <= uPullEnd) {
      const pu = (u - uHit) / Math.max(1e-4, uPullEnd - uHit);
      return 0.66 * (0.3 * pu + 0.7 * ease.inOut(pu));
    }
    const su = (u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd);
    return lerp(0.66, 0.75, ease.out(su));
  };

  // Path along the taut line with subtle high-frequency pull vibration and a visible short whip wobble on snap release.
  const linePath = (waveScale: number, freqMult: number) => (s: number, u: number): Vec2 => {
    const g = goal();
    const len = Math.max(0.25, Math.hypot(g[0], g[1]));
    const nx = -g[1] / len;
    const ny = g[0] / len;
    const t = u * tSnapEnd;
    let offset = 0;

    if (u <= uHit) {
      const su = u / Math.max(1e-4, uHit);
      offset = Math.sin(s * Math.PI * 2 + t * 48) * 0.025 * (1 - su) * (calm ? 0 : 1);
    } else if (u <= uPullEnd) {
      const pu = (u - uHit) / Math.max(1e-4, uPullEnd - uHit);
      const tailNow = lineTail(u);
      const span = Math.max(0.12, 1 - tailNow);
      const local = Math.max(0, Math.min(1, (s - tailNow) / span));
      const env = Math.sin(local * Math.PI);
      const vib = calm ? 0 : Math.sin(local * Math.PI * (2 * freqMult) + t * (76 * freqMult) + phase);
      const amp = (0.045 + 0.06 * tensionAmt) * waveScale * (1 - 0.3 * pu);
      offset = env * vib * amp;
    } else {
      // Short crisp S-wobble along the released segment as the tension snaps loose.
      const su = (u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd);
      const damp = (1 - 0.45 * su) * Math.sin(su * Math.PI);
      const local = Math.max(0, Math.min(1, (s - 0.64) / 0.36));
      offset = Math.sin(local * Math.PI * 2.4 + phase + su * 11) * 0.36 * wobbleAmt * damp;
    }

    return [g[0] * s + nx * offset, g[1] * s + ny * offset];
  };

  // Width of the main taut line: crisp weight on launch, taut flicker during pull, clean taper to 0 on snap.
  const mainWidth = (u: number): number => {
    const base = lineW * (flat ? Math.max(1.05, fx.look.chunk * 0.85) : 1 + 0.32 * fx.look.edge) * (calm ? 1.15 : 1);
    if (u <= uHit) return base * lerp(0.85, 1.08, u / Math.max(1e-4, uHit));
    if (u <= uPullEnd) {
      const pu = (u - uHit) / Math.max(1e-4, uPullEnd - uHit);
      const flick = calm ? 1 : 0.88 + 0.22 * Math.sin(pu * TAU * 7 + phase) * Math.min(1.4, 0.5 + 0.5 * tensionAmt);
      return base * flick;
    }
    const su = (u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd);
    return base * Math.max(0, 1 - ease.out(su));
  };

  // ---- 1. Main taut grapple line ribbon
  fx.ribbon({
    name: 'line',
    dur: tSnapEnd,
    path: linePath(0.65, 1),
    head: lineHead,
    tail: lineTail,
    width: mainWidth,
    taper: (s) => 0.8 + 0.2 * Math.sin(s * Math.PI),
    color: ['secondary', 'secondary', 'primary'],
    alpha: flat ? 1 : keys([0, 1], [uPullEnd, 0.96], [1, 0]),
    glow: 0.75 * glowScale,
    segments: 28,
  });

  // ---- 2. Flickering tension filament vibrating around the taut rope during the pull
  if (tensionAmt > 0) {
    const tensionWidth = (u: number): number => {
      const base = lineW * (0.44 + 0.2 * Math.min(1.8, tensionAmt)) * (flat ? Math.max(0.85, fx.look.chunk * 0.62) : 1.18);
      if (u <= uHit) return base * 0.65 * (u / Math.max(1e-4, uHit));
      if (u <= uPullEnd) {
        const pu = (u - uHit) / Math.max(1e-4, uPullEnd - uHit);
        const pulseFlick = calm ? 0.95 : 0.65 + 0.5 * Math.abs(Math.sin(pu * TAU * 9 + phase * 1.7));
        return base * pulseFlick;
      }
      const su = (u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd);
      return base * Math.max(0, 1 - ease.outCubic(su * 1.15));
    };
    fx.ribbon({
      name: 'tension',
      dur: tSnapEnd,
      path: linePath(1.5, 1.5),
      head: lineHead,
      tail: lineTail,
      width: tensionWidth,
      taper: (s) => 0.68 + 0.32 * Math.sin(s * Math.PI),
      color: ['accent', 'core', 'accent'],
      alpha: flat ? 1 : keys([0, 0.88], [uHit, 1], [uPullEnd, 0.95], [1, 0]),
      glow: 0.95 * glowScale,
      segments: 28,
    });
  }

  // ---- 3. Grappling hook head with swept barbs & metallic tip glint
  const hookScale = hookR * (flat ? Math.max(1.12, fx.look.chunk * 0.88) : 1.26) * (calm ? 1.12 : 1);
  fx.shape(grappleHook, {
    name: 'hook',
    dur: tSnapEnd,
    pos: (u) => {
      const g = goal();
      const frac = lineHead(u);
      const lift = u > uPullEnd
        ? Math.sin(((u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd)) * Math.PI) * 0.18 * wobbleAmt
        : 0;
      const len = Math.max(0.25, Math.hypot(g[0], g[1]));
      const nx = -g[1] / len;
      const ny = g[0] / len;
      return [g[0] * frac + nx * lift, g[1] * frac + ny * lift];
    },
    size: (u) => {
      if (u <= uHit) return hookScale * lerp(0.86, 1.1, ease.out(u / Math.max(1e-4, uHit)));
      if (u <= uPullEnd) {
        const pu = (u - uHit) / Math.max(1e-4, uPullEnd - uHit);
        // Quick latch kick on contact, then locked steady during pull.
        return hookScale * (1 + 0.22 * Math.max(0, 1 - pu * 5));
      }
      const su = (u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd);
      return hookScale * Math.max(0, 1 - ease.in(su));
    },
    rot: (u) => {
      const g = goal();
      const baseA = Math.atan2(g[1], g[0]);
      if (u <= uPullEnd) return baseA;
      const su = (u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd);
      return baseA + Math.sin(su * Math.PI * 2.5) * 0.42 * wobbleAmt * (1 - su);
    },
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 1], [uPullEnd, 1], [0.96, 0]),
    glow: 0.9 * glowScale,
    p: {
      // Barbs open on launch, clamp tightly on contact, then spring open as it snaps loose.
      open: (u) => {
        if (u <= uHit) return 1.06;
        if (u <= uPullEnd) return lerp(1.06, 0.72, Math.min(1, ((u - uHit) / Math.max(1e-4, uPullEnd - uHit)) * 4));
        return lerp(0.72, 1.18, (u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd));
      },
      glint: (u) => {
        if (u <= uHit) return 1.05;
        if (u <= uPullEnd) {
          const pu = (u - uHit) / Math.max(1e-4, uPullEnd - uHit);
          return Math.max(0.3, 1.25 * (1 - pu * 3) + (calm ? 0.4 : 0.35 + 0.4 * Math.abs(Math.sin(pu * TAU * 5))));
        }
        return 0.45 * Math.max(0, 1 - (u - uPullEnd) / Math.max(1e-4, 1 - uPullEnd));
      },
      bloom: soft ? 0.9 : 0,
    },
  });

  // ---- 4. Crisp contact impact ring at the target on hook latch
  if (ringR > 0) {
    const ringDur = Math.min(0.24, 0.62 - tHit);
    fx.shape(ring, {
      name: 'ring',
      at: tHit,
      dur: ringDur,
      pos: () => goal(),
      size: flat ? keys([0, ringR * k], [0.76, ringR * k], [1, 0]) : ringR * k,
      color: 'accent',
      color2: 'core',
      alpha: flat ? 1 : fall(0.22, ease.out),
      glow: 0.85 * glowScale,
      p: {
        radius: ramp(0.16, 0.85, ease.outCubic),
        width: keys([0, 0.2], [0.55, 0.1], [0.95, 0]),
        bloom: soft ? 0.9 : 0,
      },
    });
  }

  // ---- 5. Metallic contact sparks on latch + crisp snap-release spark pop (all finished by <= 0.63 s)
  if (sparkCount > 0) {
    const latchLifeMax = Math.min(0.3, 0.62 - tHit);
    const sparkSizeOver = flat ? keys([0, 1], [0.68, 0.82], [1, 0]) : fall(0.25);
    const sparkAlphaOver = flat ? 1 : fall(0.32);
    fx.sprites({
      name: 'sparks',
      sprite: 'spark',
      at: tHit,
      count: Math.max(1, Math.round(sparkCount * (calm ? 0.65 : 1))) * n,
      emit: 0.02,
      life: [latchLifeMax * 0.5, latchLifeMax],
      from: { shape: 'point', at: initialGoal },
      dir: initialAngle + Math.PI,
      spread: 2.4,
      speed: [2.6, 6.2],
      drag: 4.2,
      gravity: 9.5,
      size: [0.065 * (soft ? 1.3 : 1), 0.105 * (soft ? 1.3 : 1)],
      aspect: [2.2, 3.8],
      sizeOver: sparkSizeOver,
      alpha: 1,
      alphaOver: sparkAlphaOver,
      color: ['core', 'primary', 'accent'],
      glow: 0.95 * glowScale,
    });

    const releaseLifeMax = Math.max(0.07, Math.min(0.12, 0.62 - tPullEnd));
    if (!calm) {
      fx.sprites({
        name: 'sparks',
        sprite: 'spark',
        at: tPullEnd,
        count: Math.max(2, Math.round(sparkCount * 0.45)) * n,
        emit: 0.015,
        life: [releaseLifeMax * 0.55, releaseLifeMax],
        from: { shape: 'point', at: [initialGoal[0] * 0.88, initialGoal[1] * 0.88] },
        dir: initialAngle + Math.PI,
        spread: 2.5,
        speed: [1.6, 3.8],
        drag: 4.8,
        gravity: 8.5,
        size: [0.055 * (soft ? 1.25 : 1), 0.085 * (soft ? 1.25 : 1)],
        aspect: [1.8, 3.0],
        sizeOver: sparkSizeOver,
        alpha: 1,
        alphaOver: sparkAlphaOver,
        color: ['core', 'accent', 'primary'],
        glow: 0.9 * glowScale,
      });
    }
  }

  // ---- 6. Launch puff at origin + tension motes clustered near the active anchor half (never orphaned behind the tail)
  const moteSizeOver = flat ? keys([0, 0.9], [0.7, 0.78], [1, 0]) : keys([0, 0.5], [0.2, 1], [1, 0.2]);
  const moteAlphaOver = flat ? 1 : fall(0.28);
  fx.sprites({
    name: 'streaks',
    sprite: 'mote',
    at: 0,
    count: Math.max(2, Math.round(7 * (calm ? 0.55 : 1))) * n,
    emit: 0.025,
    life: [0.1, 0.17],
    from: { shape: 'point', at: [0, 0] },
    dir: initialAngle,
    spread: 1.0,
    speed: [1.5, 3.4],
    drag: 5,
    gravity: 3.5,
    size: [0.06 * (soft ? 1.3 : 1), 0.095 * (soft ? 1.3 : 1)],
    aspect: [1.4, 2.2],
    sizeOver: moteSizeOver,
    alpha: flat ? 1 : 0.88,
    alphaOver: moteAlphaOver,
    color: ['secondary', 'primary', 'accent'],
    glow: 0.8 * glowScale,
  });

  // Tension motes shed along the active upper half of the taut line during the pull (all gone by <= 0.62 s).
  const pullEmitDur = Math.max(0.08, pullDur * 0.62);
  const pullMoteLife = Math.min(0.18, Math.max(0.09, 0.61 - (tHit + 0.02 + pullEmitDur)));
  fx.sprites({
    name: 'streaks',
    sprite: 'mote',
    at: tHit + 0.02,
    dur: pullEmitDur,
    rate: (calm ? 12 : 28) * Math.max(0.6, initialDist / 4) * n,
    life: [pullMoteLife * 0.6, pullMoteLife],
    from: { shape: 'line', from: [initialGoal[0] * 0.5, initialGoal[1] * 0.5], to: [initialGoal[0] * 0.94, initialGoal[1] * 0.94] },
    dir: initialAngle,
    spread: 0.6,
    speed: [1.2, 2.8],
    drag: 4,
    gravity: 4.2,
    size: [0.055 * (soft ? 1.3 : 1), 0.09 * (soft ? 1.3 : 1)],
    aspect: [1.5, 2.4],
    sizeOver: moteSizeOver,
    alpha: flat ? 1 : 0.86,
    alphaOver: moteAlphaOver,
    color: ['secondary', 'accent', 'primary'],
    glow: 0.85 * glowScale,
  });

  // ---- 7. Contact & pull light anchored at the target
  fx.light({
    name: 'light',
    at: tHit,
    dur: Math.max(0.15, tSnapEnd - tHit),
    pos: initialGoal,
    color: 'primary',
    intensity: keys([0, 1.5], [0.2, 0.85], [0.8, 0.65], [1, 0]),
    radius: Math.max(2, ringR * 3.2),
  });

  // ---- Sound, camera feel and gameplay timing signals
  fx.signal('latch', tHit);
  fx.signal('release', tPullEnd);
  fx.feel({ at: tHit, shake: 0.15, hitstop: 24, zoom: 0.03 });
  fx.sound('shoot', { at: 0, pitch: 1.25, volume: 0.68 });
  fx.sound('hit', { at: tHit, pitch: 1.35, volume: 0.82 });
  fx.sound('whoosh', { at: tHit + 0.03, pitch: 1.15, volume: 0.62 });
  fx.sound('pop', { at: tPullEnd, pitch: 1.2, volume: 0.48 });
}

export default defineEffect({
  id: 'dash.grapple-line',
  title: 'Grapple line',
  category: 'dash',
  kind: 'cord',
  objects: ['hook'],
  use: 'A grappling hook or energy rope fires from the character to a target, latches with a spark and ring, pulls taut as it shortens, and snaps loose; place at the character aimed along +x or pass target.',
  find: {
    en: ['grapple', 'grappling hook', 'grapple line', 'hookshot', 'tether', 'zip line', 'energy rope', 'pull dash', 'cable pull'],
    zh: ['抓钩', '钩锁', '飞爪', '牵引绳', '能量绳索', '钩索冲刺'],
  },
  events: ['dash'],
  timing: 'once',
  duration: DURATION,
  // Origin is at (0, 0) and default reach is 4.0 along +x, so framing centres halfway along the line.
  center: [2, 0],
  extent: 3,
  // At max reach 7.6 + ringSize 1.5 / sparks around (7.6, 0), furthest point from center (2, 0) is ~7.1.
  extentMax: 7.4,
  elemental: true,
  params: {
    reach: { default: 4, min: 2, max: 7.6, about: 'Length of the grapple shot along +x in units when no target is passed.' },
    speed: { default: 1, min: 0.6, max: 1.6, about: 'How quickly the line shoots out and pulls in: 0.6 is a heavy winch, 1 default, 1.6 a snappy zip.' },
    lineWidth: { default: 0.14, min: 0.055, max: 0.28, about: 'Thickness of the taut grapple line in units: 0.055 fine wire, 0.28 heavy energy cable.' },
    hookSize: { default: 0.44, min: 0.2, max: 0.78, about: 'Size of the grappling claw head and its tip glint, in units.' },
    tension: { default: 1, min: 0, max: 2.2, about: 'Strength of the flickering tension strand vibrating along the taut line; 0 for none.' },
    wobble: { default: 1, min: 0, max: 2.2, about: 'Amplitude of the short recoil wobble when the line snaps loose at the end; 0 snaps straight.' },
    ringSize: { default: 0.82, min: 0, max: 1.5, about: 'Radius of the contact impact ring where the hook latches; 0 for none.' },
    sparks: { default: 16, min: 0, max: 36, about: 'Sparks bursting on hook contact and release; 0 for none.' },
  },
  variants: {
    steel: {
      about: 'A physical steel wire and iron hook: slender cool-silver cable with crisp metallic sparks and no energy wrap.',
      colors: ['#d8e6f2', '#64748b', '#ffb84d'],
      glow: 0.35,
      params: { lineWidth: 0.08, tension: 0, sparks: 24, wobble: 1.3 },
    },
    plasma: {
      about: 'A high-voltage energy tether: thick blazing magenta-cyan beam humming with heavy tension flicker and a broad ring.',
      colors: ['#ff3cf0', '#5a1aff', '#66f7ff'],
      glow: 1.3,
      params: { lineWidth: 0.24, tension: 1.9, ringSize: 1.25, hookSize: 0.56 },
    },
    web: {
      about: 'A swift silk web-line: bright pearlescent strand firing rapidly with a delicate ring, light wobble and no sparks.',
      colors: ['#72b0e8', '#38587e', '#9ecbf7'],
      glow: 0.45,
      params: { speed: 1.25, lineWidth: 0.115, hookSize: 0.34, ringSize: 1.0, wobble: 1.5, sparks: 0, tension: 0.8 },
    },
    heavy: {
      about: 'A heavy harpoon winch: slow, forceful iron line pulling across a long reach with a massive claw hook and shower of sparks.',
      colors: ['#ff8822', '#7a2c14', '#ffe066'],
      shake: 1.6,
      volume: 1.25,
      params: { reach: 6.2, speed: 0.7, lineWidth: 0.22, hookSize: 0.68, ringSize: 1.25, sparks: 32 },
    },
    anchorRelease: {
      about: 'A steel anchor hook springs open and recoils on a short cable in a spray of amber sparks.',
      colors: ['#b5d6ec', '#587896', '#e3f5ff'],
      glow: 0.45,
      speed: 0.8,
      params: { reach: 2.8, speed: 1.6, lineWidth: 0.1, hookSize: 0.74, tension: 0, wobble: 2, ringSize: 0, sparks: 18 },
      parts: {
        streaks: { off: true },
        light: { off: true },
        sparks: { colors: ['#ff8b2e', '#ff5518', '#ffcb55'], size: 1.05, delay: 0.24, speed: 2.5 },
      },
    },
    cableShimmer: {
      about: 'A thin cyan thread of light quivers along a taut blue steel cable as it draws tight.',
      colors: ['#597fa1', '#41587b', '#59f7ff'],
      glow: 1.15,
      speed: 0.55,
      shake: 0,
      volume: 0,
      params: { lineWidth: 0.15, tension: 1.5, wobble: 0.35, ringSize: 0, sparks: 0 },
      parts: {
        hook: { off: true },
        streaks: { off: true },
        light: { off: true },
        tension: { size: 0.92 },
      },
    },
    stealth: {
      about: 'A quiet tactical micro-wire: fast, slender emerald tether with a crisp glint, no contact ring and minimal sparks.',
      colors: ['#16cc74', '#108256', '#3ee08e'],
      glow: 1.05,
      volume: 0.5,
      params: { speed: 1.18, lineWidth: 0.115, hookSize: 0.4, ringSize: 0, sparks: 12, tension: 0.95 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
