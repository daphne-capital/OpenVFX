import { clamp01, defineEffect, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { beachSwell, brokenLight, shoreLantern } from '../../shapes/beach-lamp-swell.ts';

type Controls = 'lamps' | 'span' | 'height' | 'breadth' | 'dimming' | 'halo' | 'foam' | 'crossing';

function smooth(x: number): number {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

function make(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { lamps, span, height, breadth, dimming, halo, foam, crossing } = fx.p as Record<Controls, number>;
    const n = Math.round(lamps);
    const flat = fx.look.solid > 0;
    const lampColor = flat && !fx.recoloured('reflections') ? 'primary' : 'accent';
    const grain = fx.rand.next() * TAU;
    const k = Math.sqrt(fx.intensity);
    const envelope = (u: number) => smooth(u / 0.12) * smooth((0.965 - u) / 0.2);
    const tide = (u: number) => smooth((u - 0.48) / crossing + 0.5);
    const front = (u: number) => (tide(u) - 0.5) * 7.9;
    const wave = (u: number) => calm ? 0.32 + 0.65 * Math.sin(Math.PI * tide(u)) : 1;
    const phase = (u: number) => grain + u * (calm ? 1.4 : 8.2);
    const scale = (u: number) => envelope(u) * span / 3;
    const lights = Array.from({ length: n }, (_, i) => {
      const x = (i / (n - 1) - 0.5) * 3.55;
      const size = (0.93 + fx.rand.next() * 0.12) * (1 - 0.085 * Math.abs(x));
      const y = -0.54 + 1.23 * size;
      const flicker = fx.rand.next() * TAU;
      // The leading face snuffs the light quickly. The trough takes longer to drain from the glass.
      const power = (u: number) => {
        const r = (x - front(u)) / breadth;
        const shadow = calm ? 0.72 * Math.sin(Math.PI * tide(u)) : Math.exp(-r * r * (r > 0 ? 1.35 : 0.34));
        return (1 - dimming * shadow) * (0.965 + 0.035 * Math.sin(flicker + phase(u) * 2));
      };
      return { x, size, y, power, flicker };
    });
    for (const { x, size, y, power } of lights) {
      const bulb = (u: number): [number, number] => [x * scale(u), y * envelope(u)];
      const reach = (u: number) => halo * size * envelope(u) * power(u) * k;
      if (flat) {
        const room = Math.min(1, 1.55 * span / (1.85 * (n - 1)));
        fx.shape(ring, { name: 'halos', pos: bulb, size: u => 0.84 * room * reach(u), color: 'accent', color2: 'primary',
          p: { radius: 0.85, width: 0.14, bloom: 0 }, glow: 0 });
      } else {
        fx.shape(glow, { name: 'halos', pos: bulb, size: reach, color: 'accent', color2: 'core',
          glow: 0.85, alpha: u => power(u) * 0.78, p: { power: 1.75 } });
      }
      fx.shape(shoreLantern, { name: 'lanterns', pos: u => [x * scale(u), (y - 0.36 * size) * envelope(u)],
        size: [u => 0.49 * size * envelope(u), u => 0.95 * size * envelope(u)],
        color: 'secondary', color2: 'accent', color3: 'core', p: { power }, glow: 0 });
    }
    const coolSurf = flat && !fx.recoloured('water');
    fx.shape(beachSwell, { name: 'water', size: [u => span * envelope(u), u => 2 * envelope(u)],
      color: coolSurf ? 'core' : 'primary', color2: coolSurf ? 'accent' : 'secondary', color3: 'core', glow: 0, alpha: flat ? 1 : 0.8,
      p: { front: calm ? 0 : front, height: u => height * wave(u), breadth: calm ? 2.1 * breadth : breadth,
        phase, grain, rim: foam } });
    // Broken highlights shrink back to the stake as the local lamp loses power.
    for (const { x, power, flicker, size } of lights) {
      fx.shape(brokenLight, { name: 'reflections', pos: u => [x * scale(u), -0.925 * envelope(u)],
        size: [u => 0.57 * size * power(u) * scale(u), u => 0.42 * envelope(u) * Math.sqrt(power(u))],
        color: lampColor, color2: 'core', glow: 0.44, p: { phase, shift: flicker } });
    }
    fx.sound('charge', { volume: 0.18, pitch: 0.52, at: 0.16 });
    fx.sound('sparkle', { volume: 0.2, pitch: 0.79, at: fx.duration * (0.48 + 0.29 * crossing) });
  };
}

export default defineEffect({
  id: 'light.beach-lamp-swell',
  title: 'Beach lamps dim under a wave',
  category: 'light',
  use: 'Place at the middle of a shore path when a passing swell dims the beach lamps and breaks their reflections.',
  find: {
    en: ['underwater wave dimming beach lamps', 'seaside lanterns going dark in sequence', 'surf washing over lights', 'shore lights reflected on water'],
    zh: ['水下波浪使海滩灯变暗', '海浪淹没岸边路灯', '沙滩灯依次熄灭', '海面灯光倒影'],
  },
  events: ['water.splash'],
  timing: 'once', duration: 3.2, extent: 3.05, extentMax: 3.85,
  kind: 'glow', objects: ['lanterns'], elemental: true,
  params: {
    lamps: { default: 3, min: 2, max: 5, about: 'Number of lights along the waterline.' },
    span: { default: 3, min: 2.65, max: 3.8, about: 'Half-width of the shore and its row of lights.' },
    height: { default: 1.5, min: 0.76, max: 2, about: 'Height of the crest above the still waterline.' },
    breadth: { default: 1, min: 0.64, max: 1.65, about: 'Width of the swell and the shadow it casts.' },
    dimming: { default: 0.96, min: 0.42, max: 1, about: 'Share of light lost as the crest reaches a lamp.' },
    halo: { default: 0.96, min: 0.69, max: 1.28, about: 'Radius of the light surrounding a dry lamp.' },
    foam: { default: 0.087, min: 0.045, max: 0.17, about: 'Thickness of the frothy edge of the wave.' },
    crossing: { default: 0.72, min: 0.44, max: 0.9, about: 'Fraction of the play occupied by the crossing.' },
  },
  variants: {
    breakwater: { about: 'A steep blue breaker swallows a long row of harbour lights.',
      colors: ['#27c0de', '#183773', '#ffc160', '#fff6dc'], params: { lamps: 5, span: 3.8, height: 2, foam: 0.15, halo: 0.74 } },
    shallows: { about: 'Low green ripples leave two fishing lights glowing in the shallows.',
      colors: ['#21b897', '#144958', '#ffe78f', '#edfff7'], params: { lamps: 2, height: 0.78, dimming: 0.55, breadth: 1.42 }, speed: 0.78 },
    blackout: { about: 'A broad violet surge cuts the promenade lights almost to black.',
      colors: ['#8159e6', '#28164c', '#ff8a91', '#fff3fc'], params: { dimming: 1, height: 1.84, breadth: 1.62, crossing: 0.89 }, parts: { halos: { off: true } } },
  },
  build: make(false), reduced: make(true),
});
