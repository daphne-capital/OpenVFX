import { clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { dustWaveCrest, sandFanScour } from '../../shapes/earth-sweeping-kick-dust-fan.ts';

type Param =
  | 'waveHeight'
  | 'sweepLength'
  | 'dustThickness'
  | 'fanSpread'
  | 'gritCount'
  | 'billowCount'
  | 'waveCurl'
  | 'settleTime';

// Two seconds: matches the settling wave cue and divides cleanly into whole frames in 12 fps (24) and 15 fps (30).
const DURATION = 2.0;
// Staggered segments along the sweep travel where billowing dust puffs peel off the rolling crest.
const WAVE_STEPS = 5;

/** Shared builder for full and reduced-motion (`calm`) plays. */
function buildSweepFan(fx: Fx<Param>, calm: boolean): void {
  const H = fx.p.waveHeight;
  const L = fx.p.sweepLength;
  const thick = fx.p.dustThickness;
  const spread = fx.p.fanSpread;
  const curl = fx.p.waveCurl;
  const settle = fx.p.settleTime;
  const n = fx.intensity;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  // Flat themes enlarge marks via chunk, so scale puff sizes back slightly to keep proportions matched across themes.
  const puffChunk = 1 / Math.sqrt(fx.look.chunk);

  // When a game recolours a single part with one colour, `core` turns nearly white, so swap `core` to `primary` there.
  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // Settling windows finish cleanly before DURATION so nothing lingers or pops at the final frame.
  const waveDur = DURATION * (0.42 + 0.46 * settle);
  const scourDur = DURATION * (0.38 + 0.44 * settle);
  const sweepDur = calm ? 0.44 : 0.34;

  // ---- 1. Ground scour fan wake: lies flat along the sand yard floor directly beneath the sweep and rolling wave.
  const scourHalfX = Math.min(L * 0.56, 2.55);
  const scourHalfY = scourHalfX * (0.16 + 0.08 * spread);
  const scourWidth = 0.16 * (0.65 + 0.35 * thick);
  fx.shape(sandFanScour, {
    name: 'scourTrack',
    space: 'ground',
    at: 0,
    dur: scourDur,
    pos: [scourHalfX * 0.84, -0.1],
    size: [scourHalfX, scourHalfY],
    color: 'secondary',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 0.24 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.06, 0.92], [0.58, 0.72], [1, 0]),
    p: {
      reach: ramp(0.4, 1.32, ease.outCubic),
      inner: 0.12,
      spread: spread * 0.46,
      width: keys([0, scourWidth * 0.7], [0.1, scourWidth], [0.52, scourWidth * 0.76], [0.95, 0]),
      streaks: 4 + Math.round(spread * 2),
      fill: flat ? 0 : 0.3,
    },
  });

  // ---- 2. Low shin sweep ribbon: slices cleanly across the packed sand right from frame 1 to shear the wave loose.
  const arcReach = L * 0.56;
  const arcA0 = spread * 0.56;
  const arcA1 = -spread * 0.42;
  const sweepPath = (liftY: number) => (s: number, u: number): [number, number] => {
    const a = lerp(arcA0, arcA1, s);
    const out = arcReach * (0.64 + 0.36 * ease.outCubic(u));
    return [Math.cos(a) * out * 1.1 - 0.1, Math.sin(a) * out * 0.26 + liftY];
  };
  const ribbonW = (0.22 + 0.16 * thick) * Math.sqrt(L / 3.2);
  // Start head well into the swing so even t = 0.01s shows a bold low shin slice skimming across the sand.
  const head = ramp(0.42, 1, calm ? ease.outCubic : ease.outQuint);
  const tail = keys([0, 0], [0.24, 0], [1, 1]);

  fx.ribbon({
    name: 'sweepArc',
    at: 0,
    dur: sweepDur,
    path: sweepPath(0.06),
    head,
    tail,
    width: keys([0, ribbonW * 0.92], [0.45, ribbonW], [0.9, 0]),
    color: soft ? ['secondary', 'primary', hot('sweepArc')] : ['secondary', 'primary'],
    alpha: fall(0.75),
    glow: soft ? 0.55 : 0.1,
    segments: 26,
  });
  fx.ribbon({
    name: 'sweepArc',
    at: 0,
    dur: sweepDur * 0.88,
    path: sweepPath(0.13 + 0.05 * H),
    head,
    tail: keys([0, 0], [0.34, 0], [1, 1]),
    width: keys([0, ribbonW * 0.38], [0.45, ribbonW * 0.34], [0.88, 0]),
    color: own('sweepArc') ? ['primary', 'accent'] : ['accent', 'core'],
    alpha: fall(0.7),
    glow: soft ? 0.88 : 0.2,
    segments: 26,
  });

  // ---- 3. Rolling pale dust wave: swells taller as it travels outward along the sand, curls forward, then flattens.
  const waveStart = 0.02;
  const waveBaseW = (1.05 + 0.24 * L) * (0.76 + 0.24 * thick);
  const waveBaseH = H * (0.95 + 0.22 * thick);
  const startX = L * 0.22;
  const endX = L * (calm ? 0.64 : 0.8);

  // Height grows sharply while travelling (peaking around u = 0.36), then flattens steadily into the sand yard.
  const crestProfile = keys([0, 0.22], [0.16, 0.74], [0.36, 0.98], [0.58, 0.78], [0.8, 0.34], [0.94, 0.06], [1, 0]);
  const waveWidthOver = (u: number): number => waveBaseW * lerp(0.74, 1.12, ease.outCubic(u));
  const waveTravel = (u: number): [number, number] => {
    const x = lerp(startX, endX, ease.outCubic(u));
    // Anchor quad ground line (uv.y = -0.68) cleanly onto the sand floor at y = -0.06.
    const y = waveBaseH * 0.68 - 0.06;
    return [x, y];
  };

  fx.shape(dustWaveCrest, {
    name: 'dustWave',
    at: waveStart,
    dur: waveDur,
    pos: waveTravel,
    size: [waveWidthOver, waveBaseH],
    color: 'primary',
    color2: 'secondary',
    color3: own('dustWave') ? 'primary' : 'accent',
    glow: soft ? 0.22 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.08, 0.96], [0.7, 0.86], [1, 0]),
    p: {
      height: crestProfile,
      curl: calm ? curl * 0.45 : keys([0, curl * 0.45], [0.38, curl], [0.78, curl * 0.5], [1, 0.12]),
      thick: 0.45 + 0.5 * thick,
      roll: calm ? ramp(0, 0.7) : ramp(0, 2.5 + 0.9 * curl, ease.out),
      billow: 0.22 + 0.16 * curl,
      bloom: soft ? 0.62 : 0,
    },
  });

  // ---- 4. Rolling dust plumes: staged along the travelling wave so puffs swell with the crest and settle together.
  const totalBillows = Math.max(5, Math.round(fx.p.billowCount * n * (calm ? 0.6 : 1)));
  const puffSizeBase = (0.2 + 0.15 * thick) * Math.sqrt(H / 1.2) * puffChunk;
  const puffSizeOver = pix
    ? keys([0, 0.42], [0.24, 1.18], [0.72, 0.88], [1, 0])
    : keys([0, 0.4], [0.28, 1.22], [0.76, 0.92], [1, 0.18]);
  const puffAlphaOver = pix ? undefined : fade(0.12, 0.44);
  const share = (total: number, i: number): number =>
    Math.round((total * (i + 1)) / WAVE_STEPS) - Math.round((total * i) / WAVE_STEPS);

  for (let i = 0; i < WAVE_STEPS; i += 1) {
    const count = share(totalBillows, i);
    if (count > 0) {
      const f0 = i / WAVE_STEPS;
      const f1 = (i + 1) / WAVE_STEPS;
      const fMid = (f0 + f1) * 0.5;
      const at = waveStart + f0 * 0.72 * settle;
      const maxLife = Math.max(0.28, DURATION - 0.12 - at - 0.12);
      const lifeHi = Math.min(maxLife, (0.58 + 0.58 * settle) * (1.06 - 0.18 * fMid));
      const lifeLo = Math.min(lifeHi * 0.72, Math.max(0.22, lifeHi - 0.26));
      const xFrom = lerp(startX * 0.55, endX * 1.0, f0);
      const xTo = lerp(startX * 0.55, endX * 1.0, f1);
      const stageH = H * (0.48 + 0.52 * Math.sin(clamp01(fMid * 1.15) * Math.PI * 0.85));

      fx.sprites({
        name: 'dustPlumes',
        sprite: 'puff',
        at,
        emit: 0.12,
        count,
        life: [lifeLo, lifeHi],
        from: { shape: 'line', from: [xFrom, 0.08], to: [xTo, 0.14 + 0.18 * stageH] },
        dir: calm ? 0.58 : 0.36 + 0.18 * curl,
        spread: 0.4 + 0.3 * spread,
        speed: calm ? [0.45 + 0.12 * L, 0.85 + 0.22 * L] : [0.85 + 0.32 * L, 1.5 + 0.44 * L],
        drag: calm ? 2.4 : 2.1,
        gravity: 1.7 + 0.75 * H,
        size: [puffSizeBase * 0.78, puffSizeBase * 1.28],
        sizeOver: puffSizeOver,
        rot: [0, 6.28],
        spin: calm ? [-0.35, 0.35] : [-1.8 * curl, -0.4 * curl],
        wobble: { amp: 0.05, freq: 1.3 },
        color: [hot('dustPlumes'), 'primary', 'secondary', 'secondary'],
        alpha: flat ? 1 : 0.84,
        alphaOver: puffAlphaOver,
        glow: soft ? 0.18 : 0,
      });
    }
  }

  // ---- 5. Kicked sand grit spray: crisp shards flung low and forward ahead of the crest, arcing down under gravity.
  const gritTotal = Math.round(fx.p.gritCount * n * (calm ? 0.5 : 1));
  if (gritTotal >= 1) {
    const gritSpeed = (2.1 + 0.9 * L) * (calm ? 0.5 : 1);
    fx.sprites({
      name: 'gritSpray',
      sprite: 'shard',
      at: 0.01,
      emit: calm ? 0.18 : 0.14,
      count: gritTotal,
      life: [0.34, Math.min(0.92, 0.42 + 0.48 * settle)],
      from: { shape: 'line', from: [0.1, 0.06], to: [L * 0.55, 0.16] },
      dir: calm ? 0.46 : 0.32,
      spread: 0.26 + 0.32 * spread,
      speed: [gritSpeed * 0.55, gritSpeed],
      drag: 1.55,
      gravity: calm ? 2.8 + 0.8 * H : 4.8 + 1.4 * H,
      size: pix ? [0.058, 0.095] : [0.065, 0.11],
      aspect: pix ? [1, 1.2] : [1.3, 2.2],
      sizeOver: pix ? keys([0, 0.7], [0.2, 1], [0.8, 0.7], [1, 0]) : fall(0.55),
      alphaOver: pix ? undefined : fade(0.05, 0.35),
      rot: 'velocity',
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.45 : 0,
    });
  }

  // ---- 6. Sunlit settling sand glints: fine motes lifted behind the crest that catch light and sink gently.
  const glintCount = Math.max(4, Math.round((8 + fx.p.billowCount * 0.48) * n * (calm ? 0.55 : 1)));
  fx.sprites({
    name: 'sandGlints',
    sprite: 'mote',
    at: 0.12,
    emit: 0.42 * settle,
    count: glintCount,
    life: [0.46, Math.min(1.26, 0.52 + 0.74 * settle)],
    from: { shape: 'box', w: L * 0.85, h: Math.max(0.24, H * 0.62), at: [L * 0.52, 0.24 + H * 0.34] },
    dir: 0.28,
    spread: 0.66 + 0.32 * spread,
    speed: calm ? [0.25, 0.6] : [0.48, 1.18],
    drag: 1.85,
    gravity: 0.95 + 0.35 * H,
    size: [0.054, 0.092],
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.75, 0.7], [1, 0]) : keys([0, 0.2], [0.2, 1], [0.75, 0.8], [1, 0]),
    alphaOver: pix ? undefined : fade(0.14, 0.42),
    wobble: { amp: 0.07, freq: 1.5 },
    color: [hot('sandGlints'), 'accent', 'primary'],
    glow: soft ? 0.75 : 0.1,
  });

  // ---- 7. Subtle warm sunlit ground scatter light, tactile camera feel, and two timed sounds.
  fx.light({
    name: 'light',
    at: 0.02,
    dur: 0.58,
    pos: [L * 0.38, 0.38 * H],
    color: 'primary',
    intensity: calm ? keys([0, 0], [0.25, 0.55], [1, 0]) : keys([0, 0], [0.14, 0.92], [1, 0]),
    radius: L * 1.15 + 1.2,
  });

  if (!calm) {
    fx.feel({ at: 0.02, shake: 0.22, zoom: 0.025, hitstop: 24 });
  }
  fx.sound('sweep', { at: 0, volume: 0.9, pitch: 0.92 });
  fx.sound('whoosh', { at: 0.14, volume: 0.62, pitch: 0.8 });
}

