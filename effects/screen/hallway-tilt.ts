import { defineEffect, ease } from '../../core/index.ts';
import { hallPitch, hallTrim, hallLamps, hallFalloff } from '../../shapes/screen-hallway-tilt.ts';

const duration = 4;
const smooth = (t: number): number => ease.smooth(Math.min(1, Math.max(0, t)));

// Keep the optical centre on the same vertical throughout the move. A short
// pause separates looking down from easing back to the original framing.
function framing(depth: number, arrival: number, intensity: number, shade: number) {
  const pitch = (u: number) => depth * Math.min(1.22, Math.sqrt(intensity)) * smooth(u / arrival) * smooth((1 - u) / 0.32);
  const alpha = (u: number) => smooth(u / 0.16) * smooth((1 - u) / 0.22) * Math.min(1, 0.84 * Math.sqrt(intensity));
  const edges = { name: 'lens', color: 'secondary', color2: 'primary', color3: 'accent', alpha, p: { pitch, shade } } as const;
  return { pitch, alpha, edges };
}

export default defineEffect({
  id: 'screen.hallway-tilt',
  title: 'Gentle hallway camera tilt',
  category: 'screen',
  use: 'Play over the view at a level entrance to tip the camera gently down the hall and back, with objects off for an existing corridor.',
  find: {
    en: ['gentle camera tilt down hallway', 'slow tilt down', 'corridor camera pitch', 'look down the hall', 'smooth downward camera move', 'hallway establishing shot'],
    zh: ['走廊镜头缓缓下摇', '镜头轻轻俯视', '长廊运镜', '镜头向下倾斜', '缓慢下摇镜头'],
  },
  events: ['level.start'],
  timing: 'once', duration, extent: 1,
  kind: 'jolt', objects: ['rails', 'wallLights'], needs: ['scene-image'],
  params: {
    pitch: { default: 0.115, min: 0.045, max: 0.17, about: 'Downward sightline travel as a fraction of the half-height of the frame.' },
    arrival: { default: 0.54, min: 0.33, max: 0.66, about: 'Share of the shot spent easing into the low angle before holding it.' },
    span: { default: 1, min: 0.72, max: 1.35, about: 'Width of the corridor relative to its height.' },
    spacing: { default: 0.68, min: 0.4, max: 1.1, about: 'Depth between neighbouring pairs of wall lights.' },
    length: { default: 0.36, min: 0.15, max: 0.64, about: 'Length of each strip of light down its wall panel.' },
    weight: { default: 1, min: 0.62, max: 1.85, about: 'Thickness of the trim, panel edges and sconces.' },
    shade: { default: 0.22, min: 0.08, max: 0.48, about: 'Strength of the lens tint at the corners.' },
  },
  variants: {
    nightWatch: { about: 'A lingering, shallow look along a narrow blue passage.', speed: 0.74, colors: ['#649ce7', '#2a407b', '#72f7e8'], params: { pitch: 0.055, span: 0.76, shade: 0.38, length: 0.19 } },
    grandLobby: { about: 'Long brass sconces frame a broad, measured look across a lobby floor.', colors: ['#ffc666', '#995438', '#fff1ae'], params: { span: 1.28, weight: 1.65, spacing: 0.45, length: 0.58, arrival: 0.62 } },
    floorClue: { about: 'Dip earlier and farther to hold on a clue below eye level.', params: { pitch: 0.17, arrival: 0.35, spacing: 0.95, weight: 0.76, shade: 0.14 }, speed: 1.2 },
  },
  build(fx) {
    const { pitch: depth, arrival, span, spacing, length, weight, shade } = fx.p;
    const { pitch, alpha, edges } = framing(depth, arrival, fx.intensity, shade);
    fx.post(hallPitch, { name: 'lens', fallback: 'none', p: { pitch } });
    fx.post(hallFalloff, edges);
    fx.post(hallTrim, { name: 'rails', color: 'primary', color2: 'secondary', color3: 'accent', alpha, p: { pitch, span, weight, spacing } });
    fx.post(hallLamps, { name: 'wallLights', color: 'accent', color2: 'secondary', color3: 'primary', alpha, p: { pitch, span, spacing, length, weight } });
    fx.sound('whoosh', { at: 0.18, volume: 0.14, pitch: 0.68 });
  },
  reduced(fx) {
    const { arrival, span, spacing, length, weight, shade } = fx.p;
    const { pitch, alpha, edges } = framing(0, arrival, fx.intensity, shade);
    fx.post(hallFalloff, edges);
    fx.post(hallTrim, { name: 'rails', color: 'primary', color2: 'secondary', color3: 'accent', alpha, p: { pitch, span, weight, spacing } });
    fx.post(hallLamps, { name: 'wallLights', color: 'accent', color2: 'secondary', color3: 'primary', alpha, p: { pitch, span, spacing, length, weight } });
    fx.sound('whoosh', { at: 0.18, volume: 0.14, pitch: 0.68 });
  },
});
