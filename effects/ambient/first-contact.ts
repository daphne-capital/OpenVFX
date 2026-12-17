import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { amberCluster, amberRidge } from '../../shapes/ambient-amber.ts';

/** One loop. 3 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 3;
const RELEASE = 0.7;

/** Where the lights hang, above the ridge. */
const SKY = 1.4;

/**
 * Lights hanging above a dark ridge. A loose cluster of amber lights hangs motionless; each flickers at its own rate
 * out of step with its neighbours and wanders a little on its own slow circle. A faint haze drifts across them and
 * the ridge below catches their glow along its crest.
 */
export default defineEffect({
  id: 'ambient.first-contact',
  title: 'Hovering lights',
  category: 'ambient',
  kind: 'glow',
  objects: ['ridge'],
  use: 'Strange lights hang over a ridge: a UFO sighting, will-o-the-wisps, distant lanterns or an alien signal. Play it where the lights hang, and stop it when they go out.',
  find: {
    en: ['hovering lights', 'strange lights', 'ufo lights', 'amber lights', 'will-o-the-wisp', 'alien signal', 'floating lights', 'cluster of lights', 'night sky lights', 'first contact'],
    zh: ['悬浮光', '奇异光', '不明飞行物', '琥珀色灯光', '鬼火', '外星信号', '夜空光点'],
  },
  events: ['ambient.fireflies'],
  source: 'first-contact/hovering-amber-cluster',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.5,
  extent: 4,
  center: [0, 0.2],
  extentMax: 7.2,
  elemental: true,
  params: {
    count: { default: 6, min: 3, max: 8, about: 'How many lights hang in the cluster. Rounded to a whole number.' },
    spread: { default: 1, min: 0.6, max: 1.6, about: 'How wide the cluster hangs: 0.6 a tight knot, 1.6 a long string of lights.' },
    orbSize: { default: 1, min: 0.5, max: 1.6, about: 'Size of each light.' },
    pulseRate: { default: 2, min: 1, max: 5, about: 'How often each light flickers, in pulses every three seconds. Rounded to whole pulses so the loop is seamless.' },
    flicker: { default: 0.7, min: 0, max: 1, about: 'How deeply each light dims between pulses; 0 for lights that burn steadily.' },
    drift: { default: 1, min: 0, max: 2, about: 'How far each light wanders on its own slow circle; 0 holds them motionless.' },
    haze: { default: 8, min: 0, max: 20, about: 'How many wisps of haze drift across the lights; 0 for none.' },
    hazeSpeed: { default: 1, min: 0.3, max: 1.6, about: 'How fast the haze drifts across, as a share of the usual speed.' },
    ridgeHeight: { default: 1, min: 0.3, max: 2, about: 'How high the dark ridge rises under the lights.' },
    crestLight: { default: 0.7, min: 0, max: 1, about: 'How much of the ridge crest the lights catch; 0 for a plain silhouette.' },
  },
  variants: {
    marsh: {
      about: 'Marsh lights: a few pale green wisps wandering wide over a low ridge, with thick haze.',
      colors: { primary: '#9cff6a', secondary: '#2f6b3a', accent: '#d8ffa8', core: '#f4ffe0' },
      params: { count: 4, drift: 2, haze: 16, ridgeHeight: 0.5 },
    },
    swarm: {
      about: 'A swarm of small bright lights flickering fast, packed in a wide string.',
      params: { count: 8, orbSize: 0.6, pulseRate: 5, spread: 1.4, flicker: 1 },
    },
    beacon: {
      about: 'Three big slow lights that hardly wander, a signal over a tall dark ridge, with no haze.',
      colors: ['#ff7a3c', '#8a2f10', '#ffd08a'],
      params: { count: 3, orbSize: 1.6, pulseRate: 1, drift: 0.3, ridgeHeight: 1.6, haze: 0 }, parts: { haze: { off: true } },
    },
    ice: {
      about: 'Cold blue-white lights over a bare ridge, steady and tight, in a drifting haze.',
      colors: { primary: '#9fdcff', secondary: '#27508a', accent: '#e8f8ff', core: '#ffffff' },
      params: { count: 5, spread: 0.7, flicker: 0.2, drift: 0.4, haze: 14, hazeSpeed: 0.5, crestLight: 1 },
    },
    firefly: {
      about: 'A cluster of yellow-green fireflies glowing and dimming in a steady rhythm over a low dark ridge.',
      colors: { primary: '#e6ff5a', secondary: '#4a6a1c', accent: '#fff6a0', core: '#fffde0' },
      params: { count: 7, orbSize: 0.8, pulseRate: 3, spread: 1.2, flicker: 1, drift: 1.4, haze: 3, ridgeHeight: 0.5, crestLight: 0.4 },
    },
    ember: {
      about: 'Embers hanging in the dark: deep red lights flickering hard, with sparse haze and a lit ridge.',
      colors: { primary: '#ff4a2a', secondary: '#7a1408', accent: '#ffb35a', core: '#fff0d0' },
      params: { count: 7, flicker: 1, pulseRate: 3, haze: 4, crestLight: 1 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const Q = 3.4 * fx.p.spread;
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    // The loop in and out: the stand shrinks shut over the release, solid, so flat themes show no ghost.
    const shut = { size: (e: number): number => 1 - ease.smooth(clamp01(e)) };

    // A pool of light round the cluster, soft themes only: breathing once a loop.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', pos: [0, SKY], size: [1.15 * Q, 0.55 * Q], color: 'primary', color2: 'accent', glow: 1,
        alpha: (u) => 0.12 + 0.05 * Math.sin(2 * Math.PI * u), p: { power: 1.8 },
      });
    }

    // The dark ridge the lights hang over, catching their glow along its crest.
    fx.shape(amberRidge, {
      name: 'ridge', pos: [0, SKY - 1.5], size: Q, color: 'secondary', color2: 'accent', close: shut,
      p: { height: 0.5 * fx.p.ridgeHeight, rim: fx.p.crestLight, rough: 1 },
    });

    // The lights. Each pulses a whole number of times a loop, so the loop closes.
    fx.shape(amberCluster, {
      name: 'lights', pos: [0, SKY], size: Q, color: 'primary', color2: 'core', color3: 'accent', glow: 0.9, close: shut,
      p: { count: Math.round(fx.p.count), size: (0.085 * fx.p.orbSize) / fx.p.spread, rate: Math.round(fx.p.pulseRate), depth: flat ? Math.min(fx.p.flicker, 0.85) : fx.p.flicker, drift: (0.025 * fx.p.drift) / fx.p.spread },
    });

    // Haze drifting across the cluster, left to right, born and gone at the edges. A stream repeats every longest life.
    if (fx.p.haze >= 1) {
      const sp = fx.p.hazeSpeed;
      fx.sprites({
        name: 'haze', sprite: 'puff', rate: (fx.p.haze / PERIOD) * n, life: [PERIOD * 0.3, PERIOD / 2],
        from: { shape: 'box', w: 0.2 * Q, h: 0.6, at: [-0.85 * Q, SKY] }, dir: 0, spread: 0.2, speed: [0.5 * Q * sp, 0.8 * Q * sp], drag: 0,
        size: [0.4, 0.7], sizeOver: keys([0, 0.6], [0.5, 1], [1, 1.2]), rot: [0, 6.28], spin: [-0.2, 0.2],
        color: ['accent', 'primary', 'secondary'], alpha: soft ? 0.22 : 0.3, alphaOver: keys([0, 0], [0.3, 1], [0.7, 1], [1, 0]), glow: 0.3,
        close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    fx.light({ name: 'glow', pos: [0, SKY], color: 'primary', intensity: (u) => 0.55 + 0.1 * Math.sin(2 * Math.PI * u), radius: 3.5 * fx.p.spread });
    fx.sound('rise', { volume: 0.2 });
  },
});
