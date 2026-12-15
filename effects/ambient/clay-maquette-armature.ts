import { clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { armatureBoard, plierPinch, wireArmature } from '../../shapes/ambient-clay-maquette-armature.ts';

type Param =
  | 'wireGauge'
  | 'twistCount'
  | 'figureHeight'
  | 'liftHeight'
  | 'boardRadius'
  | 'twistArcs'
  | 'pinchScale'
  | 'filings';

const DURATION = 1.6;
const s = (sec: number): number => sec / DURATION;

/**
 * Shared builder for normal and reduced-motion plays.
 * In `calm`, the wire armature forms steadily without loose sway or camera feel, while keeping all parts and sounds.
 */
function buildArmature(fx: Fx<Param>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const own = (part: string): boolean => fx.recoloured(part, true);

  const height = fx.p.figureHeight * k;
  const lift = fx.p.liftHeight * k;
  const boardR = fx.p.boardRadius * k;
  const twists = fx.p.twistCount;
  const arcScale = fx.p.twistArcs * k;
  const pinchScale = fx.p.pinchScale * k;

  // Wire half-thickness scaled cleanly for art-pixel and cartoon readability.
  const baseGauge = 0.044 * fx.p.wireGauge * (pixel ? 1.12 : flat ? 1.06 : 1);
  // Per-play sculptural stance variation so repeated seeds read as distinct maquette poses.
  const lean = fx.rand.range(-0.20, 0.20);
  const pose = fx.rand.sign();
  const figScale = height * 0.64;
  // Quad padded by 1.25x to match wireArmature's internal qScale so glow/knots never touch quad edges.
  const quadHalf = figScale * 1.25;
  // Feet rest directly on the top anchor sockets of the plaster bat slab (y = 0.04).
  const restMidY = figScale * 0.78 + 0.04;
  // Lift curve: stays planted on the bench while bends tighten, then stands cleanly free as the crown loop locks.
  const liftAt = (t: number): number => {
    const u = clamp01((t - 0.72) / 0.28);
    return lift * ease.outBack(u);
  };
  const liftAtCalm = (t: number): number => {
    const u = clamp01((t - 0.70) / 0.34);
    return lift * ease.smooth(u);
  };
  const getLift = calm ? liftAtCalm : liftAt;

  // 1. Studio plaster bat slab beneath the standing armature (synchronized close with the wire figure).
  const boardDur = 1.44;
  const boardReveal = flat
    ? keys([0, 0.25], [0.1, 1], [0.82, 1], [0.91, 0.20], [0.92, 0], [1, 0])
    : keys([0, 0.18], [0.1, 1], [0.80, 1], [0.96, 0], [1, 0]);
  fx.shape(armatureBoard, {
    name: 'board',
    at: 0,
    dur: boardDur,
    pos: [0, -0.06],
    size: [boardR * 1.20, boardR * 0.54],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.55], [0.08, 1], [0.78, 1], [0.96, 0], [1, 0]),
    glow: soft ? 0.32 : 0,
    p: {
      radius: 0.74,
      reveal: boardReveal,
      lift: (u) => clamp01((u * boardDur - 0.72) / 0.24),
      ringW: 0.078,
    },
  });

  // 2. Hero braided double-wire maquette figure.
  const armDur = 1.44;
  const armGauge = (u: number): number => {
    const t = u * armDur;
    const enter = ease.outCubic(clamp01(t / 0.10));
    const exit = flat
      ? (t > 1.32 ? 0 : 1 - 0.50 * ease.in(clamp01((t - 1.18) / 0.14)))
      : 1 - ease.in(clamp01((t - 1.18) / 0.24));
    return baseGauge * enter * exit;
  };
  const armReveal = calm
    ? keys([0, 0.25], [0.42, 1], [1, 1])
    : keys([0, 0.08], [0.18, 0.40], [0.42, 0.76], [0.66, 1], [1, 1]);
  const armStiff = calm
    ? keys([0, 0.65], [0.55, 1], [1, 1])
    : keys([0, 0.02], [0.16, 0.16], [0.28, 0.44], [0.48, 0.74], [0.74, 1], [1, 1]);
  const armSheen = keys([0, 0], [0.46, 0], [0.56, 0.38], [0.74, 0.68], [0.88, 1], [1, 1]);

  fx.shape(wireArmature, {
    name: 'armature',
    at: 0.02,
    dur: armDur,
    pos: (u) => [0, restMidY + getLift(0.02 + u * armDur)],
    size: quadHalf,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: flat ? 1 : keys([0, 0.65], [0.06, 1], [0.80, 1], [0.96, 0], [1, 0]),
    glow: soft ? 0.65 : 0,
    p: {
      gauge: armGauge,
      twists,
      reveal: armReveal,
      stiff: armStiff,
      loose: calm ? 0 : 1,
      sheen: armSheen,
      lean,
      pose,
    },
  });

  // Map figure UV coordinates into world units at time t.
  const jointPos = (ux: number, uy: number, t: number): Vec2 => [
    ux * figScale,
    restMidY + uy * figScale + getLift(t),
  ];

  // 3. Bold helical twist ribbons sweeping around each bend as the pliers pull it taut.
  const arcColor: Role[] = own('twistArcs')
    ? ['primary', 'accent', 'secondary']
    : soft
      ? ['core', 'accent', 'primary']
      : ['accent', 'primary'];

  const addTwistArc = (
    ux: number,
    uy: number,
    atTime: number,
    dur: number,
    radFrac: number,
    turns: number,
    dirSign: number,
  ): void => {
    const baseRad = (0.24 + 0.14 * radFrac) * height * 0.48 * arcScale;
    const baseW = (0.068 + 0.024 * fx.p.wireGauge) * Math.min(1.5, 0.68 + 0.34 * arcScale);
    const startAng = fx.rand.angle();
    const totalTurn = (calm ? 0.65 : 1.18) * (0.65 + 0.08 * twists) * turns * TAU * dirSign;

    fx.ribbon({
      name: 'twistArcs',
      at: atTime,
      dur,
      path: (sPos, u) => {
        const t = atTime + u * dur;
        const [cx, cy] = jointPos(ux, uy, t);
        const tighten = lerp(1.24, 0.56, ease.outCubic(u));
        const r = baseRad * tighten * (0.85 + 0.25 * Math.sin(sPos * Math.PI));
        const ang = startAng + sPos * totalTurn + (calm ? 0 : u * 2.2 * dirSign);
        return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.66];
      },
      head: ramp(0.06, 1, ease.outCubic),
      tail: keys([0, 0], [0.28, 0], [0.90, 1], [1, 1]),
      width: keys([0, baseW * 0.55], [0.22, baseW], [0.66, baseW * 0.68], [0.90, 0], [1, 0]),
      color: arcColor,
      alpha: flat ? 1 : fall(0.55),
      glow: soft ? 0.85 : 0,
      segments: 20,
    });
  };

  addTwistArc(lean * 0.20, 0.02, 0.18, 0.34, 1.15, 1.0, 1);
  addTwistArc(lean * 0.44 - 0.28, 0.36, 0.38, 0.34, 0.95, 0.9, -1);
  addTwistArc(lean * 0.44 + 0.28, 0.37, 0.43, 0.34, 0.95, 0.9, 1);
  addTwistArc(lean * 0.72, 0.74, 0.64, 0.38, 1.2, 1.15, -1);

  // 4. Sequential plier-pinch clamps & lock glints at the four structural bends.
  const pinchC0: Role = own('jointGlints') ? 'primary' : 'core';
  const addPinch = (ux: number, uy: number, atTime: number, dur: number, scaleMul: number, rotBase: number): void => {
    const sz = 0.54 * Math.sqrt(height / 2) * pinchScale * scaleMul;
    fx.shape(plierPinch, {
      name: 'jointGlints',
      at: atTime,
      dur,
      pos: (u) => jointPos(ux, uy, atTime + u * dur),
      size: sz,
      rot: rotBase + fx.rand.range(-0.24, 0.24),
      color: pinchC0,
      color2: 'primary',
      color3: 'accent',
      alpha: flat ? 1 : keys([0, 0.75], [0.2, 1], [0.72, 1], [0.95, 0], [1, 0]),
      glow: soft ? 0.95 : 0,
      p: {
        close: calm ? 0.85 : ramp(0, 1, ease.outCubic),
        spark: keys([0, 0.15], [0.34, 1], [0.72, 0.75], [0.90, 0], [1, 0]),
        width: flat
          ? keys([0, 0.09], [0.22, 0.15], [0.68, 0.11], [0.88, 0.06], [0.89, 0], [1, 0])
          : keys([0, 0.09], [0.22, 0.15], [0.68, 0.11], [0.92, 0], [1, 0]),
      },
    });
  };

  addPinch(lean * 0.20, 0.02, 0.23, 0.30, 1.0, 0.18);
  addPinch(lean * 0.44 - 0.28, 0.36, 0.45, 0.30, 0.94, -0.42);
  addPinch(lean * 0.44 + 0.28, 0.37, 0.48, 0.30, 0.94, 0.42);
  addPinch(lean * 0.72, 0.86, 0.70, 0.34, 1.22, 0.0);

  // 5. Iron wire filings & sparks shaken loose by the pliers, falling cleanly under real gravity.
  const totalFilings = fx.p.filings * fx.intensity;
  if (totalFilings >= 1) {
    const filingColor: Role[] = own('filings')
      ? ['primary', 'accent', 'secondary']
      : soft
        ? ['core', 'accent', 'primary']
        : ['accent', 'primary', 'secondary'];
    const filingSizeOver = flat
      ? keys([0, 0.5], [0.16, 1], [0.70, 0.55], [0.701, 0])
      : keys([0, 0.45], [0.15, 1], [0.68, 0.75], [1, 0]);
    const filingAlphaOver = flat ? fade(0, 0) : fall(0.45);

    const emitFilings = (ux: number, uy: number, atTime: number, shareFrac: number): void => {
      const cnt = Math.max(1, Math.round(totalFilings * shareFrac));
      const [fx0, fy0] = jointPos(ux, uy, atTime);
      fx.sprites({
        name: 'filings',
        sprite: 'spark',
        at: atTime,
        emit: 0.04,
        count: cnt,
        life: [0.30, 0.52],
        from: { shape: 'disc', r: 0.09, at: [fx0, fy0] },
        dir: Math.PI * 0.5,
        spread: calm ? 1.8 : 2.9,
        speed: calm ? [0.8, 1.7] : [1.8, 3.8],
        drag: 1.8,
        gravity: 7.8,
        size: pixel ? [0.065, 0.10] : [0.065, 0.115],
        aspect: pixel ? 1 : [2.0, 3.6],
        sizeOver: filingSizeOver,
        color: filingColor,
        alphaOver: filingAlphaOver,
        glow: soft ? 0.92 : 0,
      });
    };

    emitFilings(lean * 0.20, 0.02, 0.25, 0.28);
    emitFilings(lean * 0.44 - 0.28, 0.36, 0.47, 0.22);
    emitFilings(lean * 0.44 + 0.28, 0.37, 0.50, 0.22);
    emitFilings(lean * 0.72, 0.86, 0.73, 0.28);
  }

  // 6. Gentle studio plaster dust lifted off the bench slab when the wire frame stands free.
  const dustCount = Math.max(6, Math.round((8 + 4 * (boardR / 1.25)) * fx.intensity));
  const dustSizeOver = flat
    ? keys([0, 0.48], [0.20, 1], [0.70, 0.58], [0.701, 0])
    : keys([0, 0.40], [0.22, 1], [0.70, 0.80], [1, 0]);
  fx.sprites({
    name: 'benchDust',
    sprite: 'mote',
    at: 0.72,
    emit: 0.12,
    count: dustCount,
    life: [0.36, 0.58],
    from: { shape: 'line', from: [-boardR * 0.52, 0.0], to: [boardR * 0.52, 0.0] },
    dir: Math.PI * 0.5,
    spread: 1.65,
    speed: calm ? [0.45, 0.9] : [0.75, 1.7],
    drag: 2.4,
    gravity: -1.25,
    size: pixel ? [0.07, 0.105] : [0.075, 0.135],
    sizeOver: dustSizeOver,
    color: own('benchDust') ? ['primary', 'secondary'] : ['secondary', 'primary', 'accent'],
    alphaOver: flat ? fade(0, 0) : fade(0.1, 0.42),
    glow: soft ? 0.55 : 0,
  });

  // Warm studio lamp light peaking as the crown loop locks and the frame stands free.
  fx.light({
    name: 'armature',
    at: 0.04,
    dur: 1.38,
    pos: [0, restMidY + lift * 0.5],
    color: 'primary',
    intensity: keys([0, 0.25], [s(0.26), 0.7], [s(0.50), 0.88], [s(0.76), 1.4], [s(1.14), 0.85], [1, 0]),
    radius: 3.4,
  });

  if (!calm) {
    fx.feel({ at: 0.25, shake: 0.06 });
    fx.feel({ at: 0.48, shake: 0.07 });
    fx.feel({ at: 0.73, shake: 0.14, zoom: 0.03 });
  }

  fx.sound('whoosh', { at: 0.04, pitch: 1.2, volume: 0.4 });
  fx.sound('hit', { at: 0.25, pitch: 1.45, volume: 0.55 });
  fx.sound('hit', { at: 0.48, pitch: 1.65, volume: 0.6 });
  fx.sound('coin', { at: 0.73, pitch: 1.35, volume: 0.75 });
  fx.sound('rise', { at: 0.78, pitch: 1.25, volume: 0.45 });
}

