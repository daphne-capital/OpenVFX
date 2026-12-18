import { defineEffect, keys } from '../../core/index.ts';
import { flaskQuicksilver, flaskRipples, flaskVessel } from '../../shapes/metal-flask-seal.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function seal(fx: Builder, calm: boolean) {
  const { belly, neck, radius, gauge, lock, lobes, count, depth } = fx.p as Record<'belly' | 'neck' | 'radius' | 'gauge' | 'lock' | 'lobes' | 'count' | 'depth', number>;
  const size = 1.65 * Math.sqrt(fx.intensity);
  const close = (u: number) => {
    const t = Math.max(0, Math.min(1, (u - .08) / (lock - .08)));
    return t * t * (3 - 2 * t);
  };
  const scale = keys([0, .64], [.1, 1], [.76, 1], [.85, .83], [.94, 0], [1, 0]);
  const base = { dur: 1.8, size: (u: number) => size * scale(u), glow: 0 };
  const phase = fx.rand.range(0, Math.PI * 2);
  function ring(rear: number) {
    fx.shape(flaskQuicksilver, {
      ...base, name: 'seal', color: 'secondary', color2: 'accent', color3: 'core',
      p: {
        reach: calm ? radius * .68 : radius, neck, gauge, rear, lobes: Math.round(lobes),
        draw: close, flow: u => phase + (calm ? .6 : 5.6) * (close(u) + .23 * u),
        flood: u => Math.max(0, Math.min(1, (u - lock + .03) / .105)),
      },
    });
  }
  ring(1);
  fx.shape(flaskVessel, {
    ...base, name: 'flask', color: 'secondary', color2: 'primary', color3: 'accent',
    p: { belly, neck, sweep: u => (calm ? .25 : 1) * Math.sin(phase + 5 * u) },
  });
  fx.shape(flaskRipples, {
    ...base, name: 'ripples', color: 'secondary', color2: 'primary', color3: 'core',
    p: {
      belly, depth, count: Math.round(count),
      travel: u => (u - lock + .07) * (calm ? 2.5 : 4.2) - .1,
    },
  });
  ring(0);
  fx.sound('hit', { at: 1.8 * lock, pitch: 1.5, volume: .38 });
  fx.feel({ at: 1.8 * lock, shake: .045 });
}

export default defineEffect({
  id: 'liquid.metal-flask-seal',
  title: 'Liquid metal flask seal',
  category: 'liquid',
  use: 'Play at the centre of a bottled reward as a ring of liquid metal draws tight and seals the mouth.',
  find: {
    en: ['liquid metal ring seals flask', 'quicksilver bottle seal', 'molten metal stopper', 'flask neck closing'],
    zh: ['液态金属环密封烧瓶', '水银封口', '金属药瓶', '瓶口收紧'],
  },
  events: ['pickup.item'],
  timing: 'once',
  duration: 1.8,
  extent: 1.65,
  kind: 'liquid',
  objects: ['flask'],
  params: {
    belly: { default: .53, min: .4, max: .66, about: 'Width of the rounded flask body.' },
    neck: { default: .17, min: .125, max: .23, about: 'Width of the neck and the finished plug.' },
    radius: { default: .69, min: .48, max: .76, about: 'Starting radius of the loose metal ring.' },
    gauge: { default: .068, min: .046, max: .096, about: 'Thickness of the flowing metal band.' },
    lock: { default: .43, min: .28, max: .56, about: 'Fraction of the play before the collar locks.' },
    lobes: { default: 5, min: 2, max: 8, about: 'Number of bulges moving through the loose ring.' },
    count: { default: 3, min: 2, max: 5, about: 'Number of wave crests per unit of curved surface.' },
    depth: { default: .43, min: .12, max: .92, about: 'Breadth of each reflected ripple.' },
  },
  variants: {
    ripplingSteel: {
      about: 'Silver ripples roll across the face of a broad steel flask without a closing ring.',
      colors: ['#7aabc8', '#344a63', '#c1e8f9', '#f4fcff'],
      params: { belly: .65, neck: .14, lock: .28, count: 5, depth: .64 },
      parts: { seal: { off: true } }, speed: .82,
    },
    goldStopper: {
      about: 'A heavy gold collar snaps onto a narrow vial for a treasure pickup.',
      colors: ['#fca934', '#913d19', '#ffca45', '#fff6c2'],
      params: { gauge: .095, lock: .31, radius: .55, belly: .41, lobes: 3 }, speed: 1.25,
    },
    slowMercury: {
      about: 'A slender quicksilver loop drifts onto a wide mouth before closing slowly.',
      colors: ['#ac9bfa', '#473789', '#64ffec', '#f3ffff'],
      params: { gauge: .048, lock: .55, radius: .75, neck: .225, lobes: 7 }, speed: .72,
    },
  },
  build(fx) { seal(fx, false); },
  reduced(fx) { seal(fx, true); },
});
