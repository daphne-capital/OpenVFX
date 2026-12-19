import { defineEffect, ease, TAU } from '../../core/index.ts';
import { thawFilm, thawCrystal, thawDrop } from '../../shapes/snowflake-thaw.ts';

function phase(t: number, start: number, span: number) {
  return ease.smooth(Math.max(0, Math.min(1, (t - start) / span)));
}

export default defineEffect({
  id: 'ice.snowflake-thaw',
  title: 'Snowflakes melting inside bubbles',
  category: 'ice',
  use: 'Play over a thawing spell target as individual snow crystals turn to water inside unbroken bubbles.',
  find: {
    en: ['snowflakes melting inside bubbles', 'snowflake thaw', 'ice crystals in soap bubbles', 'melting snow globes'],
    zh: ['气泡里的雪花融化', '雪花化成水滴', '冰晶解冻', '泡泡里的雪花'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 2.4,
  extent: 2.55, extentMax: 5,
  kind: 'bubbles', objects: [], elemental: true,
  params: {
    count: { default: 4, min: 2, max: 5, about: 'Number of individual snow crystals.' },
    radius: { default: 1.12, min: 0.78, max: 1.38, about: 'Half size of the central bubble and its contents.' },
    spread: { default: 1.56, min: 1.46, max: 1.8, about: 'Separation in bubble radii between the centre and its neighbours.' },
    rim: { default: 0.055, min: 0.03, max: 0.092, about: 'Thickness of the reflective film.' },
    crystal: { default: 0.78, min: 0.56, max: 0.84, about: 'Span of the frozen flake relative to its bubble.' },
    weight: { default: 0.058, min: 0.04, max: 0.084, about: 'Thickness of each crystalline branch.' },
    thaw: { default: 0.73, min: 0.4, max: 0.91, about: 'Seconds for the tips to melt into the central bead.' },
    stagger: { default: 0.42, min: 0.12, max: 0.55, about: 'Delay in seconds from the first thaw to the last.' },
    basin: { default: 0, min: 0, max: 1, about: 'Use one glowing landing disk at 1 or separate clear bubbles at 0.' },
  },
  variants: {
    glowingCircle: {
      about: 'Snowflakes land in succession on a luminous circle and melt where they touch.',
      params: { basin: 1, count: 3, thaw: 0.57, stagger: 0.55, rim: 0.077 },
      parts: { film: { colors: ['#ffbb53', '#b7508b', '#fff7ce'] }, flakes: { colors: ['#8ddeff', '#267eeb', '#ffffff'] } },
    },
    twinPearls: {
      about: 'A pair of heavy, slowly melting crystals in lavender glass for a gentle dispel.',
      params: { count: 2, radius: 1.34, weight: 0.081, thaw: 0.91, stagger: 0.16 },
      colors: ['#c097ff', '#635ec9', '#88ffe9'], speed: 0.82,
    },
    quickMelt: {
      about: 'Five fine, widely spaced bubbles thaw almost together in a quick wash of mint.',
      params: { count: 5, spread: 1.8, radius: 0.9, rim: 0.039, thaw: 0.41, stagger: 0.13 },
      colors: ['#56f5c9', '#247aae', '#dbffab'], speed: 1.4,
    },
  },
  build(fx) {
    const { count, radius, spread, rim, crystal, weight, thaw, stagger, basin } = fx.p as Record<
      'count' | 'radius' | 'spread' | 'rim' | 'crystal' | 'weight' | 'thaw' | 'stagger' | 'basin', number>;
    const disk = basin >= 0.5;
    const n = Math.round(count);
    const R = radius * Math.sqrt(fx.intensity);
    const tilt = (fx.rand.next() - 0.5) * 0.56 + 0.63;
    const calm = fx.reduced ? 0.2 : 1;
    const end = (t: number) => 1 - phase(t, 1.91, 0.4);
    const floor = -0.78 * R;
    if (disk) {
      fx.shape(thawFilm, {
        name: 'film', size: u => 1.38 * R * 2.01 * phase(u, 0, 0.105) * end(u * 2.4), pos: [0, floor],
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.72,
        p: { basin: 1, rim, shine: u => 0.065 * Math.sin(TAU * u) * calm },
      });
    }
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const a = tilt + TAU * (i - 1) / (n - 1);
      const seed = fx.rand.next();
      const r = R * (disk ? Math.min(0.69, 2.1 / n) : i === 0 ? 1 : 0.49 + 0.136 * seed);
      const gap = i === 0 ? 0 : R * spread;
      const x = disk ? (f - 0.5) * R * spread * 1.42 : Math.cos(a) * gap;
      const y = disk ? floor + (seed - 0.43) * R * 0.46 : Math.sin(a) * gap;
      const contact = 0.49 + stagger * (disk ? f : 1 - f);
      const open = (t: number) => phase(t, f * 0.14, 0.24) * end(t);
      const melt = (t: number) => phase(t, contact, thaw);
      const drift = (t: number) => calm * r * 0.071 * Math.sin(3.1 * t + seed * TAU);
      const center = (t: number): [number, number] => disk
        ? [(x + drift(t)) * end(t), floor + (y - floor) * end(t)]
        : [x + drift(t), y + drift(t + 0.53)];
      if (!disk) {
        fx.shape(thawFilm, {
          name: 'film', size: u => 1.38 * r * open(u * 2.4), pos: u => center(u * 2.4),
          color: 'primary', color2: 'secondary', color3: 'core', glow: 0.32,
          p: { basin: 0, rim, shine: u => 0.061 * Math.sin(TAU * u + seed) * calm },
        });
      }
      const iceRadius = (t: number) => r * crystal * open(t) * (1 - 0.32 * melt(t));
      const seat = (t: number) => disk ? iceRadius(t) * 0.84 * (1 - melt(t)) : r * (0.08 - 0.15 * melt(t));
      fx.shape(thawCrystal, {
        name: 'flakes', color: 'core', color2: 'accent', color3: 'primary', glow: 0.56,
        size: u => 1.3 * iceRadius(u * 2.4) * (1 - phase(melt(u * 2.4), 0.78, 0.22)),
        pos: u => {
          const t = u * 2.4;
          const [cx, cy] = center(t);
          const approach = disk ? (1 - Math.min(1, t / contact) ** 2) * R * (0.52 + 1.22 * calm) : 0;
          return [cx, cy + seat(t) + approach];
        },
        rot: u => seed * TAU + calm * (i % 2 ? -1 : 1) * u * 1.38,
        p: { melt: u => melt(u * 2.4), weight },
      });
      const settle = (t: number) => phase(t, contact + thaw * 0.79, 0.32);
      fx.shape(thawDrop, {
        name: 'meltwater', color: 'accent', color2: 'secondary', color3: 'core', glow: 0.28,
        size: u => r * 0.47 * phase(melt(u * 2.4), 0.38, 0.58) * open(u * 2.4),
        pos: u => {
          const t = u * 2.4;
          const [cx, cy] = center(t);
          return [cx, cy + (disk ? seat(t) : (seat(t) - r * 0.51 * settle(t)) * end(t))];
        },
        p: { stretch: u => Math.sin(Math.PI * settle(u * 2.4)), settle: u => settle(u * 2.4) },
      });
    }
    fx.sound('sparkle', { at: 0.12, volume: 0.46 });
    fx.sound('pop', { at: 0.49 + thaw * 0.89, volume: 0.33 });
  },
});
