import { defineEffect, ease, type Fx } from '../../core/index.ts';
import { closingBand } from '../../shapes/closing-band.ts';

type Param = 'length' | 'width' | 'cut' | 'rim' | 'hold' | 'glint' | 'angle';

function drawBand(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { length, width, cut, rim, hold, glint, angle } = fx.p as Record<Param, number>;
    const k = Math.sqrt(fx.intensity);
    const offset = (fx.rand.next() - 0.5) * 0.44;
    const peak = 0.48 - hold * 0.5;
    const release = peak + hold;
    const opening = (u: number) => ease.smooth(Math.max(0, Math.min(1, u / peak, (0.94 - u) / (0.94 - release))));
    const span = (u: number) => ease.outCubic(Math.max(0, Math.min(1, u / 0.19, (0.94 - u) / 0.21)));
    const reach = (u: number) => length * k * span(u);
    const height = (u: number) => width * k * (calm ? 0.58 : 1) * (0.08 * span(u) + 0.92 * opening(u));
    const travel = (u: number) => offset + (calm ? 0 : 1.5 * (ease.smooth(u) - 0.5));
    const glintLength = (u: number) => glint * ease.smooth(Math.min(1, opening(u) * 2.1));
    const surfaceHeight = (u: number) => height(u) + 0.16 * k * span(u);
    const geometry = {
      cut: (u: number) => cut * opening(u), rim,
      padding: (u: number) => surfaceHeight(u) / Math.max(0.0001, height(u)),
    };
    fx.shape(closingBand, {
      name: 'shadow', dur: fx.duration, size: [reach, surfaceHeight], rot: angle, glow: 0,
      color: 'secondary', color2: 'primary',
      p: { ...geometry, pass: 0, tone: fx.recoloured('shadow') ? 1 : 0.12 },
    });
    fx.shape(closingBand, {
      name: 'edges', dur: fx.duration, size: [reach, surfaceHeight], rot: angle, glow: 0,
      color: 'primary', color2: 'accent',
      p: { ...geometry, pass: 1, tone: fx.recoloured('edges') ? 1 : 0.72 },
    });
    fx.shape(closingBand, {
      name: 'glints', dur: fx.duration, size: [reach, surfaceHeight], rot: angle, glow: calm ? 0 : 0.22,
      color: 'accent', color2: 'primary',
      p: { ...geometry, pass: 2, travel, lightLength: glintLength },
    });
    fx.sound('whoosh', { volume: 0.34, pitch: 0.78 });
    fx.sound('whoosh', { at: release * fx.duration, volume: 0.23, pitch: 1.32 });
  };
}

export default defineEffect({
  id: 'shadow.closing-band',
  title: 'Widening shadow band',
  category: 'shadow',
  use: 'Centre on a target to open a sharp dark stripe across it and pinch the stripe shut after a shadow strike.',
  find: {
    en: ['sharp dark band widening closing', 'black stripe opens and shuts', 'shadow slit widening then snapping closed', 'expanding dark slash'],
    zh: ['锐利暗带张开再闭合', '黑色条纹变宽收拢', '暗影裂隙开合', '暗影斩击'],
  },
  events: ['attack.slash'],
  timing: 'once', duration: 1, extent: 2.3, extentMax: 3.25,
  kind: 'sweep', objects: [],
  params: {
    length: { default: 2.25, min: 1.4, max: 3.05, about: 'Half-length of the opening line in units.' },
    width: { default: 0.56, min: 0.32, max: 0.88, about: 'Half-width of the band at full opening in units.' },
    cut: { default: 0.12, min: -0.22, max: 0.22, about: 'Shear of the two end cuts as the edges separate.' },
    rim: { default: 0.22, min: 0.12, max: 0.32, about: 'Share of the half-width occupied by each bevel.' },
    hold: { default: 0.16, min: 0.04, max: 0.42, about: 'Seconds the two edges remain fully apart.' },
    glint: { default: 0.46, min: 0.22, max: 0.84, about: 'Length of each moving reflection as a share of the band.' },
    angle: { default: 0, min: -0.72, max: 0.72, about: 'Tilt of the entire stripe in radians.' },
  },
  variants: {
    razor: { about: 'A narrow diagonal cut snaps shut for a fast strike.', speed: 1.45, params: { angle: 0.51, width: 0.32, hold: 0.05, cut: 0.2, glint: 0.72 } },
    eclipse: { about: 'A wide violet shadow lingers across the target before sealing.', speed: 0.78, params: { width: 0.86, hold: 0.38, cut: 0, rim: 0.12 }, colors: ['#271141', '#0b091c', '#bb94ff'] },
    emberSeal: { about: 'A short downward slash closes between two broad ember rims.', params: { length: 1.65, angle: -0.36, cut: -0.17, rim: 0.24, glint: 0.3 }, parts: { edges: { colors: ['#bc361c', '#ff9532'] }, glints: { colors: '#ffdf82' } } },
  },
  build: drawBand(false),
  reduced: drawBand(true),
});
