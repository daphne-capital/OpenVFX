import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { ballCap, pushIn } from '../../shapes/spinning-cap-zoom.ts';

const params = {
  zoomDepth: { default: 0.32, min: 0.12, max: 0.5, about: 'Extra magnification at the close-up, as a fraction of the starting view.' },
  approach: { default: 0.52, min: 0.33, max: 0.62, about: 'Fraction of the shot spent pushing in before the camera holds.' },
  turns: { default: 1.35, min: 0.45, max: 2.2, about: 'Number of revolutions before the visor settles facing right.' },
  radius: { default: 1.32, min: 0.96, max: 1.49, about: 'Half-size of the cap artwork at the closest point.' },
  bill: { default: 1, min: 0.82, max: 1.09, about: 'Length of the projecting visor relative to the crown.' },
  crown: { default: 1, min: 0.82, max: 1.22, about: 'Height of the stitched panels above the sweatband.' },
  aperture: { default: 1.48, min: 1.28, max: 1.85, about: 'Half-width between opposite viewfinder corners.' },
  stroke: { default: 0.078, min: 0.045, max: 0.115, about: 'Width of the viewfinder marks and spinning brush trails.' },
};

function smooth(t: number) {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
}

function shot(calm: boolean) {
  return function build(fx: Fx<keyof typeof params>) {
    const { zoomDepth, approach, turns, radius, bill, crown, aperture, stroke } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const tilt = fx.rand.range(-0.19, 0.08);
    const phase = fx.rand.range(0, Math.PI);
    const close = (u: number) => smooth(u / approach);
    const release = (u: number) => 1 - smooth((u - 0.76) / 0.22);
    const visible = (u: number) => smooth(u / 0.13) * release(u);
    const push = (u: number) => close(u) * release(u);
    const remaining = (u: number) => Math.pow(1 - Math.min(1, u / (approach + 0.12)), 1.8);
    const spin = (u: number) => tilt - (calm ? 0.12 : turns * 2 * Math.PI) * remaining(u);
    const reach = (u: number) => k * aperture * (1 + (calm ? 0.03 : zoomDepth) * (close(u) - 0.65));
    const weight = stroke * k;

    if (!calm) {
      fx.post(pushIn, { name: 'zoom', anchored: true, fallback: 'none',
        p: { magnification: u => 1 + zoomDepth * push(u) } });
    }
    // A calibrated mark on each edge expands with the image even without a scene texture.
    const finish = (u: number) => 1 - smooth((u - 0.78) / 0.14);
    for (const sign of [-1, 1]) {
      for (const vertical of [false, true]) {
        fx.ribbon({ name: 'zoom', segments: 12, alpha: finish,
          width: u => weight * visible(u) * (vertical ? 0.88 : 1.05),
          taper: s => 0.65 + 0.35 * Math.sin(Math.PI * s),
          path: (s, u) => {
            const r = reach(u);
            const along = (s - 0.5) * r * (0.22 + 0.24 * close(u));
            const tick = r * 0.065 * Math.max(0, 1 - 6 * Math.abs(s - 0.5));
            return vertical ? [sign * (r - tick), along] : [along, sign * (0.77 * r - tick)];
          }, color: ['secondary', 'accent', 'core', 'primary', 'secondary'], glow: 0.18 });
      }
    }
    // The four corners travel with the crop, including on hosts without a scene texture.
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      fx.ribbon({ name: 'focus', segments: 12, alpha: finish, width: u => weight * visible(u),
        path: (s, u) => {
          const r = reach(u);
          const leg = (0.32 + 0.12 * (1 - close(u))) * release(u);
          return [sx * r * (1 - leg * Math.max(0, 1 - 2*s)), sy * r * (0.77 - leg * Math.max(0, 2*s - 1))];
        },
        color: ['secondary', 'primary', 'core', 'accent'], glow: 0.22 });
    }
    for (let i = 0; i < 3; i++) {
      const start = phase + i * 2 * Math.PI / 3;
      const length = fx.rand.range(1.05, 1.68);
      fx.ribbon({ name: 'spinTrails', segments: 28, alpha: u => 1 - smooth((u - approach) / 0.16),
        width: u => weight * (calm ? 0.64 : 1.4) * visible(u) * (1 - smooth((u - approach + 0.06) / 0.21)),
        taper: s => Math.sin(Math.PI * s) * (0.35 + s),
        path: (s, u) => {
          const angle = start + spin(u) + length * (s - 1);
          const r = reach(u) * (0.73 + 0.18 * (1 - s));
          return [r * Math.cos(angle), 0.81 * r * Math.sin(angle)];
        }, color: ['secondary', 'accent', 'core'], glow: 0.36 });
    }
    fx.shape(ballCap, { name: 'cap', color: 'primary', color2: 'secondary', color3: 'accent',
      size: u => k * radius * visible(u) * (calm ? 0.94 : 0.32 + 0.68 * close(u)),
      rot: spin, p: { bill, crown }, glow: 0 });
    fx.sound('sweep', { volume: 0.42, pitch: 0.9 });
    fx.sound('pop', { at: fx.duration * approach, volume: 0.29, pitch: 1.4 });
  };
}

export default defineEffect({
  id: 'screen.spinning-cap-zoom', title: 'Spinning cap zoom', category: 'screen',
  use: 'Place at the focal point of an item reveal to zoom in on a spinning baseball cap and hold the close-up.',
  find: {
    en: ['camera zoom spinning cap', 'spinning baseball cap', 'hat spin close-up', 'zoom in on hat', 'cap reveal'],
    zh: ['镜头推近旋转的帽子', '棒球帽旋转特写', '鸭舌帽展示', '镜头放大帽子'],
  },
  events: ['ui.confirm'], timing: 'once', duration: 1.65, extent: 1.8, extentMax: 2.35,
  kind: 'jolt', objects: ['cap'], needs: ['scene-image'], params,
  variants: {
    slowHold: { about: 'Slowly zoom in and hold on the game’s own subject with only the viewfinder showing.',
      speed: 0.43, parts: { cap: { off: true }, spinTrails: { off: true } },
      params: { approach: 0.46, zoomDepth: 0.4, aperture: 1.43, stroke: 0.104 } },
    snapSpin: { about: 'Whip a tall, short-billed cap into a tight close-up for a fast reward reveal.',
      speed: 1.32, params: { approach: 0.39, turns: 1.9, radius: 1.48, bill: 0.84, crown: 1.19, zoomDepth: 0.46 },
      colors: ['#ed513b', '#641836', '#ffda72'] },
    halfTurn: { about: 'Give a low, wide visor a lazy half turn inside a roomy frame for a product shot.',
      speed: 0.78, params: { turns: 0.5, crown: 0.85, bill: 1.08, stroke: 0.085, aperture: 1.75, approach: 0.6 },
      colors: ['#39d2bb', '#113860', '#eef89b'] },
  },
  build: shot(false), reduced: shot(true),
});
