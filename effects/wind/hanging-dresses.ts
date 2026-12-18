import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { pinnedDress } from '../../shapes/hanging-dresses.ts';

type Controls = 'count' | 'spacing' | 'length' | 'sag' | 'flare' | 'sway' | 'flutter' | 'gusts';

function clothesline(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { count, spacing, length, sag, flare, sway, flutter, gusts } = fx.p as Record<Controls, number>;
    const n = Math.round(count);
    const span = n * spacing * 0.5;
    const phase = fx.rand.next() * TAU;
    const wind = (calm ? 0.14 : 1) * Math.min(1.22, Math.sqrt(fx.intensity));
    const close = { size: keys([0, 1], [0.22, 0.94], [0.72, 0]) };
    const line = (x: number, u: number) => {
      const bow = (x / span) ** 2;
      const lift = wind * 0.082 * Math.sin(TAU*u*Math.round(gusts) + phase - x*0.34);
      return 1.17 + sag * (bow - 0.5) + (1-bow)*lift;
    };

    // A passing curl shows the wind even when the game provides its own washing.
    for (let j = 0; j < 2; j++) {
      const sign = j === 0 ? 1 : -1;
      fx.ribbon({
        name: 'breeze', segments: 32, color: ['secondary', 'primary', 'accent'], glow: 0.18,
        path: (s, u) => {
          const a = TAU * u + phase + j * 2.6;
          const x = span * ((s-0.5)*0.82 + 0.55*wind*Math.sin(a));
          return [x, sign*0.41 + 0.14*Math.sin(TAU*s-a) + 0.09*Math.sin(2*a)];
        },
        width: u => (0.062 + flutter*0.55) * (0.72 + 0.28*Math.sin(TAU*u + j*2.6 + phase)),
        taper: s => Math.sin(Math.PI*s), close: { ...close, alpha: keys([0, 1], [0.32, 0]) },
      });
    }
    fx.ribbon({
      name: 'line', segments: 40, color: ['secondary','primary','secondary'], glow: 0,
      path: (s, u) => {
        const x = (2*s-1)*span;
        return [x, line(x, u)];
      },
      width: fx.look.theme.pixel > 0 ? 0.125 : 0.088, taper: () => 1,
      close: { size: keys([0, 1], [0.2, 0]), alpha: keys([0, 1], [0.2, 0]) },
    });

    const dyes: readonly Role[] = ['accent', 'primary', 'secondary'];
    for (let i = 0; i < n; i++) {
      const x = spacing * (i - (n-1)*0.5);
      const cut = i % 2 === 0 ? 1 : 0;
      const tall = length * (1 - cut*0.1 + 0.045*fx.rand.next());
      const wide = spacing * 0.64;
      const lag = phase - i*0.56 + fx.rand.next()*0.22;
      const beat = (u: number) => TAU*u*Math.round(gusts) + lag;
      const amplitude = wind*sway*(0.92 + fx.rand.next()*0.08);
      fx.shape(pinnedDress, {
        name: 'dresses', pos: u => [x,line(x, u) - tall*0.82], size: [wide*1.27,tall*1.18], close,
        color: dyes[i%3]!, color2: dyes[(i+2)%3]!, color3: 'core', glow: 0,
        p: {
          cut, flare, slope: 2*sag*x*wide/(span*span*tall), ripple: flutter,
          lean: u => amplitude*(0.15 + 0.66*Math.sin(beat(u)) + 0.19*Math.sin(TAU*u+lag)),
          wave: u => wind*flutter*5*(Math.sin(beat(u)*2+0.8) + 0.48*Math.cos(beat(u)*3)),
        },
      });
    }
    fx.sound('whoosh', { loop: true, volume: 0.12 });
  };
}

export default defineEffect({
  id: 'wind.hanging-dresses',
  title: 'Dresses swaying on a clothesline',
  category: 'wind',
  use: 'Place at the centre of a courtyard laundry display to send a breeze through a row of pegged dresses.',
  find: {
    en: ['hanging dresses swaying wind', 'dresses blowing on a clothesline', 'laundry fluttering in a breeze', 'billowing skirts', 'washing line'],
    zh: ['随风摇摆的连衣裙', '晾衣绳上的裙子', '衣裙随风飘动', '晾晒衣物', '微风吹动裙摆'],
  },
  events: ['weather.storm'],
  timing: 'loop', duration: 5, release: 0.55, attack: 0,
  extent: 2.85, extentMax: 4.35,
  kind: 'strips', objects: ['line', 'dresses'],
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of dresses pegged to the clothesline.' },
    spacing: { default: 1.66, min: 1.42, max: 1.98, about: 'Space allotted to each dress along the line.' },
    length: { default: 1.48, min: 1.16, max: 1.79, about: 'Length of the dresses from shoulder to hem in half-height units.' },
    sag: { default: 0.46, min: 0.12, max: 0.86, about: 'Dip at the centre of the clothesline between the two ends.' },
    flare: { default: 0.54, min: 0.4, max: 0.62, about: 'How broadly the skirt opens out under the sash.' },
    sway: { default: 0.29, min: 0.1, max: 0.36, about: 'Sideways swing of the hem while the shoulders stay pinned.' },
    flutter: { default: 0.053, min: 0.018, max: 0.083, about: 'Depth of the ripples along the hem and strength of the wind curls.' },
    gusts: { default: 2, min: 1, max: 4, about: 'Number of passing gusts in a five second loop.' },
  },
  variants: {
    courtyard: { about: 'Two long dresses stir gently in a sheltered courtyard.', params: { count: 2, length: 1.72, gusts: 1, sway: 0.13 }, colors: ['#d75845','#295576','#f2ba50'] },
    squall: { about: 'Four short skirts whip in quick gusts on a taut line.', params: { count: 4, sag: 0.16, gusts: 4, length: 1.18, sway: 0.36, flutter: 0.08 } },
    festival: { about: 'Wide, brightly striped dresses hang low across a festival street.', params: { flare: 0.62, spacing: 1.95, sag: 0.84 }, colors: ['#e43567','#74338d','#12bda6'] },
  },
  build: clothesline(false),
  reduced: clothesline(true),
});
