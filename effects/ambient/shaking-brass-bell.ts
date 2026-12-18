import { defineEffect, keys } from '../../core/index.ts';
import { shakingBrassBell } from '../../shapes/shaking-brass-bell.ts';

type Fx = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function toll(fx: Fx, calm: boolean) {
  const { radius, swing, tempo, flare, grain, count, fall, scatter } = fx.p as Record<'radius' | 'swing' | 'tempo' | 'flare' | 'grain' | 'count' | 'fall' | 'scatter', number>;
  const scale = radius * Math.sqrt(fx.intensity);
  const beat = 0.19 / tempo;
  const arc = swing * (calm ? 0.18 : 1);
  const phase = (t: number) => (t - 0.05) * Math.PI / beat;
  const angle = (t: number) => arc * Math.sin(phase(t)) * Math.exp(-1.95*t);
  const grow = keys([0, 0], [0.09, 1.04], [0.15, 1], [0.76, 1], [0.85, 0.83], [0.95, 0]);
  const bodyTime = 1.4;
  const recoloured = fx.recoloured('bell');
  fx.shape(shakingBrassBell, {
    name: 'bell', dur: bodyTime, size: u => grow(u)*scale*1.36,
    color: recoloured ? 'primary' : 'gold', color2: 'secondary', color3: recoloured ? 'accent' : 'core', glow: 0,
    p: {
      swing: u => angle(u*bodyTime), flare, grain, tone: recoloured ? 1 : 0.29,
      strike: u => -arc*2.3*Math.sin(phase(u*bodyTime)-0.92)*Math.exp(-1.6*u*bodyTime),
      gleam: u => angle(u*bodyTime)*0.9,
    },
  });
  // The mouth crosses the origin twice per cycle; throw the grains along its tangent.
  for (let i = 0; i < 4; i++) {
    const at = 0.05 + beat*(1+i);
    const side = i % 2 ? 1 : -1;
    const amount = count * fx.intensity * (1-i*0.16);
    fx.sprites({
      name: 'dust', at, emit: 0.078, count: amount, sprite: 'mote',
      life: [0.34,0.62], dir: side === 1 ? 0 : Math.PI, spread: 1.8,
      speed: [0.24,scatter], drag: 0.7, gravity: fall, size: [0.032,0.074],
      color: fx.recoloured('dust') ? ['core','accent','secondary'] : ['core','gold','gold'],
      sizeOver: keys([0,0.6],[0.16,1],[0.7,0.86],[1,0]), glow: 0.08,
    });
    fx.sprites({
      name: 'powder', at, emit: 0.06, count: amount*0.3, sprite: 'puff',
      life: [0.24,0.47], dir: side === 1 ? Math.PI : 0, spread: 1.3,
      speed: [0.18,scatter*0.76], gravity: fall*0.84, drag: 1.4, size: [0.043,0.085],
      sizeOver: keys([0,0.3],[0.28,1],[0.55,0.82],[1,0]), alpha: 0.48, glow: 0,
      color: fx.recoloured('powder') ? ['secondary','accent','primary'] : ['gold','core','gold'],
    });
    fx.sound('chime' as Parameters<typeof fx.sound>[0], { at, volume: 0.65-i*0.12, pitch: 1.05-0.06*i });
  }
}

export default defineEffect({
  id: 'ambient.shaking-brass-bell',
  title: 'Shaking brass bell dropping dust',
  category: 'ambient',
  use: 'Play at the centre of a disused bell when a pull sets it ringing and shakes the dust loose.',
  find: {
    en: ['shaking brass bell dropping dust', 'dusty swinging bell', 'old bell toll', 'bell shedding powder'],
    zh: ['黄铜铃摇晃落灰', '古钟震落灰尘', '摇铃扬尘'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 1.78,
  extent: 1.49, extentMax: 1.88, center: [0,0.08],
  kind: 'spray', objects: ['bell'],
  params: {
    radius: { default: 1.03, min: 0.74, max: 1.26, about: 'Scale of the bell casting and the points where dust breaks free.' },
    swing: { default: 0.49, min: 0.2, max: 0.62, about: 'Initial swing angle in radians before the bell settles.' },
    tempo: { default: 1, min: 0.82, max: 1.32, about: 'Rate of the alternating strokes and dust releases.' },
    flare: { default: 0.22, min: 0.09, max: 0.31, about: 'Extra width of the flared skirt at the mouth.' },
    grain: { default: 0, min: 0, max: 1, about: 'Replace polished reflections with wood grain, with 0 for polished metal.' },
    count: { default: 17, min: 8, max: 32, about: 'Number of fine grains shed on the first stroke.' },
    fall: { default: 5.6, min: 3.2, max: 7.6, about: 'Weight of the dust as it settles below the lip.' },
    scatter: { default: 1.13, min: 0.56, max: 1.65, about: 'Sideways speed of dust leaving the hollow.' },
  },
  variants: {
    hollowWood: {
      about: 'A narrow hollow wooden bell knocks out sawdust in slower strokes.',
      colors: ['#bf7339','#58301f','#e9ad63','#ffe0a2'], params: { grain: 1, flare: 0.09, tempo: 0.85, count: 24, fall: 4 },
    },
    silverChime: {
      about: 'A small silver chime shakes quickly and sheds just a few pale flecks.',
      colors: ['#a8d9f4','#47629d','#d9f4ff','#ffffff'], params: { radius: 0.76, tempo: 1.32, count: 9, swing: 0.34 },
    },
    belfry: {
      about: 'A broad copper tower bell scatters heavy clouds of grit with each toll.',
      colors: ['#db7948','#76382b','#eda56a','#ffdea6'], params: { radius: 1.21, flare: 0.3, count: 31, fall: 7.3, scatter: 1.54 },
    },
  },
  build(fx) { toll(fx, false); },
  reduced(fx) { toll(fx, true); },
});
