import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import {
  psionicBlade,
  psionicIgnitionStar,
  psionicPalmCoal,
} from '../../shapes/slash-psionic-blade-form.ts';

type Param =
  | 'pullRadius'
  | 'motesPerSecond'
  | 'palmGlow'
  | 'bladeLength'
  | 'bladeWidth'
  | 'swirlTurns'
  | 'gatherShare'
  | 'sparks';

const DURATION = 1.05;

function buildEffect(fx: Fx<Param>, calm: boolean): void {
  const { pullRadius, motesPerSecond, palmGlow, bladeLength, bladeWidth, swirlTurns, gatherShare } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const px = fx.look.theme.pixel;

  const gatherEnd = DURATION * gatherShare;
  const igniteAt = Math.max(0.14, gatherEnd - 0.03);
  const bladeDur = Math.max(0.28, DURATION - igniteAt - 0.03);
  const spinDir = fx.rand.sign();
  const baseAngle = fx.rand.angle();

  // Part-recolour helper: when a part is given its own colour alone, lead with primary so the asked colour dominates.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hiRole = (part: string): Role => (own(part) ? 'primary' : 'accent');

  // ---- Act 1: loose motes and energy threads curling inward into the glowing palm coal

  const omega = calm ? 0 : (TAU * swirlTurns * spinDir) / Math.max(gatherEnd, 0.25);
  const moteEmit = gatherEnd * 0.58;
  const moteLifeMin = Math.max(0.16, gatherEnd * 0.34);
  const moteLifeMax = Math.max(moteLifeMin + 0.04, gatherEnd * 0.44);
  const moteTotal = motesPerSecond > 0 ? Math.max(2, Math.round(motesPerSecond * gatherEnd * 0.85 * fx.intensity)) : 0;
  const moteSizeOver = keys([0, 0.25], [0.2, 1], [0.78, 0.72], [1, 0]);
  const moteAlphaOver = flat ? undefined : fade(0.15, 0.22);
  const moteColor: readonly Role[] = own('pullMotes')
    ? ['primary', 'secondary']
    : [hiRole('pullMotes'), 'primary', 'secondary'];

  if (moteTotal > 0) {
    const outerCount = Math.ceil(moteTotal * 0.65);
    const innerCount = Math.max(1, moteTotal - outerCount);
    fx.sprites({
      name: 'pullMotes',
      sprite: 'mote',
      at: 0,
      emit: moteEmit,
      count: outerCount,
      life: [moteLifeMin, moteLifeMax],
      from: { shape: 'ring', r: pullRadius },
      speed: 0,
      orbit: calm ? 0 : [omega * 0.75, omega * 1.15],
      pull: { to: [0, 0], over: (u) => ease.in(u) },
      size: [0.055, 0.1],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: moteColor,
      glow: 0.9,
    });
    fx.sprites({
      name: 'pullMotes',
      sprite: 'mote',
      at: gatherEnd * 0.08,
      emit: moteEmit * 0.8,
      count: innerCount,
      life: [moteLifeMin * 0.82, moteLifeMax * 0.85],
      from: { shape: 'ring', r: pullRadius * 0.62 },
      speed: 0,
      orbit: calm ? 0 : [omega * 0.95, omega * 1.4],
      pull: { to: [0, 0], over: (u) => ease.in(u) },
      size: [0.05, 0.085],
      sizeOver: moteSizeOver,
      alphaOver: moteAlphaOver,
      color: ['primary', 'secondary'],
      glow: 0.9,
    });
  }

  // Three curling psionic threads spiralling from the fingertip ring straight into the palm centre.
  const threadCount = calm ? 2 : 3;
  const threadTurns = calm ? 0.22 : swirlTurns * 0.62;
  const threadW = (0.065 + 0.03 * Math.min(pullRadius, 1.8)) * (flat ? 1.15 : 1);
  const threadDur = gatherEnd + 0.02;
  const threadHead = ramp(0, 1, ease.outCubic);
  const threadTail = keys([0, 0], [0.22, 0], [1, 1]);
  const threadWidth = keys([0, threadW * 0.35], [0.22, threadW], [0.76, threadW * 0.65], [1, 0]);
  const threadAlpha = flat ? 1 : fade(0.1, 0.2);

  for (let i = 0; i < threadCount; i += 1) {
    const startAng = baseAngle + (TAU * i) / threadCount;
    const threadColor: Role | readonly Role[] = own('swirlThreads')
      ? (soft ? ['secondary', 'primary'] : 'primary')
      : soft
        ? ['secondary', 'primary', 'accent']
        : i === 0 ? 'accent' : 'secondary';
    fx.ribbon({
      name: 'swirlThreads',
      at: 0.01 + i * 0.018,
      dur: Math.max(0.16, threadDur - i * 0.018),
      path: (s, u) => {
        const r = pullRadius * 0.92 * (1 - s) * (1 - 0.18 * u);
        const a = startAng + spinDir * (s * TAU * threadTurns + u * (calm ? 0.2 : 1.4));
        return [Math.cos(a) * r, Math.sin(a) * r];
      },
      head: threadHead,
      tail: threadTail,
      width: threadWidth,
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: threadColor,
      alpha: threadAlpha,
      glow: 0.8,
      segments: 20,
    });
  }

  // Glowing psychic coal and tightening diamond sigil in the palm.
  const coalAt = 0.04;
  const coalDur = Math.min(DURATION - coalAt - 0.04, gatherEnd - coalAt + 0.16);
  const coalPeakU = Math.max(0.2, (gatherEnd - coalAt) / Math.max(coalDur, 0.2));
  const coalSize = (0.58 + 0.32 * palmGlow) * (0.85 + 0.15 * k);
  fx.shape(psionicPalmCoal, {
    name: 'palmCore',
    at: coalAt,
    dur: coalDur,
    size: coalSize,
    color: 'primary',
    color2: 'secondary',
    color3: hiRole('palmCore'),
    glow: 0.85,
    alpha: flat ? 1 : keys([0, 0], [0.1, 1], [0.85, 1], [1, 0]),
    p: {
      charge: (u) => (u <= coalPeakU ? ease.outCubic(u / coalPeakU) : Math.max(0, 1 - ease.in((u - coalPeakU) / Math.max(1 - coalPeakU, 0.1)))),
      ring: (u) => (u <= coalPeakU ? ease.inOut(u / coalPeakU) : 1),
      spin: (u) => (calm ? 0.35 : spinDir * u * TAU * (0.6 + 0.45 * swirlTurns)),
      pulse: (u) => (calm ? 0.5 : 0.5 + 0.5 * Math.sin(u * TAU * 4)),
      glowAmt: palmGlow,
      px,
    },
  });

  // ---- Act 2: condensation flash and glowing psionic blade extending along +x

  // Crisp 4-point star flash + expanding shock ring right at the palm emitter.
  const flareDur = Math.min(0.32, bladeDur * 0.72);
  const flareSize = (0.68 + 0.34 * palmGlow) * (0.88 + 0.12 * k);
  fx.shape(psionicIgnitionStar, {
    name: 'guardFlare',
    at: igniteAt,
    dur: flareDur,
    size: flareSize,
    color: hiRole('guardFlare'),
    color2: 'primary',
    color3: 'secondary',
    glow: 0.95,
    alpha: flat ? 1 : fall(0.35),
    p: {
      ringR: ramp(0.12, 0.82, ease.outCubic),
      ringW: keys([0, 0.13], [0.18, 0.11], [0.85, 0], [1, 0]),
      starSize: keys([0, 0.28], [0.16, 0.86], [0.82, 0], [1, 0]),
      rot: calm ? 0 : ramp(0, 0.45 * spinDir),
      px,
    },
  });

  // The condensed crystalline psionic blade extending straight out of the palm along +x.
  const bladeHalfW = bladeLength * 0.60;
  const bladeHalfH = bladeWidth * 1.56;
  fx.shape(psionicBlade, {
    name: 'blade',
    at: igniteAt,
    dur: bladeDur,
    pos: [bladeLength * 0.504, 0],
    size: [bladeHalfW, bladeHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: hiRole('blade'),
    glow: 0.88,
    alpha: flat ? 1 : keys([0, 0.45], [0.1, 1], [0.74, 1], [0.97, 0], [1, 0]),
    p: {
      extend: (u) => (u < 0.24 ? 0.06 + 0.94 * ease.outExpo(u / 0.24) : 1),
      thin: keys([0, 0.55], [0.18, 1], [0.66, 0.92], [0.95, 0], [1, 0]),
      shimmer: (u) => (calm ? 0 : u * 2.2),
      edgeHard: flat ? 1 : 0.4,
      px,
    },
  });

  // Directional psionic sparks bursting outward from the upper and lower cutting edges with buoyant negative gravity.
  const sparkCount = fx.p.sparks > 0 ? Math.max(2, Math.round(fx.p.sparks * fx.intensity)) : 0;
  if (sparkCount > 0) {
    const sparkMaxLife = Math.min(0.32, Math.max(0.18, bladeDur - 0.1));
    const upperCount = Math.ceil(sparkCount / 2);
    const lowerCount = Math.max(1, sparkCount - upperCount);
    const edgeY = bladeWidth * 0.42;
    const sparkAspect = px > 0 ? 1 : flat ? ([1.0, 1.45] as const) : ([1.8, 3.2] as const);
    const sparkColor: readonly Role[] = own('bladeSparks') ? ['primary', 'secondary'] : [hiRole('bladeSparks'), 'primary', 'secondary'];
    const sparkSizeOver = keys([0, 0.3], [0.15, 1], [0.72, 0.65], [1, 0]);
    const sparkAlphaOver = flat ? undefined : fade(0.06, 0.35);
    fx.sprites({
      name: 'bladeSparks',
      sprite: 'spark',
      at: igniteAt + 0.02,
      emit: 0.08,
      count: upperCount,
      life: [sparkMaxLife * 0.55, sparkMaxLife],
      from: { shape: 'line', from: [0.35, edgeY], to: [bladeLength * 0.88, edgeY * 0.3] },
      dir: 0.65,
      spread: 0.85,
      speed: [2.0, 3.9],
      drag: 2.8,
      gravity: -2.4,
      size: px > 0 ? [0.05, 0.08] : [0.055, 0.095],
      aspect: sparkAspect,
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: sparkColor,
      glow: 1,
    });
    fx.sprites({
      name: 'bladeSparks',
      sprite: 'spark',
      at: igniteAt + 0.02,
      emit: 0.08,
      count: lowerCount,
      life: [sparkMaxLife * 0.55, sparkMaxLife],
      from: { shape: 'line', from: [0.35, -edgeY], to: [bladeLength * 0.88, -edgeY * 0.3] },
      dir: -0.65,
      spread: 0.85,
      speed: [2.0, 3.9],
      drag: 2.8,
      gravity: -2.4,
      size: px > 0 ? [0.05, 0.08] : [0.055, 0.095],
      aspect: sparkAspect,
      sizeOver: sparkSizeOver,
      alphaOver: sparkAlphaOver,
      color: sparkColor,
      glow: 1,
    });
  }

  fx.light({
    name: 'light',
    color: 'primary',
    pos: [bladeLength * 0.22, 0],
    radius: Math.max(pullRadius, bladeLength) * 1.8,
    intensity: (u) => {
      const t = u * DURATION;
      if (t < igniteAt) return (0.35 + 0.9 * (t / Math.max(igniteAt, 0.1))) * palmGlow;
      const b = (t - igniteAt) / Math.max(DURATION - igniteAt, 0.1);
      return (1.9 * Math.max(0, 1 - b) ** 1.4) * Math.min(1.5, 0.6 + 0.4 * palmGlow);
    },
  });

  if (!calm) {
    fx.feel({ at: igniteAt, shake: 0.16, zoom: 0.028, hitstop: 24 });
  }
  fx.sound('charge', { at: 0, pitch: 1.08, volume: 0.65 });
  fx.sound('slash', { at: igniteAt, pitch: 1.35, volume: 0.85 });
  fx.sound('sparkle', { at: igniteAt + 0.06, pitch: 1.25, volume: 0.5 });
}

export default defineEffect({
  id: 'slash.psionic-blade-form',
  title: 'Psionic Blade Form',
  category: 'slash',
  use: 'A psychic fighter draws a luminous energy blade out of their palm: loose motes swirl inward into a glowing coal, then condense into a sharp blade flash pointing along +x.',
  find: {
    en: ['psionic blade', 'psi blade', 'energy blade', 'palm gather', 'psychic sword', 'summon blade', 'spirit blade', 'violet blade'],
    zh: ['灵能刃', '念力剑', '光刃凝聚', '掌心聚能', '能量剑'],
  },
  events: ['attack.slash', 'charge.release', 'spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0.75, 0],
  // At bladeLength 3.6, blade quad & outward sparks reach x ≈ 4.1 (dist 3.35 from center 0.75); pullRadius 2.2 reaches x = -2.2 (dist 2.95).
  extentMax: 4.1,
  elemental: true,
  params: {
    pullRadius: {
      default: 1.45, min: 0.7, max: 2.2,
      about: 'Radius in units from which loose psionic motes and swirling energy threads are pulled into the palm.',
    },
    motesPerSecond: {
      default: 40, min: 0, max: 80,
      about: 'Rate of loose psionic motes drifting inward toward the palm during the gather phase: 0 for none.',
    },
    palmGlow: {
      default: 1, min: 0.35, max: 1.8,
      about: 'Size and brightness of the glowing psychic coal and condensing sigil ring in the palm.',
    },
    bladeLength: {
      default: 2.65, min: 1.2, max: 3.6,
      about: 'Length of the condensed psionic blade extending forward from the palm along +x, in units.',
    },
    bladeWidth: {
      default: 0.5, min: 0.2, max: 0.78,
      about: 'Half-width of the bevelled crystalline psionic blade body, in units.',
    },
    swirlTurns: {
      default: 1.4, min: 0.3, max: 2.8,
      about: 'How tightly the gathering energy threads and motes curl around the palm before condensing.',
    },
    gatherShare: {
      default: 0.48, min: 0.25, max: 0.68,
      about: 'Share of the duration spent gathering motes into the palm before the psionic blade flashes out.',
    },
    sparks: {
      default: 16, min: 0, max: 40,
      about: 'Radiant psionic sparks shed along the blade on ignition: 0 for none.',
    },
  },
  variants: {
    violetKata: {
      about: 'The signature psychic duellist form: vivid violet-lilac gathering motes condensing into a long, razor-edged lavender blade.',
      colors: ['#9b4dff', '#4b16a8', '#f0c4ff'],
      params: { bladeLength: 3.0, swirlTurns: 1.8, palmGlow: 1.2 },
    },
    daggerSnap: {
      about: 'A quick concealed psi-dagger draw at nearly twice the speed: tight pull radius, brief gather, and a narrow short blade.',
      speed: 1.7,
      params: { pullRadius: 0.8, gatherShare: 0.3, bladeLength: 1.4, bladeWidth: 0.26, motesPerSecond: 20 },
    },
    astralGreatsword: {
      about: 'A heavy two-handed astral claymore: wide swirling cyan-and-indigo gather condensing into a massive broad blade with dense sparks.',
      colors: ['#38d9ff', '#1d35b8', '#c7f9ff'],
      speed: 0.8,
      params: { pullRadius: 1.9, bladeLength: 3.4, bladeWidth: 0.72, palmGlow: 1.5, sparks: 34 },
    },
    crimsonMind: {
      about: 'A fierce telekinetic war-blade: tight crimson coal and hot amber-rose threads condensing cleanly with no loose pull motes.',
      colors: ['#ff2e63', '#8c0d35', '#ffbe76'],
      params: { motesPerSecond: 0, swirlTurns: 2.4, bladeWidth: 0.5, palmGlow: 1.4 },
    },
    ghostEdge: {
      about: 'A quiet emerald phantom blade with a slow gather and no ignition flare or sparks, suited to stealth draws.',
      colors: ['#45f0b8', '#0d6e66', '#d4ffef'],
      opacity: 0.85,
      params: { sparks: 0, gatherShare: 0.6, bladeWidth: 0.28 },
      parts: { guardFlare: { off: true } },
    },
  },
  source: 'psionic-blade-form/psiform-palm-pull-in',
  build(fx) {
    buildEffect(fx, false);
  },
  reduced(fx) {
    buildEffect(fx, true);
  },
});
