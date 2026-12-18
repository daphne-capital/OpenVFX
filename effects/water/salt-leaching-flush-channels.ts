import { clamp01, defineEffect, ease, fade, fall, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { saltCrustBed, wettingFrontFilm } from '../../shapes/water-salt-leaching-flush-channels.ts';

type Param =
  | 'wetEdgeSpeed'
  | 'crustGloss'
  | 'edgeDarkening'
  | 'fieldReach'
  | 'channelCount'
  | 'crackScale'
  | 'frontWave'
  | 'leachSpray';

const SPRAY_BANDS = 5;

function buildSaltbed(fx: Fx<Param>, calm: boolean): void {
  const { wetEdgeSpeed, crustGloss, edgeDarkening, fieldReach, crackScale, leachSpray } = fx.p;
  const channelCount = Math.max(1, Math.round(fx.p.channelCount));
  const frontWave = calm ? fx.p.frontWave * 0.3 : fx.p.frontWave;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const own = (part: string): boolean => fx.recoloured(part, true);

  // Quad half-dimensions on the ground plane (includes generous 18% quad margin so soft edges/glow never clip).
  const halfW = fieldReach;
  const halfH = fieldReach * 0.76;
  const quadW = halfW * 1.18;
  const quadH = halfH * 1.18;

  // Normalized front coordinate in quad UV (-0.86 ditch edge .. +0.88 far edge) over layer time u in 0..1.
  const BED_DUR = 1.48;
  const frontAt = (u: number): number => {
    const t = clamp01((u - 0.03) * wetEdgeSpeed * 1.44);
    return lerp(-0.86, 0.88, ease.out(t));
  };

  // Trailing drain on the saltbed patch: sweeps cleanly across plates over u = 0.62..0.95 so flat themes leave zero ghost.
  const drainAt = (u: number): number => {
    const t = clamp01((u - 0.62) / 0.33);
    return lerp(-1.18, 1.2, ease.inOut(t));
  };

  // Trailing edge of the active thin water skin: trails behind the front, then pinches shut cleanly before the end.
  const bandSpan = lerp(0.52, 0.82, clamp01(edgeDarkening * 0.65 + crustGloss * 0.25));
  const tailAt = (u: number): number => {
    const f = frontAt(u);
    const baseTail = Math.max(-0.96, f - bandSpan);
    const closeT = clamp01((u - 0.6) / 0.31);
    return lerp(baseTail, f + 0.34, ease.inOut(closeT));
  };

  // 1. Dry-to-wetting cracked salt crust patch lying on the ground.
  // Over a dark backdrop core is bright pale salt; over a light backdrop primary reads brighter than core in soft themes,
  // while keeping every colour within the game-recolourable core/primary/secondary/accent roles.
  const crustDry: Role = own('saltCrust') ? 'primary' : soft && lightBg ? 'primary' : 'core';
  const crustMid: Role = own('saltCrust') ? 'accent' : soft && lightBg ? 'core' : 'primary';
  fx.shape(saltCrustBed, {
    name: 'saltCrust',
    space: 'ground',
    at: 0,
    dur: BED_DUR,
    size: [quadW, quadH],
    color: crustDry,
    color2: crustMid,
    color3: 'secondary',
    alpha: keys([0, 0.25], [0.04, 1], [0.9, 1], [0.99, 0]),
    glow: soft && !lightBg ? 0.18 : 0,
    p: {
      front: frontAt,
      drain: drainAt,
      cracks: crackScale,
      wave: frontWave,
      channels: channelCount,
      darken: edgeDarkening,
      gloss: crustGloss,
      open: keys([0, 0.64], [0.06, 1], [1, 1]),
    },
  });

  // 2. Thin creeping skin of fresh water: glossy meniscus crest (accent), water body (primary), darkened soak band (secondary).
  const filmDur = 1.44;
  fx.shape(wettingFrontFilm, {
    name: 'wetFront',
    space: 'ground',
    at: 0.03,
    dur: filmDur,
    size: [quadW, quadH],
    color: 'primary',
    color2: 'accent',
    color3: 'secondary',
    alpha: keys([0, 0], [0.05, 1], [0.86, 1], [0.97, 0]),
    // Keep glow lower over light backdrops so the vivid accent meniscus stays saturated instead of washing out.
    glow: soft ? (lightBg ? 0.08 : clamp01(0.24 + crustGloss * 0.28)) : 0,
    p: {
      front: frontAt,
      tail: tailAt,
      wave: frontWave,
      channels: channelCount,
      darken: edgeDarkening,
      gloss: crustGloss,
      cracks: crackScale,
    },
  });

  // Subtle ground reflection light riding the glossy advancing water meniscus.
  fx.light({
    name: 'wetFront',
    space: 'ground',
    at: 0.04,
    dur: 1.32,
    color: 'accent',
    radius: halfW * 1.35,
    intensity: keys([0, 0], [0.22, (0.55 + crustGloss * 0.5) * fx.intensity], [0.72, (0.4 + crustGloss * 0.35) * fx.intensity], [1, 0]),
  });

  // 3. Meandering flush channels: water rills cutting ahead from the ditch edge into the cracked crust.
  // Built as ground ribbons so they stay strictly on their paths under any wind or lift.
  const rillDur = 1.34;
  const rillBaseW = (0.075 + 0.044 * Math.sqrt(fieldReach / 2)) * (pixel ? 1.25 : 1);
  for (let i = 0; i < channelCount; i += 1) {
    const lane = channelCount === 1 ? 0 : (i / (channelCount - 1)) * 2 - 1;
    const laneY = lane * halfH * 0.56 + fx.rand.range(-0.07, 0.07) * halfH;
    const phase = fx.rand.angle();
    const freq = fx.rand.range(2.2, 4.2);
    const amp = (0.06 + frontWave * 0.14) * halfH;
    const xStart = -halfW * 0.84;
    const xEnd = halfW * (0.72 + fx.rand.range(0, 0.18));
    const speedK = clamp01(0.75 + wetEdgeSpeed * 0.44);
    const delay = 0.04 + (i % 3) * 0.025;
    const dur = Math.max(0.85, rillDur - delay);

    fx.ribbon({
      name: 'flushChannels',
      space: 'ground',
      at: delay,
      dur,
      path: (s, u) => {
        const x = lerp(xStart, xEnd, s);
        const meander = Math.sin(s * freq * Math.PI + phase + (calm ? 0 : u * 1.5)) * amp * Math.sin(s * Math.PI);
        return [x, laneY + meander];
      },
      head: (u) => ease.outCubic(clamp01(u * speedK * 1.72)),
      tail: (u) => ease.inOut(clamp01((u - 0.48) / 0.42)),
      width: keys([0, rillBaseW * 0.7], [0.22, rillBaseW * (1 + crustGloss * 0.22)], [0.68, rillBaseW * 0.75], [0.92, 0]),
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI * 0.85 + 0.15),
      color: ['secondary', 'secondary', 'primary', 'accent', 'accent'],
      alpha: fall(0.78),
      glow: soft && !lightBg ? 0.52 : 0,
      segments: 24,
    });
  }

  // 4. Specular surface sheen glints catching light right behind the freshly wetted glossy salt rim.
  const sheenCount = Math.max(4, Math.round((6 + crustGloss * 13) * (calm ? 0.5 : 1) * fx.intensity));
  const glintScale = (0.105 + crustGloss * 0.068) * Math.sqrt(fieldReach / 2) * (soft ? 1.5 : 1.08);
  for (let b = 0; b < SPRAY_BANDS; b += 1) {
    const bandFrac = (b + 0.5) / SPRAY_BANDS;
    const bandU = clamp01(0.05 + (bandFrac * 0.55) / Math.max(0.45, wetEdgeSpeed));
    const at = 0.08 + bandU * 0.76;
    const emit = calm ? 0.16 : 0.1;
    if (at + emit < 1.06) {
      const bandX = lerp(-halfW * 0.72, halfW * 0.64, bandFrac);
      const n = Math.max(1, Math.round(sheenCount / SPRAY_BANDS));
      const maxLife = Math.min(0.36, Math.max(0.14, 1.24 - at - emit));
      fx.sprites({
        name: 'surfaceSheen',
        space: 'ground',
        sprite: 'flare',
        at,
        emit,
        count: n,
        life: [maxLife * 0.55, maxLife],
        from: { shape: 'box', w: halfW * 0.32, h: halfH * 1.08, at: [bandX, 0] },
        speed: calm ? [0.02, 0.07] : [0.06, 0.18],
        drag: 3,
        size: [glintScale * 0.75, glintScale * 1.25],
        sizeOver: keys([0, 0.2], [0.28, 1], [0.68, 0.76], [1, 0]),
        rot: [0, 6.28],
        spin: calm ? [-0.2, 0.2] : [-1.0, 1.0],
        color: own('surfaceSheen') ? ['primary', 'accent'] : ['core', 'accent', 'primary'],
        alpha: 0.96,
        alphaOver: fade(0.18, 0.44),
        glow: soft && !lightBg ? clamp01(0.55 + crustGloss * 0.35) : 0,
      });
    }
  }

  // 5. Effervescent salt-fizz droplets and fine capillary splashes kicking up along the advancing wet rim.
  // Real gravity lets Styling.gravity and Styling.floor act naturally on the droplets.
  if (leachSpray >= 1) {
    const sprayTotal = Math.max(4, Math.round(leachSpray * (calm ? 0.45 : 1) * fx.intensity));
    const dropScale = Math.sqrt(fieldReach / 2) * (pixel ? 0.068 : 0.082);
    for (let b = 0; b < SPRAY_BANDS; b += 1) {
      const bandFrac = b / Math.max(1, SPRAY_BANDS - 1);
      const bandX = lerp(-halfW * 0.76, halfW * 0.62, bandFrac);
      const arrival = clamp01(bandFrac / Math.max(0.45, wetEdgeSpeed * 1.22));
      const at = 0.06 + arrival * 0.72;
      const emit = calm ? 0.14 : 0.08;
      if (at + emit < 1.06) {
        const n = Math.max(1, Math.round(sprayTotal / SPRAY_BANDS));
        const last = Math.min(0.36, Math.max(0.15, 1.24 - at - emit));

        fx.sprites({
          name: 'leachSpray',
          space: 'view',
          sprite: 'mote',
          at,
          emit,
          count: n,
          life: [last * 0.58, last],
          from: { shape: 'line', from: [bandX, -halfH * 0.52], to: [bandX, halfH * 0.52] },
          dir: Math.PI * 0.38,
          spread: calm ? 0.45 : 0.9,
          speed: calm ? [0.5, 0.95] : [1.15, 2.35],
          gravity: calm ? 2.6 : 5.8,
          drag: 1.6,
          size: [dropScale * 0.95, dropScale * 1.55],
          sizeOver: keys([0, 0.55], [0.22, 1], [0.7, 0.72], [1, 0]),
          color: own('leachSpray') ? ['primary', 'secondary'] : ['accent', 'primary', 'secondary'],
          alpha: 0.96,
          alphaOver: fall(0.55),
          glow: soft && !lightBg ? 0.65 : 0,
        });
      }
    }
  }

  fx.sound('sweep', { at: 0.03, pitch: 0.74, volume: 0.45 });
  fx.sound('rain', { at: 0.12, pitch: 0.96, volume: 0.38 });
  fx.sound('sparkle', { at: 0.38, pitch: 1.12, volume: 0.24 });
}

