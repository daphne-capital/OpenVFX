import { bump, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { forkBloomNode, forkHairlineFilament, forkPanelSlot } from '../../shapes/tech-process-fork-bloom.ts';

type Params =
  | 'igniteSpeed'
  | 'filamentWidth'
  | 'afterglowLength'
  | 'slotLength'
  | 'notches'
  | 'forkSpread'
  | 'sparks'
  | 'spores';

const DURATION = 1.5;
const UP = Math.PI / 2;

/** Stepped notch progress matching the shader's ratchet so tip blooms and ribbons track the filament exactly. */
function steppedProgress(rawP: number, notches: number): number {
  const n = Math.max(3, Math.round(notches));
  const c = Math.max(0, Math.min(1, rawP));
  const sc = c * n;
  const fl = Math.floor(sc);
  const fr = sc - fl;
  const t = Math.max(0, Math.min(1, (fr - 0.08) / 0.44));
  const sm = t * t * (3 - 2 * t);
  return Math.min(1, (fl + sm) / n);
}

/** Both normal and reduced-motion versions share one builder; `calm` removes flicker and settles motion gently. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.slotLength;
  const speed = fx.p.igniteSpeed;
  const fw = fx.p.filamentWidth;
  const afterglow = fx.p.afterglowLength;
  const notches = Math.round(fx.p.notches);
  const forkSpread = fx.p.forkSpread;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();

  // Timing windows inside the 1.5 s once-play:
  // Filament ratchets across the slot over `igniteDur`, blossoms hold briefly, then close cleanly by 1.32 s.
  const igniteDur = Math.min(0.88, Math.max(0.3, 0.64 / speed));
  const closeStart = Math.max(igniteDur + 0.14, 0.96);
  const closeEnd = 1.32;

  // Quad dimensions: generous horizontal slot span and tall vertical room for sweeping Y-fork blossoms.
  const qx = L * 1.15;
  const qy = Math.max(1.15, forkSpread * 1.32 + 0.38);
  const filLenUv = 0.78;
  const halfSpanX = qx * filLenUv;
  const forkUv = Math.min(0.78, (forkSpread / qy) * 0.96);

  const rawProgAt = (t: number): number => Math.max(0, Math.min(1, (t - 0.03) / igniteDur));

  // ---- 1. Dark recessed notched instrument panel slot housing.
  const panelH = Math.max(0.56, 0.42 + 0.13 * fw);
  const slotScaleX = (u: number): number => {
    const t = u * closeEnd;
    const open = 0.48 + 0.52 * ease.outCubic(Math.min(1, t / 0.12));
    const close = t <= closeStart ? 1 : 1 - ease.in(Math.min(1, (t - closeStart) / (closeEnd - closeStart)));
    return qx * open * close;
  };
  const slotScaleY = (u: number): number => {
    const t = u * closeEnd;
    const open = 0.48 + 0.52 * ease.outBack(Math.min(1, t / 0.12));
    const close = t <= closeStart ? 1 : 1 - ease.in(Math.min(1, (t - closeStart) / (closeEnd - closeStart)));
    return panelH * open * close;
  };
  fx.shape(forkPanelSlot, {
    name: 'panelSlot',
    at: 0,
    dur: closeEnd,
    size: [slotScaleX, slotScaleY],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    alpha: flat ? 1 : keys([0, 0.75], [0.07, 1], [0.74, 1], [1, 0]),
    glow: 0.1,
    p: {
      len: 0.86,
      height: 0.54,
      notches,
      prog: (u) => steppedProgress(rawProgAt(u * closeEnd), notches),
    },
  });

  // ---- 2. Stepped hairline filament igniting notch by notch with Y-fork branches and trailing afterglow.
  const baseFilW = Math.min(0.08, (0.022 + 0.016 * fw) * (flat ? Math.min(1.4, 0.95 + 0.25 * chunk) : 1));
  const filDur = closeEnd - 0.03;
  const filScaleAtTime = (t: number): number => {
    if (t <= closeStart) return 1;
    return Math.max(0, 1 - ease.in(Math.min(1, (t - closeStart) / (closeEnd - 0.01 - closeStart))));
  };
  const filCloseScale = (u: number): number => filScaleAtTime(0.02 + u * filDur);
  fx.shape(forkHairlineFilament, {
    name: 'filament',
    at: 0.02,
    dur: filDur,
    size: [(u) => qx * filCloseScale(u), (u) => qy * filCloseScale(u)],
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.7], [0.06, 1], [0.74, 1], [1, 0]),
    glow: 0.88,
    p: {
      len: filLenUv,
      width: (u) => baseFilW * (flat ? 1 : keys([0, 0.7], [0.1, 1], [0.78, 1], [1, 0])(u)),
      prog: (u) => rawProgAt(0.02 + u * filDur),
      notches,
      afterglow: Math.min(1.3, 0.22 + 0.45 * afterglow),
      forkReach: forkUv,
      flicker: calm ? 0 : 0.65,
      phase,
    },
  });

  // ---- 3. Sweeping forked afterglow ribbons trailing behind the filament along upper and lower fork arcs.
  const ribDur = Math.min(1.22, igniteDur + 0.26 + 0.2 * afterglow);
  const ribW = (0.052 + 0.03 * fw) * (flat ? Math.min(1.35, chunk) : 1);
  const trailFrac = Math.min(0.74, 0.18 + 0.28 * afterglow);
  for (const sign of [-1, 1] as const) {
    fx.ribbon({
      name: 'afterglow',
      at: 0.04,
      dur: ribDur,
      path: (s: number): Vec2 => {
        const x = (s * 2 - 1) * halfSpanX;
        const forkOut = Math.max(0, (s - 0.3) / 0.7);
        const y = sign * forkSpread * 0.9 * ease.outCubic(forkOut) * (0.76 + 0.24 * Math.sin(s * 5.0));
        return [x, y];
      },
      head: (u) => ease.outCubic(Math.min(1, u * 1.25)),
      tail: (u) => ease.in(Math.max(0, (u - trailFrac * 0.65) / Math.max(0.25, 1 - trailFrac * 0.65))),
      width: (u) => ribW * keys([0, 0], [0.14, 1], [0.72, 0.85], [1, 0])(u),
      taper: (s) => Math.sin(s * Math.PI),
      color: ['core', 'primary', 'accent'],
      alpha: flat ? keys([0, 1], [0.92, 1], [1, 0]) : keys([0, 0.85], [0.72, 0.8], [1, 0]),
      glow: 0.82,
      segments: 20,
    });
  }

  // ---- 4. Leading filament tip ignition flare + three process-fork corolla blooms locked to the branch tips.
  const tipSize = (0.36 + 0.11 * fw) * Math.sqrt(L / 1.9);
  const tipDur = Math.min(1.2, igniteDur + 0.36);
  fx.shape(forkBloomNode, {
    name: 'blooms',
    at: 0.02,
    dur: tipDur,
    pos: (u) => {
      const t = 0.02 + u * tipDur;
      const p = steppedProgress(rawProgAt(t), notches);
      return [(-1 + 2 * p) * halfSpanX * filScaleAtTime(t), 0];
    },
    size: (u) => tipSize * keys([0, 0.25], [0.12, 1.05], [0.72, 0.9], [1, 0])(u),
    color: 'primary',
    color2: 'core',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.6], [0.1, 1], [0.72, 0.95], [1, 0]),
    glow: 0.92,
    p: {
      radius: 0.62,
      petals: 4,
      spin: (u) => (calm ? 0 : u * 2.2),
      width: flat ? 0.12 : 0.09,
    },
  });

  // Three fork-branch terminal blossoms opening in sequence and riding their branch tips through close.
  const forkBuds: readonly { frac: number; xOff: number; yMul: number; petals: number }[] = [
    { frac: 0.32, xOff: 0.24 * qx, yMul: 0.9, petals: 5 },
    { frac: 0.56, xOff: 0.24 * qx, yMul: -0.92, petals: 5 },
    { frac: 0.78, xOff: 0.2 * qx, yMul: 0.82, petals: 4 },
  ];
  for (const [i, bud] of forkBuds.entries()) {
    const bx = (-1 + 2 * bud.frac) * halfSpanX + bud.xOff;
    const by = bud.yMul * forkUv * qy;
    const budAt = Math.min(0.82, 0.05 + igniteDur * (bud.frac + 0.16));
    const budDur = Math.max(0.3, closeEnd - 0.02 - budAt);
    const budSize = (0.46 + 0.11 * fw) * Math.sqrt(forkSpread / 0.82);
    fx.shape(forkBloomNode, {
      name: 'blooms',
      at: budAt,
      dur: budDur,
      pos: (u) => {
        const sc = filScaleAtTime(budAt + u * budDur);
        return [bx * sc, by * sc];
      },
      size: (u) => budSize * keys([0, 0.15], [0.22, 1.12], [0.58, 0.95], [1, 0])(u),
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      alpha: flat ? 1 : keys([0, 0.4], [0.16, 1], [0.7, 0.9], [1, 0]),
      glow: 0.86,
      p: {
        radius: 0.62,
        petals: bud.petals,
        spin: (u) => (calm ? 0 : (i % 2 === 0 ? 1 : -1) * u * 1.6),
        width: flat ? 0.12 : 0.09,
      },
    });
  }

  // ---- 5. Crisp ignition sparks flicking off the advancing hairline filament and arcing downward under gravity.
  if (fx.p.sparks > 0) {
    fx.sprites({
      name: 'sparks',
      at: 0.04,
      sprite: 'spark',
      count: Math.max(2, fx.p.sparks * k),
      emit: Math.min(0.7, igniteDur * 0.9),
      life: [0.24, 0.44],
      from: { shape: 'line', from: [-halfSpanX * 0.9, 0], to: [halfSpanX * 0.9, 0] },
      dir: UP,
      spread: 1.7,
      speed: [calm ? 0.5 : 1.0, calm ? 1.0 : 2.1],
      gravity: 3.4,
      drag: 1.5,
      size: [0.055, 0.095],
      aspect: [1.8, 3.1],
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.72, 0.6], [1, 0]) : fall(0.32),
      alphaOver: flat ? fade(0, 0) : fall(0.45),
      color: ['core', 'primary', 'accent'],
      glow: 1,
    });
  }

  // ---- 6. Buoyant process-bloom spores rising gently from the forked bloom nodes (negative gravity).
  if (fx.p.spores > 0) {
    fx.sprites({
      name: 'spores',
      at: Math.min(0.42, 0.08 + igniteDur * 0.32),
      sprite: 'mote',
      count: Math.max(2, fx.p.spores * k),
      emit: Math.min(0.42, igniteDur * 0.58),
      life: [0.34, 0.54],
      from: { shape: 'box', w: halfSpanX * 1.5, h: forkSpread * 1.2 },
      dir: UP,
      spread: 0.65,
      speed: [calm ? 0.35 : 0.65, calm ? 0.7 : 1.3],
      gravity: calm ? -0.5 : -1.35,
      drag: 1.4,
      size: [0.07, 0.13],
      sizeOver: pix ? keys([0, 0.3], [0.25, 1], [0.75, 0.6], [1, 0]) : bump(0.3),
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.35),
      wobble: calm ? undefined : { amp: 0.1, freq: 1.6 },
      color: ['core', 'accent', 'secondary'],
      glow: 0.9,
    });
  }

  // ---- 7. Slot ignition light.
  fx.light({
    name: 'light',
    at: 0.02,
    dur: 1.26,
    pos: [0, 0],
    color: 'primary',
    intensity: keys([0, 0.25], [0.28, 1.25], [0.7, 0.9], [1, 0]),
    radius: L * 2.1 + 1.2,
  });

  // ---- Tech filament ignition zap and process-bloom chime.
  fx.sound('zap', { at: 0.04, volume: 0.48, pitch: 1.2 * Math.sqrt(speed) });
  fx.sound('sparkle', { at: Math.min(0.7, 0.1 + igniteDur * 0.62), volume: 0.52, pitch: 1.15 });
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.035, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'tech.process-fork-bloom',
  title: 'Process fork bloom',
  category: 'tech',
  kind: 'branch',
  objects: ['panelSlot'],
  use: 'A running process or subsystem boots and forks: a hairline filament flickers on inside a notched dark panel slot, ratcheting notch by notch with a trailing afterglow and blooming fork nodes.',
  find: {
    en: [
      'process fork',
      'filament ignition',
      'hairline filament',
      'tech bloom',
      'circuit boot',
      'fork node',
      'afterglow trace',
      'panel slot',
      'signal fork',
    ],
    zh: ['进程分支', '灯丝点亮', '细丝辉光', '分叉绽放', '电路启动', '余辉轨迹', '面板槽位'],
  },
  events: ['ui.ready', 'spawn', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 2.5,
  // At slotLength 2.8, forkSpread 1.35, filamentWidth 2, panel quad reaches ~3.22 horizontally and blooms/spores ~3.6.
  extentMax: 4.1,
  center: [0, 0],
  elemental: true,
  source: 'process-fork-bloom/hairline-filament-ignition',
  params: {
    igniteSpeed: {
      default: 1,
      min: 0.5,
      max: 2,
      about: 'How rapidly the hairline filament ratchets across the panel slot; 2 ignites twice as fast.',
    },
    filamentWidth: {
      default: 1,
      min: 0.45,
      max: 2,
      about: 'Thickness of the glowing hairline filament and its forked branches; 0.45 is razor-thin, 2 a bold conduit.',
    },
    afterglowLength: {
      default: 1,
      min: 0.25,
      max: 2,
      about: 'Length of the luminous afterglow trailing behind the advancing filament tip.',
    },
    slotLength: {
      default: 1.9,
      min: 1.1,
      max: 2.8,
      about: 'Half-length of the notched dark panel slot in units; 1.9 spans a wide instrument channel.',
    },
    notches: {
      default: 7,
      min: 4,
      max: 11,
      about: 'Number of discrete ratchet notches the filament steps through along the slot; rounded to a whole number.',
    },
    forkSpread: {
      default: 0.82,
      min: 0.35,
      max: 1.35,
      about: 'Vertical reach of the branching Y-fork filaments and corolla blooms above and below the slot, in units.',
    },
    sparks: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Ignition sparks flicking off the advancing hairline tip; 0 for none.',
    },
    spores: {
      default: 10,
      min: 0,
      max: 24,
      about: 'Buoyant light motes lifting from the blooming fork nodes; 0 for none.',
    },
  },
  variants: {
    cyanPanel: {
      about: 'Pale cyan hairline filament stepping cleanly through a dark slate instrument slot with a long icy afterglow.',
      colors: ['#5ceeff', '#18364d', '#9cffd8'],
      params: { filamentWidth: 0.75, afterglowLength: 1.5, notches: 8 },
    },
    tungstenWarm: {
      about: 'Slow-warming amber tungsten conduit stepping heavily across the slot with abundant golden ignition sparks.',
      colors: ['#ffaa2b', '#4d2210', '#ffe47a'],
      params: { igniteSpeed: 0.65, filamentWidth: 1.65, sparks: 24, afterglowLength: 1.4 },
    },
    violetTrace: {
      about: 'Rapid ultraviolet process fork shooting across a wide panel with tall blooming branches and rising spores.',
      colors: ['#c05cff', '#261447', '#ff64c8'],
      params: { igniteSpeed: 1.75, slotLength: 2.5, forkSpread: 1.2, spores: 20 },
      speed: 1.2,
    },
    microSlot: {
      about: 'Compact razor-thin filament ignition with tight fork spread and sparse sparks for a small HUD indicator.',
      params: { slotLength: 1.2, filamentWidth: 0.55, forkSpread: 0.4, sparks: 4, spores: 4 },
      volume: 0.65,
    },
    bareSignal: {
      about: 'Pure floating filament and long trailing afterglow with the panel slot, sparks and spores switched off.',
      params: { afterglowLength: 1.8, notches: 10, filamentWidth: 1.15 },
      parts: { panelSlot: { off: true }, sparks: { off: true }, spores: { off: true } },
      volume: 0.7,
    },
    parallelTraces: {
      about: 'Twin glowing cyan traces emerge from a single line and sweep to the right in parallel.',
      colors: ['#49edff', '#112849', '#a6fff5'],
      params: {
        igniteSpeed: 0.7,
        filamentWidth: 2,
        afterglowLength: 0.25,
        slotLength: 2.8,
        forkSpread: 0.35,
        sparks: 0,
        spores: 0,
      },
      parts: {
        panelSlot: { size: 0.95 },
        filament: { off: true },
        blooms: { off: true },
        afterglow: { size: 2.5 },
      },
      glow: 2,
      intensity: 1.5,
      speed: 0.85,
    },
    glassTraces: {
      about: 'Thin turquoise circuit traces light up in sequence beneath a blue glass panel.',
      colors: ['#18e5be', '#4279a1', '#bcecff'],
      params: {
        igniteSpeed: 1.3,
        filamentWidth: 0.45,
        afterglowLength: 2,
        slotLength: 1.88,
        notches: 9,
        forkSpread: 0.35,
        sparks: 0,
        spores: 0,
      },
      parts: {
        blooms: { off: true },
        afterglow: { off: true },
        panelSlot: { size: 1.4 },
        filament: { size: 0.88 },
      },
      glow: 0.24,
      speed: 0.75,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
