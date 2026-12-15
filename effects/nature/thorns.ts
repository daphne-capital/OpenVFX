import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { thornCrown } from '../../shapes/thorn-crown.ts';

type Param = 'reach' | 'branches' | 'hold' | 'thickness' | 'curl' | 'thornSize' | 'leaves' | 'splinters';

// Total duration of the one-shot thorn burst: snappy 0.12 s stab-out, 0.3 s hold, wither and crumble with crisp empty exit.
const DURATION = 0.86;
const BURST = 0.12;

interface BranchSpec {
  readonly angle: number;
  readonly length: number;
  readonly bend: number;
  readonly wave: number;
  readonly delay: number;
  readonly dominant: boolean;
}

/** Evaluate a curved, whipping briar branch at parameter s in [0, 1], curling and drooping as `wither` rises 0..1. */
function branchPoint(b: BranchSpec, s: number, wither: number): Vec2 {
  const dist = b.length * s;
  const sideSign = b.bend >= 0 ? 1 : -1;
  // Pronounced organic briar hook + subtle S-whip; withering tightens the curl and droops the tips.
  const arc = (b.bend + wither * sideSign * 0.38) * s * s + b.wave * Math.sin(s * Math.PI * 1.55) * s;
  const cx = Math.cos(b.angle);
  const sy = Math.sin(b.angle);
  const px = -sy;
  const py = cx;
  const droop = -wither * 0.22 * b.length * s * s;
  const shrink = 1 - 0.18 * wither;
  return [
    (cx * dist + px * arc * b.length) * shrink,
    (sy * dist + py * arc * b.length) * shrink + droop,
  ];
}

/** Tangent angle of a curved briar branch at s in [0, 1]. */
function branchTangent(b: BranchSpec, s: number, wither: number): number {
  const s0 = Math.max(0, s - 0.025);
  const s1 = Math.min(1, s + 0.025);
  const p0 = branchPoint(b, s0, wither);
  const p1 = branchPoint(b, s1, wither);
  return Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
}

/**
 * Generate N curved thorny branches shooting out along the floor and upward around the origin.
 * Alternating dominant lances and shorter hooked under-briars create an unmistakable wild briar silhouette.
 */
