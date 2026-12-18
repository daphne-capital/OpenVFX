import { clamp01, defineEffect, ease, TAU, type Fx } from '../../core/index.ts';
import { crimp, gripPane } from '../../shapes/shadow-rock-holds.ts';

function cast(fx: Fx, calm: boolean) {
  const { count, radius, spacing, length, slant, swing, shrink, lip, bolt, glass } = fx.p as Record<'count' | 'radius' | 'spacing' | 'length' | 'slant' | 'swing' | 'shrink' | 'lip' | 'bolt' | 'glass', number>;
  const k = Math.sqrt(fx.intensity);
  const n = Math.round(count);
  const envelope = (u: number) => ease.smooth(clamp01(Math.min(u / .105, (1 - u) / .205)));
  const phase = fx.rand.range(-.32, .32);
  if (glass > 0) {
    const reach = radius * (length + .96);
    const pane = Math.max(2.65, reach + (n > 1 ? .68 * spacing + .14 : 0),
      spacing * (n - 1) / 2 + Math.max(.33 + radius, reach - .33)) / .94;
    fx.shape(gripPane, {
      name: 'mounts', dur: fx.duration - .05, size: u => pane * k * envelope(u),
      glow: 0, color: 'primary', color2: 'secondary', color3: 'accent', p: { sheen: glass },
    });
  }
  // Stagger the grips like a short bouldering route. The light moves in wall space,
  // so subtract each grip's own rotation before sweeping its outline in local space.
  const route = Array.from({ length: n }, (_, i) => {
    const row = i - (n - 1) / 2;
    const x = n === 1 ? 0 : spacing * (i % 2 ? .64 : -.68) + fx.rand.range(-.14, .14);
    const y = spacing * row + .33;
    const r = radius * k * (i === Math.floor(n / 2) ? 1 : fx.rand.range(.74, .92));
    const rot = (i % 2 ? -.24 : .19) + fx.rand.range(-.19, .19);
    const cut = fx.rand.range(-.09, .08);
    const at = i * .043;
    const dur = fx.duration - .06 - at - .035 * (n - i - 1);
    const size = (u: number) => r * envelope(u);
    const distance = (u: number) => {
      const closing = ease.smooth(clamp01((u - .12) / .64));
      return length * (1 - shrink * closing) * (calm ? .53 : 1);
    };
    const arc = swing * (1 - .64 * Math.abs(slant)) * (calm ? .08 : 1);
    const angle = (u: number) => slant + arc * Math.sin(phase + TAU * 1.75 * (at + u * dur) / fx.duration);
    const span = (u: number) => 1 + distance(u) / 2;
    fx.shape(crimp, {
      name: 'shadows', at, dur, rot, glow: 0,
      pos: u => [x + .5 * size(u) * distance(u) * Math.sin(angle(u)), y - .5 * size(u) * distance(u) * Math.cos(angle(u))],
      size: u => size(u) * span(u), color: 'secondary', color2: 'primary', color3: 'accent',
      p: { cut, face: 1, span, dx: u => distance(u) * Math.sin(angle(u) - rot), dy: u => -distance(u) * Math.cos(angle(u) - rot) },
    });
    return { x, y, rot, at, dur, size, cut };
  });
  for (const { x, y, rot, at, dur, size, cut } of route) {
    fx.shape(crimp, {
      name: 'holds', at, dur, pos: [x, y], size, rot, glow: 0,
      color: 'primary', color2: 'secondary', color3: 'accent', p: { cut, lip },
    });
    fx.shape(crimp, {
      name: 'mounts', at, dur, pos: [x, y], size: u => size(u) * bolt, rot, glow: 0,
      color: 'primary', color2: 'secondary', color3: 'core', p: { face: 2 },
    });
  }
  fx.sound('hit', { at: .17, pitch: .74, volume: .24 });
  fx.sound('hit', { at: 1.63, pitch: 1.19, volume: .14 });
}

export default defineEffect({
  id: 'shadow.rock-holds',
  title: 'Shrinking rock hold shadows',
  category: 'shadow',
  use: 'Place at the centre of a climbing route as the light swings overhead and long shadows tuck back under the holds.',
  find: {
    en: ['shrinking rock hold shadows', 'climbing grip cast shadows', 'bouldering wall light shift', 'shortening handhold silhouettes'],
    zh: ['攀岩支点阴影缩短', '岩点投影收缩', '攀岩墙光影', '岩石抓点阴影'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.4, extent: 2.65, extentMax: 5.5,
  kind: 'shadow', objects: ['holds', 'mounts'],
  params: {
    count: { default: 3, min: 1, max: 4, about: 'Number of holds along the climbing route.' },
    radius: { default: .83, min: .58, max: 1, about: 'Half size of the largest grip.' },
    spacing: { default: 1.16, min: .92, max: 1.42, about: 'Distance between successive rows on the wall.' },
    length: { default: 1.86, min: .8, max: 2.35, about: 'Initial cast length in grip radii.' },
    slant: { default: .45, min: -.84, max: .84, about: 'Angle of the cast from straight down in radians.' },
    swing: { default: .14, min: 0, max: 1.1, about: 'Rocking angle of the light in radians, 0 for a fixed direction.' },
    shrink: { default: .94, min: 0, max: 1, about: 'Fraction of shadow length that retracts, 0 to keep the full cast.' },
    lip: { default: .28, min: .12, max: .47, about: 'Depth of the bevel beneath the gripping surface.' },
    bolt: { default: .19, min: .11, max: .31, about: 'Width of the recessed hex socket relative to its hold.' },
    glass: { default: 0, min: 0, max: 1, about: 'Strength of the reflective glass backing, 0 for none.' },
  },
  variants: {
    rockingGlass: {
      about: 'A single shadow rocks from side to side across a polished glass pane.',
      params: { count: 1, glass: 1, slant: 0, swing: 1.05, shrink: .08, length: 1.64, radius: .92 },
      colors: ['#69c7d9', '#324483', '#e1ffff'], speed: .72,
    },
    sandstone: {
      about: 'Two broad sandstone jugs cast deep shadows to the left in the late afternoon.',
      params: { count: 2, radius: 1, slant: -.78, length: 2.2, bolt: .12, lip: .4 },
      colors: ['#e79556', '#833956', '#ffe199'],
    },
    footholds: {
      about: 'Four small closely spaced footholds lose their short shadows in quick succession.',
      params: { count: 4, radius: .61, spacing: .95, length: 1.14, slant: -.22, bolt: .27 },
      speed: 1.42, colors: ['#8cce74', '#426579', '#e5f78c'],
    },
  },
  build(fx) { cast(fx, false); },
  reduced(fx) { cast(fx, true); },
});
