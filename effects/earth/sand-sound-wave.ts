import { defineEffect, ease, fall, ramp } from '../../core/index.ts';
import { sandCompression } from '../../shapes/sand-compression.ts';

export default defineEffect({
  id: 'earth.sand-sound-wave',
  title: 'Sound wave spreading over sand',
  category: 'earth',
  use: 'Place at the source of a deep note or stomp to send pressure rings rolling across loose sand.',
  find: {
    en: ['sound wave spreading over sand', 'rolling sand sound wave', 'sonic sand ripples', 'desert resonance', 'sand shockwave'],
    zh: ['沙地声波扩散', '翻滚的沙浪', '沙漠音波', '沙粒共振', '沙地冲击波'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.48,
  extent: 3.35,
  extentMax: 4.2,
  kind: 'rings',
  objects: [],
  params: {
    radius: { default: 3, min: 2.1, max: 3.8, about: 'How far the first compression travels across the sand.' },
    count: { default: 3, min: 2, max: 4, about: 'Number of pressure crests in the sound.' },
    interval: { default: 0.19, min: 0.13, max: 0.23, about: 'Seconds between the crests leaving the source.' },
    width: { default: 0.105, min: 0.065, max: 0.15, about: 'Thickness of a heaped sand ridge relative to its reach.' },
    depth: { default: 0.67, min: 0.46, max: 0.96, about: 'Front to back reach of the sound on the ground.' },
    relief: { default: 0.8, min: 0.25, max: 1.5, about: 'How strongly the wave bends around patches of compacted sand.' },
    grains: { default: 68, min: 26, max: 118, about: 'Loose grains swept ahead of the first crest.' },
    pitchLine: { default: 0.045, min: 0.023, max: 0.078, about: 'Thickness of the clear ringing line above the sand.' },
  },
  variants: {
    rolling: {
      about: 'A slow train of heavy ochre ridges rolls over the dunes, scattering coarse sand.',
      colors: ['#eaa044', '#873f21', '#ffda78', '#fff3ce'],
      speed: 0.77, pitch: 0.75, params: { count: 4, width: 0.128, depth: 0.53, relief: 1.42, grains: 106, interval: 0.205 },
    },
    whisper: {
      about: 'Two fine, close ripples skim a small patch of pale sand for a quiet footfall.',
      colors: ['#f1d6ac', '#a77163', '#b9e7ed'],
      params: { radius: 2.2, count: 2, width: 0.068, interval: 0.14, grains: 30, pitchLine: 0.028 },
      volume: 0.45, shake: 0,
    },
    crystal: {
      about: 'A sharp high note sends bright turquoise circles across crystalline sand.',
      colors: ['#53efcf', '#26619a', '#d3fcff'],
      speed: 1.28, pitch: 1.4, params: { radius: 3.55, depth: 0.92, relief: 0.3, pitchLine: 0.073, grains: 46 },
    },
  },
  reduced(fx) {
    const p = fx.p;
    for (const r of [0.3, 0.58]) {
      fx.shape(sandCompression, {
        name: 'ridges', space: 'ground', dur: 1.3, size: p.radius * Math.sqrt(fx.intensity),
        color: fx.recoloured('ridges') ? 'primary' : 'gold', color2: 'secondary', color3: 'accent', glow: 0,
        p: { radius: ramp(r, r + 0.14, ease.out), depth: p.depth, relief: p.relief,
          width: u => p.width * Math.min(1, u * 5) * fall(0.46)(u) },
        alpha: fx.look.solid > 0 ? 1 : fall(0.55),
      });
    }
    fx.sound('hit', { pitch: 0.64, volume: 0.62 });
  },
  build(fx) {
    const p = fx.p;
    const k = Math.sqrt(fx.intensity);
    const count = Math.round(p.count);
    const reach = p.radius * k;
    const sand = fx.recoloured('ridges') ? 'primary' : 'gold';
    const flight = 1.36 - (count - 1) * p.interval;
    for (let i = 0; i < count; i++) {
      const at = i * p.interval;
      const span = reach * (1 - 0.085 * i);
      const radius = (u: number) => 0.065 + 0.79 * ease.out(u);
      const envelope = (u: number) => Math.min(1, 0.2 + u * 9) * fall(0.52, ease.out)(u);
      fx.shape(sandCompression, {
        name: 'ridges', space: 'ground', at, dur: flight, size: span * 1.15,
        color: sand, color2: 'secondary', color3: fx.recoloured('ridges') ? 'accent' : 'core', glow: 0,
        p: { radius, width: u => p.width * envelope(u), relief: p.relief, depth: p.depth, grit: 46 - i * 4 },
        alpha: fx.look.solid > 0 ? 1 : fall(0.55),
      });
      // A clean line leads the uneven bank. The gap in its wake separates each echo.
      fx.ribbon({
        name: 'pressure', space: 'ground', at, dur: flight,
        path: (s, u) => {
          const a = s * Math.PI * 2;
          const r = span * 1.15 * (radius(u) + 0.92 * p.width * envelope(u));
          return [Math.cos(a) * r, Math.sin(a) * r * p.depth];
        },
        head: 1, tail: 0, color: ['accent', 'core', 'accent'], glow: 0.45,
        width: u => p.pitchLine * k * envelope(u) * (1.55 - 0.14 * i),
      });
    }
    fx.sprites({
      name: 'grains', space: 'ground', sprite: 'mote', count: p.grains * fx.intensity,
      emit: 0.095, life: [flight * 0.56, flight * 0.96], speed: [1.56 * reach / flight, 2.26 * reach / flight],
      drag: 1.85 / flight, size: [0.027 * k, 0.066 * k], aspect: [0.85, 1.4],
      sizeOver: fall(0.45), color: ['core', fx.recoloured('grains') ? 'primary' : 'gold', 'secondary'], glow: 0.08,
    });
    fx.sprites({
      name: 'spindrift', sprite: 'shard', count: 0.42 * p.grains * fx.intensity,
      at: 0.035, emit: 0.14, life: [0.28, 0.61], dir: Math.PI / 2, spread: 1.45,
      speed: [0.7 * reach, 1.55 * reach], gravity: 4.6 * reach, drag: 1.25,
      size: [0.028 * k, 0.067 * k], aspect: [1.1, 1.8], sizeOver: ramp(1, 0, ease.in),
      color: ['primary', 'accent', 'secondary'], glow: 0,
    });
    fx.feel({ shake: 0.09 });
    fx.sound('hit', { pitch: 0.64, volume: 0.62 });
  },
});
