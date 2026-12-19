import { defineEffect, keys, TAU } from '../../core/index.ts';
import { pulseCrown } from '../../shapes/pulse-crown.ts';

export default defineEffect({
  id: 'ui.crown-pulse',
  title: 'Throbbing red crown',
  category: 'ui',
  use: 'Mark a threatened leader with a pulsing crown above their portrait until the danger passes.',
  find: {
    en: ['crown icon throbbing red', 'pulsing red crown', 'leader under threat', 'heartbeat crown badge', 'flashing king marker'],
    zh: ['红色皇冠脉动', '王冠图标跳动', '领袖危险提示', '国王标记', '皇冠心跳特效'],
  },
  events: ['ui.target'],
  timing: 'loop', duration: 1, release: 0.36,
  kind: 'hud', objects: ['crown', 'stones'],
  extent: 1.55, extentMax: 2.4,
  params: {
    size: { default: 1, min: 0.65, max: 1.3, about: 'Resting scale of the entire badge.' },
    peak: { default: 0.61, min: 0.48, max: 0.76, about: 'Height of the middle point above the centre.' },
    valley: { default: 0.02, min: -0.09, max: 0.16, about: 'Height of the two notches between the points.' },
    bead: { default: 0.077, min: 0.047, max: 0.115, about: 'Radius of the beads capping the three tips.' },
    jewel: { default: 0.15, min: 0.095, max: 0.21, about: 'Half-height of the cut centre stone.' },
    swell: { default: 0.24, min: 0.08, max: 0.36, about: 'Growth of the crown at the crest of a beat.' },
    sustain: { default: 2.5, min: 1.2, max: 5, about: 'Higher values shorten the bright part of each heartbeat.' },
    echo: { default: 0.22, min: 0.08, max: 0.38, about: 'Extra reach of the outline after the crown swells.' },
  },
  variants: {
    regent: { about: 'A tall gilded crown beats slowly for the reigning champion.', colors: ['#ffb42a', '#bd5019', '#fff28d'], speed: 0.7, params: { peak: 0.75, jewel: 0.2, sustain: 1.4 } },
    urgent: { about: 'A short, sharp crimson beat warns of imminent danger.', colors: ['#ff2029', '#980930', '#ff8877'], speed: 1.45, params: { swell: 0.35, sustain: 4.5, echo: 0.36 } },
    compact: { about: 'A small blue rank badge with a shallow pulse fits a crowded scoreboard.', colors: ['#36c9ff', '#4050de', '#78fff9'], params: { size: 0.72, bead: 0.1, peak: 0.5, swell: 0.11, echo: 0.09 } },
  },
  build(fx) {
    const { size, peak, valley, bead, jewel, swell, sustain, echo } = fx.p as Record<
      'size' | 'peak' | 'valley' | 'bead' | 'jewel' | 'swell' | 'sustain' | 'echo', number>;
    const scale = size * Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const offset = 0.06 * fx.rand.next();
    const beat = (u: number) => (0.5 + 0.5 * Math.cos(TAU * (u - 0.24 - offset))) ** sustain;
    const heat = (u: number) => calm ? 0.45 + 0.18 * beat(u) : beat(u);
    const width = (u: number) => scale * (1 + swell * (calm ? 0.3 : beat(u)));
    const follow = (u: number) => beat(u - 0.13);
    const close = { size: keys([0, 1], [0.14, 1.035], [0.62, 0.2], [0.86, 0]) };
    const geometry = { peak, valley, bead, jewel, heat };
    fx.shape(pulseCrown, {
      name: 'echo', close, size: u => width(u) + scale * echo * (calm ? 0.44 : 0.17 + follow(u)),
      color: fx.recoloured('echo') ? 'accent' : 'bad', color2: 'core', glow: 0.58,
      p: { ...geometry, layer: 2, line: u => calm ? 0.024 : 0.014 + 0.034 * follow(u) },
    });
    fx.shape(pulseCrown, {
      name: 'crown', close, size: width, glow: 0.06,
      color: fx.recoloured('crown') ? 'primary' : 'bad', color2: fx.recoloured('crown') ? 'secondary' : 'bad', color3: 'core',
      p: { ...geometry, layer: 0 },
    });
    fx.shape(pulseCrown, {
      name: 'stones', close, size: width, glow: 0.12,
      color: fx.recoloured('stones') ? 'accent' : 'bad', color2: fx.recoloured('stones') ? 'secondary' : 'bad', color3: 'core',
      p: { ...geometry, layer: 1, heat: u => heat(u + 0.045) },
    });
    fx.sound('hit', { at: 0.24 + offset, volume: 0.18, pitch: 0.72 });
  },
});
