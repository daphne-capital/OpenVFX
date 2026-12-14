import { defineEffect, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { lensBeads, lensHaze, lensStreaks, lensWarp } from '../../shapes/rain-lens.ts';

type Param = 'dropRate' | 'runSpeed' | 'dropSize' | 'trail' | 'waver' | 'haze' | 'refract';

// Three seconds: a whole number of drawings at both 15 fps (toon, 45 frames) and 12 fps (pixel, 36 frames).
const PERIOD = 3;
const RELEASE = 1.0;

function makeRainOnLens(fx: Fx<Param>, calm: boolean): void {
  const rate = Math.min(2.2, fx.p.dropRate * (0.72 + 0.28 * fx.intensity));
  const run = calm ? fx.p.runSpeed * 0.28 : fx.p.runSpeed;
  const size = fx.p.dropSize * (0.9 + 0.1 * Math.sqrt(fx.intensity));
  const trail = calm ? fx.p.trail * 0.45 : fx.p.trail;
  const waver = calm ? fx.p.waver * 0.35 : fx.p.waver;
  const hazeAmt = fx.p.haze;
  const refract = fx.p.refract;
  const px = fx.look.theme.pixel;
  const grav = fx.look.gravity;
  const wind = fx.look.wind;

  // On stop(), no new drops land and remaining drops slide off the lens and clear cleanly before release ends.
  const runoffClose = {
    p: { runoff: ramp(1, 0) },
    alpha: keys([0, 1], [0.45, 0.9], [0.80, 0]),
  };

  // ---- 1. Faint condensation haze lying around the edges of the glass.
  if (hazeAmt > 0.01) {
    fx.post(lensHaze, {
      name: 'haze',
      color: 'secondary', color2: 'primary', color3: 'accent',
      alpha: 1,
      p: { haze: hazeAmt, spread: 0.58, px },
      close: { alpha: keys([0, 1], [0.76, 0]) },
    });
  }

  // ---- 2. Real glass refraction warp behind raindrops on hosts that provide a scene image.
  if (!calm && refract > 0.01) {
    fx.post(lensWarp, {
      name: 'streaks',
      fallback: 'none',
      alpha: 1,
      p: { rate, run, size, trail, waver, refract, runoff: 1, grav, wind },
      close: runoffClose,
    });
  }

  // ---- 3. Scattered round beads sitting on the lens with a slight bulge and specular highlight.
  fx.post(lensBeads, {
    name: 'beads',
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: 1,
    p: { rate, size, refract, runoff: 1, px, grav },
    close: runoffClose,
  });

  // ---- 4. Larger drops sliding down in wavering streaks, leaving fading wet trails and clinging micro-beads.
  fx.post(lensStreaks, {
    name: 'streaks',
    color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: 1,
    p: { rate, run, size, trail, waver, refract, runoff: 1, px, grav, wind },
    close: runoffClose,
  });

  fx.sound('rain', { loop: true, volume: Math.min(1, 0.36 + 0.32 * fx.p.dropRate) });
}

export default defineEffect({
  id: 'screen.rain-on-lens',
  title: 'Rain on screen',
  category: 'screen',
  use: 'Raindrops hit the camera lens and run down in wavering wet streaks over a faint edge mist. Play it during outdoor rain or storms and stop it to let the remaining drops run off.',
  find: {
    en: ['rain on screen', 'rain on lens', 'camera rain', 'water drops on glass', 'wet visor', 'windshield rain', 'raindrops overlay'],
    zh: ['镜头雨滴', '屏幕雨水', '玻璃水珠', '雨幕镜头', '水滴滑落'],
  },
  events: ['weather.rain', 'weather.storm'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 4,
  elemental: true,
  needs: ['scene-image'],
  source: 'rain/streak-fingers-on-glass',
  params: {
    dropRate: { default: 1, min: 0.3, max: 2, about: 'How many raindrops land across the glass: 0.3 is light drizzle, 2 a heavy downpour.' },
    runSpeed: { default: 1, min: 0.4, max: 2.2, about: 'How fast and far drops slide down the lens in wavering streaks.' },
    dropSize: { default: 1, min: 0.6, max: 1.65, about: 'Size of the round water beads and running streaks on the glass.' },
    trail: { default: 1, min: 0, max: 1.8, about: 'Length and visibility of the fading wet trails left behind sliding drops; 0 for none.' },
    waver: { default: 1, min: 0, max: 2, about: 'How much sliding drops wander side to side along the glass: 0 runs straight down.' },
    haze: { default: 0.65, min: 0, max: 1.6, about: 'Strength of the faint condensation haze lying at the screen edges; 0 for none.' },
    refract: { default: 1, min: 0, max: 2, about: 'Strength of the water-drop bulge refraction and specular highlight sheen.' },
  },
  variants: {
    drizzle: {
      about: 'A gentle drizzle: sparse small glistening beads, slow short trickles and almost no edge mist.',
      params: { dropRate: 0.45, runSpeed: 0.55, dropSize: 0.78, trail: 0.5, haze: 0.25 },
      volume: 0.6,
    },
    downpour: {
      about: 'A driving storm on the glass: dense large drops racing down in long wavering streams through thick edge mist.',
      params: { dropRate: 1.85, runSpeed: 1.9, dropSize: 1.35, trail: 1.6, haze: 1.35 },
      volume: 1.2,
    },
    acid: {
      about: 'Corrosive acid rain on a visor: bright neon-green droplets and toxic trails with a misty green rim.',
      colors: ['#7dff47', '#1e7a28', '#e6ff8a'],
      params: { dropRate: 1.3, runSpeed: 1.35, trail: 1.4, haze: 0.9 },
    },
    blood: {
      about: 'Crimson rain streaking across the lens: heavy slow-running red drops leaving thick trails with no edge mist.',
      colors: ['#ff3b4a', '#7a0a16', '#ffc2c8'],
      params: { dropRate: 1.15, runSpeed: 0.65, dropSize: 1.4, trail: 1.5, haze: 0 },
      parts: { haze: { off: true } },
    },
    mist: {
      about: 'Cold fog condensation on the glass: thick pale-blue edge mist and lingering still beads with no running streaks.',
      colors: ['#9cd8ff', '#3a6e9e', '#ffffff'],
      params: { dropRate: 1.4, dropSize: 0.85, haze: 1.5 },
      parts: { streaks: { off: true } },
    },
  },
  build(fx) {
    makeRainOnLens(fx, false);
  },
  reduced(fx) {
    makeRainOnLens(fx, true);
  },
});
