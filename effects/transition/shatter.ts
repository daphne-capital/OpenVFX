import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { shatterCracks, shatterEdges, shatterGlint, shatterPanes, shatterWarp } from '../../shapes/transition-shatter.ts';

type Param = 'shards' | 'originX' | 'originY' | 'crackTime' | 'blast' | 'gravity' | 'spin' | 'bevel' | 'glint';

const DURATION = 1.05;

/**
 * Shared builder for both normal and reduced-motion plays.
 *
 * Phase 1 (0 .. crackTime): jagged spiderweb cracks race across the screen from (originX, originY) while the glass
 * sheet locks into cover. At `crackTime`, 'covered' fires so the game swaps scenes underneath.
 * Phase 2 (crackTime .. 1): the screen splits along the crack seams into irregular triangular glass shards that
 * burst outward, spin, tilt in 3D foreshortening, and fall away under gravity and wind (carrying pieces of the old
 * picture when the host hands over a scene image, or dark faceted glass panes otherwise).
 * In reduced motion (`calm`), the warp, shake and tumbling drop out: the fracture web traces gently and the faceted
 * panes dissolve smoothly in place while keeping the same 'covered' cue and sounds.
 */
function shatter(fx: Fx<Param>, calm: boolean): void {
  const { shards, originX, originY, crackTime, blast, gravity, spin, bevel, glint } = fx.p;
  const px = fx.look.theme.pixel;
  const calmFlag = calm ? 1 : 0;
  // Let the game's global gravity and wind options reach the falling shards.
  const grav = gravity * fx.look.gravity;
  const wind = fx.look.wind * 0.045;
  const fallDur = Math.max(0.15, 1 - crackTime);
  const breakAt = fx.duration * crackTime;

  /** Overall crack-front reach 0..1 during the fracture phase, then held at 1. */
  const coverWave = (u: number): number => (u <= 0 ? 0 : u < crackTime ? ease.outCubic(u / crackTime) : 1);
  /** Shatter-phase progress 0..1 after the break moment. */
  const fallProg = (u: number): number => (u <= crackTime ? 0 : Math.min(1, (u - crackTime) / fallDur));

  // 1. Scene-image warp: carries pieces of the old picture away on the tilting, spinning triangular shards.
  // Dropped automatically in reduced motion; in hosts without a scene image, `shatterPanes` carries the transition.
  if (!calm) {
    fx.post(shatterWarp, {
      name: 'shards',
      at: breakAt,
      dur: fx.duration * fallDur,
      alpha: keys([0, 0], [0.025, 1], [0.84, 1], [0.90, 0]),
      fallback: 'none',
      p: {
        prog: (u) => u,
        shards,
        ox: originX,
        oy: originY,
        blast,
        grav,
        wind,
        spin,
      },
    });
  }

  // 2. Multifaceted triangular glass shards covering the screen at break and tumbling away outward.
  // Exact 0 alpha at u = 0 and u >= 0.91 keeps the screen spotless before and after, even in stepped 12 fps themes.
  fx.post(shatterPanes, {
    name: 'shards',
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: keys([0, 0], [0.008, 1], [0.88, 1], [0.91, 0]),
    p: {
      prog: fallProg,
      cover: coverWave,
      shards,
      ox: originX,
      oy: originY,
      blast,
      grav,
      wind,
      spin,
      bevel,
      px,
      whole: fx.recoloured('shards') ? 1 : 0,
      calm: calmFlag,
    },
  });

  // 3. Directional crystalline bevel edges framing each breaking triangular shard after the break.
  const edgePeak = calm ? 0.36 : 0.88;
  fx.post(shatterEdges, {
    name: 'edges',
    at: breakAt,
    dur: fx.duration * fallDur,
    color: 'primary',
    color2: 'accent',
    color3: 'core',
    alpha: keys([0, 0], [0.025, edgePeak], [0.84, edgePeak], [0.89, 0]),
    p: {
      prog: (u) => u,
      shards,
      ox: originX,
      oy: originY,
      blast,
      grav,
      wind,
      spin,
      bevel: bevel * Math.sqrt(fx.look.chunk),
      px,
      calm: calmFlag,
    },
  });

  // 4. Racing jagged crack lines from the impact origin, handing off quickly to moving shard edges right after break.
  const crackSpan = Math.min(0.65, crackTime + (calm ? 0.24 : 0.08));
  const splitShare = crackTime / crackSpan;
  const crackPeak = calm ? 0.42 : 0.85;
  fx.post(shatterCracks, {
    name: 'cracks',
    dur: fx.duration * crackSpan,
    color: 'core',
    color2: 'primary',
    color3: 'accent',
    alpha: keys([0, 0], [0.015, crackPeak], [splitShare, crackPeak], [1, 0]),
    p: {
      reach: (u) => (u < splitShare ? ease.outCubic(u / splitShare) : 1),
      shards,
      ox: originX,
      oy: originY,
      bevel: bevel * Math.sqrt(fx.look.chunk) * Math.sqrt(fx.intensity),
      px,
      whole: fx.recoloured('cracks') ? 1 : 0,
      fade: (u) => (u < splitShare ? 1 : 1 - ease.in((u - splitShare) / Math.max(0.05, 1 - splitShare))),
    },
  });

  // 5. Specular mirror glints on tilting shards and a brief impact starburst right at the break point.
  if (glint > 0.001) {
    const starEnd = Math.min(0.85, crackTime + 0.14);
    const glintPeak = calm ? 0.30 : 0.80;
    fx.post(shatterGlint, {
      name: 'glint',
      color: 'accent',
      color2: 'core',
      color3: 'primary',
      alpha: keys([0, 0], [0.015, glintPeak], [0.86, glintPeak], [0.90, 0]),
      p: {
        prog: fallProg,
        impact: (u) => {
          if (calm || u <= 0.002 || u >= starEnd) return 0;
          if (u < crackTime) return ease.in(u / crackTime);
          return 1 - ease.out((u - crackTime) / Math.max(0.04, starEnd - crackTime));
        },
        shards,
        ox: originX,
        oy: originY,
        blast,
        grav,
        wind,
        spin,
        strength: glint * Math.sqrt(fx.intensity),
        px,
        calm: calmFlag,
      },
    });
  }

  // Signal the game to swap scenes right as the cracks lock across the screen and shatter begins.
  fx.signal('covered', breakAt);

  // Impact feel at the moment of shatter (core removes shake/zoom in reduced motion).
  fx.feel({ at: breakAt, shake: 0.42, hitstop: 35, zoom: 0.035 });

  // Sound choreography: initial crack strike, shattering break burst, crystalline tinkle, and outward rush.
  fx.sound('hit', { at: 0, pitch: 1.65, volume: 0.65 });
  fx.sound('heavy', { at: breakAt, pitch: 1.35, volume: 0.85 });
  fx.sound('sparkle', { at: breakAt + 0.03, pitch: 1.45, volume: 0.65 });
  fx.sound('whoosh', { at: breakAt + 0.08, pitch: 0.85, volume: 0.55 });
}

