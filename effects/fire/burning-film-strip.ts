import { defineEffect, fall, keys } from '../../core/index.ts';
import { filmGate } from '../../shapes/fire-burning-film-strip.ts';

export default defineEffect({
  id: 'fire.burning-film-strip',
  title: 'Burning film strip',
  category: 'fire',
  use: 'Place at the centre of a destroyed recording to burn through the perforated film one frame at a time, throwing sparks from the curling edge.',
  find: {
    en: ['film strip burning with sparks', 'burning filmstrip', 'celluloid catching fire', 'movie negative burns away', 'nitrate film sparks'],
    zh: ['电影胶片燃烧迸出火花', '胶卷烧毁', '胶片逐帧烧掉', '底片起火'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.1, extent: 2.35, extentMax: 3.1,
  kind: 'creep', objects: ['film'], elemental: true,
  params: {
    length: { default: 3.46, min: 2.4, max: 4.2, about: 'Length of the intact strip in world units.' },
    width: { default: 0.29, min: 0.21, max: 0.36, about: 'Width of the film relative to its length.' },
    frames: { default: 4, min: 3, max: 6, about: 'Number of exposures along the strip, with four perforations per frame on each edge.' },
    curl: { default: 0.08, min: -0.12, max: 0.16, about: 'Bend of the loose celluloid, negative to reverse the bow.' },
    burnTime: { default: 1.6, min: 1.12, max: 1.72, about: 'Seconds the fire takes to eat through the strip.' },
    flameHeight: { default: 0.19, min: 0.1, max: 0.29, about: 'Reach of the flame tips above and behind the live edge.' },
    sparks: { default: 72, min: 30, max: 124, about: 'Number of sparks shed along the burn.' },
    throw: { default: 2.6, min: 1.55, max: 3.6, about: 'Launch speed of the fastest sparks in units per second.' },
  },
  variants: {
    nitrate: { about: 'A fast flare of orange fire cuts through a short piece of highly flammable stock.', colors: ['#ff8629', '#913122', '#ffcf50', '#fff8c4'], params: { frames: 3, flameHeight: 0.28, burnTime: 1.14, sparks: 118 } },
    archive: { about: 'A curled sepia negative smoulders slowly with only a few flecks of gold.', colors: ['#dda252', '#64402b', '#f9d998'], params: { frames: 5, curl: 0.15, sparks: 32, flameHeight: 0.11, burnTime: 1.72 }, speed: 0.78 },
    coldPrint: { about: 'Blue flames cut into a reverse-curled panoramic print for a lost memory.', colors: ['#459eff', '#361e78', '#8dfff3'], params: { curl: -0.11, width: 0.23, frames: 3, throw: 3.4 }, parts: { cinders: { off: true } } },
  },
  build(fx) {
    const { length, width, frames, curl, burnTime, flameHeight, sparks, throw: speed } = fx.p;
    const size = length / 1.73 * Math.sqrt(fx.intensity);
    const front = (u: number) => -0.86 + 1.94 * (0.7*u + 0.3*u*u);
    const stock = { front, breadth: width, curl, frames: Math.round(frames) };
    fx.shape(filmGate, {
      name: 'film', size, dur: burnTime, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: stock,
    });
    fx.shape(filmGate, {
      name: 'flames', size, dur: burnTime, color: 'accent', color2: 'primary', color3: 'core', glow: 0.36,
      p: { ...stock, flame: 1, heat: flameHeight, strength: keys([0, 0.34], [0.09, 1], [0.85, 1], [1, 0]) },
    });
    // Sample the burning edge at ignition, not at the particle's current age.
    for (let i = 0; i < 16; i++) {
      const u = (i + 0.25) * 0.056;
      const x = front(u);
      const y = 0.21*x + curl*Math.sin(4*x + 0.4);
      const at = u*burnTime;
      const point: [number, number] = [x*size, (y + width*0.53*Math.sin(i*2.4))*size];
      const from = { shape: 'point' as const, at: point };
      fx.sprites({
        name: 'sparks', at, from, sprite: 'spark', count: sparks*fx.intensity/16, emit: burnTime*0.052,
        dir: 1.88, spread: 1.32, speed: [speed*0.48, speed], drag: 2.6, gravity: 3.6,
        life: [0.18, 0.4], size: [0.055, 0.092], aspect: [2, 4.2], sizeOver: fall(0.18),
        color: ['core', 'accent', 'primary'], glow: 0.65,
      });
      fx.sprites({
        name: 'cinders', at: at + 0.03, from, sprite: 'shard', count: 2*fx.intensity, dir: 2.8,
        spread: 1.45, speed: [0.46, 1.3], gravity: -1.7, drag: 2.1, life: [0.25, 0.47],
        size: [0.044, 0.092], sizeOver: fall(0), color: ['primary', 'secondary'], glow: 0.08,
      });
    }
    fx.sound('whoosh', { at: 0.04 });
    fx.feel({ shake: 0.07 });
  },
});
