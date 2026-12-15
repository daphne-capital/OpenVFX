import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { pageCurl, pageEdge, pageShadow, pageSheet, pageWarp } from '../../shapes/page-turn.ts';

type Param = 'corner' | 'duration' | 'curl' | 'tilt' | 'shadow' | 'edge' | 'grain';

const EXTENT = 4;
const TOTAL = 0.85;

/**
 * Both normal and calm versions share one builder. `calm` is the reduced-motion version: no scene warp and no
 * sweeping diagonal curl—a gentle parchment cross-fade with the same 'covered' beat and page-rustle sounds.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const dur = fx.p.duration;
  const corner = Math.round(fx.p.corner);
  const curl = fx.p.curl;
  const tilt = fx.p.tilt;
  const shadow = fx.p.shadow;
  const grain = fx.p.grain;
  const px = fx.look.theme.pixel;
  // Lifts cleanly off the corner right away, sweeps steadily across the screen, and exits cleanly off the far corner.
  const prog = (u: number): number => 0.35 * u + 0.65 * ease.inOut(u);
  const shared = { prog, corner, curl, tilt, shadow, px };

  const pageWhole = fx.recoloured('page') ? 1 : 0;
  const curlWhole = fx.recoloured('curl') ? 1 : 0;
  const shadowWhole = fx.recoloured('shadow') ? 1 : 0;

  if (calm) {
    // Calm paper cross-fade: starts and ends at exactly 0 alpha for clean scene hand-off, with no flash.
    fx.post(pageSheet, {
      name: 'page', dur, color: 'primary', color2: 'secondary', color3: 'accent',
      alpha: keys([0, 0], [0.18, 0.85], [0.45, 0.85], [1, 0]),
      p: { ...shared, grain, whole: pageWhole, calm: 1 },
    });
  } else {
    // Scene warp drawn first: bends the picture smoothly onto the lifting roll (dropped automatically without sceneImage).
    fx.post(pageWarp, {
      name: 'page', dur, fallback: 'none',
      p: { ...shared, bend: Math.sqrt(fx.intensity) },
    });
    // Un-turned front face of the page, ahead of the moving crease.
    fx.post(pageSheet, {
      name: 'page', dur, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...shared, grain, whole: pageWhole, calm: 0 },
    });
    // Cast drop shadow on what lies beneath the curl, plus soft occlusion inside the fold.
    if (shadow > 0) {
      fx.post(pageShadow, {
        name: 'shadow', dur, color: 'secondary', color2: 'primary',
        p: { ...shared, whole: shadowWhole },
      });
    }
    // Curled-over back of the page: in the light role by default, or accent when recoloured so 3-colour lists show all 3.
    fx.post(pageCurl, {
      name: 'curl', dur, color: curlWhole > 0 ? 'accent' : 'light', color2: 'accent', color3: 'core',
      p: { ...shared, grain, whole: curlWhole },
    });
    // Crisp highlight trim along the curled paper border and lifting lip.
    if (fx.p.edge > 0) {
      fx.post(pageEdge, {
        name: 'edge', dur, color: 'accent', color2: 'core', color3: 'primary',
        p: { ...shared, edgeW: fx.p.edge * fx.look.chunk * Math.sqrt(fx.intensity) },
      });
    }
  }

  // 'covered' fires right at the start once the page sheet settles over the screen, so the new scene swaps in underneath
  // and is revealed as the page turns away.
  fx.signal('covered', dur * 0.05);
  fx.sound('whoosh', { pitch: 1.15, volume: 0.55 });
  fx.sound('sweep', { at: dur * 0.25, pitch: 0.9, volume: 0.45 });
}

export default defineEffect({
  id: 'transition.page-turn',
  title: 'Page turn',
  category: 'transition',
  use: 'Turn from one scene to the next like a page in a storybook: the page lifts at a corner, curls across the screen with a soft shadow beneath, and reveals the new scene underneath. Swap scenes on the "covered" signal right at the start.',
  find: {
    en: ['page turn', 'book page', 'page curl', 'storybook transition', 'page flip', 'scene change', 'chapter transition'],
    zh: ['翻页转场', '书页翻动', '翻书', '卷页转场', '场景切换', '绘本转场'],
  },
  events: ['scene.change'],
  timing: 'transition',
  duration: TOTAL,
  extent: EXTENT,
  needs: ['scene-image'],
  params: {
    corner: { default: 0, min: 0, max: 3, about: 'Which corner lifts first: 0 bottom-right, 1 bottom-left, 2 top-right, 3 top-left. Rounded to a whole number.' },
    duration: { default: 0.7, min: 0.42, max: 0.82, about: 'Seconds the page takes to lift and curl completely off the screen.' },
    curl: { default: 0.28, min: 0.12, max: 0.5, about: 'Radius of the curling paper roll as a share of half the screen height: 0.12 a tight crease, 0.5 a wide rolling scroll.' },
    tilt: { default: 0.72, min: 0.25, max: 1.4, about: 'Angle of the turning crease: low pulls nearly sideways from the side edge, high lifts steeply from the bottom or top.' },
    shadow: { default: 0.85, min: 0, max: 1.5, about: 'Strength and width of the soft shadow cast beneath the lifted page and tucked into the crease; 0 for none.' },
    edge: { default: 0.022, min: 0, max: 0.055, about: 'Width of the crisp highlight trim along the curled paper border; 0 for none.' },
    grain: { default: 0.5, min: 0, max: 1.2, about: 'Strength of the subtle paper grain texture across the sheet and its curled back.' },
  },
  variants: {
    storybook: {
      about: 'A warm storybook leaf: golden parchment tones, a generous rolling curl, rich paper grain and a gilded border.',
      colors: ['#c99e67', '#5c3b1e', '#ffe4ad'], params: { curl: 0.42, shadow: 1.15, grain: 1.0, edge: 0.032 },
    },
    quickFlip: {
      about: 'A brisk page flick from the top-right corner with a tight crease and a flatter pull.',
      speed: 1.45, params: { corner: 2, duration: 0.68, curl: 0.16, tilt: 0.45 },
    },
    reverse: {
      about: 'A backward turn lifting from the bottom-left corner, like flipping to an earlier page.',
      params: { corner: 1, tilt: 0.65, curl: 0.32 },
    },
    comic: {
      about: 'A bold graphic-novel page turn in deep indigo with a bright coral edge and heavy crease shadow.',
      colors: ['#2b3467', '#141838', '#ff6b6b'], params: { curl: 0.22, edge: 0.048, shadow: 1.35, grain: 0.2 },
    },
    parchment: {
      about: 'A slow, dramatic ancient-tome page turn with a steep pull, broad curl and weathered sepia paper.',
      colors: ['#9e7b4f', '#3d2814', '#f2d399'], speed: 0.85, params: { duration: 0.8, curl: 0.46, tilt: 1.2, grain: 1.2 },
    },
  },
  source: 'transitions/corner-page-turn',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
