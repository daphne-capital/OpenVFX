import { defineEffect, keys, TAU } from '../../core/index.ts';
import { bossProfile } from '../../shapes/breathing-boss.ts';

export default defineEffect({
  id: 'shadow.breathing-boss',
  title: 'Rim-lit breathing boss',
  category: 'shadow',
  use: 'Centre this horned silhouette on a boss portrait before the fight and stop it when the enemy steps into the light.',
  find: {
    en: ['breathing boss silhouette with rimlight', 'boss idle pose', 'backlit helmet', 'dark overlord', 'glowing eyes in shadow', 'armour rim light'],
    zh: ['首领呼吸剪影', '逆光魔王', '头盔轮廓光', '暗影中的双眼', '首领待机'],
  },
  events: ['spawn.enemy'],
  timing: 'sustained', duration: 3, release: 0.56,
  extent: 2.6, extentMax: 3.4,
  elemental: true, kind: 'rim', objects: ['armour', 'eyes'],
  params: {
    radius: { default: 2.6, min: 1.7, max: 3.4, about: 'Half the width of the portrait space in units.' },
    shoulders: { default: 1, min: 0.78, max: 1.07, about: 'Breadth of the shoulder plates and trailing mantle.' },
    horns: { default: 0.4, min: 0.23, max: 0.51, about: 'Hook height above the brow as a fraction of the portrait radius.' },
    depth: { default: 0.087, min: 0.035, max: 0.13, about: 'Rise and expansion of the chest on each intake of breath.' },
    inhale: { default: 0.41, min: 0.25, max: 0.67, about: 'Fraction of the breathing cycle spent drawing air in.' },
    rim: { default: 0.023, min: 0.013, max: 0.036, about: 'Width of the light caught along the armour edges.' },
    glare: { default: 1, min: 0.65, max: 1.38, about: 'Size of the glowing slits under the brow.' },
  },
  variants: {
    sentinel: { about: 'A broad, low-horned guard waits in a narrow band of icy light.', colors: ['#7af8ff', '#395ebc', '#e6ffff'], params: { shoulders: 1.07, horns: 0.24, depth: 0.04, rim: 0.015 }, speed: 0.76 },
    enraged: { about: 'A red glare flares as the boss takes short, heavy breaths.', colors: ['#ff462e', '#a51a50', '#ffcf52'], params: { depth: 0.13, inhale: 0.27, glare: 1.35, rim: 0.033 }, speed: 1.45 },
    spectre: { about: 'A thin, long-horned apparition hangs in violet light with no visible eyes.', colors: ['#cd84ff', '#5642a1', '#6dfff5'], params: { shoulders: 0.8, horns: 0.51, inhale: 0.62 }, parts: { eyes: { off: true } } },
  },
  build(fx) {
    const { radius, shoulders, horns, depth, inhale, rim, glare } = fx.p as Record<'radius' | 'shoulders' | 'horns' | 'depth' | 'inhale' | 'rim' | 'glare', number>;
    const phase = fx.rand.next() * 0.12;
    const key = (0.55 + 0.48 * fx.rand.next()) * (fx.rand.next() < 0.5 ? -1 : 1);
    const breath = (u: number): number => {
      const t = (u + phase) % 1;
      const rise = t < inhale ? t / inhale : (1 - t) / (1 - inhale);
      return (0.5 - 0.5 * Math.cos(TAU * 0.5 * rise)) * (fx.reduced ? 0.24 : 1);
    };
    const pose = {
      span: shoulders, horn: horns, key,
      lift: (u: number) => depth * breath(u),
      nod: (u: number) => depth * 0.74 * breath(u + 0.955),
      rim: (u: number) => rim * (0.89 + 0.33 * breath(u + 0.03)) * Math.sqrt(fx.intensity),
      glare: (u: number) => glare * (0.85 + 0.22 * breath(u + 0.92)),
    };
    const close = { size: keys([0, 1], [0.13, 0.97], [0.47, 0.48], [0.76, 0]) };
    fx.shape(bossProfile, { name: 'armour', size: radius, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { ...pose, pass: 0, tint: fx.recoloured('armour') ? 1 : 0 }, close });
    fx.shape(bossProfile, { name: 'rim', size: radius, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.55, p: { ...pose, pass: 1 }, close });
    fx.shape(bossProfile, { name: 'eyes', size: radius, color: 'accent', color2: 'core', glow: 0.8, p: { ...pose, pass: 2 }, close });
    fx.sound('hit', { pitch: 0.53, volume: 0.28 });
  },
});
