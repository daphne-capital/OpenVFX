import { defineEffect, fade, TAU } from '../../core/index.ts';
import { foilFlake } from '../../shapes/foil-flake.ts';

const period = 4;
const close = { size: (u: number) => Math.max(0, 1 - u * 1.45) ** 2 };

export default defineEffect({
  id: 'ambient.metallic-flakes',
  title: 'Floating metallic flakes',
  category: 'ambient',
  use: 'Place in a shaft of light above treasure or machinery to suspend slowly turning, reflective metal leaf.',
  find: {
    en: ['floating metallic flakes catching light', 'glinting metal dust', 'suspended foil flecks', 'tumbling metal leaf', 'shimmering metal shavings'],
    zh: ['漂浮的金属薄片反光', '闪烁的金属屑', '悬浮金箔', '金属粉尘闪光'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: period, release: 0.65,
  extent: 2.45, extentMax: 3.4,
  kind: 'motes', objects: [], elemental: true,
  params: {
    count: { default: 13, min: 7, max: 14, about: 'Number of broad flakes turning in the foreground.' },
    radius: { default: 1.85, min: 1.2, max: 2.55, about: 'Radius of the suspended cloud in units.' },
    size: { default: 0.49, min: 0.29, max: 0.62, about: 'Width of the larger foil scraps in units.' },
    breadth: { default: 0.93, min: 0.56, max: 1.2, about: 'Breadth of each scrap as it turns face on.' },
    drift: { default: 0.18, min: 0.05, max: 0.36, about: 'Distance the foil sways in a passing air current.' },
    flutter: { default: 0.56, min: 0.16, max: 0.93, about: 'Amount of rocking superimposed on the slow roll.' },
    shine: { default: 1, min: 0.35, max: 1.3, about: 'Reach and brilliance of the reflected points of light.' },
    dust: { default: 54, min: 26, max: 80, about: 'Fine metal fragments drifting through the cloud per second.' },
  },
  variants: {
    goldLeaf: { about: 'Broad sheets of beaten gold rock gently above a hoard.', colors: ['#ffbd37', '#9d5218', '#ffea87', '#fffbe3'], params: { count: 9, size: 0.52, breadth: 1.14, dust: 34 }, speed: 0.77 },
    silverMist: { about: 'A broad veil of silver filings shimmers in cool light.', colors: ['#8fadca', '#405779', '#bad6ed', '#ffffff'], params: { count: 14, size: 0.54, radius: 2.15, dust: 76, shine: 1.2 } },
    copperCurl: { about: 'Narrow copper curls flutter together in a tight eddy.', colors: ['#ef884b', '#833951', '#ffc886', '#fff2df'], params: { radius: 1.35, breadth: 0.62, drift: 0.32, flutter: 0.89 }, speed: 1.24 },
  },
  build(fx) {
    const { count, radius, size, breadth, drift, flutter, shine, dust } = fx.p as Record<
      'count' | 'radius' | 'size' | 'breadth' | 'drift' | 'flutter' | 'shine' | 'dust', number>;
    const calm = fx.reduced ? 0.26 : 1;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, TAU);
    const sway = drift * calm;
    // The small fragments can blow away independently. Their brightness peaks as they turn broadside.
    for (const fine of [true, false]) {
      const s = size * (fine ? 0.14 : 0.21);
      fx.sprites({
        name: fine ? 'filings' : 'chips', sprite: 'shard', rate: dust * fx.intensity * (fine ? 0.64 : 0.36),
        life: period / 4, from: { shape: 'disc', r: radius * (fine ? 0.99 : 0.93) },
        speed: [0.01 * calm, 0.55 * sway], gravity: 0.13 * calm, drag: 4.5,
        wobble: { amp: sway * 0.45, freq: 1.45 }, rot: [0, TAU], spin: [-1.1 * calm, 1.1 * calm],
        size: [s * 0.65, s * 1.26], sizeOver: fade(0.16, 0.24),
        close: { size: u => Math.max(0, 1 - 3 * u) },
        color: fine ? ['secondary', 'primary', 'secondary'] : ['accent', 'core', 'accent'], glow: fine ? 0.22 : 0.48,
        each(p) {
          const roll = Math.cos(phase + p.r[0] * TAU + p.u * TAU * calm);
          p.aspect = 1.2 + p.r[1] * 0.85;
          p.size *= 0.48 + 0.52 * Math.abs(roll);
          p.alpha *= 0.58 + 0.42 * Math.pow(Math.abs(roll), 8);
        },
      });
    }
    // Jittered spiral spacing keeps the largest facets separate. All angles close over a whole period.
    const n = Math.round(count);
    for (let i = 0; i < n; i++) {
      const a = phase + i * 2.4 + fx.rand.range(-0.23, 0.23);
      const r = radius * Math.sqrt((i + 0.4) / n) * fx.rand.range(0.84, 1.03);
      const x = r * Math.cos(a), y = r * Math.sin(a);
      const t = fx.rand.range(0, TAU);
      const roll = phase + TAU * i / n + fx.rand.range(-0.12, 0.12);
      const tilt = fx.rand.range(-1.5, 1.5);
      const reach = sway * fx.rand.range(0.62, 1.08);
      const broad = i % 3 !== 1;
      fx.shape(foilFlake, {
        name: broad ? 'leaves' : 'splinters', dur: period, close,
        pos: u => [x + reach * Math.sin(TAU * u + t), y + reach * 0.62 * Math.cos(TAU * u + a)],
        size: size * k * fx.rand.range(0.8, 1.24) * (broad ? 1 : 0.83),
        rot: u => tilt + calm * flutter * Math.sin(TAU * u + t),
        color: broad ? 'primary' : 'accent', color2: 'secondary', color3: 'core', glow: 0.15,
        p: {
          breadth: breadth * (broad ? 1 : 0.7), cut: fx.rand.range(0.16, 0.72), shine: shine * (fx.reduced ? 0.54 : 1),
          tilt: u => roll + (fx.reduced ? 0 : TAU * u) + calm * flutter * Math.sin(TAU * u * 2 + t),
        },
      });
    }
    fx.sound('sparkle', { volume: 0.18, pitch: 1.16 });
  },
});
