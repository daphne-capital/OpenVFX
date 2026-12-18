import { defineEffect } from '../../core/index.ts';
import { shoalCloud, silverMinnow } from '../../shapes/silver-fish-ribbon.ts';

const tau = Math.PI * 2;
const emerge = (u: number) => Math.min(1, Math.max(0, Math.min(u, 1 - u) * 7));

export default defineEffect({
  id: 'ambient.silver-fish-ribbon',
  title: 'Silver fish ribbon in cloud',
  category: 'ambient',
  use: 'Place between two patches of sky to send a winding school of silver fish through the mist.',
  find: {
    en: ['silver fish ribbon in cloud', 'school of fish in the sky', 'shoal swimming through mist', 'flying minnows', 'cloud fish'],
    zh: ['云中银鱼带', '银色鱼群', '穿云游鱼', '鱼群飞过云雾', '空中鱼群'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 3.6,
  extent: 3.8, extentMax: 4.6,
  kind: 'flock', objects: [],
  params: {
    count: { default: 12, min: 6, max: 13, about: 'Number of fish in the school.' },
    length: { default: 0.58, min: 0.32, max: 0.7, about: 'Half length of a leading fish including the forked tail.' },
    bend: { default: 1.05, min: 0.5, max: 1.48, about: 'Height of the winding crest along the swim path.' },
    spread: { default: 0.61, min: 0.26, max: 0.8, about: 'Distance of the flanking fish from the spine of the ribbon.' },
    span: { default: 2.85, min: 2.2, max: 3.35, about: 'Distance from the centre to each end of the swim.' },
    cloud: { default: 1.14, min: 0.65, max: 1.45, about: 'Size of the banks that the fish swim out of and into.' },
    crossing: { default: 0.63, min: 0.48, max: 0.78, about: 'Fraction of the passage taken by each fish, concentrating or stretching the school.' },
  },
  variants: {
    dawn: { about: 'A small group of large pearl fish weaving through peach clouds at dawn.', colors: ['#ffbb92','#b26b98','#ffe5c1','#fff7e3'], params: { count: 9, length: 0.55, bend: 1.4 } },
    rapids: { about: 'A quick, narrow stream of tiny fish against cobalt mist.', speed: 1.4, colors: ['#67ddee','#354392','#9af1ff','#efffff'], params: { count: 13, length: 0.4, crossing: 0.5, spread: 0.27, bend: 0.58 } },
    moonlight: { about: 'A slow shoal of moonlit silver fish in deep banks of night cloud.', speed: 0.72, colors: ['#9cb5d4','#435783','#cde2fa','#fafcff'], params: { cloud: 1.44, spread: 0.68, crossing: 0.73 } },
  },
  build(fx) {
    const { count, length, bend, spread, span, cloud, crossing } = fx.p as Record<'count' | 'length' | 'bend' | 'spread' | 'span' | 'cloud' | 'crossing', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.min(13, Math.max(3, Math.round(count * k)));
    const transit = crossing;
    const spacing = Math.min(1, Math.sqrt(12 / n));
    const phase = fx.rand.range(-0.18, 0.18);
    const wave = (s: number) => bend * Math.sin(tau * (s - 0.5) + phase);
    for (const side of [-1, 1]) {
      const s = side < 0 ? 0.11 : 0.89;
      fx.shape(shoalCloud, {
        name: 'clouds', color: 'primary', color2: 'secondary', color3: 'accent',
        pos: u => [k * (side * span * 0.76 + 0.24 * (u - 0.5)), k * (wave(s) - 0.15 + side * 0.1 * Math.sin(tau*u))],
        size: u => k * cloud * emerge(u) * (1.03 + 0.12 * Math.sin(tau*u*side)),
        p: { swell: u => Math.sin(tau*u*side) }, glow: 0.08,
      });
    }
    fx.ribbon({
      name: 'current', color: ['secondary', 'accent', 'primary'],
      path: (s, u) => [k * span * (s * 1.56 - 0.78), k * (wave(0.11 + 0.78*s) - 0.21 + 0.09*Math.sin(tau*(s-u)))],
      head: u => Math.min(1, u / crossing), tail: u => Math.max(0, 1 - (1-u) / crossing),
      width: u => k * 0.085 * cloud * emerge(u), taper: s => Math.sin(Math.PI*s), glow: 0.2,
    });
    // Stagger the two outside lanes around a line of larger, brighter fish.
    for (let i = 0; i < n; i++) {
      const lane = i % 3 - 1;
      const offset = spread * (lane + fx.rand.range(-0.22, 0.22));
      const yaw = fx.rand.range(0, tau);
      const size = k * length * spacing * fx.rand.range(0.86, 1.12) * (lane === 0 ? 1 : 0.74);
      const start = 0.045 + (1 - transit - 0.09) * i / (n-1);
      const beat = (u: number) => Math.sin(tau * 5 * u + yaw);
      fx.shape(silverMinnow, {
        name: lane === 0 ? 'leaders' : 'shoal', at: 3.6 * start, dur: 3.6 * transit,
        pos: u => [k * span * (2*u-1), k * (wave(u) + offset + 0.07 * Math.sin(tau*2*u+yaw))],
        rot: u => Math.atan(Math.PI * bend * Math.cos(tau*(u-0.5)+phase) / span) + 0.07 * beat(u),
        size: u => size * emerge(u), color: 'core', color2: lane === 0 ? 'secondary' : 'primary', color3: 'accent',
        p: { beat, roll: u => Math.sin(tau*2*u+yaw) }, glow: 0.12,
      });
    }
    fx.sound('hit', { at: 0.18, volume: 0.08, pitch: 0.65 });
  },
  reduced(fx) {
    const { count, length, bend, span, cloud, spread } = fx.p as Record<'count' | 'length' | 'bend' | 'span' | 'cloud' | 'spread', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.max(3, Math.round(count * k * 0.7));
    const wave = (s: number) => bend * Math.sin(tau * (s - 0.5));
    for (const side of [-1, 1]) {
      fx.shape(shoalCloud, { name: 'clouds', pos: [side * span * 0.76 * k, k * (wave(0.5 + side * 0.39) - 0.15)],
        size: u => k * cloud * emerge(u), color: 'primary', color2: 'secondary', color3: 'accent' });
    }
    fx.ribbon({ name: 'current', color: ['secondary', 'accent', 'primary'],
      path: s => [k * span * (s * 1.56 - 0.78), k * (wave(0.11 + 0.78*s) - 0.21)],
      width: u => k * 0.085 * cloud * emerge(u), taper: s => Math.sin(Math.PI*s) });
    for (let i = 0; i < n; i++) {
      const s = 0.15 + 0.7 * i / (n-1);
      const offset = spread * (i % 2 ? 0.5 : -0.5) + fx.rand.range(-0.06, 0.06);
      fx.shape(silverMinnow, { name: i % 2 ? 'leaders' : 'shoal',
        pos: [k * span * (2*s-1), k * (wave(s) + offset)],
        rot: Math.atan(Math.PI * bend * Math.cos(tau*(s-0.5)) / span),
        size: u => length * k * (i % 2 ? 1 : 0.75) * emerge(u), color: 'core', color2: 'secondary', color3: 'accent',
        p: { beat: u => 0.35*Math.sin(u*tau+i), roll: u => Math.sin(u*tau+i) } });
    }
    fx.sound('hit', { at: 0.18, volume: 0.08, pitch: 0.65 });
  },
});