export default defineEffect({
  id: 'water.salt-leaching-flush-channels',
  title: 'Saltbed wetting front',
  category: 'water',
  kind: 'creep',
  objects: ['saltCrust'],
  use: 'Fresh water creeps from a ditch edge across a dry cracked salt crust, darkening and glossing the bed as flush channels advance.',
  find: {
    en: ['saltbed', 'wetting front', 'salt leaching', 'flush channels', 'cracked crust', 'water sheet', 'irrigation flush'],
    zh: ['盐碱地湿润锋', '洗盐冲刷沟渠', '干裂盐壳润湿', '地表漫水'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 1.55,
  extent: 2.5,
  extentMax: 4.0,
  elemental: true,
  params: {
    wetEdgeSpeed: {
      default: 1.0,
      min: 0.45,
      max: 1.8,
      about: 'How fast the thin skin of fresh water advances from the ditch edge across the dry salt crust.',
    },
    crustGloss: {
      default: 0.75,
      min: 0.15,
      max: 1.4,
      about: 'How glossy and sky-reflective the freshly wetted salt crust and meniscus sheen appear.',
    },
    edgeDarkening: {
      default: 0.72,
      min: 0.1,
      max: 1.0,
      about: 'How deeply the soaked crust darkens right behind the advancing wet rim.',
    },
    fieldReach: {
      default: 2.0,
      min: 1.0,
      max: 3.2,
      about: 'Half-length of the cracked saltbed patch in effect units, scaling the crust, water sheet and channels together.',
    },
    channelCount: {
      default: 4,
      min: 1,
      max: 7,
      about: 'How many meandering flush channels cut ahead from the ditch edge into the salt crust.',
    },
    crackScale: {
      default: 4.5,
      min: 2.2,
      max: 8.5,
      about: 'How fine or coarse the polygon cracks in the dry salt crust are: low is wide slabs, high is fine tiles.',
    },
    frontWave: {
      default: 0.48,
      min: 0.08,
      max: 0.9,
      about: 'How strongly the advancing wetting rim fingers ahead in sinuous lobes along the cracks.',
    },
    leachSpray: {
      default: 16,
      min: 0,
      max: 36,
      about: 'How many fine effervescent droplets and fizz specks pop along the advancing wetting rim; 0 for none.',
    },
  },
  variants: {
    flashFlood: {
      about: 'A brisk, glossy ditch surge with many rushing channels, deep wet darkening and lively rim spray.',
      speed: 1.3,
      params: { wetEdgeSpeed: 1.65, crustGloss: 1.3, edgeDarkening: 0.95, channelCount: 7, frontWave: 0.78, leachSpray: 32 },
    },
    gentleSeep: {
      about: 'A slow, quiet capillary creep across fine cracked salt tiles with soft sheen and no spray.',
      speed: 0.72,
      params: { wetEdgeSpeed: 0.55, crustGloss: 0.35, edgeDarkening: 0.45, crackScale: 7.5, frontWave: 0.16, channelCount: 2 },
      parts: { leachSpray: { off: true } },
    },
    brineMineral: {
      about: 'A mineral-rich teal and chalk-amber flush that leaves bright crystalline reflections across a wide bed.',
      colors: ['#26d0ce', '#1b4f72', '#f7dc6f'],
      params: { crustGloss: 1.35, crackScale: 6.2, edgeDarkening: 0.85, fieldReach: 2.5 },
    },
    muddyRunoff: {
      about: 'Silty ochre and umber runoff darkening a coarse cracked salt pan with muted gloss.',
      colors: ['#c9944c', '#5c3818', '#e8d5a8'],
      params: { crustGloss: 0.22, edgeDarkening: 1.0, crackScale: 2.6, frontWave: 0.65, leachSpray: 10 },
      parts: { surfaceSheen: { opacity: 0.45 } },
    },
    waterRampSheen: {
      about: 'A band of silver glints sweeps across a water ramp on a thin turquoise film.',
      colors: ['#16b4de', '#105289', '#c3ffff'],
      speed: 0.9,
      params: {
        wetEdgeSpeed: 0.82,
        crustGloss: 1.25,
        edgeDarkening: 0.18,
        fieldReach: 2.2,
        channelCount: 1,
        frontWave: 0.1,
        leachSpray: 0,
      },
      parts: {
        saltCrust: { off: true },
        flushChannels: { off: true },
        wetFront: { stretch: [1.14, 0.7] },
        surfaceSheen: { colors: ['#f4ffff', '#88dfff', '#bafaff'], stretch: [1, 0.7] },
      },
    },
    whiteSaltRim: {
      about: 'A narrow brine channel runs between cracked rims of white salt.',
      colors: ['#536767', '#263c40', '#ffffff'],
      speed: 0.7,
      glow: 0,
      params: {
        wetEdgeSpeed: 0.5,
        crustGloss: 0.18,
        edgeDarkening: 0.1,
        crackScale: 8.5,
        frontWave: 0.12,
        channelCount: 1,
        leachSpray: 0,
      },
      parts: {
        saltCrust: { colors: ['#ffffff', '#cdc8b8', '#f7f5ed'], stretch: [1.12, 0.24] },
        wetFront: { stretch: [1.04, 0.13] },
        flushChannels: { colors: ['#234347', '#0f292d', '#305357'], stretch: [1.06, 0.21], size: 2.8 },
        surfaceSheen: { stretch: [1, 0.18], size: 0.65 },
      },
    },
    moonlitCartTrail: {
      about: 'Twin wheel ruts cutting across a pale moonlit cracked salt flat with kicked-up salt dust and faint crystal glints.',
      colors: ['#9ec0ec', '#1b2944', '#e8f2ff'],
      speed: 0.8,
      glow: 0.2,
      params: {
        wetEdgeSpeed: 0.85,
        crustGloss: 0.25,
        edgeDarkening: 0.1,
        fieldReach: 2.35,
        channelCount: 2,
        crackScale: 6.2,
        frontWave: 0.08,
        leachSpray: 22,
      },
      parts: {
        saltCrust: { colors: ['#e4f0ff', '#1b2944', '#c4daf5'] },
        wetFront: { off: true },
        flushChannels: {
          colors: ['#b8d3f6', '#4c6a99', '#ffffff'],
          stretch: [1.0, 0.44],
          size: 1.35,
          opacity: 0.95,
        },
        surfaceSheen: { colors: ['#f2f8ff', '#7ba2d6', '#ffffff'], opacity: 0.45 },
        leachSpray: { colors: ['#eef6ff', '#8aa8d4', '#ffffff'], stretch: [1.0, 0.55], opacity: 0.85 },
      },
    },
    creepingMineralCrust: {
      about: 'A pale mineral crust creeps across the ground in finely cracked chalky plates.',
      colors: ['#e5e4df', '#f8f8f6', '#ffffff'],
      speed: 0.52,
      glow: 0,
      params: {
        wetEdgeSpeed: 0.73,
        crustGloss: 0.15,
        edgeDarkening: 0.1,
        channelCount: 5,
        crackScale: 7.6,
        frontWave: 0.82,
        leachSpray: 0,
      },
      parts: {
        saltCrust: { colors: ['#393634', '#fffdf5', '#edeae1'] },
        wetFront: { off: true },
        flushChannels: { off: true },
        surfaceSheen: { size: 0.48, opacity: 0.34 },
      },
    },
    wetTileReveal: {
      about: 'A thin sheet of water darkens pale stone tiles to reveal a slate mosaic.',
      colors: ['#345769', '#102331', '#d3f6ff'],
      speed: 0.78,
      glow: 0,
      params: {
        wetEdgeSpeed: 0.88,
        crustGloss: 0.68,
        edgeDarkening: 1,
        fieldReach: 2.4,
        channelCount: 1,
        crackScale: 5.4,
        frontWave: 0.12,
        leachSpray: 0,
      },
      parts: {
        saltCrust: { colors: ['#e6ddc9', '#326280', '#6994a6'] },
        wetFront: { opacity: 0.44 },
        flushChannels: { off: true },
        surfaceSheen: { size: 0.92, opacity: 0.85 },
      },
    },
  },
  source: 'salt-leaching-flush-channels/saltbed-wetting-front',
  build(fx) {
    buildSaltbed(fx, false);
  },
  reduced(fx) {
    buildSaltbed(fx, true);
  },
});
