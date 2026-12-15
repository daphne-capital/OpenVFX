import { defineEffect, ease, fall, keys, lerp } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { marketTower, shadowWedge } from '../../shapes/ambient-market-tower.ts';

// One day: long enough to read as morning, noon and evening, a whole number of thirds of a second so the stepped
// themes never stutter.
const PERIOD = 6;
const RELEASE = 1.2;
// How far the shadow's angle swings from its noon angle as the morning sun climbs, in radians. Modest, because the
// swing only shows while the shadow is still short (early in its growth): a wider swing would mostly go unseen.
const SWING = 0.14;
// The shadow's quad is drawn a little larger than the wedge inside it (shapes/ambient-market-tower.ts matches this
// margin), so the wedge's soft edge never meets the quad's own border.
const PAD = 1.2;
// The day's beats, as a share of the period: the shadow grows through the morning, is longest at noon, then
// recedes as the lamps take over for the evening. Both curves are 0 at u 0 and at u 1, so the loop wraps clean.
const reachOf = keys([0, 0], [0.45, 1], [0.52, 1], [0.62, 0], [1, 0]);
const lampsOf = keys([0, 0], [0.5, 0], [0.66, 1], [0.92, 1], [1, 0]);

export default defineEffect({
  id: 'ambient.afrofuturism',
  title: 'Market clock tower',
  category: 'ambient',
  use: 'A clock tower over a market square: play it once at the tower\'s base and let it loop for as long as the scene is in view.',
  find: {
    en: ['clock tower', 'market', 'bazaar', 'town square', 'day night cycle', 'sundial', 'market lamps', 'village'],
    zh: ['钟楼', '市场', '集市', '广场', '昼夜循环', '日晷'],
  },
  events: [],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 4.1,
  // At shadowReach 6 the shadow can fall this far from the origin in any direction the sun angle allows.
  extentMax: 6.4,
  params: {
    sunAngle: { default: 0.25, min: -0.7, max: 0.7, about: 'Direction the shadow and the lamps it leaves behind fall, in radians from the ground ahead of the tower.' },
    bellCount: { default: 3, min: 0, max: 6, about: 'Bells that chime when the hand reaches noon; 0 for none.' },
    crowdDensity: { default: 1, min: 0, max: 3, about: 'How busy the market is: the drifting motes of its crowd and stalls; 0 for none.' },
    towerHeight: { default: 2.2, min: 1.2, max: 3.2, about: 'Height of the clock tower, in units.' },
    shadowReach: { default: 4, min: 2, max: 6, about: 'How far the shadow stretches at noon, in units.' },
    lampCount: { default: 5, min: 2, max: 8, about: 'How many lamps light up along the shadow\'s reach for the evening trade.' },
    lampGlow: { default: 1, min: 0.4, max: 2, about: 'Brightness of the lamps once they are lit.' },
  },
  variants: {
    dawn: {
      about: 'A quick, pale dawn: a short day with a faint, early light in the lamps.',
      colors: ['#ffb37a', '#ff7a4d', '#ffe9b0'], params: { shadowReach: 2.6, lampGlow: 0.6 },
    },
    festival: {
      about: 'A festival night: many bright lamps and a full peal of bells.',
      params: { lampCount: 8, lampGlow: 1.8, bellCount: 6, crowdDensity: 2.4 },
    },
    quiet: {
      about: 'A quiet back street: a short tower, few lamps, no bells and a thin crowd.',
      params: { towerHeight: 1.9, lampCount: 3, lampGlow: 1.6, bellCount: 0, crowdDensity: 0.3, shadowReach: 3 },
    },
    neonMarket: {
      about: 'A neon-lit night market: electric blue lamps and a dense, glittering crowd.',
      colors: ['#3cf0ff', '#7a5bff', '#ffffff'], params: { crowdDensity: 2.5, lampGlow: 1.6 },
    },
  },
  build(fx) {
    const height = fx.p.towerHeight;
    const reach = fx.p.shadowReach;
    const lampN = Math.round(fx.p.lampCount);
    const bellN = Math.round(fx.p.bellCount);

    // The tower: a fixed landmark the whole scene turns around.
    fx.shape(marketTower, {
      name: 'tower', pos: [0, height / 2], size: [height * 0.27, height / 2], color: 'primary', color2: 'accent',
      close: { size: fall(0.35) },
    });

    // The shadow: a wedge fixed from the tower's base out to its longest reach, rotating as the sun climbs toward
    // `sunAngle` through the morning, and grown or shrunk by its own `reach` (0 to 1) rather than by fading, so it
    // never leaves a ghost in the flat themes. It grows through the morning, is longest at noon, then recedes
    // through the afternoon while the lamps (below) take its place.
    fx.shape(shadowWedge, {
      name: 'shadow', space: 'ground', pos: [reach / 2, 0], size: [(reach / 2) * PAD, reach * 0.22 * PAD],
      rot: (u) => fx.p.sunAngle - SWING * (1 - Math.min(1, u / 0.5)),
      color: 'secondary', p: { reach: (u) => reachOf(u) },
    });

    // The lamps: a row along the shadow's own reach, switching on for the evening trade and staying lit until the
    // day turns over.
    for (let i = 0; i < lampN; i += 1) {
      const t = lampN > 1 ? i / (lampN - 1) : 0.6;
      const d = 0.6 + t * (reach - 0.6);
      const a = fx.p.sunAngle;
      const pos: readonly [number, number] = [Math.cos(a) * d, Math.max(0.1, Math.sin(a) * d * 0.25 + 0.15)];
      // A hard-edged bulb carries the "lit" signal cleanly in the flat themes; its own bloom gives it a soft halo
      // in the soft ones, in one draw (lamps can be as many as eight, and each is one less for the bells to share).
      fx.shape(disc, {
        name: 'lamps', pos, size: (u) => 0.14 + 0.08 * lampsOf(u), color: 'core', color2: 'accent',
        alpha: (u) => lampsOf(u), glow: fx.p.lampGlow, p: { radius: 0.55, hole: -1, bloom: 2.4 }, close: { size: fall(0.4) },
      });
      fx.light({ name: 'lamps', pos, color: 'accent', radius: 1.6 * fx.p.lampGlow, intensity: (u) => lampsOf(u) * fx.p.lampGlow });
    }

    // The bells: a quick peal as the hand reaches noon, one chime each, a beat apart.
    for (let i = 0; i < bellN; i += 1) {
      const at = (0.47 + i * 0.012) * PERIOD;
      fx.shape(glow, {
        name: 'bells', at, dur: 0.18, pos: [lerp(-0.18, 0.18, bellN > 1 ? i / (bellN - 1) : 0.5), height * 0.92],
        size: 0.16, color: 'core', color2: 'accent', alpha: fall(0.25), glow: 1, p: { power: 2 },
      });
      fx.sound('coin', { at, volume: 0.5, pitch: 1.3 + i * 0.04 });
    }

    // The crowd: motes of dust and lamplight drifting up from the stalls below, as busy as the market is.
    const rate = fx.p.crowdDensity * 7 * fx.intensity;
    if (rate > 0) {
      fx.sprites({
        name: 'crowd', sprite: 'mote', rate, life: [1, 2], from: { shape: 'box', w: reach * 1.6 + 2, h: 0.4, at: [0, 0.05] },
        dir: Math.PI / 2, spread: 0.5, speed: [0.15, 0.4], gravity: -0.4, drag: 0.5,
        wobble: { amp: 0.08, freq: 0.6 }, size: [0.03, 0.06], sizeOver: ease.out, color: ['secondary', 'primary', 'accent'], glow: 0.5,
      });
    }

    fx.sound('portal', { loop: true, volume: 0.25 });
  },
});
