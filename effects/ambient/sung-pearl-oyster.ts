import { bump, defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { oysterChoirBed, oysterSandBed } from '../../shapes/ambient-sung-pearl-oyster.ts';

type Params =
  | 'humPitch'
  | 'bedWidth'
  | 'rippleSpacing'
  | 'shellCount'
  | 'gapeDepth'
  | 'humWaves'
  | 'siltAmount'
  | 'bubbleRate';

/** 5/3 s is an exact whole number of frames at 12 fps (pixel) and 15 fps (toon), so stepped themes loop seamlessly. */
const PERIOD = 5 / 3;
const GROW = 0.24;
const RELEASE = 0.56;
const UP = Math.PI / 2;

/** Smooth shrink-out over release (0..1) so flat/pixel themes never leave faint full-size ghosts on stop(). */
function closeOut(e: number): number {
  if (e < 0.14) return 1 + 0.05 * ease.out(e / 0.14);
  return 1.05 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.62)));
}

/** Shared builder for full and reduced-motion versions (`calm` softens wave amplitude, shake, and particle rate). */
function make(fx: Fx<Params>, calm: boolean): void {
  const W = fx.p.bedWidth;
  const halfW = W * 0.5;
  const pitch = fx.p.humPitch;
  const spacing = fx.p.rippleSpacing;
  const count = Math.round(fx.p.shellCount);
  const gape = calm ? fx.p.gapeDepth * 0.65 : fx.p.gapeDepth;
  const waves = Math.max(1, Math.round(fx.p.humWaves));
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  // Over light backdrops flat themes darken `core` toward warm yellow, which mid-blends muddy olive with cyan `accent`.
  const shimmerPaint = flat && fx.look.backdrop === 'light' ? 'accent' : (['core', 'accent'] as const);

  const bedQuadW = halfW / 0.74;
  const bedQuadH = 1.15;
  const choirQuadW = halfW / 0.66;
  const choirQuadH = 1.28;
  const bedCenterY = -0.34;
  const choirCenterY = 0.08;

  const waveDur = PERIOD / waves;
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };
  const closeFlat = flat ? { size: (e: number) => (closeOut(e) < 0.26 ? 0 : closeOut(e)) } : { size: closeOut };

  const phaseOf = (u: number): number => {
    const p = (u * waves) % 1;
    return p < 0 ? p + 1 : p;
  };

  // ---- 1. Opening bloom (0 -> GROW) handing off smoothly into the seamless standing chorus
  fx.shape(oysterSandBed, {
    name: 'sandBed',
    loop: false,
    dur: GROW,
    pos: [0, bedCenterY],
    size: [bedQuadW, bedQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.36 : 0,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: {
      span: 0.74,
      spacing,
      phase: 0,
      pitch,
      scale: (u) => 0.42 + 0.58 * ease.outCubic(u),
    },
  });

  fx.shape(oysterChoirBed, {
    name: 'oysterChoir',
    loop: false,
    dur: GROW,
    pos: [0, choirCenterY],
    size: [choirQuadW, choirQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.42 : 0,
    alpha: (u) => (u < 1 ? 1 : 0),
    p: {
      span: 0.66,
      count,
      phase: 0,
      pitch,
      open: gape,
      scale: (u) => 0.4 + 0.6 * ease.outBack(u),
    },
  });

  // ---- 2. Pale seafloor sand bed with concentric disturbed sand ripples (`sandBed`)
  fx.shape(oysterSandBed, {
    name: 'sandBed',
    at: GROW,
    dur: PERIOD,
    loop: true,
    pos: [0, bedCenterY],
    size: [bedQuadW, bedQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.36 : 0,
    p: {
      span: 0.74,
      spacing,
      phase: phaseOf,
      pitch,
      scale: 1,
    },
    close: closeFlat,
  });

  // ---- 3. Fluted pearl oysters opening in turn as the sung note passes over (`oysterChoir`)
  fx.shape(oysterChoirBed, {
    name: 'oysterChoir',
    at: GROW,
    dur: PERIOD,
    loop: true,
    pos: [0, choirCenterY],
    size: [choirQuadW, choirQuadH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.42 : 0,
    p: {
      span: 0.66,
      count,
      phase: phaseOf,
      pitch,
      open: gape,
      scale: 1,
    },
    close: closeFlat,
  });

  // ---- 4. Passing sung-note harmonic wave ribbon gliding across the open shells (`sungNote`)
  const ribbonW = (0.095 + 0.032 * gape) * (flat ? Math.min(chunk, 1.25) : 1);
  const harmonicFreq = 4.2 + 2.8 * pitch;
  const harmonicAmp = (calm ? 0.06 : 0.11) * (0.7 + 0.3 * gape);

  fx.ribbon({
    name: 'sungNote',
    at: GROW,
    dur: waveDur,
    loop: true,
    segments: 24,
    path: (s, u): Vec2 => {
      const x = (-halfW + 2 * halfW * s) * 1.04;
      const arc = Math.sin(s * Math.PI) * 0.18;
      const osc = Math.sin(s * harmonicFreq - u * Math.PI * 2) * harmonicAmp;
      return [x, 0.44 + arc + osc];
    },
    head: keys([0, 0.08], [0.76, 1], [1, 1]),
    tail: keys([0, 0], [0.32, 0.04], [0.9, 0.92], [1, 1]),
    width: keys([0, 0], [0.12, ribbonW], [0.68, ribbonW * 0.85], [0.92, 0], [1, 0]),
    taper: (s) => Math.sin(s * Math.PI) * 0.72 + 0.28,
    color: shimmerPaint,
    alpha: flat ? 1 : keys([0, 0.9], [0.7, 0.92], [1, 0]),
    glow: soft ? 0.95 : 0,
    close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 1], [0.42, 0]) },
  });

  // ---- 5. Answering shimmer hum rings expanding from opening shells (`humRings`)
  const ringStops = [
    { frac: 0.14, xNorm: -0.58, y: 0.02 },
    { frac: 0.46, xNorm: 0.0, y: 0.1 },
    { frac: 0.76, xNorm: 0.58, y: 0.02 },
  ];
  for (const rs of ringStops) {
    const rx = rs.xNorm * halfW * 0.88;
    const ringAt = GROW + rs.frac * waveDur;
    const ringSize = (0.44 + 0.14 * gape) * Math.sqrt(spacing);

    if (flat) {
      fx.shape(solidRing, {
        name: 'humRings',
        at: ringAt,
        dur: waveDur,
        loop: true,
        space: 'ground',
        pos: [rx, rs.y],
        size: ringSize,
        color: 'accent',
        color2: 'core',
        glow: 0,
        p: {
          radius: (u) => (u < 0.56 ? 0.16 + 0.74 * ease.outCubic(u / 0.56) : 0),
          width: (u) => (u < 0.56 ? 0.14 * Math.min(chunk, 1.35) * (1 - u / 0.56) : 0),
        },
        close: closeFlat,
      });
    } else {
      fx.shape(ring, {
        name: 'humRings',
        at: ringAt,
        dur: waveDur,
        loop: true,
        space: 'ground',
        pos: [rx, rs.y],
        size: ringSize * 1.15,
        color: 'accent',
        color2: 'core',
        glow: 0.9,
        alpha: (u) => (u < 0.6 ? 0.88 * (1 - ease.out(u / 0.6)) : 0),
        p: {
          radius: (u) => (u < 0.6 ? 0.18 + 0.66 * ease.outCubic(u / 0.6) : 0),
          width: (u) => (u < 0.6 ? 0.12 * (1 - 0.7 * (u / 0.6)) : 0.01),
          bloom: 0.85,
        },
        close: closeFlat,
      });
    }
  }

  // ---- 6. Disturbed seafloor sand silt motes lifting from the rings and settling (`sandSilt`)
  const rawSilt = fx.p.siltAmount * n;
  const siltRate = calm && rawSilt > 0 ? Math.max(2, rawSilt * 0.45) : rawSilt;
  if (siltRate >= 0.5) {
    fx.sprites({
      name: 'sandSilt',
      at: 0.06,
      sprite: 'mote',
      rate: siltRate,
      life: [0.34, 0.52],
      from: { shape: 'line', from: [-halfW * 0.92, -0.34], to: [halfW * 0.92, -0.34] },
      dir: UP,
      spread: 1.5,
      speed: [0.45, 0.95],
      gravity: 1.6,
      drag: 2.1,
      size: [0.06, 0.11],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.72, 0.82], [1, 0]) : bump(0.26),
      alphaOver: pix ? undefined : fade(0.08, 0.36),
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.65 : 0,
      close: shrinkOut,
    });
  }

  // ---- 7. Pearlescent choir bubbles rising upward from the open singing valves (`pearlBubbles`)
  const rawBubbles = fx.p.bubbleRate * n;
  const bubbleRate = calm && rawBubbles > 0 ? Math.max(2, rawBubbles * 0.45) : rawBubbles;
  if (bubbleRate >= 0.5) {
    fx.sprites({
      name: 'pearlBubbles',
      at: 0.08,
      sprite: 'mote',
      rate: bubbleRate,
      life: [0.38, 0.56],
      from: { shape: 'box', w: halfW * 1.68, h: 0.24, at: [0, 0.14] },
      dir: UP,
      spread: 0.65,
      speed: [0.42 + 0.2 * pitch, 0.88 + 0.3 * pitch],
      gravity: -1.5,
      drag: 1.9,
      wobble: { amp: calm ? 0.06 : 0.15, freq: 1.8 + 0.6 * pitch },
      size: [0.072, 0.12],
      sizeOver: pix ? keys([0, 0.45], [0.18, 1], [0.74, 0.8], [1, 0]) : bump(0.24),
      alphaOver: pix ? undefined : fade(0.08, 0.34),
      color: shimmerPaint,
      glow: soft ? 0.92 : 0,
      close: shrinkOut,
    });
  }

  // ---- 8. Iridescent seabed nacre light, soft resonant feel, and undersea choir hum audio
  fx.light({
    name: 'choirLight',
    at: GROW,
    dur: PERIOD,
    loop: true,
    pos: [0, 0.14],
    color: 'accent',
    intensity: (u) => 0.52 + 0.34 * gape * pulse(waves)(u),
    radius: W * 1.18 + 1,
  });

  if (!calm) {
    fx.feel({
      at: GROW + 0.46 * waveDur,
      shake: Math.min(0.08, 0.03 * k),
      zoom: 0.006,
    });
  }

  fx.sound('heal', { at: 0, loop: true, pitch: 0.7 + 0.38 * pitch, volume: 0.38 });
  fx.sound('sparkle', { at: GROW + 0.46 * waveDur, pitch: 0.88 + 0.32 * pitch, volume: 0.34 });
  fx.sound('sweep', { when: 'stop', pitch: 0.85, volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.sung-pearl-oyster',
  title: 'Sung Pearl Oyster',
  category: 'ambient',
  kind: 'rings',
  objects: ['sandBed', 'oysterChoir'],
  source: 'sung-pearl-oyster/oyster-choir-bed-hum',
  use: 'A bed of fluted pearl oysters on a pale sea floor opens its valves in turn as a sung note passes over, answering with shimmering harmonic hum rings and disturbed seafloor sand ripples until stop() closes the shells.',
  find: {
    en: [
      'pearl oyster',
      'oyster choir',
      'sung pearl',
      'seabed hum',
      'undersea chorus',
      'shell bed',
      'sand ripples',
      'nacre',
      'sound magic',
    ],
    zh: ['珍珠牡蛎', '海床合唱', '声波珍珠', '贝壳共振', '海底涟漪', '珠光'],
  },
  events: ['ambient.fireflies', 'heal'],
  timing: 'sustained',
  duration: PERIOD,
  attack: GROW,
  release: RELEASE,
  extent: 2.25,
  extentMax: 3.35,
  elemental: true,
  params: {
    humPitch: {
      default: 1,
      min: 0.45,
      max: 1.85,
      about: 'Harmonic pitch of the sung note: higher pitch tightens the wave ripples and raises the choral tone.',
    },
    bedWidth: {
      default: 2.4,
      min: 1.45,
      max: 3.15,
      about: 'Width of the pearl oyster choir bed and surrounding sand ripples in units.',
    },
    rippleSpacing: {
      default: 1,
      min: 0.55,
      max: 1.75,
      about: 'Spacing between concentric rings of disturbed seafloor sand spreading from the shells.',
    },
    shellCount: {
      default: 5,
      min: 3,
      max: 5,
      about: 'Number of singing pearl oysters arranged across the reef bed; rounded to a whole number.',
    },
    gapeDepth: {
      default: 1,
      min: 0.35,
      max: 1.65,
      about: 'How wide each oyster opens its fluted valves to reveal its glowing pearl as the note passes.',
    },
    humWaves: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Number of sung-note choral waves sweeping across the bed per cycle; rounded to a whole number.',
    },
    siltAmount: {
      default: 16,
      min: 0,
      max: 38,
      about: 'Disturbed seafloor sand motes lifted by the humming shells per second; 0 for none.',
    },
    bubbleRate: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Pearlescent choir bubbles rising from the open oyster valves per second; 0 for none.',
    },
  },
  variants: {
    moonlitNacre: {
      about: 'A deep twilight reef choir: pearly lavender shells, moonlight-cyan harmonic waves and dense rising choir bubbles.',
      colors: ['#c6b8ff', '#2b2459', '#7ef9ff', '#ffffff'],
      params: { humPitch: 1.3, gapeDepth: 1.35, bubbleRate: 28, rippleSpacing: 0.85 },
    },
    goldenLagoon: {
      about: 'A sunlit shallow sandbank bed: warm mother-of-pearl gold shells, wide sand ripples and gentle amber silt clouds.',
      colors: ['#ffe39e', '#6e4926', '#72f0d4', '#fffbe6'],
      speed: 0.85,
      params: { bedWidth: 2.9, rippleSpacing: 1.45, humWaves: 1, siltAmount: 30 },
    },
    abyssalBass: {
      about: 'A low resonant trench chorus: three giant bioluminescent teal oysters humming deep bass rings with no bubbles.',
      colors: ['#32c7a9', '#0d2b3b', '#ff80d5', '#e8fffb'],
      scale: 1.1,
      params: { shellCount: 3, humPitch: 0.55, gapeDepth: 1.5, bubbleRate: 0 },
      parts: { pearlBubbles: { off: true } },
    },
    coralChorus: {
      about: 'A brisk warm reef chant: rose-coral valves opening rapidly to a high treble note with sparkling silt and tight rings.',
      colors: ['#ff8878', '#5e1d35', '#ffe875', '#fff8eb'],
      speed: 1.2,
      params: { humPitch: 1.65, humWaves: 3, bedWidth: 1.85, rippleSpacing: 0.7 },
    },
    sandHollow: {
      about: 'A shallow lagoon sand hollow being filled by concentric sunlit sand ripples and drifting settling silt.',
      colors: ['#8c673b', '#c9a46d', '#ebcf96', '#fff2cc'],
      speed: 0.72,
      glow: 0.14,
      params: {
        bedWidth: 2.85,
        rippleSpacing: 0.85,
        humPitch: 0.9,
        humWaves: 1,
        siltAmount: 38,
        bubbleRate: 0,
      },
      parts: {
        oysterChoir: { off: true },
        sungNote: { off: true },
        humRings: { off: true },
        pearlBubbles: { off: true },
        sandBed: { offset: [0, 0.3], stretch: [1.06, 1.32] },
        sandSilt: { offset: [0, 0.26], size: 1.45, colors: ['#ffe8b0', '#d4ae72', '#a8814a'] },
      },
    },
    washedShells: {
      about: 'Five sunlit fluted shells nestled on wet coastal sand, glinting as gentle surf ripples wash over them.',
      colors: ['#f2dfd0', '#8c6648', '#fff6b8', '#ffffff'],
      speed: 0.85,
      glow: 0.26,
      params: {
        shellCount: 5,
        gapeDepth: 0.35,
        bedWidth: 2.8,
        rippleSpacing: 1.25,
        humPitch: 0.85,
        humWaves: 1,
        siltAmount: 30,
        bubbleRate: 0,
      },
      parts: {
        sandBed: { colors: ['#d6b787', '#7f5e3b', '#bceef5'], stretch: [1.08, 1.18] },
        oysterChoir: { offset: [0, -0.22], size: 0.86, colors: ['#f7ece1', '#9c6e56', '#fff8c4'] },
        sungNote: { off: true },
        humRings: { off: true },
        pearlBubbles: { off: true },
        sandSilt: { offset: [0, -0.04], colors: ['#ffffff', '#fff0b8', '#d6b787'], size: 1.15 },
      },
    },
    darkShellSpread: {
      about: 'A patch of five blue-black shells spreads across rippled sand as the shells grow and stir up silt.',
      colors: ['#33455f', '#070d1c', '#759e9e', '#b5ccc7'],
      speed: 0.32,
      glow: 0.06,
      params: {
        bedWidth: 2.95,
        shellCount: 5,
        gapeDepth: 0.35,
        humWaves: 1,
        rippleSpacing: 1.42,
        siltAmount: 12,
        bubbleRate: 0,
      },
      parts: {
        sandBed: { colors: ['#b8ab88', '#635e53', '#99b7aa'], stretch: [1.24, 1.26] },
        oysterChoir: { offset: [0, -0.35], stretch: [0.92, 1.18] },
        sandSilt: { colors: ['#decfae', '#ab9c80', '#80765d'], size: 0.8 },
        sungNote: { off: true },
        humRings: { off: true },
        pearlBubbles: { off: true },
        choirLight: { off: true },
      },
    },
    sandSoundWave: {
      about: 'A luminous sound wave and concentric acoustic rings spreading flat across rippled dune sand, lifting fine sand grains.',
      colors: ['#c99f62', '#684624', '#4ce0ff', '#ffffff'],
      speed: 0.78,
      glow: 0.58,
      params: {
        bedWidth: 2.75,
        rippleSpacing: 1.1,
        humPitch: 1.8,
        gapeDepth: 1.45,
        humWaves: 3,
        siltAmount: 24,
        bubbleRate: 0,
      },
      parts: {
        oysterChoir: { off: true },
        pearlBubbles: { off: true },
        sandBed: { offset: [0, 0.18], stretch: [1.08, 1.28], colors: ['#c49a5d', '#634221', '#dfc087'] },
        sungNote: { offset: [0, -0.68], stretch: [0.96, 1.05], size: 1.1 },
        humRings: { offset: [0, -0.22], stretch: [1.45, 0.5] },
        sandSilt: { offset: [0, 0.16], size: 0.78, colors: ['#f5dea8', '#cfa66a', '#875f33'] },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
