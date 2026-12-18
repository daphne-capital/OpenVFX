import { defineEffect, keys } from '../../core/index.ts';
import { grillBars, grillHeat } from '../../shapes/grill-ring.ts';

function burner(radius: number, width: number, beats: number, ports: number, gap: number,
  bars: number, gauge: number, intensity: number, calm: boolean) {
  const size = radius / 0.77 * Math.sqrt(intensity);
  const cycles = calm ? 1 : Math.round(beats);
  const pulse = (u: number) => {
    const heat = (0.5 - 0.5 * Math.cos(u * cycles * 2 * Math.PI)) ** 1.5;
    return calm ? 0.4 + 0.18 * heat : heat;
  };
  const follow = (u: number) => pulse(u - 0.105 / cycles);
  const close = { size: keys([0, 1], [0.18, 0.97], [0.68, 0.22], [0.88, 0], [1, 0]) };
  const base = { space: 'ground' as const, size, close };
  return {
    grate: { ...base, name: 'grate', color: 'secondary' as const, color3: 'core' as const,
      p: { bars: Math.round(bars), gauge, heat: follow } },
    ports: { ...base, name: 'ports', glow: 0.42, color2: 'secondary' as const,
      p: { radius: 0.633, width: (u: number) => 0.058 + 0.042 * pulse(u), ports: Math.round(ports), gap, heat: pulse } },
    coil: { ...base, name: 'coil', glow: 0.52, color2: 'secondary' as const, color3: 'core' as const,
      p: { radius: (u: number) => 0.754 + 0.032 * follow(u), width: (u: number) => width * (0.63 + 0.47 * follow(u)), heat: follow } },
  };
}

export default defineEffect({
  id: 'ambient.grill-ring',
  title: 'Pulsing amber grill ring',
  category: 'ambient',
  use: 'Place this breathing heat ring over the center of a grill to show that its burner is on.',
  find: {
    en: ['pulsing amber grill ring', 'barbecue grate glow', 'hot burner circle', 'cooking station heat indicator', 'gas stove ring'],
    zh: ['琥珀色脉动烤架光环', '烧烤炉发光', '炉灶火圈', '烤网加热提示'],
  },
  events: ['fire.burn'],
  timing: 'loop',
  duration: 3,
  release: 0.48,
  extent: 1.46,
  extentMax: 2.1,
  kind: 'rings',
  objects: ['grate'],
  params: {
    radius: { default: 1.12, min: 0.72, max: 1.6, about: 'Radius of the outer heating coil in world units.' },
    width: { default: 0.105, min: 0.07, max: 0.145, about: 'Thickness of the glowing coil at full heat.' },
    beats: { default: 2, min: 1, max: 4, about: 'Number of complete heat pulses in three seconds.' },
    ports: { default: 18, min: 8, max: 28, about: 'Number of short gas ports just inside the rim.' },
    gap: { default: 0.32, min: 0.16, max: 0.48, about: 'Fraction of each burner segment left open between ports.' },
    bars: { default: 7, min: 4, max: 10, about: 'Number of parallel rails across the cooking grate.' },
    gauge: { default: 0.056, min: 0.036, max: 0.076, about: 'Thickness of the metal rails relative to the ring.' },
  },
  variants: {
    simmer: { about: 'A small slow burner with eight long slots for a low simmer.', scale: 0.75, params: { beats: 1, ports: 8, width: 0.073, bars: 5 }, colors: ['#f08032', '#a23317', '#ffc15e'] },
    sear: { about: 'A wide, rapidly pulsing red coil for high heat.', params: { beats: 4, ports: 24, width: 0.14, gauge: 0.056 }, colors: ['#ff491e', '#a91c11', '#ffcd56'] },
    gas: { about: 'Blue flame ports around an open center for a stove with its own grate.', parts: { grate: { off: true } }, params: { ports: 26, gap: 0.47, beats: 3 }, colors: ['#36afff', '#4146d5', '#9efeff'] },
  },
  build(fx) {
    const { radius, width, beats, ports, gap, bars, gauge } = fx.p as Record<'radius' | 'width' | 'beats' | 'ports' | 'gap' | 'bars' | 'gauge', number>;
    const layers = burner(radius, width, beats, ports, gap, bars, gauge, fx.intensity, false);
    fx.shape(grillBars, { ...layers.grate, color2: fx.recoloured('grate') ? 'primary' : 'gold' });
    fx.shape(grillHeat, { ...layers.ports, color: fx.recoloured('ports') ? 'accent' : 'gold', color3: 'core' });
    fx.shape(grillHeat, { ...layers.coil, color: fx.recoloured('coil') ? 'primary' : 'gold', color3: fx.recoloured('coil') ? 'accent' : 'core' });
    fx.sound('hit', { volume: 0.12, pitch: 0.7 });
  },
  reduced(fx) {
    const { radius, width, beats, ports, gap, bars, gauge } = fx.p as Record<'radius' | 'width' | 'beats' | 'ports' | 'gap' | 'bars' | 'gauge', number>;
    const layers = burner(radius, width, beats, ports, gap, bars, gauge, fx.intensity, true);
    fx.shape(grillBars, { ...layers.grate, color2: fx.recoloured('grate') ? 'primary' : 'gold' });
    fx.shape(grillHeat, { ...layers.ports, color: fx.recoloured('ports') ? 'accent' : 'gold', color3: 'core' });
    fx.shape(grillHeat, { ...layers.coil, color: fx.recoloured('coil') ? 'primary' : 'gold', color3: fx.recoloured('coil') ? 'accent' : 'core' });
    fx.sound('hit', { volume: 0.12, pitch: 0.7 });
  },
});
