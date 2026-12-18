import { clamp01, defineEffect, ease, fade } from '../../core/index.ts';
import { dockCrate, dockLight, dockShade } from '../../shapes/sodium-crate-lamp.ts';

export default defineEffect({
  id: 'light.sodium-crate-lamp',
  title: 'Sodium lamp over stacked crates',
  category: 'light',
  use: 'Place at the foot of a warehouse stack as a hanging sodium lamp warms up and picks out the crate lids.',
  find: {
    en: ['sodium lamp warming stacked crates', 'warehouse light over wooden boxes', 'amber loading dock spotlight', 'cargo stack under a pendant lamp'],
    zh: ['钠灯照亮堆叠的木箱', '仓库吊灯渐亮', '货场暖黄色灯光', '木箱上的琥珀色光束'],
  },
  events: ['chest.open'],
  timing: 'once', duration: 3.6,
  extent: 2.55, extentMax: 3.05, center: [0, 2],
  kind: 'lightcast', objects: ['crates', 'shade'],
  params: {
    spread: { default: 2.42, min: 1.65, max: 2.95, about: 'Half width of the shaft and the pool on the dock.' },
    focus: { default: 0.47, min: 0.16, max: 0.84, about: 'Share of the shaft illuminated at full strength.' },
    warmup: { default: 0.57, min: 0.24, max: 0.78, about: 'Fraction of the play needed to reach full sodium light.' },
    crateSize: { default: 0.81, min: 0.62, max: 0.92, about: 'Size of the three wooden cases in the stack.' },
    boards: { default: 5, min: 3, max: 8, about: 'Number of narrow planks across each front panel.' },
    shadeSize: { default: 0.58, min: 0.39, max: 0.78, about: 'Radius of the metal reflector and its tube.' },
    dust: { default: 32, min: 9, max: 62, about: 'Number of dust specks caught by the lamp.' },
  },
  variants: {
    nightShift: {
      about: 'A low orange bulb gradually lights the tall stack on a dusty night shift.',
      colors: ['#ffaf26', '#a74518', '#f47520', '#fff7bc'],
      params: { warmup: 0.75, crateSize: 0.91, spread: 2.8, dust: 60 },
    },
    inspection: {
      about: 'A tight blue-white inspection lamp comes on quickly over small freight cases.',
      colors: ['#77dfff', '#264593', '#6499de', '#f0ffff'],
      params: { focus: 0.81, warmup: 0.24, spread: 1.68, crateSize: 0.65, shadeSize: 0.42, boards: 7 },
    },
    loadingBay: {
      about: 'A broad overhead floodlight spills in from beyond the top of the loading bay.',
      parts: { shade: { off: true }, tube: { off: true } },
      params: { spread: 2.95, focus: 0.72, boards: 3, dust: 14 },
      colors: ['#ffd578', '#7e4b32', '#db753a', '#fffada'],
    },
  },
  build(fx) {
    const { spread, focus, warmup, crateSize, boards, shadeSize, dust } = fx.p as Record<
      'spread' | 'focus' | 'warmup' | 'crateSize' | 'boards' | 'shadeSize' | 'dust', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(0, 6.28);
    const lampX = fx.rand.range(-0.22, 0.22);
    const upperX = fx.rand.range(-0.62, 0.12);
    const flat = fx.look.solid > 0;
    const smooth = (x: number) => ease.smooth(clamp01(x));
    const exit = (u: number) => smooth((0.97 - u) / 0.17);
    const frame = (u: number) => k * exit(u);
    const heat = (u: number) => (0.19 + 0.81 * smooth(u / warmup)) * (0.96 + 0.04 * Math.sin(phase + u * 14)) * smooth((0.88 - u) / 0.2);
    const gold = (part: string) => fx.recoloured(part) ? 'primary' as const : 'gold' as const;
    const bulb = 3.39;
    fx.sound('rise', { pitch: 0.71, volume: 0.12 });
    fx.shape(dockLight, {
      name: 'pool', dur: fx.duration, pos: [0, 0.1],
      size: [u => spread * frame(u), u => 0.49 * frame(u)],
      color: gold('pool'), color2: 'secondary', color3: 'accent', glow: flat ? 0 : 0.38,
      p: { section: 1, heat },
    });
    fx.shape(dockLight, {
      name: 'shaft', dur: fx.duration, pos: u => [lampX * frame(u), bulb * 0.5 * frame(u)],
      size: [u => spread * frame(u), u => bulb / 1.92 * frame(u)],
      color: fx.recoloured('shaft') && !fx.recoloured('shaft', true) ? 'accent' : gold('shaft'),
      color2: 'accent', color3: 'core', glow: flat ? 0 : 0.44,
      p: { section: 0, heat, focus, drift: u => phase + u * 3.5 },
    });
    // The top case sits across the join; its lid catches the light first.
    const stack = [[-0.96, 0.91], [0.96, 0.91], [upperX, 2.43]] as const;
    for (const [x, y] of stack) {
      const grain = fx.rand.range(0, 9);
      fx.shape(dockCrate, {
        name: 'crates', dur: fx.duration,
        pos: u => [x * crateSize * frame(u), y * crateSize * frame(u)],
        size: [u => crateSize * frame(u), u => crateSize * frame(u)],
        color: y < 1 && fx.recoloured('crates') && !fx.recoloured('crates', true) ? 'secondary' : gold('crates'),
        color2: 'secondary', color3: fx.recoloured('crates') ? 'accent' : 'gold', glow: 0,
        p: { boards: Math.round(boards), grain, key: x * 0.62 - lampX, heat: u => heat(u) * (y > 1 ? 1 : 0.74 + 0.14 * smooth(u / warmup)) },
      });
    }
    fx.shape(dockShade, {
      name: 'shade', dur: fx.duration,
      pos: u => [lampX * frame(u), (bulb + 0.66 * shadeSize) * frame(u)],
      size: u => shadeSize * frame(u), color: gold('shade'), color2: 'secondary', color3: 'accent', glow: 0,
      p: { heat },
    });
    fx.shape(dockLight, {
      name: 'tube', dur: fx.duration, pos: u => [lampX * frame(u), bulb * frame(u)],
      size: [u => shadeSize * 1.34 * frame(u), u => shadeSize * 0.52 * frame(u)],
      color: gold('tube'), color2: 'accent', color3: fx.recoloured('tube', true) ? 'primary' : 'core', glow: flat ? 0 : 0.72,
      p: { section: 2, heat },
    });
    fx.sprites({
      name: 'dust', sprite: 'mote', count: dust * fx.intensity, at: 0.18, emit: 1.82, life: [0.57, 1.03],
      from: { shape: 'box', at: [lampX * k, 2.27 * k], w: 0.61 * spread * k, h: 1.55 * k },
      speed: [0.04, 0.22], gravity: 0.36, drag: 0.85, size: [0.021, 0.046],
      color: ['accent', 'core', gold('dust')], alphaOver: fade(0.25, 0.39), glow: 0.48,
    });
  },
});
