import { defineEffect, ease } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { flashBloom, flashEdge, flashWash } from '../../shapes/flash.ts';

type Params = 'strength' | 'fadeTime' | 'role' | 'linger' | 'edge' | 'focus';

// 0.30 s total: fits the 0.15 s flash plus 0.11 s faint lingering edge with a clean zero tail for stepped themes.
const DURATION = 0.3;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/**
 * Shared builder for normal and reduced-motion (`calm`: drops all `flash: true` full-screen luminance jumps and
 * camera feel, leaving a faint, smoothly eased peripheral edge cue that stays below WCAG flash thresholds while
 * keeping the same audio).
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const { strength, fadeTime, role, linger, edge, focus } = fx.p;
  const seed = fx.rand.next();
  const power = Math.min(0.96, strength * (0.8 + 0.2 * fx.intensity));
  const edgeDur = Math.min(DURATION - 0.02, fadeTime + linger);

  // On light backdrops some themes darken `core` toward ink so small particles stay legible; keep a flash glare
  // lighter than its primary edge instead of inverting into a dark centre blotch.
  const hotRole: Role = lum(fx.look.rgb.core) >= lum(fx.look.rgb.primary) ? 'core' : 'primary';
  const bloomOuter: Role = hotRole === 'core' ? 'primary' : 'secondary';
  // Keep the peripheral edge faint enough to stay below WCAG flash luminance thresholds both in reduced motion and
  // when the flash limiter drops the main flash layers.
  const onLight = fx.look.backdrop === 'light';
  const edgeCap = onLight ? 0.18 : 0.34;
  const edgePeak = Math.min(edgeCap, (0.14 + 0.28 * edge) * (onLight ? 0.65 : 1));

  if (calm) {
    // Reduced motion: no `flash: true` full-screen wash and no 1-frame jump; a faint, softly eased peripheral rim
    // cues the hit without triggering a WCAG luminance flash.
    fx.post(flashEdge, {
      name: 'edge',
      dur: edgeDur,
      color: 'secondary',
      color2: 'primary',
      alpha: (u) => {
        const env = u < 0.3 ? ease.out(u / 0.3) : 1 - ease.out((u - 0.3) / 0.7);
        return Math.min(edgeCap, 0.22 + 0.16 * edge) * env;
      },
      p: { width: Math.max(0.55, edge), seed },
    });
  } else {
    // 1. Instant full-screen wash: jumps to peak in one frame and eases out smoothly over `fadeTime`.
    // Marked `flash: true` so reduced motion and the safety limiter can drop it.
    const deep = role > 1;
    // Brief peak hold keeps the first stepped drawing (12-15 fps) bright and punchy before a smooth ease-out.
    const hold = fx.look.theme.fps > 0 ? 0.26 : 0.14;
    fx.post(flashWash, {
      name: 'wash',
      dur: fadeTime,
      flash: true,
      color: deep ? 'primary' : hotRole,
      color2: deep ? 'secondary' : bloomOuter,
      alpha: (u) => {
        const fall = u <= hold ? 1 : (1 - (u - hold) / (1 - hold)) ** 1.35;
        return power * fall;
      },
      p: { mix: deep ? role - 1 : role, tint: deep ? 0 : 0.22, seed },
    });

    // 2. Anchored radial glare from the impact/camera centre, fading briskly inside the main flash.
    if (focus > 0.02) {
      fx.post(flashBloom, {
        name: 'bloom',
        dur: fadeTime * 0.82,
        anchored: true,
        flash: true,
        color: hotRole,
        color2: bloomOuter,
        alpha: (u) => Math.min(0.92, power * focus * 1.1) * (1 - ease.out(u)),
        p: { radius: 0.78 + 0.45 * focus, seed: (seed + 0.37) % 1 },
      });
    }

    // 3. Faint warm peripheral edge that lingers for `linger` seconds after the main flash has faded.
    fx.post(flashEdge, {
      name: 'edge',
      dur: edgeDur,
      color: 'secondary',
      color2: 'primary',
      alpha: (u) => {
        const peakAt = Math.min(0.32, (fadeTime * 0.4) / Math.max(edgeDur, 0.05));
        const env = u < peakAt ? 0.7 + 0.3 * ease.out(u / Math.max(peakAt, 0.01)) : 1 - ease.out((u - peakAt) / (1 - peakAt));
        return edgePeak * (0.72 + 0.28 * power) * env;
      },
      p: { width: edge, seed },
    });
  }

  // Sound & camera feel.
  fx.sound('heavy', { volume: 0.55 + 0.3 * strength, pitch: 1.15 });
  if (!calm) {
    fx.feel({ shake: 0.14 * strength, zoom: 0.022 * strength, hitstop: Math.round(28 * strength) });
  }
}

export default defineEffect({
  id: 'screen.flash',
  title: 'Screen flash',
  category: 'screen',
  use: 'An instant full-screen flash for a heavy hit, close explosion or camera flash; jumps to peak in one frame and leaves a faint warm edge that lingers briefly.',
  find: {
    en: ['screen flash', 'flash', 'camera flash', 'white flash', 'impact flash', 'hit flash', 'explosion flash', 'blinding flash'],
    zh: ['闪屏', '全屏闪光', '白屏闪烁', '闪光', '受击闪光', '爆炸闪光'],
  },
  events: ['hit.crit', 'explode.large'],
  timing: 'once',
  duration: DURATION,
  extent: 4,
  elemental: true,
  params: {
    strength: { default: 0.82, min: 0.25, max: 0.96, about: 'Peak brightness and opacity of the full-screen flash wash.' },
    fadeTime: { default: 0.16, min: 0.08, max: 0.21, about: 'Seconds the main full-screen flash takes to ease out from its peak.' },
    role: { default: 0, min: 0, max: 2, about: 'Colour role of the flash: 0 is the hot core/light role, 1 the main primary colour, 2 the deeper secondary colour.' },
    linger: { default: 0.1, min: 0.04, max: 0.13, about: 'Extra seconds the faint warm edge lingers after the main flash fades.' },
    edge: { default: 0.48, min: 0.12, max: 0.85, about: 'Strength and width of the lingering peripheral edge glow.' },
    focus: { default: 0.42, min: 0, max: 1, about: 'Strength of the anchored radial glare at the flash origin; 0 leaves a completely even wash.' },
  },
  variants: {
    camera: {
      about: 'A crisp white-blue camera flash: high peak strength, quick 0.11 s snap fade and a sharp central glare.',
      colors: ['#e8f4ff', '#8ab8ff', '#ffffff'],
      params: { strength: 0.94, fadeTime: 0.11, focus: 0.9, edge: 0.22 },
      pitch: 1.4,
    },
    explosion: {
      about: 'A searing golden blast flash: bright warm primary wash with a heavy lingering amber edge and strong camera shake.',
      colors: ['#ffb833', '#b84200', '#fff4cc'],
      params: { strength: 0.88, role: 1, fadeTime: 0.19, linger: 0.13, edge: 0.78, focus: 0.72 },
      shake: 2,
      pitch: 0.75,
    },
    crit: {
      about: 'A punchy arcade critical-hit flash: vivid primary wash with crisp hit-stop, zoom punch and tight central glare.',
      colors: ['#ffe83b', '#ff8800', '#ffffff'],
      params: { strength: 0.84, role: 1, fadeTime: 0.11, linger: 0.08, edge: 0.52, focus: 0.65 },
      hitstop: 1.5,
      zoom: 1.5,
    },
    subtle: {
      about: 'A gentle low-glare feedback pulse: soft wash with no central bloom and no camera shake, for frequent hits.',
      params: { strength: 0.36, fadeTime: 0.1, edge: 0.3, focus: 0 },
      parts: { bloom: { off: true } },
      shake: 0,
      zoom: 0,
      volume: 0.6,
    },
    arcane: {
      about: 'A deep violet magical surge: secondary-toned flash with a broad glowing outer rim and slow fade.',
      colors: ['#a855ff', '#4c1d95', '#f3e8ff'],
      params: { strength: 0.8, role: 2, fadeTime: 0.2, linger: 0.12, edge: 0.82, focus: 0.45 },
      pitch: 1.15,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