export default defineEffect({
  id: 'transition.shatter',
  title: 'Screen shatter',
  category: 'transition',
  use: 'Change scenes or mark a dramatic defeat: cracks race across the screen from the impact point, firing "covered" as the glass breaks into spinning triangular shards that fall away to reveal the new scene.',
  find: {
    en: ['screen shatter', 'glass transition', 'shatter wipe', 'mirror burst', 'cracked screen', 'scene break', 'game over transition'],
    zh: ['碎屏转场', '玻璃破碎', '碎裂过渡', '镜面破碎', '场景切换', '游戏结束转场'],
  },
  events: ['scene.change', 'game.over'],
  timing: 'transition',
  duration: DURATION,
  extent: 4,
  needs: ['scene-image'],
  params: {
    shards: {
      default: 5,
      min: 2.5,
      max: 9,
      about: 'Density of triangular glass shards across the screen height: low makes huge mirror slabs, high shatters into fine splinters.',
    },
    originX: {
      default: 0,
      min: -0.8,
      max: 0.8,
      about: 'Horizontal impact point where the cracks start and shards blast outward: -0.8 left, 0 centre, 0.8 right.',
    },
    originY: {
      default: 0.05,
      min: -0.8,
      max: 0.8,
      about: 'Vertical impact point where the cracks start and shards blast outward: -0.8 bottom, 0 centre, 0.8 top.',
    },
    crackTime: {
      default: 0.16,
      min: 0.08,
      max: 0.35,
      about: 'Share of the transition spent racing crack lines across the screen before it shatters and fires "covered".',
    },
    blast: {
      default: 0.92,
      min: 0.1,
      max: 1.45,
      about: 'Outward burst speed of the shards away from the impact point: low drops them near where they broke, high blows them wide apart.',
    },
    gravity: {
      default: 1.45,
      min: 0,
      max: 4.0,
      about: 'Downward pull on the falling glass shards: 0 drifts them outward in zero gravity, high drops them heavily.',
    },
    spin: {
      default: 1.2,
      min: 0,
      max: 2.8,
      about: 'How fast each triangular shard spins and tilts edge-on as it tumbles: 0 slides shards flat, high tumbles them rapidly.',
    },
    bevel: {
      default: 1,
      min: 0.35,
      max: 2.2,
      about: 'Width of the fracture crack lines and luminous crystalline bevel rims framing each breaking shard.',
    },
    glint: {
      default: 1,
      min: 0,
      max: 2,
      about: 'Brightness of the specular mirror glints on tilting shards and the impact starburst; 0 for none.',
    },
  },
  variants: {
    mirror: {
      about: 'A bright silver-ice mirror burst: large reflective slabs spinning fast with dazzling crystalline glints.',
      colors: ['#4cc9f0', '#1d3557', '#e0f7ff'],
      params: { shards: 3.4, spin: 2.1, glint: 1.9, crackTime: 0.12 },
    },
    crimson: {
      about: 'A heavy game-over shatter: deep crimson and obsidian shards with slow, tense cracks and a weighted drop.',
      colors: ['#c1121f', '#3d0814', '#ff7b00'],
      speed: 0.82,
      params: { crackTime: 0.28, gravity: 3.1, blast: 0.45 },
    },
    crystal: {
      about: 'A fine amethyst prism explosion: dozens of small violet-teal splinters bursting outward in near-zero gravity.',
      colors: ['#9b5de5', '#2b124c', '#00f5d4'],
      params: { shards: 7.5, blast: 1.2, gravity: 0.15, bevel: 1.7 },
    },
    corner: {
      about: 'An off-centre impact from the upper-right corner, sending a brisk diagonal wave of shards across the screen.',
      speed: 1.25,
      params: { originX: 0.65, originY: 0.55, shards: 4.4, bevel: 1.5 },
    },
    frost: {
      about: 'A frozen windowpane collapse: matte blue-slate slabs crumbling straight down with thick icy seams and no bright glints.',
      colors: ['#2563eb', '#0f172a', '#38bdf8'],
      params: { blast: 0.22, gravity: 2.9, spin: 0.35, bevel: 1.85 },
      parts: { glint: { off: true } },
    },
  },
  source: 'transitions/mirror-burst',
  build(fx) {
    shatter(fx, false);
  },
  reduced(fx) {
    shatter(fx, true);
  },
});