function buildBranches(fx: Fx<Param>, count: number, reach: number, curl: number): readonly BranchSpec[] {
  const baseAngle = fx.rand.angle();
  const sector = TAU / count;
  const list: BranchSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = baseAngle + i * sector + fx.rand.range(-0.22, 0.22) * sector;
    const dominant = i % 2 === 0;
    const length = reach * (dominant ? fx.rand.range(0.84, 1.0) : fx.rand.range(0.56, 0.76));
    const side = (i % 2 === 0 ? 1 : -1) * (fx.rand.next() < 0.85 ? 1 : -1);
    const bend = side * curl * fx.rand.range(0.46, 0.74);
    const wave = -side * curl * fx.rand.range(0.12, 0.22);
    const delay = fx.rand.range(0, 0.015);
    list.push({ angle, length, bend, wave, delay, dominant });
  }
  return list;
}

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Param>, calm: boolean): void {
  const count = Math.round(fx.p.branches);
  const R = fx.p.reach;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const burstEnd = calm ? 0.14 : BURST;
  const witherStart = burstEnd + fx.p.hold;
  const witherDur = Math.min(0.32, Math.max(0.18, DURATION - 0.12 - witherStart));
  const witherEnd = witherStart + witherDur;

  // Soft-light themes get crisp edge glow and smooth fades; flat themes (toon, pixel) stay solid with glow 0 and
  // exit by shrinking/thinning cleanly so zero grey ghosts or checkerboards ever appear.
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const glowAmt = flat ? 0 : 0.72;
  const branches = buildBranches(fx, count, R, calm ? fx.p.curl * 0.45 : fx.p.curl);

  // ---- 1. Compact ground briar-root burst collar at the origin (space: 'ground').
  const rootDur = Math.max(0.26, witherEnd);
  const rootSize = R * 0.56 * k;
  const rootEnv = (u: number): number => {
    const t = u * rootDur;
    const enter = 0.25 + 0.75 * ease.outExpo(clamp01(t / burstEnd));
    const exit = t <= witherStart ? 1 : 1 - ease.in(clamp01((t - witherStart) / witherDur));
    return enter * exit;
  };

  fx.shape(thornCrown, {
    name: 'roots',
    space: 'ground',
    dur: rootDur,
    size: (u) => {
      const e = rootEnv(u);
      return rootSize * (flat ? 0.25 + 0.75 * e : 0.4 + 0.6 * ease.outCubic(clamp01((u * rootDur) / burstEnd)));
    },
    rot: fx.rand.angle(),
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: flat ? 1 : rootEnv,
    glow: flat ? 0 : 0.58,
    p: {
      radius: (u) => {
        const e = rootEnv(u);
        return flat ? 0.64 * e : 0.64 * (0.4 + 0.6 * ease.outCubic(clamp01((u * rootDur) / burstEnd)));
      },
      spikes: Math.max(6, Math.min(12, count)),
      inner: (u) => (flat ? 0.2 * rootEnv(u) : 0.2),
      ringW: (u) => {
        const e = rootEnv(u);
        return (pix ? 0.08 : flat ? 0.062 : 0.052) * e;
      },
      rot: calm ? 0 : (u) => u * 0.14,
      soft: soft ? 1 : 0,
    },
  });

  // ---- 2. Curved spiky briar branches: consecutive fx.ribbon layers merge into one RibbonItem!
  // Pass 0 draws the bold secondary thorny outer stalk; Pass 1 draws the bright primary/core inner ridge on top.
  const baseW = fx.p.thickness * (flat ? 1.18 : 1.08) * k;
  for (let pass = 0; pass < 2; pass += 1) {
    const isRidge = pass === 1;
    for (let i = 0; i < count; i += 1) {
      const b = branches[i]!;
      const startAt = calm ? 0 : b.delay;
      const layerDur = Math.max(0.22, witherEnd - startAt);
      const growFrac = clamp01(burstEnd / layerDur);
      const stalkW = baseW * (b.dominant ? 1.08 : 0.84) * (isRidge ? 0.46 : 1);

      const witherOf = (t: number): number =>
        t <= witherStart ? 0 : ease.in(clamp01((t - witherStart) / witherDur));

      const widthCurve = (u: number): number => {
        const t = startAt + u * layerDur;
        const w = witherOf(t);
        const exit = 1 - w;
        if (flat && exit < 0.2) return 0;
        const enter = calm ? 0.3 + 0.7 * ease.outCubic(clamp01(u / Math.max(growFrac, 1e-4))) : 1;
        return stalkW * exit * enter;
      };

      const alphaCurve = flat
        ? 1
        : (u: number): number => {
            const t = startAt + u * layerDur;
            const exit = 1 - witherOf(t);
            return clamp01((isRidge ? 0.96 : 0.92) * exit);
          };

      fx.ribbon({
        name: 'branches',
        at: startAt,
        dur: layerDur,
        segments: 8,
        path: (s, u) => {
          const t = startAt + u * layerDur;
          const w = calm ? 0 : witherOf(t);
          return branchPoint(b, s, w);
        },
        tail: 0,
        head: calm
          ? 1
          : (u) => {
              const t = startAt + u * layerDur;
              const grow = 0.22 + 0.78 * ease.outExpo(clamp01(u / Math.max(growFrac, 1e-4)));
              const retract = t <= witherStart ? 1 : 1 - 0.3 * ease.in(clamp01((t - witherStart) / witherDur));
              return grow * retract;
            },
        width: widthCurve,
        taper: (s) => Math.max(0.05, (1 - 0.9 * s) ** 0.72),
        color: isRidge ? ['primary', 'core', 'primary'] : ['secondary', 'secondary', 'primary'],
        alpha: alphaCurve,
        glow: isRidge ? glowAmt : flat ? 0 : 0.35,
      });
    }
  }

  // ---- 3. Sharp thorns jutting out from alternating sides of every curved branch (pinned via pull so elemental
  // lift never detaches them). Painted in 'accent' so every branch visibly bristles with contrast barbs!
  const chunkEase = fx.look.chunk > 1 ? fx.look.chunk ** 0.55 : 1;
  const baseThorn = (fx.p.thornSize / chunkEase) * k;

  for (let i = 0; i < count; i += 1) {
    const b = branches[i]!;
    const stations: readonly number[] = b.dominant ? [0.34, 0.58, 0.8] : [0.42, 0.72];
    const stalkAtBase = baseW * (b.dominant ? 1.08 : 0.84);
    for (let j = 0; j < stations.length; j += 1) {
      const s = stations[j]!;
      const side = (i + j) % 2 === 0 ? 1 : -1;
      const onBranch = branchPoint(b, s, 0);
      const tang = branchTangent(b, s, 0);
      const thornRot = tang + side * 0.92;
      // Weld the thorn base right into the branch edge so it grows out of the bark and never floats detached.
      const localHalfW = stalkAtBase * 0.42 * (1 - 0.85 * s);
      const offsetDist = localHalfW * 0.72 + baseThorn * (pix ? 0.14 : 0.22);
      const pt: Vec2 = [
        onBranch[0] + Math.cos(thornRot) * offsetDist,
        onBranch[1] + Math.sin(thornRot) * offsetDist,
      ];

      const appearAt = calm ? 0.01 : b.delay + burstEnd * (s * 0.58);
      // Thorns shrivel slightly ahead of the branch curl so pinned barbs never linger detached during wither.
      const thornEnd = witherStart + witherDur * 0.62;
      const thornLife = Math.max(0.16, thornEnd - appearAt);
      const sz = baseThorn * (1.12 - 0.25 * s) * (b.dominant ? 1.06 : 0.9);

      const thornSizeOver = (u: number): number => {
        const t = appearAt + u * thornLife;
        const pop = calm
          ? 0.35 + 0.65 * ease.outCubic(clamp01((t - appearAt) / 0.1))
          : 0.45 + 0.55 * ease.outBack(clamp01((t - appearAt) / 0.065));
        const exit = t <= witherStart ? 1 : 1 - ease.in(clamp01((t - witherStart) / (witherDur * 0.62)));
        if (pix && exit < 0.22) return 0;
        return Math.max(0, pop * exit);
      };

      const thornAlphaOver = flat
        ? undefined
        : (u: number): number => {
            const t = appearAt + u * thornLife;
            return t <= witherStart ? 1 : 1 - ease.in(clamp01((t - witherStart) / (witherDur * 0.62)));
          };

      fx.sprites({
        name: 'thorns',
        sprite: 'shard',
        at: appearAt,
        count: 1,
        life: thornLife,
        from: { shape: 'point', at: pt },
        speed: 0,
        pull: { to: pt, over: 1 },
        size: sz * (pix ? 0.64 : soft ? 0.82 : 0.72),
        aspect: pix ? 1.5 : 2.3,
        rot: thornRot,
        sizeOver: thornSizeOver,
        alphaOver: thornAlphaOver,
        color: j === 0 ? 'accent' : ['core', 'accent', 'accent'],
        glow: glowAmt,
      });
    }
  }

  // ---- 4. Leaves scattering on the burst and fluttering down as the branches wither (real gravity + wobble).
  const leafCount = Math.round(fx.p.leaves * n);
  if (leafCount > 0) {
    const burstLeaves = Math.max(1, Math.round(leafCount * 0.55));
    const witherLeaves = Math.max(1, leafCount - burstLeaves);
    const leafSize: readonly [number, number] = [(0.092 * k) / chunkEase, (0.148 * k) / chunkEase];

    fx.sprites({
      name: 'leaves',
      sprite: 'petal',
      at: 0.015,
      count: burstLeaves,
      emit: 0.08,
      life: [0.3, 0.5],
      from: { shape: 'ring', r: R * 0.48 },
      speed: calm ? [0.5, 1.2] : [1.3, 2.8],
      gravity: 4.5,
      drag: 3.1,
      wobble: calm ? undefined : { amp: 0.09, freq: 6.5 },
      size: leafSize,
      aspect: [1.4, 1.9],
      rot: [0, TAU],
      spin: calm ? 0 : [-4.5, 4.5],
      sizeOver: flat ? keys([0, 0.4], [0.16, 1], [0.72, 0.9], [1, 0]) : keys([0, 0.3], [0.18, 1], [0.75, 0.85], [1, 0.2]),
      alphaOver: flat ? undefined : fade(0.08, 0.35),
      color: ['primary', 'accent', 'secondary'],
      glow: flat ? 0 : 0.45,
    });

    const maxWitherLeaf = Math.max(0.18, Math.min(0.36, DURATION - 0.07 - witherStart - 0.1));
    fx.sprites({
      name: 'leaves',
      sprite: 'petal',
      at: witherStart,
      count: witherLeaves,
      emit: Math.min(0.1, Math.max(0.04, DURATION - 0.07 - witherStart - maxWitherLeaf)),
      life: [Math.max(0.14, maxWitherLeaf * 0.65), maxWitherLeaf],
      from: { shape: 'disc', r: R * 0.76 },
      dir: -Math.PI / 2,
      spread: 2.2,
      speed: calm ? [0.2, 0.55] : [0.35, 1.05],
      gravity: 5.8,
      drag: 2.2,
      wobble: calm ? undefined : { amp: 0.08, freq: 5.5 },
      size: leafSize,
      aspect: [1.3, 1.8],
      rot: [0, TAU],
      spin: calm ? 0 : [-3.5, 3.5],
      sizeOver: flat ? keys([0, 0.9], [0.65, 0.85], [1, 0]) : keys([0, 0.9], [0.7, 0.75], [1, 0.1]),
      alphaOver: flat ? undefined : fade(0.06, 0.4),
      color: ['secondary', 'primary', 'accent'],
      glow: flat ? 0 : 0.35,
    });
  }

  // ---- 5. Woody splinters bursting outward on eruption and crumbling off the withering branches (real gravity).
  const splinterCount = Math.round(fx.p.splinters * n);
  if (splinterCount > 0) {
    const burstSplinters = Math.max(1, Math.round(splinterCount * 0.55));
    const crumbleSplinters = Math.max(1, splinterCount - burstSplinters);

    fx.sprites({
      name: 'splinters',
      sprite: 'spark',
      at: 0.01,
      count: burstSplinters,
      emit: 0.07,
      life: [0.2, 0.38],
      from: { shape: 'ring', r: R * 0.32 },
      speed: calm ? [0.7, 1.6] : [1.8, 3.9],
      gravity: 10.5,
      drag: 3.4,
      size: [0.05 * k, 0.08 * k],
      aspect: [2.2, 3.6],
      sizeOver: flat ? keys([0, 0.7], [0.15, 1], [0.68, 0.8], [1, 0]) : keys([0, 0.6], [0.15, 1], [0.75, 0.6], [1, 0]),
      alphaOver: flat ? undefined : fade(0.05, 0.35),
      color: ['core', 'primary', 'secondary'],
      glow: glowAmt,
    });

    const maxCrumble = Math.max(0.16, Math.min(0.32, DURATION - 0.07 - witherStart - 0.12));
    fx.sprites({
      name: 'splinters',
      sprite: 'shard',
      at: witherStart,
      count: crumbleSplinters,
      emit: Math.min(0.12, Math.max(0.04, DURATION - 0.07 - witherStart - maxCrumble)),
      life: [Math.max(0.12, maxCrumble * 0.6), maxCrumble],
      from: { shape: 'disc', r: R * 0.76 },
      dir: -Math.PI / 2,
      spread: 2.0,
      speed: calm ? [0.25, 0.65] : [0.45, 1.25],
      gravity: 11.0,
      drag: 2.0,
      size: [(0.052 * k) / chunkEase, (0.085 * k) / chunkEase],
      aspect: [1.3, 1.9],
      rot: [0, TAU],
      spin: calm ? 0 : [-6, 6],
      sizeOver: flat ? keys([0, 0.9], [0.65, 0.8], [1, 0]) : keys([0, 0.9], [0.7, 0.65], [1, 0]),
      alphaOver: flat ? undefined : fade(0.05, 0.38),
      color: ['accent', 'secondary', 'primary'],
      glow: flat ? 0 : 0.5,
    });
  }

  // ---- 6. Light, camera punch and sharp botanical sound effects.
  fx.light({
    name: 'light',
    dur: witherEnd,
    color: 'primary',
    radius: R * 2.8,
    intensity: (u) => {
      const t = u * witherEnd;
      const flash = ease.outExpo(clamp01(t / 0.08)) * (1.2 - 0.55 * clamp01((t - 0.08) / 0.18));
      const exit = t <= witherStart ? 1 : 1 - ease.in(clamp01((t - witherStart) / witherDur));
      return Math.max(0, flash * exit);
    },
  });

  fx.feel({ at: 0.02, shake: 0.18, zoom: 0.02 });
  fx.sound('slash', { at: 0, volume: 0.65, pitch: 0.92 });
  fx.sound('hit', { at: 0.04, volume: 0.52, pitch: 1.15 });
  fx.sound('whoosh', { at: witherStart, volume: 0.34, pitch: 0.78 });
}

