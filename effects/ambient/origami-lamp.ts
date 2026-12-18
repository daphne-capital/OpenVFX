import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';
import { lampShine, paperCrane, readingLamp } from '../../shapes/origami-lamp.ts';

type Param = 'count' | 'radius' | 'depth' | 'span' | 'beats' | 'lampSize' | 'shade' | 'reach';

function flight(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { count, radius, depth, span, beats, lampSize, shade, reach } = fx.p as Record<Param, number>;
    const k = Math.sqrt(fx.intensity);
    const start = fx.rand.range(0, TAU);
    const pulse = (u: number) => Math.cos(TAU * u * (calm ? 1 : 3) + start);
    const warmth = fx.recoloured('lamp') ? 'primary' : 'gold';
    fx.shape(lampShine, {
      name: 'light', pos: [0, 0.18*k], color: fx.recoloured('light') ? 'primary' : 'gold', color2: 'core',
      size: u => k * reach * (1 + (calm ? 0.012 : 0.045)*pulse(u)), glow: 0.65,
      p: { flat: fx.look.solid > 0 ? 1 : 0 }, close: { size: keys([0,1], [0.63,0]) },
    });
    fx.shape(readingLamp, {
      name: 'lamp', size: k * lampSize, color: warmth, color2: 'secondary', color3: 'core',
      p: { width: shade, heat: u => 0.94 + 0.13*pulse(u) },
      close: { size: keys([0,1], [0.28,1], [0.81,0]) },
    });

    const n = Math.max(2, Math.round(count * Math.pow(fx.intensity, 0.35)));
    for (let i = 0; i < n; i++) {
      const phase = start + TAU * (i + fx.rand.range(-0.07, 0.07)) / n;
      const fold = fx.rand.range(0, TAU);
      const lane = k * radius * fx.rand.range(0.95, 1.04);
      const angle = (u: number) => phase + (calm ? 0.04 * Math.sin(TAU*u) : TAU*u);
      const flap = (u: number) => Math.sin(fold + TAU * u * (calm ? 1 : Math.round(beats)));
      const size = k * span * fx.rand.range(0.94, 1.05);
      fx.shape(paperCrane, {
        name: 'cranes', color: 'accent', color2: 'secondary', color3: i % 2 ? 'primary' : 'core',
        pos: u => [lane * Math.cos(angle(u)), k*0.13 + lane*depth*Math.sin(angle(u)) + size*0.09*flap(u)],
        size: u => size * (1 - 0.15*Math.sin(angle(u))),
        rot: u => -0.22*Math.sin(2*angle(u)) + (calm ? 0.018 : 0.075)*flap(u),
        p: {
          yaw: u => -Math.tanh(2.4*Math.sin(angle(u))),
          bank: u => Math.cos(angle(u)), beat: u => calm ? 0.3 + 0.1*flap(u) : flap(u),
        },
        close: { size: keys([0,1], [0.14,0.97], [0.55 + 0.18*i/n,0]) },
      });
    }
    fx.sound('sweep', { loop: true, volume: calm ? 0.035 : 0.07, pitch: 1.32 });
  };
}

export default defineEffect({
  id: 'ambient.origami-lamp', title: 'Origami birds circling a warm lamp', category: 'ambient',
  use: 'Place at the centre of a reading lamp to bring a flock of folded paper cranes to life around its shade.',
  find: {
    en: ['origami birds circling warm lamp', 'folded paper cranes', 'paper birds flying around a light', 'enchanted reading lamp'],
    zh: ['纸鹤环绕暖灯', '折纸鸟绕灯飞舞', '台灯暖光', '飞舞的千纸鹤'],
  },
  events: ['ambient.fireflies'], timing: 'loop', duration: 6, release: 0.65,
  kind: 'flock', objects: ['lamp'], extent: 2.95, extentMax: 3.85,
  params: {
    count: { default: 5, min: 2, max: 7, about: 'Number of cranes sharing the orbit.' },
    radius: { default: 2.1, min: 1.65, max: 2.65, about: 'Horizontal radius of the flight path.' },
    depth: { default: 0.77, min: 0.57, max: 0.89, about: 'Height of the orbit relative to its width.' },
    span: { default: 0.73, min: 0.48, max: 0.83, about: 'Size of each folded paper bird.' },
    beats: { default: 7, min: 3, max: 12, about: 'Wing beats per circuit, rounded to whole beats.' },
    lampSize: { default: 1.16, min: 0.79, max: 1.42, about: 'Height of the lamp and pedestal together.' },
    shade: { default: 1, min: 0.7, max: 1.35, about: 'Flare of the pleated lampshade.' },
    reach: { default: 1.78, min: 1.24, max: 2.35, about: 'Distance the light spreads from the bulb.' },
  },
  variants: {
    duet: { about: 'Two broad-winged cranes glide slowly past a low bedside lamp.', speed: 0.73, params: { count: 2, span: 0.83, beats: 4, lampSize: 0.9 } },
    festival: { about: 'A quick flock in vermilion and pink wheels around a wide golden shade.', colors: ['#ffc452','#ba354b','#ff8291'], speed: 1.25, params: { count: 7, radius: 2.55, span: 0.52, shade: 1.3 } },
    moonlight: { about: 'A high orbit of blue cranes frames a narrow silver reading light.', colors: ['#98eaff','#414491','#a292ee'], params: { depth: 0.84, shade: 0.75, reach: 2.27, count: 4 } },
  },
  build: flight(false), reduced: flight(true),
});
