import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { splitHusk } from '../../shapes/split-husk.ts';

const duration = 3;
const tau = Math.PI * 2;

function scatter(fx: Fx, calm: boolean) {
  const { count, size, spread, travel, curl, rock, scrape } = fx.p as Record<'count' | 'size' | 'spread' | 'travel' | 'curl' | 'rock' | 'scrape', number>;
  const n = Math.max(3, Math.round(count * Math.sqrt(fx.intensity)));
  const quiet = calm ? 0.28 : 1;
  const scale = Math.sqrt(fx.intensity);
  const envelope = keys([0, 0], [0.12, 1], [0.77, 1], [0.96, 0]);
  for (let i = 0; i < n; i++) {
    const lane = (i + 0.5) / n;
    const phase = fx.rand.next() * tau;
    const start = 0.4 * fx.rand.next();
    const dur = duration - start - 0.26 * fx.rand.next();
    const length = size * (0.67 + 0.46 * fx.rand.next()) * scale;
    const drift = travel * (0.73 + 0.27 * fx.rand.next()) * quiet;
    const offset = (fx.rand.next() - 0.5) * (calm ? 2.6 : 1.52) + 0.36 * Math.cos(i * 2.4);
    const row = (lane - 0.5) * spread;
    const facing = fx.rand.next() > 0.32 ? 1 : -1;
    const bend = curl * (0.72 + 0.32 * Math.cos(phase));
    const rest = 0.32 * Math.sin(phase * 2);
    // Integrate a pair of gusts: the hull catches, then coasts to a near stop.
    const advance = (u: number) => u - (Math.sin(2 * tau * u + phase) - Math.sin(phase)) * 0.071;
    const x = (u: number) => offset + drift * (advance(u) - 0.5);
    const gust = (u: number) => 0.5 - 0.5 * Math.cos(2 * tau * u + phase);
    const tilt = (u: number) => rest + rock * quiet * (0.85 * Math.sin(phase + 3 * tau * u) + 0.15 * gust(u));
    const y = (u: number) => row + 0.09 * quiet * Math.sin(phase + tau * u);
    const foot = (u: number) => length * envelope(u) * (0.41 + 0.32 * bend + 0.2 * Math.abs(tilt(u)) - 0.12 * gust(u));
    const skid = (u: number) => scrape * length * envelope(u) * (0.32 + 0.65 * gust(u));
    // Only the low, scraping shells leave a mark or shed loose fragments.
    const scraping = i % 3 === 1;
    if (scraping) fx.ribbon({
      name: 'scuffs', at: start, dur, color: ['secondary', 'accent'], glow: 0,
      path: (s, u) => [x(u) - (1 - s) * skid(u), y(u) - foot(u) + 0.02 * s],
      width: u => length * 0.13 * envelope(u) * (0.36 + gust(u)),
      taper: s => Math.sin(Math.PI * s),
    });
    fx.shape(splitHusk, {
      name: 'husks', at: start, dur, pos: u => [x(u), y(u)], rot: tilt,
      size: u => length * envelope(u), glow: 0,
      color: i % 3 === 0 ? 'secondary' : scraping ? 'accent' : 'primary', color2: 'secondary', color3: 'accent',
      p: { curl: bend, flip: facing, roll: u => 0.5 + 0.46 * Math.sin(phase + tau * u * 2) * quiet,
        depth: u => 0.98 - 0.39 * quiet * gust(u) },
    });
    const onset = 0.16 + 0.38 * fx.rand.next();
    if (scraping) fx.sprites({
      name: 'chaff', at: start + dur * onset, count: 5 * fx.intensity,
      from: { shape: 'point', at: [x(onset), y(onset) - foot(onset)] }, dir: 0.44, spread: 0.4,
      speed: [0.45 * drift, 0.81 * drift], gravity: 2.4 * quiet, drag: 2,
      life: [0.38, 0.7], size: [0.11 * length, 0.19 * length], aspect: [1.2, 2.5],
      sprite: 'shard', color: ['accent', 'primary', 'secondary'], glow: 0, sizeOver: envelope,
    });
  }
  fx.sound('whoosh', { at: 0.16, volume: 0.18, pitch: 0.73 });
}

export default defineEffect({
  id: 'wind.husk-drag',
  title: 'Seed husks dragging in a breeze',
  category: 'wind',
  use: 'Place at ground level in a harvested field to send curled seed hulls scraping to the right in short gusts.',
  find: {
    en: ['brown husks dragging in breeze', 'dry seed hulls sliding across the ground', 'windblown chaff', 'skittering grain husks'],
    zh: ['微风吹动褐色谷壳', '干种皮贴地滑行', '风吹糠秕'],
  },
  events: ['footstep'],
  timing: 'once', duration, extent: 2.65, extentMax: 3.6,
  kind: 'debris', objects: [],
  params: {
    count: { default: 7, min: 4, max: 9, about: 'Number of seed casings in the gust.' },
    size: { default: 0.52, min: 0.35, max: 0.63, about: 'Half length of a full sized hull.' },
    spread: { default: 2.45, min: 1.2, max: 3.8, about: 'Width of the strip of ground covered by the husks.' },
    travel: { default: 3.2, min: 1.5, max: 4.3, about: 'Distance carried downwind over both gusts.' },
    curl: { default: 0.45, min: 0.14, max: 0.77, about: 'How far the split tips curve up away from the belly.' },
    rock: { default: 0.55, min: 0.12, max: 1.1, about: 'Angle a hull rocks through as its lip catches the breeze.' },
    scrape: { default: 1.75, min: 0.65, max: 2.6, about: 'Length of a skid mark in hull radii.' },
  },
  variants: {
    brown: { about: 'Dry chestnut shells with straw edges scrape along a field after harvest.', colors: ['#b66a32', '#79391d', '#ffca76'], params: { size: 0.55, curl: 0.64, rock: 0.4 } },
    squall: { about: 'A sharp gust rattles pale hulls across the path in quick succession.', speed: 1.45, colors: ['#efbf70', '#af6729', '#fff3bb'], params: { count: 9, size: 0.5, travel: 4.3, rock: 1.05 } },
    damp: { about: 'A few heavy casings creep along wet ground without shedding chaff.', speed: 0.7, params: { count: 5, travel: 1.6, rock: 0.14, size: 0.6 }, parts: { chaff: { off: true } } },
  },
  build(fx) { scatter(fx, false); },
  reduced(fx) { scatter(fx, true); },
});
