import { clamp01, defineEffect, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { dialogueBubble, dialogueFrame, dialoguePan, dialoguePortrait } from '../../shapes/screen-dialogue-camera-shift.ts';

type Controls = 'spacing' | 'travel' | 'panTime' | 'portrait' | 'balloon' | 'syllables' | 'arm' | 'weight';
const duration = 2.6;

function smooth(x: number): number {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

function shot(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { spacing, travel, panTime, portrait, balloon, syllables, arm, weight } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, TAU);
    const start = 0.5 - panTime / 2;
    const change = (u: number) => smooth((u - start) / panTime);
    const side = (u: number) => change(u) * 2 - 1;
    const show = (u: number) => smooth(u / 0.127) * smooth((0.933 - u) / 0.137);
    const push = (u: number) => calm ? 0 : smooth(u / 0.21) * smooth((0.965 - u) / 0.205);
    const distance = spacing * k;
    const truck = (u: number) => distance * travel * push(u) * side(u);
    const size = (u: number) => portrait * k * show(u);
    const targetX = (u: number) => distance * side(u) - truck(u);
    const lift = -0.16 * k;

    if (!calm) {
      fx.post(dialoguePan, {
        name: 'focus', fallback: 'none',
        p: { crop: u => push(u) * travel * 0.32, side: u => side(u) * 0.86 },
      });
    }
    for (const seat of [-1, 1]) {
      const active = (u: number) => (1 + seat * side(u)) * 0.5;
      const x = (u: number) => seat * distance - truck(u);
      const beat = (u: number) => u * syllables * TAU + phase;
      const focusSize = (u: number) => size(u) * (calm ? 0.85 : 0.71 + 0.33 * active(u));
      fx.shape(dialoguePortrait, {
        name: seat < 0 ? 'firstSpeaker' : 'secondSpeaker',
        size: focusSize, pos: u => [x(u), lift],
        color: seat < 0 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
        p: { facing: -seat, focus: active,
          voice: u => active(u) * (calm ? 0.48 : 0.5 + 0.5 * Math.sin(beat(u))) },
      });
      const speak = (u: number) => smooth((active(u) - 0.54) / 0.4);
      fx.shape(dialogueBubble, {
        name: 'speech', color: seat < 0 ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
        pos: u => [x(u) - seat * size(u) * 0.46, lift + (1.07 + 0.8 * balloon) * size(u)],
        size: u => size(u) * balloon * speak(u) * smooth((show(u) - 0.32) / 0.56),
        p: { facing: -seat, beat: calm ? phase : beat },
      });
      // In the calm shot the two stationary frames trade emphasis without crossing the screen.
      if (calm) {
        fx.shape(dialogueFrame, {
          name: 'focus', color: 'primary', color2: 'accent', color3: 'secondary',
          pos: [seat * distance, lift], size: u => size(u) * 1.02 * smooth((active(u) - 0.4) / 0.55),
          p: { arm, weight },
        });
      }
    }
    if (!calm) {
      fx.shape(dialogueFrame, {
        name: 'focus', color: 'primary', color2: 'accent', color3: 'secondary',
        pos: u => [targetX(u), lift], size: u => size(u) * (1.13 + 0.15 * (1 - side(u) ** 2)),
        p: { arm: u => arm * (0.48 + 0.52 * side(u) ** 2), weight },
      });
    }
    fx.signal('reply', duration * (0.5 + panTime * 0.35));
    fx.sound('whoosh', { at: start * duration, volume: 0.19, pitch: 0.92 });
  };
}

export default defineEffect({
  id: 'screen.dialogue-camera-shift',
  title: 'Dialogue camera shift',
  category: 'screen',
  use: 'Play between two speakers to push in on the first line, pan to the reply and pull back; use objects: false for your own actors.',
  find: {
    en: ['camera shifts between speakers', 'dialogue camera pan', 'switch focus to the speaker', 'two shot conversation', 'camera tracks the reply', 'speaker handoff'],
    zh: ['对话镜头切换', '镜头在说话者之间移动', '双人对话运镜', '镜头转向说话的人', '镜头横移'],
  },
  events: ['ui.select'], timing: 'once', duration,
  extent: 2.48, extentMax: 3.24,
  kind: 'jolt', objects: ['firstSpeaker', 'secondSpeaker'], needs: ['scene-image'],
  params: {
    spacing: { default: 1.02, min: 0.9, max: 1.31, about: 'Distance from the middle to each speaker in the opening two-shot.' },
    travel: { default: 0.58, min: 0.24, max: 0.79, about: 'Share of the distance to each speaker covered by the camera.' },
    panTime: { default: 0.29, min: 0.16, max: 0.48, about: 'Share of the shot spent moving from the question to the reply.' },
    portrait: { default: 0.975, min: 0.66, max: 1.08, about: 'Half-height of the framed close-up, in effect units.' },
    balloon: { default: 0.61, min: 0.39, max: 0.78, about: 'Size of each speech balloon relative to its speaker.' },
    syllables: { default: 8, min: 4, max: 12, about: 'Number of speech beats across the two lines.' },
    arm: { default: 0.33, min: 0.18, max: 0.58, about: 'Length of the viewfinder corners relative to the frame radius.' },
    weight: { default: 0.056, min: 0.032, max: 0.088, about: 'Thickness of the focus marks around the current speaker.' },
  },
  variants: {
    retort: { about: 'Snap across to a quick reply with bold, tight framing.', speed: 1.45, params: { travel: 0.78, panTime: 0.17, weight: 0.083, syllables: 12 }, colors: ['#ff845c', '#492347', '#ffcd57'] },
    interview: { about: 'Hold a wide two-shot with a gentle drift and no speech balloons.', speed: 0.82, params: { spacing: 1.24, travel: 0.26, panTime: 0.46, portrait: 0.76 }, parts: { speech: { off: true } } },
    aside: { about: 'Use a small violet speech cue without camera brackets for a quiet exchange.', colors: ['#b89aff', '#342863', '#5bdccf'], params: { balloon: 0.44, syllables: 5, portrait: 0.79 }, parts: { focus: { off: true } } },
  },
  build: shot(false), reduced: shot(true),
});
