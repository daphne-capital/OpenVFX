import { defineEffect, ease, fall, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { surfFish } from '../../shapes/surf-fish.ts';

const pi = Math.PI;

function leap(calm: boolean) {
  return function build(fx: Fx) {
    const { height, distance, length, fins, spray, crest, flight, wake } = fx.p as
      Record<'height' | 'distance' | 'length' | 'fins' | 'spray' | 'crest' | 'flight' | 'wake', number>;
    const k = Math.sqrt(fx.intensity);
    const radius = length * 0.5 * k;
    const h = height * (calm ? 0.48 : 1) * k;
    const span = distance * (calm ? 0.52 : 1) * k;
    const offset = calm ? -0.7 * k : 0;
    const depth = radius * 1.08;
    const run = span * Math.sqrt((h + depth) / h);
    const x = (u: number) => offset - span / 2 + run * (u - 0.5);
    const y = (u: number) => h - (h + depth) * (2*u - 1) ** 2;
    const angle = (u: number) => Math.atan2(4 * (h + depth) * (1 - 2*u), run);
    const entry = flight * (0.5 + 0.5 * span / run);
    const launch = flight - entry;
    const phase = pi * 0.25;
    const feet = (s: number) => Math.sin(pi*s);

    // Two broken foam lines make a moving water surface between the breaches.
    for (const side of [-1, 1]) {
      fx.ribbon({ name: 'surf', dur: flight + 0.44, segments: 50,
        path: (s,u) => [offset - span/2 + (s-0.5)*(span+1.75*k),
          k*(0.11*side + 0.075*Math.sin(17*s-6*u+phase) + 0.033*Math.sin(35*s-8*u))],
        width: u => 0.115*k*Math.min(1, u*12, (1-u)*4), taper: s => feet(s)**0.55,
        color: side > 0 ? ['primary','core','primary'] : ['accent','secondary','accent'], glow: 0.33 });
    }
    // The trailing light runs on the same parabola as the fish, above water only.
    for (const strand of [-1, 1]) {
      fx.ribbon({ name: 'wake', at: launch, dur: entry-launch, segments: 38,
        path: (s,u) => [offset + span*(s-1), 4*h*s*(1-s) + strand*0.105*k*feet(s)*Math.sin(8*s+u*4)],
        head: u => u, tail: u => Math.max(0,u-wake),
        width: u => (strand > 0 ? 0.115 : 0.19)*k*feet(u)**0.5,
        taper: s => 0.35 + 0.65*s, color: strand > 0 ? 'accent' : 'primary', glow: 0.85 });
    }
    fx.shape(surfFish, { name: 'fish', dur: flight, size: 1.4*radius, pos: u => [x(u),y(u)], rot: angle,
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0.28,
      p: { depth: u => y(u)/radius, slope: u => Math.sin(angle(u)), rise: u => Math.cos(angle(u)),
        bend: u => -0.11 + (calm ? 0.035 : 0.16)*Math.sin(4*pi*u+phase), fin: fins,
        aura: fx.look.solid > 0 ? 0 : 0.65 } });

    for (const landing of [false,true]) {
      const cx = offset - (landing ? 0 : span);
      const at = Math.max(0, (landing ? entry : launch) - 0.065);
      const strength = (landing ? 1 : 0.72) * (calm ? 0.65 : 1);
      const reach = crest * strength * k;
      for (const side of [-1,1]) {
        fx.ribbon({ name: 'breakers', at, dur: 0.44, segments: 18,
          path: (s,u) => [cx + side * reach * (0.06 + (0.32*s+0.53*s*s)*(0.84+0.5*u)),
            reach * (2*s - 1.21*s*s) * (1-u*u)],
          head: ramp(0.02,1,ease.outCubic), tail: u => u*u,
          width: u => 0.35*reach*feet(u)**0.65, taper: s => 1-0.78*s,
          color: ['secondary','primary','core'], glow: 0.43 });
        fx.ribbon({ name: 'foam', at: at+0.04, dur: 0.64, segments: 24,
          path: (s,u) => [cx + reach*(0.17+1.08*ease.outCubic(u))*Math.cos(pi*s),
            side*reach*(0.08+0.14*u)*feet(s)-0.05*k],
          width: u => 0.1*k*(1-u*u), taper: s => 0.28+0.72*feet(s),
          color: side > 0 ? 'accent' : 'primary', glow: 0.37 });
      }
      fx.sprites({ name: 'spray', at, count: Math.round(spray*strength*fx.intensity), emit: 0.075,
        from: { shape: 'disc', r: 0.11*k, at: [cx,0.03*k] }, sprite: 'mote', life: [0.28,0.45],
        dir: pi/2, spread: 0.88, speed: [3.8*reach,5.3*reach], gravity: 12*reach,
        size: [0.043*k,0.092*k], sizeOver: fall(0.39), velocityStretch: 0.22,
        color: ['core','accent','primary'], glow: 0.66 });
      fx.sound('hit', { at, pitch: landing ? 0.84 : 1.45, volume: landing ? 0.36 : 0.2 });
    }
  };
}

export default defineEffect({
  id: 'water.glowing-fish-leap', title: 'Glowing fish leap', category: 'water',
  use: 'Place at the landing point to send a luminous fish arcing from the left into breaking surf.',
  find: {
    en: ['glowing finned leap into surf', 'luminous fish breaching', 'jumping koi', 'fish diving into waves', 'bioluminescent tail splash'],
    zh: ['发光的鱼跃入浪花', '锦鲤跃出水面', '鱼尾溅水', '发光鱼跃入海浪'],
  },
  events: ['water.splash','jump'], timing: 'once', duration: 1.94,
  extent: 3.15, extentMax: 4.25, center: [-1.5,0.8], kind: 'figure', objects: ['fish'], elemental: true,
  params: {
    height: { default: 1.9, min: 1.25, max: 2.55, about: 'Height of the fish above the surf at the apex.' },
    distance: { default: 3, min: 2.25, max: 3.65, about: 'Horizontal gap between the two splashes.' },
    length: { default: 2.05, min: 1.5, max: 2.5, about: 'Size of the fish from snout to forked tail.' },
    fins: { default: 1, min: 0.73, max: 1.32, about: 'Span of the dorsal fin and tail lobes.' },
    spray: { default: 19, min: 7, max: 36, about: 'Number of drops thrown up on reentry.' },
    crest: { default: 1, min: 0.62, max: 1.32, about: 'Reach of the curling splash and its foam rings.' },
    flight: { default: 1.22, min: 0.92, max: 1.36, about: 'Seconds from the first underwater thrust to submersion.' },
    wake: { default: 0.41, min: 0.18, max: 0.8, about: 'Fraction of the arc retained as a luminous wake.' },
  },
  variants: {
    skipping: { about: 'A small silver fish skips low and fast over the shallows.', colors: ['#66cbea','#20427f','#d2ffff'],
      params: { height: 1.25, length: 1.5, distance: 3.6, spray: 9, flight: 0.94, crest: 0.68 } },
    sunKoi: { about: 'A broad golden koi hangs over a tall fan of foam.', colors: ['#ffa732','#be3620','#ffe58b'],
      params: { height: 2.5, length: 2.45, flight: 1.35, fins: 1.29, crest: 1.29, spray: 32 } },
    moonlit: { about: 'A violet night fish leaves an unusually long trail on a quiet sea.', colors: ['#9684ff','#392996','#52ffed'],
      params: { distance: 2.35, wake: 0.79, fins: 1.3, spray: 7 }, parts: { breakers: { off: true } } },
  },
  build: leap(false), reduced: leap(true),
});
