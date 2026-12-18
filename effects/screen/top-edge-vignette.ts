import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { topEdgeVignette } from '../../shapes/top-edge-vignette.ts';

type Params = 'depth' | 'darkness' | 'blinkRate' | 'blinkDepth' | 'corners' | 'softness' | 'wisps';

/**
 * Two seconds: a whole number of drawings at both 15 fps (toon: 30) and 12 fps (pixel: 24),
 * so integer blink counts (1 to 4 per cycle, 0.5 to 2 Hz) loop cleanly with zero seam or stutter.
 */
const PERIOD = 2;
/** Seconds the vignette takes to lift away cleanly when stopped. */
const RELEASE = 0.5;

/**
 * Single blink pulse over one cycle in 0..1: brisk darken and drop-in, brief ominous hold,
 * smooth lift back up, and a short resting beat at 0 so the blink reads unmistakably while looping seamlessly.
 */
function blinkPulse(cyc: number): number {
  if (cyc < 0.24) return ease.outCubic(clamp01(cyc / 0.24));
  if (cyc < 0.46) return 1;
  if (cyc < 0.88) return 1 - ease.inOut(clamp01((cyc - 0.46) / 0.42));
  return 0;
}

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.min(1.25, 0.68 + 0.32 * Math.sqrt(fx.intensity));
  const depth = Math.min(0.84, fx.p.depth * (0.88 + 0.12 * k));
  const darkness = fx.p.darkness;
  const blinks = Math.max(1, Math.round(fx.p.blinkRate));
  const blinkDepth = fx.p.blinkDepth;
  const corners = fx.p.corners;
  const softness = fx.p.softness;
  const wisps = fx.p.wisps;

  const flat = fx.look.solid > 0 ? 1 : 0;
  const px = fx.look.theme.pixel;
  const onDark = fx.look.backdrop === 'light' ? 0 : 1;
  const seed = fx.rand.next();

  // Blink level in 0..1: rhythmic darken/lift pulses normally, calm gentle breath in reduced motion.
  const blinkAt = (u: number): number => {
    if (calm) {
      return clamp01(0.66 + 0.08 * Math.sin(u * Math.PI * 2));
    }
    const cyc = (u * blinks) % 1;
    const pulse = blinkPulse(cyc);
    const floor = 1 - blinkDepth * 0.88;
    return clamp01(floor + (1 - floor) * pulse);
  };

  const driftAt = (u: number): number => (calm ? 0.12 : u);
  const closeOut = { alpha: keys([0, 1], [0.45, 0.32], [0.76, 0]) };

  const shared = {
    depth,
    arch: corners,
    blink: blinkAt,
    softness,
    darkness,
    drift: driftAt,
    seed,
    flat,
    px,
    onDark,
  };

  // ---- 1. Main arched dark shadow curtain hanging from the top edge (part: 'canopy')
  fx.post(topEdgeVignette, {
    name: 'canopy',
    color: 'primary',
    color2: 'secondary',
    alpha: () => Math.min(0.98, 0.94 * k),
    p: { ...shared, mode: 0, recol: fx.recoloured('canopy') ? 1 : 0 },
    close: closeOut,
  });

  // ---- 2. Deepened curved drapes in the top-left and top-right corners (part: 'corners')
  if (corners > 0.005) {
    fx.post(topEdgeVignette, {
      name: 'corners',
      color: 'secondary',
      color2: 'primary',
      alpha: () => Math.min(0.94, (0.38 + 0.58 * corners) * k),
      p: { ...shared, mode: 1, recol: fx.recoloured('corners') ? 1 : 0 },
      close: closeOut,
    });
  }

  // ---- 3. Rhythmic blinking edge rim and lower arch contour (part: 'blinkRim')
  fx.post(topEdgeVignette, {
    name: 'blinkRim',
    color: 'accent',
    color2: 'primary',
    alpha: (u) => Math.min(0.9, (calm ? 0.42 : 0.32 + 0.56 * blinkAt(u)) * k),
    p: { ...shared, mode: 2, recol: fx.recoloured('blinkRim') ? 1 : 0 },
    close: closeOut,
  });

  // ---- 4. Hanging shadow filaments and top-edge blink ridges inside the curtain (part: 'wisps')
  if (wisps > 0.005) {
    fx.post(topEdgeVignette, {
      name: 'wisps',
      color: 'secondary',
      color2: 'accent',
      alpha: () => Math.min(0.9, (0.28 + 0.48 * Math.min(1.5, wisps)) * k * (calm ? 0.65 : 1)),
      p: { ...shared, mode: 3, recol: fx.recoloured('wisps') ? 1 : 0 },
      close: closeOut,
    });
  }

  // Subtle low ominous pulse sound at onset and a soft lift-off whoosh when stopped.
  fx.sound('heavy', { at: 0.06, pitch: 0.48, volume: 0.36 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.78, volume: 0.28 });
}