export default defineEffect({
  id: 'earth.sweeping-kick-dust-fan',
  title: 'Sweep-Kick Sand Yard Dust Fans',
  category: 'earth',
  kind: 'vapour',
  objects: [],
  use: 'A low shin sweep slices across a packed sand yard, lifting a rolling pale wave of dust and kicked grit that swells outward and settles back into the ground.',
  find: {
    en: ['sweep kick', 'dust wave', 'sand fan', 'low kick dust', 'sand yard', 'grit spray', 'ground wave', 'martial arts dust'],
    zh: ['扫腿扬尘', '沙浪', '沙场尘扇', '扫踢尘浪', '扬沙', '地面尘波'],
  },
  events: ['attack.melee', 'attack.slash', 'dash', 'land'],
  timing: 'once',
  duration: DURATION,
  extent: 2.45,
  center: [1.75, 0.52],
  extentMax: 4.8,
  elemental: true,
  source: 'sweeping-kick-dust-fan/shin-sweep-sandyard-wave',
  params: {
    waveHeight: {
      default: 1.2,
      min: 0.5,
      max: 2.0,
      about: 'Peak height of the rolling dust wave as it swells above the packed sand, in units.',
    },
    sweepLength: {
      default: 3.2,
      min: 1.6,
      max: 5.0,
      about: 'Distance along the yard floor that the sweep and rolling dust wave travel outward, in units.',
    },
    dustThickness: {
      default: 1.0,
      min: 0.45,
      max: 1.8,
      about: 'Thickness and fullness of the dust wall, ribbons and billowing plumes: 0.45 a thin skim, 1.8 a dense curtain.',
    },
    fanSpread: {
      default: 1.05,
      min: 0.45,
      max: 1.85,
      about: 'Angular opening of the swept sand fan and grit spray cone, in radians.',
    },
    gritCount: {
      default: 26,
      min: 0,
      max: 60,
      about: 'Number of sand grains and grit shards kicked forward off the shin sweep; 0 for none.',
    },
    billowCount: {
      default: 24,
      min: 6,
      max: 48,
      about: 'Number of rolling dust puffs and suspended sand glints lifted along the travelling wave.',
    },
    waveCurl: {
      default: 0.72,
      min: 0.15,
      max: 1.25,
      about: 'How far the leading crest curls forward and billows over itself as it rolls across the sand.',
    },
    settleTime: {
      default: 0.85,
      min: 0.55,
      max: 1.0,
      about: 'Share of the two-second span the dust wave takes to flatten and settle back into the sand.',
    },
  },
  variants: {
    courtyardClay: {
      about: 'A terracotta clay training yard: warm ochre-red dust with a thicker wave and heavy kicked grit.',
      colors: ['#e07a3f', '#8c3718', '#ffd08a'],
      params: { dustThickness: 1.45, waveHeight: 1.45, gritCount: 44 },
    },
    chalkRing: {
      about: 'A chalk-marked practice ring: a brisk, low pale-white skim with light dust and almost no heavy grit.',
      colors: ['#e6eef8', '#7d93b0', '#ffffff'],
      speed: 1.3,
      params: { waveHeight: 0.68, dustThickness: 0.72, gritCount: 8, settleTime: 0.65 },
    },
    stormWall: {
      about: 'A towering gale-driven sand wall: a far-reaching golden wave with a deep curl and thick rolling billows.',
      colors: ['#e8b65a', '#965c1e', '#fff0b3'],
      shake: 1.5,
      params: { waveHeight: 1.85, sweepLength: 4.6, dustThickness: 1.55, waveCurl: 1.15, billowCount: 42 },
    },
    ashYard: {
      about: 'A volcanic ash pit sweep: dark charcoal dust lit by bright ember grit and no floor scour track.',
      colors: ['#7a7882', '#34323b', '#ff6e2b'],
      params: { waveCurl: 0.92, gritCount: 38, settleTime: 0.95 },
      parts: { scourTrack: { off: true } },
    },
    snapFlick: {
      about: 'A quick ankle-flick drill: a compact, narrow sand skim that pops up and settles briskly.',
      speed: 1.45,
      params: { sweepLength: 1.9, waveHeight: 0.62, fanSpread: 0.65, billowCount: 10, gritCount: 14, settleTime: 0.58 },
    },
    goldenGlitterWave: {
      about: 'A luminous golden sand glitter wave with a sleek curling crest, sparkling grain spray and lingering sunlit motes.',
      colors: ['#ffd700', '#c47f14', '#fff9c4'],
      glow: 1.6,
      shake: 0.25,
      params: {
        waveHeight: 1.22,
        sweepLength: 3.9,
        dustThickness: 0.62,
        fanSpread: 1.35,
        gritCount: 58,
        billowCount: 46,
        waveCurl: 0.85,
        settleTime: 0.92,
      },
      parts: {
        scourTrack: { off: true },
        dustPlumes: { size: 0.62 },
        gritSpray: { colors: ['#fff7b0', '#ffd700', '#e09510'], size: 1.25 },
        sandGlints: { colors: ['#fffce0', '#ffd700', '#ffb300'], size: 1.45 },
      },
    },
  },
  build(fx) {
    buildSweepFan(fx, false);
  },
  reduced(fx) {
    buildSweepFan(fx, true);
  },
});
