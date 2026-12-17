import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { crescendoHarmonics, tinderhornBell } from '../../shapes/fire-crescendo-ember-swell.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'emberCount'
  | 'breathLength'
  | 'glowWarmth'
  | 'hornSize'
  | 'curlHeight'
  | 'curlWidth'
  | 'waveCount'
  | 'sparkBurst';

const DURATION = 1.25;
const PI = Math.PI;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function make(fx: Fx<Params>, calm: boolean): void {
  const breath = fx.p.breathLength;
  const warmth = fx.p.glowWarmth;
  const hornSize = fx.p.hornSize;
  const curlH = fx.p.curlHeight;
  const curlW = fx.p.curlWidth;
  const waves = Math.round(fx.p.waveCount);
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;

  // Breath pacing: shorter breathLength snaps early to peak volume; longer breathLength draws out the
  // glowing horn fill and rising ember curl across the full duration, always resolving cleanly before DURATION.
  const breathNorm = clamp((breath - 0.55) / 1.10, 0, 1);
  const peakAt = clamp(0.36 + 0.32 * breathNorm, 0.34, 0.70);
  const hornDur = clamp(0.76 + 0.34 * breathNorm, 0.74, 1.12);
  const waveAt = clamp(0.10 + 0.08 * breathNorm, 0.08, 0.20);
  const waveDur = clamp(0.66 + 0.28 * breathNorm, 0.64, 0.96);
  const ringAt = clamp(peakAt - 0.04, 0.28, 0.66);
  const ringDur = clamp(0.36 + 0.10 * breathNorm, 0.32, 0.48);
  const curlAt = clamp(0.14 + 0.08 * breathNorm, 0.12, 0.24);
  const curlDur = clamp(DURATION - 0.16 - curlAt, 0.68, 0.94);

  // Heroic tilted tinderhorn bell anchored in the lower-left third, mouth opening toward upper-right.
  const hornPos: readonly [number, number] = [-0.20, -0.46];
  const mouthX = hornPos[0] + hornSize * 0.20;
  const mouthY = hornPos[1] + hornSize * 0.28;

  // ---- 1. Coiled brass tinderhorn bell: fills with a swelling red-gold ember glow during the held breath,
  //         then dims and shrinks cleanly away as the note resolves.
  const hornVis = (u: number): number => {
    if (u < 0.15) return 0.28 + 0.72 * ease.outBack(u / 0.15);
    if (u < 0.76) return 1;
    const x = (u - 0.76) / 0.24;
    const v = 1 - ease.in(x);
    return flat && v < 0.30 ? 0 : v;
  };
  const hornSwell = (u: number): number => {
    const peakU = clamp(peakAt / hornDur, 0.35, 0.72);
    if (u < peakU) return ease.inOut(u / peakU);
    return clamp(1 - 0.40 * ease.out((u - peakU) / Math.max(1 - peakU, 0.1)), 0.40, 1);
  };

  fx.shape(tinderhornBell, {
    name: 'hornBell',
    at: 0,
    dur: hornDur,
    pos: (u) => [hornPos[0], hornPos[1] + (calm ? 0 : 0.045 * Math.sin(u * PI))],
    size: hornSize * 0.96,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.46 : 0,
    alpha: flat ? 1 : keys([0, 0.94], [0.78, 1], [1, 0]),
    p: {
      swell: hornSwell,
      warmth,
      vis: hornVis,
    },
  });

  fx.light({
    name: 'hornBell',
    at: 0,
    dur: Math.min(DURATION - 0.06, hornDur + 0.10),
    pos: [mouthX, mouthY + 0.15],
    color: 'accent',
    intensity: keys([0, 0.28], [clamp(peakAt / DURATION, 0.30, 0.62), 1.6 * (0.55 + 0.45 * warmth)], [0.84, 0.7], [1, 0]),
    radius: hornSize * (2.8 + 0.8 * warmth),
  });

  // ---- 2. Bold concentric crescendo harmonic heat-arcs pulsing out of the flared bell mouth.
  const waveVis = (u: number): number => {
    if (u < 0.14) return ease.out(u / 0.14);
    if (u < 0.78) return 1;
    const v = 1 - ease.in((u - 0.78) / 0.22);
    return flat && v < 0.30 ? 0 : v;
  };

  fx.shape(crescendoHarmonics, {
    name: 'soundWaves',
    at: waveAt,
    dur: waveDur,
    pos: [mouthX + 0.08, mouthY + 0.30],
    size: hornSize * 1.02,
    color: 'accent',
    color2: 'core',
    color3: 'secondary',
    glow: soft ? 0.68 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.96], [0.80, 0.92], [1, 0]),
    p: {
      phase: ease.out,
      count: waves,
      warmth,
      vis: waveVis,
    },
  });

  // ---- 3. Crescendo peak ring: bright harmonic ring snapping outward at peak volume.
  const ringQuad = hornSize * 1.18;
  if (flat) {
    fx.shape(solidRing, {
      name: 'swellRing',
      at: ringAt,
      dur: ringDur,
      pos: [mouthX + 0.08, mouthY + 0.24],
      size: ringQuad,
      color: 'secondary',
      color2: 'accent',
      glow: 0,
      p: {
        radius: ramp(0.12, 0.76, ease.outCubic),
        width: keys([0, 0.11], [0.22, 0.15 * clamp(0.7 + 0.3 * warmth, 0.75, 1.2)], [0.82, 0.035], [1, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'swellRing',
      at: ringAt,
      dur: ringDur,
      pos: [mouthX + 0.08, mouthY + 0.24],
      size: ringQuad,
      color: 'secondary',
      color2: 'accent',
      glow: 0.92,
      alpha: keys([0, 0.95], [0.64, 0.78], [1, 0]),
      p: {
        radius: ramp(0.12, 0.76, ease.outCubic),
        width: keys([0, 0.11], [0.22, 0.15 * clamp(0.7 + 0.3 * warmth, 0.75, 1.2)], [0.82, 0.04], [1, 0]),
      },
    });
  }

  // ---- 4. Slow rising breath-curl ribbons: bold twin luminous ribbons curling gracefully up toward the rafters.
  const ribbonPairs = calm ? 1 : 2;
  for (let i = 0; i < ribbonPairs; i += 1) {
    const primaryStrand = i === 0;
    const phaseSign = primaryStrand ? 1 : -1;
    const swayAmp = curlW * (primaryStrand ? 0.62 : 0.44);
    const climbH = curlH * (calm ? 0.78 : 1.0);
    const baseW = (primaryStrand ? 0.135 : 0.092) * clamp(0.65 + 0.35 * warmth, 0.7, 1.35);

    fx.ribbon({
      name: 'emberCurl',
      at: curlAt + (primaryStrand ? 0 : 0.05),
      dur: curlDur - (primaryStrand ? 0 : 0.06),
      segments: 20,
      head: ease.outCubic,
      tail: (u) => ease.in(u) * 0.98,
      path: (s) => {
        const curlAngle = s * PI * 2.05 + (primaryStrand ? 0 : 0.6);
        const x = mouthX + 0.20 * s + phaseSign * swayAmp * Math.sin(curlAngle) * Math.pow(s, 0.72);
        const y = mouthY + s * climbH;
        return [x, y];
      },
      width: (u) => {
        const env = u < 0.16 ? ease.out(u / 0.16) : u > 0.66 ? Math.max(0, 1 - (u - 0.66) / 0.28) : 1;
        return flat && env < 0.34 ? 0 : baseW * env;
      },
      taper: (s) => Math.sin(s * PI) * (0.68 + 0.32 * (1 - s)),
      color: primaryStrand ? ['primary', 'accent', 'core'] : ['secondary', 'primary'],
      alpha: flat ? 1 : keys([0, 0.92], [0.68, 0.94], [1, 0]),
      glow: primaryStrand ? (soft ? 0.92 : 0.24) : soft ? 0.62 : 0,
    });
  }

  // ---- 5. Rising crescendo embers: warm buoyant stream lifting from the bell toward the rafters under negative gravity.
  const embers = Math.round(fx.p.emberCount * k);
  if (embers > 0) {
    const emitSpan = clamp(0.36 + 0.20 * breathNorm, 0.34, 0.54);
    fx.sprites({
      name: 'embers',
      at: 0.08,
      emit: emitSpan,
      sprite: 'mote',
      count: embers,
      life: [0.46, 0.64],
      from: { shape: 'disc', r: hornSize * 0.24, at: [mouthX, mouthY] },
      dir: PI * 0.44,
      spread: 0.88,
      speed: calm ? [0.42, 0.82] : [0.68 * Math.sqrt(curlH / 1.65), 1.55 * Math.sqrt(curlH / 1.65)],
      gravity: -2.05,
      drag: 1.75,
      wobble: calm ? undefined : { amp: 0.20 * curlW, freq: 4.3 },
      size: [0.062 * clamp(0.75 + 0.25 * warmth, 0.75, 1.25), 0.118 * clamp(0.75 + 0.25 * warmth, 0.75, 1.25)],
      sizeOver: pix ? keys([0, 0.68], [0.18, 1], [0.74, 0.82], [1, 0]) : keys([0, 0.38], [0.18, 1], [0.78, 0.74], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.28),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.95 : 0.24,
    });
  }

  // ---- 6. Peak flicking sparks: crisp sparks snapping out at peak volume and arcing down under real gravity.
  const sparks = Math.round(fx.p.sparkBurst * k);
  if (sparks > 0) {
    const crestX = mouthX + 0.14;
    const crestY = mouthY + curlH * 0.38;
    fx.sprites({
      name: 'peakSparks',
      at: peakAt,
      emit: 0.12,
      sprite: 'spark',
      count: sparks,
      life: [0.34, 0.48],
      from: { shape: 'ring', r: hornSize * 0.30, at: [crestX, crestY] },
      dir: PI * 0.5,
      spread: 2.35,
      speed: calm ? [0.75, 1.35] : [1.55 * Math.sqrt(hornSize / 1.2), 3.05 * Math.sqrt(hornSize / 1.2)],
      gravity: 2.35,
      drag: 2.55,
      size: [0.056, 0.095],
      aspect: [2.2, 3.8],
      rot: 'velocity',
      sizeOver: pix ? keys([0, 0.75], [0.18, 1], [0.74, 0.75], [1, 0]) : keys([0, 0.52], [0.16, 1], [0.78, 0.68], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.28),
      color: ['core', 'accent', 'secondary'],
      glow: soft ? 0.92 : 0.22,
    });
  }

  // ---- Feel & sound: warm rising charge breath, musical horn swell, and bright crescendo spark chime.
  fx.feel({
    shake: calm ? 0 : 0.08 * fx.intensity * clamp(0.7 + 0.3 * warmth, 0.7, 1.2),
  });
  fx.sound('charge', { at: 0.02, volume: 0.55, pitch: 0.92 + 0.12 * (1 / breath) });
  fx.sound('rise', { at: waveAt, volume: 0.62, pitch: 0.95 + 0.14 * warmth });
  fx.sound('sparkle', { at: peakAt, volume: 0.70, pitch: 1.05 + 0.1 * warmth });
}

export default defineEffect({
  id: 'fire.crescendo-ember-swell',
  title: 'Crescendo Ember Swell',
  source: 'crescendo-ember-swell/tinderhorn-breath-kindle',
  category: 'fire',
  kind: 'glow',
  objects: ['hornBell'],
  use: 'A tilted coiled tinderhorn bell fills with a swelling red-gold ember glow on a long breath, pulsing harmonic heat arcs and lifting a curling stream of rising sparks toward the rafters.',
  find: {
    en: ['tinderhorn', 'crescendo ember', 'fire horn', 'ember swell', 'musical fire', 'rising sparks', 'brass flame', 'bard fire'],
    zh: ['渐强余烬', '火号角', '余烬升腾', '乐焰', '火星螺旋', '炽热共鸣'],
  },
  events: ['charge.release', 'spell.cast', 'levelup'],
  timing: 'once',
  duration: DURATION,
  attack: 0.24,
  center: [0.04, 0.24],
  extent: 1.65,
  extentMax: 2.95,
  elemental: true,
  params: {
    emberCount: {
      default: 24,
      min: 0,
      max: 48,
      about: 'Warm buoyant embers climbing from the tinderhorn bell toward the rafters; 0 for none.',
    },
    breathLength: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'How long the held breath swells inside the horn bell before cresting into its crescendo peak.',
    },
    glowWarmth: {
      default: 1,
      min: 0.35,
      max: 2,
      about: 'Richness and intensity of the kindled bell throat, harmonic arcs, breath ribbons, and light pool.',
    },
    hornSize: {
      default: 1.2,
      min: 0.7,
      max: 1.85,
      about: 'Scale of the flared tinderhorn bell, radiating harmonic heat arcs, and crescendo peak ring.',
    },
    curlHeight: {
      default: 1.65,
      min: 0.85,
      max: 2.25,
      about: 'Vertical reach of the slow S-curling spark ribbon and rising ember plume toward the rafters.',
    },
    curlWidth: {
      default: 0.82,
      min: 0.35,
      max: 1.35,
      about: 'Horizontal sway width of the climbing breath-curl ribbons and buoyant ember drift.',
    },
    waveCount: {
      default: 3,
      min: 2,
      max: 5,
      about: 'Number of concentric musical crescendo heat-arcs pulsing upward from the horn mouth (2 to 5).',
    },
    sparkBurst: {
      default: 18,
      min: 0,
      max: 36,
      about: 'Sharp sparks flicking outward from the crescendo crest at peak volume; 0 for none.',
    },
  },
  variants: {
    rafterBlaze: {
      about: 'A roaring crimson-and-gold furnace crescendo with five wide harmonic arcs, tall rafter curl, and dense embers.',
      colors: ['#ff541f', '#8c1420', '#ffe36e'],
      params: { emberCount: 42, glowWarmth: 1.75, curlHeight: 2.1, waveCount: 5, sparkBurst: 30 },
    },
    hushedTallow: {
      about: 'A quiet, long-held amber-rose evening note with soft warmth, gentle drifting embers, and no peak spark burst.',
      colors: ['#f08a4b', '#6e283b', '#ffdfa8'],
      params: { breathLength: 1.5, glowWarmth: 0.65, emberCount: 12, curlWidth: 0.45, sparkBurst: 0 },
      parts: { swellRing: { off: true } },
    },
    foundryBrass: {
      about: 'A punchy copper-gold blast with a brisk short breath, oversized horn bell, and bright sweeping sparks.',
      colors: ['#ff9c2a', '#7d3412', '#fff0a6'],
      params: { breathLength: 0.62, hornSize: 1.6, glowWarmth: 1.45, sparkBurst: 28 },
    },
    brassRimBeat: {
      about: 'A brass horn flashes gold around its flared rim on a single short beat.',
      colors: ['#d99a30', '#713815', '#ffdd73'],
      speed: 1.65,
      glow: 0.68,
      params: { breathLength: 0.55, hornSize: 1.75, glowWarmth: 1.1, emberCount: 0, sparkBurst: 0 },
      parts: { emberCurl: { off: true }, soundWaves: { off: true }, swellRing: { off: true } },
    },
    astralFlute: {
      about: 'A cool cyan-violet arcane note rising high in a wide spiral curl with luminous embers and bright harmonics.',
      colors: ['#38d9ff', '#4b2a99', '#e2ff99'],
      params: { curlHeight: 2.0, curlWidth: 1.15, waveCount: 4, emberCount: 30 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