export default defineEffect({
  id: 'ambient.clay-maquette-armature',
  title: 'Clay Maquette Armature',
  category: 'ambient',
  use: 'A sculptor twists soft iron wire into a standing figure frame on a studio bench; place it where a craft, construct or statue framework assembles.',
  find: {
    en: [
      'clay maquette armature', 'wire frame', 'wire armature', 'sculptor maquette', 'iron wire twist',
      'plier bend', 'studio bench', 'wire figure', 'craft construct', 'armature stand',
    ],
    zh: ['泥塑骨架', '铁丝骨架', '雕塑支架', '扭曲铁丝', '手办骨架', '泥塑模型'],
  },
  events: ['spawn', 'ui.ready', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 2.3,
  extentMax: 3.6,
  center: [0, 1.15],
  source: 'clay-maquette-armature/maquette-wire-frame-twist',
  params: {
    wireGauge: { default: 1, min: 0.55, max: 1.7, about: 'Thickness of the soft iron armature wire: 0.55 for fine craft wire, 1.7 for heavy stock.' },
    twistCount: { default: 6, min: 2, max: 12, about: 'Number of helical wire twists braided along the torso and limbs.' },
    figureHeight: { default: 2.0, min: 1.2, max: 2.8, about: 'Height of the standing wire maquette figure, in units.' },
    liftHeight: { default: 0.46, min: 0.14, max: 0.88, about: 'How high the stiffened wire frame rises free of the bench board once locked.' },
    boardRadius: { default: 1.25, min: 0.7, max: 1.9, about: 'Radius of the studio plaster bat board beneath the armature, in units.' },
    twistArcs: { default: 1, min: 0.4, max: 1.75, about: 'Reach and boldness of the twisting arcs around each tightening bend.' },
    pinchScale: { default: 1, min: 0.45, max: 1.75, about: 'Size of the plier-pinch glints firing at each wire bend as it locks.' },
    filings: { default: 14, min: 0, max: 32, about: 'Number of iron filings shaken loose as each bend is pulled tight; 0 for none.' },
  },
  variants: {
    copperCoil: {
      about: 'Warm annealed copper wire with dense fine twists and extra glinting filings for an artisan bench.',
      colors: ['#e88b4d', '#8c3f1d', '#ffd97a', '#fff4d6'],
      params: { wireGauge: 0.8, twistCount: 11, pinchScale: 1.25, filings: 26 },
    },
    heavyIron: {
      about: 'Thick wrought-iron stock bent in broad sparse twists over a wide bat with weighty, slower stiffening.',
      colors: ['#9aa8b8', '#465466', '#ff9d42', '#e8f1ff'],
      speed: 0.78,
      shake: 1.6,
      params: { wireGauge: 1.6, twistCount: 3, figureHeight: 2.4, boardRadius: 1.65, liftHeight: 0.25 },
    },
    miniStudy: {
      about: 'A compact tabletop study maquette that twists together briskly with no loose iron filings.',
      scale: 0.72,
      speed: 1.35,
      params: { figureHeight: 1.45, wireGauge: 0.75, twistCount: 4, filings: 0 },
      parts: { filings: { off: true } },
    },
    atelierGold: {
      about: 'A luminous brass sculptor frame that rises high off a narrow base with sweeping twist ribbons.',
      colors: ['#f5c542', '#9e6b14', '#6ee7ff', '#fff9db'],
      params: { liftHeight: 0.80, twistArcs: 1.55, boardRadius: 0.85, pinchScale: 1.4 },
    },
  },
  build(fx) {
    buildArmature(fx, false);
  },
  reduced(fx) {
    buildArmature(fx, true);
  },
});
