import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import { burst, disc } from '../../shapes/basic.ts';
import { overtakeCoupe } from '../../shapes/overtake-coupe.ts';

// In the tracking camera the leader drops back as the inside car pulls ahead.
function car(side: number, body: number, travel: number, clearance: number, stripe: number) {
  const enter = fade(0.13, 0.27);
  const length = (u: number) => body * ease.smooth(enter(u));
  const split = (u: number) => ease.smooth(Math.min(1, Math.max(0, Math.abs(u - 0.39) - 0.13) * 2.8));
  return {
    name: side > 0 ? 'leader' : 'challenger', dur: 0.88,
    pos: (u: number) => [side * travel * (0.39 - u) * 1.9,
      side * (0.39 * body + clearance * split(u))] as const,
    size: [length, (u: number) => length(u) * 0.48] as const,
    rot: (u: number) => side * (u - 0.39) * clearance * 0.34,
    color: side > 0 ? 'primary' as const : 'accent' as const,
    color2: 'secondary' as const, color3: 'core' as const, p: { stripe },
  };
}

export default defineEffect({
  id: 'vehicle.overtake-sparks',
  title: 'Sparks between passing race cars',
  category: 'vehicle',
  use: 'Place at the point where two race cars brush doors during an overtake, aimed along the track.',
  find: {
    en: ['sparks between passing race cars', 'side by side racing contact', 'overtaking sparks', 'race car sideswipe', 'trading paint', 'fender rub sparks', 'door to door racing'],
    zh: ['赛车超车擦出火花', '赛车并排剐蹭', '两车擦碰火星', '超车碰撞火花', '赛车车身摩擦'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 0.96, extent: 2.65, extentMax: 3.5,
  kind: 'spray', objects: ['leader', 'challenger'],
  params: {
    body: { default: 1.19, min: 0.9, max: 1.45, about: 'Half length of each coupe, including its rear wing.' },
    travel: { default: 1.45, min: 0.85, max: 1.9, about: 'How far the cars trade places in the tracking view.' },
    clearance: { default: 0.59, min: 0.24, max: 0.93, about: 'How far each car veers away from the scrape.' },
    stripe: { default: 0.14, min: 0.075, max: 0.225, about: 'Width and separation of the twin racing stripes.' },
    count: { default: 32, min: 14, max: 54, about: 'Number of hot sparks torn off the doors.' },
    speed: { default: 9, min: 5, max: 12, about: 'Top speed of metal fragments streaming back down the track.' },
    spread: { default: 0.8, min: 0.33, max: 1.6, about: 'Width in radians of the trailing spark fan.' },
    gauge: { default: 0.062, min: 0.042, max: 0.09, about: 'Thickness of the glowing metal shavings.' },
    flare: { default: 0.56, min: 0.33, max: 0.85, about: 'Radius of the star at the rubbing panels.' },
  },
  variants: {
    paintSwap: { about: 'A glancing touch throws a short, narrow spray as the cars dart apart.',
      speed: 1.25, params: { clearance: 0.88, travel: 1.8, count: 16, spread: 0.4, flare: 0.38 } },
    grinding: { about: 'A hard squeeze showers the track with broad copper streaks in slow motion.',
      colors: ['#ff872c', '#b73321', '#ffd85c', '#fff8db'], speed: 0.78,
      params: { clearance: 0.29, count: 50, gauge: 0.08, flare: 0.76, spread: 1.25 } },
    contactOnly: { about: 'A bright trail of hot metal for games that draw their own cars.',
      objects: false, colors: ['#ffb632', '#f45e1d', '#ffe97e', '#ffffff'], params: { speed: 11, spread: 1.15, count: 46 } },
  },
  build(fx) {
    const { body, travel, clearance, stripe, count, speed, spread, gauge, flare } = fx.p as
      Record<'body' | 'travel' | 'clearance' | 'stripe' | 'count' | 'speed' | 'spread' | 'gauge' | 'flare', number>;
    const k = Math.sqrt(fx.intensity);
    const skew = fx.rand.range(-0.11, 0.11);
    const weight = gauge * k * 1.45 / Math.sqrt(fx.look.chunk);
    const bite = keys([0, 0.26], [0.2, 1], [0.55, 0.63], [1, 0]);
    for (const side of [1, -1]) fx.shape(overtakeCoupe, car(side, body, travel, clearance, stripe));

    // A second bite catches the trailing arch before the two lines diverge.
    for (const i of [0, 1]) {
      const at = 0.195 + i * 0.164;
      const x = (0.17 - i * 0.31) * body;
      const radius = flare * k * (1.36 - 0.24 * i);
      // Long shear streaks peel away from the seam before breaking into loose filings.
      for (let j = 0; j < 6; j++) {
        const angle = skew + spread * (j - 2.5 + fx.rand.range(-0.48, 0.48)) * 0.18;
        const reach = speed * fx.rand.range(0.165, 0.275);
        const thickness = weight * (1 + 0.85 * fx.look.solid) * fx.rand.range(0.56, 1.16);
        fx.ribbon({ name: 'streaks', at: at + 0.019 * ((j * 5 + 2) % 6), dur: fx.rand.range(0.19, 0.29),
          path: s => [x - reach * s * Math.cos(angle), reach * s * Math.sin(angle)],
          head: ease.outCubic, tail: u => u * u, width: u => thickness * (1 - u * u),
          taper: s => 0.16 + 0.84 * Math.sin(Math.PI * s),
          color: j % 2 ? ['core', 'primary', 'secondary'] : ['core', 'core', 'accent'], glow: 0.68 });
      }
      fx.shape(burst, { name: 'contact', at, dur: 0.21, pos: [x, 0], rot: fx.rand.angle(),
        size: u => radius * bite(u),
        color: 'accent', color2: 'core', glow: 0.85, p: { sharp: 2.3, spikes: 9, inner: 0.22, jitter: 0.27 } });
      fx.shape(disc, { name: 'contact', at, dur: 0.19, pos: [x, 0],
        size: [u => radius * 0.92 * (1 - u * u), u => radius * 0.16 * (1 - u)],
        color: 'primary', color2: 'core', glow: 0.95, p: { hole: -0.1 } });
      fx.sprites({ name: 'sparks', at, count: count * fx.intensity * (i ? 0.4 : 0.6), emit: 0.112,
        from: { shape: 'point', at: [x, 0] }, dir: Math.PI + skew, spread, sprite: 'spark',
        speed: [speed * 0.46, speed], drag: 2.45, gravity: 0.85, life: [0.19, 0.39],
        size: [weight * 0.72, weight * 1.22], aspect: [2.3, 4.4], sizeOver: keys([0, 0.52], [0.15, 1], [0.65, 0.71], [1, 0]),
        color: ['core', 'accent', 'primary', 'secondary'], glow: 0.86 });
      fx.sprites({ name: 'filings', at: at + 0.038, count: count * 0.41 * fx.intensity, emit: 0.08,
        from: { shape: 'point', at: [x, 0] }, sprite: 'mote', dir: Math.PI - skew, spread: spread * 1.65,
        speed: [speed * 0.32, speed * 0.83], drag: 2.25, gravity: 1.7, life: [0.26, 0.43],
        size: [weight * 0.53, weight * 1.14], sizeOver: u => 1 - u * u,
        color: ['accent', 'primary', 'secondary'], glow: 0.64 });
    }
    fx.feel({ at: 0.2, shake: 0.09 });
    fx.sound('hit', { at: 0.195, volume: 0.54, pitch: 1.32 });
    fx.sound('hit', { at: 0.359, volume: 0.31, pitch: 1.6 });
  },
  reduced(fx) {
    const { body, travel, clearance, stripe, count, speed, spread, gauge, flare } = fx.p;
    for (const side of [1, -1]) fx.shape(overtakeCoupe, car(side, body, travel * 0.22, clearance * 0.3, stripe));
    fx.shape(burst, { name: 'contact', at: 0.17, dur: 0.52, rot: fx.rand.angle(), color: 'accent', color2: 'core',
      size: u => flare * Math.sin(Math.PI * u), p: { spikes: 7, sharp: 2, inner: 0.3 } });
    fx.sprites({ name: 'sparks', at: 0.2, emit: 0.28, count: count * fx.intensity, sprite: 'spark', dir: Math.PI,
      spread, speed: [speed * 0.18, speed * 0.4], drag: 2, gravity: 0.85, life: [0.24, 0.36], size: gauge,
      aspect: 2, sizeOver: u => 1 - u * u, color: ['core', 'primary', 'secondary'] });
    fx.sound('hit', { at: 0.195, volume: 0.54, pitch: 1.32 });
    fx.sound('hit', { at: 0.359, volume: 0.31, pitch: 1.6 });
  },
});
