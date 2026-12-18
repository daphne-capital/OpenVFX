import { defineEffect } from '../../core/index.ts';
import { dawnArc, dawnFan, dawnSky } from '../../shapes/sky-arc.ts';

const duration = 3.6;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function sunrise(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { bend, rise, width, mist, rays, reach, climb, stars } = fx.p as Record<'bend' | 'rise' | 'width' | 'mist' | 'rays' | 'reach' | 'climb' | 'stars', number>;
  const day = (u: number) => smooth(u / climb);
  const height = (u: number) => 0.32 + rise * (day(u) - 1) * (calm ? 0.16 : 1);
  const envelope = (u: number) => calm
    ? 0.34 * smooth(u / 0.48) * (1 - smooth((u - 0.53) / 0.46))
    : smooth(u / 0.2) * (1 - smooth((u - 0.73) / 0.26));
  const power = Math.min(1.25, Math.sqrt(fx.intensity));
  fx.post(dawnSky, {
    name: 'sky', dur: duration, color: 'primary', color2: 'secondary', color3: 'accent',
    alpha: u => envelope(u) * Math.min(1, 0.94 * power), glow: 0,
    p: { height, bend, day, stars },
  });
  fx.post(dawnFan, {
    name: 'rays', dur: duration, color: 'accent', color2: 'core',
    alpha: u => envelope(u) * day(u) * power * (calm ? 0.18 : 0.52), glow: 0.9,
    p: { height, bend, count: rays, reach },
  });
  fx.post(dawnArc, {
    name: 'arc', dur: duration, color: 'accent', color2: 'primary', color3: 'core',
    alpha: u => envelope(u) * (0.28 + 0.72 * day(u)) * Math.min(1, power), glow: 0.14,
    p: { height, bend, width, mist },
  });
  fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: duration * climb * 0.74 });
}

export default defineEffect({
  id: 'weather.sky-arc',
  title: 'Rising sky arc',
  category: 'weather',
  use: 'Play over the whole view at daybreak to raise a luminous arc and brighten the sky as the stars fade.',
  find: {
    en: ['sky arc rising and brightening', 'daybreak', 'dawn horizon glow', 'sky lighting up', 'first light'],
    zh: ['天际弧光升起', '天空渐亮', '破晓', '晨光照亮天际', '星光消退'],
  },
  events: ['level.start'],
  timing: 'once', duration, extent: 1,
  kind: 'glow', objects: ['sky'], elemental: true,
  params: {
    bend: { default: 0.74, min: 0.22, max: 1.18, about: 'How far the ends of the arc drop below its crown.' },
    rise: { default: 1.2, min: 0.55, max: 1.48, about: 'How far the arc climbs from the lower sky.' },
    width: { default: 0.065, min: 0.025, max: 0.16, about: 'Thickness of the bright horizon band.' },
    mist: { default: 0.24, min: 0.09, max: 0.5, about: 'How widely the rim light spreads into the air.' },
    rays: { default: 9, min: 4, max: 18, about: 'Number of light shafts per radian above the crest.' },
    reach: { default: 0.78, min: 0.38, max: 1.32, about: 'Height of the longest shafts of light.' },
    climb: { default: 0.72, min: 0.49, max: 0.84, about: 'Fraction of the play spent rising into daylight.' },
    stars: { default: 0.82, min: 0, max: 1, about: 'Brightness of the last stars before dawn, 0 for none.' },
  },
  variants: {
    paleBlue: {
      about: 'A pale blue sky gradually fills the view with daylight, without a sharp rim or rays.',
      colors: { primary: '#addfff', secondary: '#65adeb', core: '#f2fcff', accent: '#d7f4ff' },
      params: { bend: 0.24, rise: 1.42, climb: 0.66, stars: 0 },
      parts: { arc: { off: true }, rays: { off: true } },
    },
    amberDawn: {
      about: 'A low golden sunrise sends tall widely spaced rays through a violet sky.',
      colors: ['#ff9a54', '#613885', '#ffcf69', '#fff8da'],
      params: { bend: 0.36, rays: 5, reach: 1.28, mist: 0.42, rise: 0.95 },
    },
    polarNight: {
      about: 'A narrow turquoise arc climbs slowly through stars with no shafts of light.',
      colors: ['#156298', '#19265a', '#32edce', '#a4fff4'], speed: 0.76,
      params: { width: 0.034, mist: 0.14, bend: 1.12, climb: 0.8, stars: 1 },
      parts: { rays: { off: true } },
    },
  },
  build(fx) { sunrise(fx, false); },
  reduced(fx) { sunrise(fx, true); },
});