export default defineEffect({
  id: 'screen.top-edge-vignette',
  title: 'Blinking top vignette',
  category: 'screen',
  use: 'An overhead threat, stealth shadow or heavy drowsiness looms: play it on the screen to pulse a dark blinking vignette along the top edge while keeping the centre and lower view clear.',
  find: {
    en: [
      'blinking dark top edge vignette',
      'top edge vignette',
      'dark top vignette',
      'blinking top shadow',
      'overhead shadow vignette',
      'top border blink',
      'upper screen shadow',
      'eyelid droop vignette',
    ],
    zh: ['顶部暗角闪烁', '屏幕上缘暗影', '顶部渐变暗角', '上方压迫暗影', '眨眼顶边暗角', '顶部闪烁遮罩'],
  },
  events: ['debuff.blind'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.15,
  extent: 4,
  kind: 'wash',
  objects: [],
  params: {
    depth: { default: 0.48, min: 0.22, max: 0.78, about: 'How far down from the top screen edge the dark vignette reaches; the middle and bottom stay clear.' },
    darkness: { default: 0.78, min: 0.2, max: 1, about: 'How deeply the top curtain darkens toward shadow; lower values leave a lighter coloured wash.' },
    blinkRate: { default: 2, min: 1, max: 4, about: 'Blinks per 2 s loop cycle (0.5 to 2 Hz), rounded to a whole number so the loop closes seamlessly.' },
    blinkDepth: { default: 0.82, min: 0.2, max: 1, about: 'Contrast between the resting top shadow and the peak of each blink pulse.' },
    corners: { default: 0.72, min: 0, max: 1, about: 'Weight of the curved shadow drapes in the top-left and top-right corners; 0 for none.' },
    softness: { default: 0.85, min: 0.3, max: 1.6, about: 'Feather width of the lower vignette edge; 0.3 is a crisp shutter-like band, 1.6 a wide hazy veil.' },
    wisps: { default: 0.75, min: 0, max: 1.5, about: 'Strength of the hanging shadow filaments and top-edge ridges inside the curtain; 0 for none.' },
  },
  variants: {
    alert: {
      about: 'An urgent overhead danger blink: faster crimson-dark pulses with a crisp narrow feather along the top edge.',
      colors: ['#e0243c', '#3a0612', '#ff6e7a'],
      params: { depth: 0.44, darkness: 0.72, blinkRate: 4, blinkDepth: 0.95, softness: 0.45, wisps: 0.5 },
      pitch: 1.15,
    },
    drowsy: {
      about: 'Heavy drooping eyelids: a deep, slow, velvety top shadow that sinks low and lifts sluggishly.',
      params: { depth: 0.74, darkness: 0.96, blinkRate: 1, blinkDepth: 0.98, corners: 0.9, softness: 1.45, wisps: 0.35 },
      speed: 0.75,
      pitch: 0.8,
    },
    stealth: {
      about: 'A subtle dark hood along the upper margin for sneaking in shadow: narrow reach, cool indigo tones and gentle breathing.',
      colors: ['#4b6bff', '#141c4a', '#7ce8ff'],
      params: { depth: 0.3, darkness: 0.85, blinkRate: 1, blinkDepth: 0.38, corners: 0.65, softness: 1.1, wisps: 0 },
      parts: { wisps: { off: true } },
      volume: 0.5,
    },
    moonlitPulse: {
      about: 'A silver-blue rim pulses along the lower edge of a midnight shadow at the top of the screen.',
      colors: ['#425887', '#101833', '#dae5ff'],
      params: { depth: 0.46, darkness: 0.8, blinkRate: 1, blinkDepth: 0.92, corners: 0.7, softness: 0.56, wisps: 0.24 },
      speed: 0.85,
      volume: 0.35,
    },
    abyss: {
      about: 'An eerie void overhang: deep violet-black corner drapes laced with dense hanging shadow filaments.',
      colors: ['#8a38ff', '#1e063d', '#e88cff'],
      params: { depth: 0.64, darkness: 0.88, blinkRate: 2, blinkDepth: 0.86, corners: 1, softness: 0.9, wisps: 1.45 },
    },
    clean: {
      about: 'A plain crisp blinking top border with no corner drapes or hanging shadow wisps, suited to minimal HUDs.',
      params: { depth: 0.38, darkness: 0.82, blinkRate: 2, blinkDepth: 0.9, corners: 0, softness: 0.38, wisps: 0 },
      parts: { corners: { off: true }, wisps: { off: true } },
      volume: 0.65,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
