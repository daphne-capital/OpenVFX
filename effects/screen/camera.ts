import { defineEffect, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { solidRing } from '../../shapes/solid.ts';
import { ring } from '../../shapes/basic.ts';
import { vertigoTunnel, vertigoVeil, vertigoWarp } from '../../shapes/screen-camera.ts';

type Param = 'trackLength' | 'focalShift' | 'stairHeight' | 'tilt' | 'clear' | 'flow' | 'streaks' | 'shade' | 'rays';

// Three seconds, a whole number of drawings in the stepped themes. The slide, the streaks and the breathing all close on it.
const PERIOD = 3;
const EXTENT = 6;

/**
 * Both versions share one builder. `calm` is the reduced-motion one: the same corridor, veil and focus ring, standing
 * still, with no warp and no streaks.
 */
function make(fx: Fx<Param>, calm: boolean): void {
  const { trackLength, focalShift, stairHeight, tilt, clear, streaks, shade, rays } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const steps = calm ? 0 : Math.round(fx.p.flow);
  const reach = 1.6 + 2.4 * trackLength;
  // The lens breathes a little, one whole breath per period, so the loop has no seam.
  const breath = (base: number) => (u: number): number => base * (1 + 0.07 * Math.sin(u * TAU));

  // The picture itself, where the host hands it over: the middle stays, the rest is pulled away and turned. The other
  // parts carry the move on their own everywhere else, so nothing stands in for it.
  if (!calm) {
    fx.post(vertigoWarp, {
      name: 'tunnel', anchored: true, fallback: 'none',
      p: { clear, reach, pull: breath(focalShift * k), tilt },
    });
  }
  fx.post(vertigoVeil, {
    name: 'veil', anchored: true, color: 'secondary', color2: 'primary',
    p: { clear, reach, depth: shade, lip: 0.5, flat: flat ? 1 : 0 },
  });
  fx.post(vertigoTunnel, {
    name: 'tunnel', anchored: true, color: 'primary', color2: 'accent', color3: 'secondary',
    p: { clear, step: stairHeight, phase: (u) => steps * u, tilt, rise: 1.7, line: 0.07, tread: 0.2, rays },
  });
  // The ring that marks the subject's own size, which does not change as the rest tears away.
  if (flat) {
    fx.shape(solidRing, {
      name: 'focus', size: clear * 1.2, color: 'core', color2: 'accent',
      p: { radius: 1 / 1.2, width: 0.05 },
    });
  } else {
    fx.shape(ring, {
      name: 'focus', size: clear * 1.2, color: 'core', color2: 'accent', glow: 0.8, alpha: breath(0.9),
      p: { radius: 1 / 1.2, width: 0.05 },
    });
  }
  if (!calm) {
    // Streaks born just outside the clear zone and thrown outward: the background tearing away.
    const speed = 2 + 2.2 * trackLength;
    fx.sprites({
      name: 'streaks', sprite: 'spark', rate: streaks * fx.intensity, life: [0.4, 0.75],
      from: { shape: 'ring', r: clear * 1.25 }, speed: [speed * 0.7, speed * 1.2], rot: 'velocity',
      size: [0.04, 0.08], aspect: [4, 5 + 4 * trackLength], sizeOver: fall(0.2),
      color: ['core', 'primary', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }
  fx.feel({ zoom: 0.04, at: 0 });
  fx.sound('whoosh', { volume: 0.5 });
  fx.sound('rise', { loop: true, volume: 0.25 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.8, volume: 0.5 });
}

export default defineEffect({
  id: 'screen.camera',
  title: 'Vertigo dolly',
  category: 'screen',
  use: 'A dread or realisation shot: hold it over the character the camera should stay on, and the background stretches away into a long tilted stair tunnel while the character keeps its size. Stop it to snap back.',
  find: {
    en: ['vertigo', 'dolly zoom', 'camera move', 'dread', 'realisation', 'tunnel vision', 'stair tunnel', 'lens warp'],
    zh: ['眩晕', '希区柯克变焦', '推拉镜头', '运镜', '隧道视觉', '恐惧'],
  },
  events: ['debuff.confuse', 'player.lowhealth'],
  timing: 'sustained',
  duration: PERIOD,
  release: 0.8,
  attack: 0.7,
  extent: EXTENT,
  extentMax: 8,
  needs: ['scene-image'],
  params: {
    trackLength: { default: 1, min: 0.3, max: 1.6, about: 'How far the dolly has slid: the width of the zone that tears away and the speed and length of the streaks.' },
    focalShift: { default: 0.8, min: 0.15, max: 1.8, about: 'How far the lens zooms in on the background: how much bigger the picture beyond the subject is drawn.' },
    stairHeight: { default: 0.35, min: 0.12, max: 0.9, about: 'Height of one stair step in the tunnel, as a share of its distance from the middle: low is a fine staircase, high a few big steps.' },
    tilt: { default: 0.25, min: -0.6, max: 0.6, about: 'How far the tunnel leans, in radians; negative leans the other way.' },
    clear: { default: 1.3, min: 0.7, max: 2.4, about: 'Radius of the still middle that keeps the subject its own size, in units.' },
    flow: { default: 4, min: 1, max: 10, about: 'Stair steps that slide outward every 3 seconds, rounded to a whole number so the loop has no jump.' },
    streaks: { default: 22, min: 0, max: 60, about: 'Streaks thrown outward per second; 0 for none.' },
    shade: { default: 0.35, min: 0, max: 0.8, about: 'Darkness of the vignette toward the edges; 0 for none.' },
    rays: { default: 12, min: 6, max: 24, about: 'Number of lines running into the distance of the tunnel; rounded to a whole number.' },
  },
  variants: {
    dread: {
      about: 'A sickly green dread: a steep lean, a heavy vignette and a long, slow slide.',
      colors: ['#6dff9a', '#0b2a1a', '#d6ff6a'], speed: 0.7, params: { tilt: 0.5, shade: 0.7, focalShift: 1.4, flow: 3 },
    },
    chase: {
      about: 'A fast red chase: many streaks, steps rushing outward and a tight, shallow staircase.',
      colors: ['#ff4a2a', '#4a0a0a', '#ffc24a'], speed: 1.4, params: { flow: 8, streaks: 50, stairHeight: 0.2, trackLength: 1.4 },
    },
    dream: {
      about: 'A soft violet dream: a wide still middle, few big steps and a gentle sway.',
      colors: ['#b78cff', '#2a1458', '#ffd9f6'], params: { clear: 2, stairHeight: 0.7, rays: 8, streaks: 6, tilt: -0.2, shade: 0.3 },
    },
    tight: {
      about: 'A tight lens: a small still middle with the tunnel closing right up to the subject.',
      params: { clear: 0.8, focalShift: 1.6, trackLength: 0.6, stairHeight: 0.25 },
    },
  },
  source: 'camera/vertigo-dolly',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