export default defineEffect({
  id: 'nature.thorns',
  title: 'Thorn burst',
  category: 'nature',
  use: 'Curved, spiky branches stab out in every direction from the origin, scatter leaves and splinters, hold briefly, then wither and crumble: play it at the point of a thorn spell or briar hit.',
  find: {
    en: ['thorns', 'thorn burst', 'briar', 'bramble', 'spiky vines', 'nature burst', 'rose thorns', 'thorn trap'],
    zh: ['荆棘', '荆棘爆发', '藤刺', '尖刺爆发', '蔷薇荆棘', '自然尖刺'],
  },
  events: ['spell.cast', 'hit.light'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  extentMax: 3.5,
  elemental: true,
  params: {
    reach: { default: 1.8, min: 0.95, max: 2.65, about: 'How far the thorny branches stab outward from the origin, in units.' },
    branches: { default: 10, min: 8, max: 12, about: 'Number of curved thorny branches shooting out in all directions; rounded to a whole number.' },
    hold: { default: 0.3, min: 0.12, max: 0.38, about: 'Seconds the thorny branches hold at full reach before withering and crumbling.' },
    thickness: { default: 0.16, min: 0.08, max: 0.25, about: 'Base thickness of the curved briar branches at the origin, in units.' },
    curl: { default: 0.48, min: 0.1, max: 0.85, about: 'How strongly the branches hook and curve outward; 0.1 is nearly straight spears, 0.85 deep hooks.' },
    thornSize: { default: 0.16, min: 0.08, max: 0.26, about: 'Size of the sharp thorns studding each branch, in units.' },
    leaves: { default: 16, min: 0, max: 36, about: 'Leaves scattering on eruption and fluttering down on wither; 0 for none.' },
    splinters: { default: 22, min: 0, max: 48, about: 'Woody splinters bursting outward and crumbling off the withering branches; 0 for none.' },
  },
  variants: {
    briar: {
      about: 'A lush forest briar burst: emerald branches, dark bark edges, crimson rose thorns and abundant leaves.',
      colors: ['#47d16c', '#1e5c34', '#ff5a7e'],
      params: { branches: 11, curl: 0.62, leaves: 28, thornSize: 0.18 },
    },
    bramble: {
      about: 'A heavy deadwood thicket: thick gnarly amber-brown branches, dense splinters and no leaves.',
      colors: ['#c9883e', '#5c341a', '#ffbe55'],
      params: { branches: 12, thickness: 0.22, curl: 0.72, leaves: 0, splinters: 40 },
    },
    venom: {
      about: 'Toxic nightshade barbs: long sickly lime-and-violet hooks with oversized magenta thorns and a lingering hold.',
      colors: ['#a6ff38', '#4c1e8a', '#ff47d1'],
      params: { reach: 2.1, thornSize: 0.23, hold: 0.36, leaves: 20 },
    },
    frostbite: {
      about: 'Crystalline frost-briar spears: straight razor-sharp icy lances with flying shards and no leaves.',
      colors: ['#7ce8ff', '#1c56b8', '#e8fbff'],
      params: { reach: 2.2, curl: 0.12, thickness: 0.12, thornSize: 0.19, leaves: 0, splinters: 36 },
    },
    snap: {
      about: 'A quick compact thorn lash for light hits: shorter reach, fewer branches and a snappy hold.',
      speed: 1.3,
      params: { reach: 1.15, branches: 8, hold: 0.14, leaves: 8, splinters: 12 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
