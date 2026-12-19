import { defineEffect, keys } from '../../core/index.ts';
import { mirageBank, mountedShade } from '../../shapes/rider-mirage.ts';

export default defineEffect({
  id: 'shadow.rider-mirage', category: 'shadow', title: 'Dark riders blurred by heat',
  use: 'Play at the horizon as a distant mounted patrol appears through the hot air and fades back into it.',
  find: {
    en: ['dark riders blurred by heat', 'horsemen in a heat haze', 'mounted silhouettes', 'desert cavalry mirage', 'shimmering horses'],
    zh: ['热浪中模糊的黑衣骑手', '沙漠骑兵幻影', '骑马剪影', '热霾中的骑士'],
  },
  kind: 'figure', objects: ['riders'], events: ['spawn.enemy'],
  timing: 'once', duration: 3.2, extent: 3.65, extentMax: 4.8,
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of mounted figures crossing the haze.' },
    span: { default: 1, min: 0.76, max: 1.28, about: 'Width of the patrol and its pool of hot air.' },
    height: { default: 1.28, min: 1, max: 1.51, about: 'Scale of the nearest rider and horse.' },
    heat: { default: 1, min: 0.25, max: 1.85, about: 'Strength of the rising distortion, strongest at hoof level.' },
    pace: { default: 1.4, min: 0.65, max: 2.25, about: 'Canter cycles per second.' },
    drift: { default: 1.05, min: 0.35, max: 1.65, about: 'Distance the patrol travels to the right.' },
    depth: { default: 1.45, min: 1.12, max: 1.92, about: 'Vertical reach of the backlit air.' },
    streaks: { default: 7, min: 3, max: 12, about: 'Number of thin heat ripples across the hooves.' },
  },
  variants: {
    scouts: { about: 'Two large outriders advance slowly through clear air.', params: { count: 2, height: 1.5, pace: 0.8, heat: 0.36, span: 0.84 } },
    charge: { about: 'A full line of horsemen races through a shallow dusty band.', params: { count: 5, span: 1.24, drift: 1.62, pace: 2.2, depth: 1.16 }, speed: 1.25 },
    fever: { about: 'A deep, turbulent mirage almost swallows the distant patrol.', params: { heat: 1.8, height: 1.04, depth: 1.9, streaks: 12 }, hue: 75 },
  },
  build(fx) {
    const { count, span, height, heat, pace, drift, depth, streaks } = fx.p as Record<
      'count' | 'span' | 'height' | 'heat' | 'pace' | 'drift' | 'depth' | 'streaks', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const phase = fx.rand.next()*6.283;
    const bend = heat*(calm ? 0.42 : 1);
    const air = (u: number) => phase + u*(calm ? 3 : 22);
    const appear = keys([0, 0], [0.08, 0.83], [0.18, 1], [0.76, 1], [0.89, 0.73], [0.98, 0]);
    const width = 3.62*span*k;
    fx.shape(mirageBank, {
      name: 'haze', dur: 3.2, size: [u => width*appear(u), u => depth*k*appear(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.16,
      p: { air, heat: bend },
    });
    const n = Math.round(count);
    const rise = keys([0, 0], [0.13, 1], [0.78, 1], [0.97, 0]);
    for (let i = 0; i < n; i++) {
      // Place both wings before the vanguard so nearer horses occlude the far ones.
      const place = (i%2 === 0 ? -1 : 1)*(1-2*Math.floor(i/2)/(n-1));
      const far = Math.abs(place);
      const scale = height*k*Math.min(1,3.45/n)*Math.sqrt(span)*(1-0.24*far+0.055*fx.rand.next());
      const reach = n === 2 ? 1.04 : 1.65+0.15*(n-3);
      const stride = fx.rand.next()*6.283;
      const at = 0.16+0.21*far;
      const dur = 2.87-0.32*far;
      fx.shape(mountedShade, {
        name: 'riders', at, dur, size: u => scale*rise(u),
        pos: u => [k*(place*span*reach*(0.68+0.32*rise(u)) + (u-0.5)*drift*(calm ? 0.18 : 1)),
          k*(0.23*far-0.09-0.37*(1-rise(u)))],
        color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
        p: { gait: u => stride + u*dur*pace*(calm ? 0.68 : 6.283), air: u => air(u)+place*4,
          heat: bend*(0.81+0.35*far), shade: fx.recoloured('riders') ? 0.68 : 0.075+0.12*far },
      });
    }
    const lines = Math.round(streaks);
    for (let i = 0; i < lines; i++) {
      const x = (fx.rand.next()-0.5)*width*1.1;
      const y = k*(-0.9+0.66*(i+0.5)/lines);
      const len = width*(0.17+0.21*fx.rand.next());
      const wave = phase+6.283*fx.rand.next();
      fx.ribbon({
        name: 'ripples', at: 0.12+0.24*fx.rand.next(), dur: 2.76,
        path: (s,u) => [appear(u)*(x+len*(2*s-1)+k*0.15*Math.sin(air(u)*0.45+wave)),
          appear(u)*(y+k*bend*(0.045*Math.sin(air(u)*0.54+wave)+0.018*Math.sin(s*9+air(u)+wave)))],
        width: u => k*appear(u)*(0.028+0.047*(1-i/lines))*(0.9+0.3*Math.cos(air(u)+wave)),
        taper: s => Math.sin(Math.PI*s), color: ['secondary','accent','primary'], glow: 0.24,
      });
    }
    for (let t = 0.42; t < 2.74; t += 1/pace) {
      fx.sound('hit', { at: t, pitch: 0.55, volume: 0.12 });
      fx.sound('hit', { at: t+0.18/pace, pitch: 0.68, volume: 0.075 });
    }
  },
});
