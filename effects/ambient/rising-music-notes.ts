import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { songNote } from '../../shapes/song-note.ts';

const params = {
  count: { default: 6, min: 3, max: 9, about: 'Number of notes in the phrase.' },
  size: { default: 0.48, min: 0.34, max: 0.61, about: 'Half-size of each musical symbol.' },
  height: { default: 2.94, min: 2.1, max: 3.65, about: 'How high each note floats before it vanishes.' },
  spread: { default: 1.15, min: 0.66, max: 1.55, about: 'Width to either side of the singer.' },
  sway: { default: 0.21, min: 0.05, max: 0.38, about: 'Sideways swing as each note rocks in the air.' },
  phrasing: { default: 1.18, min: 0.85, max: 1.44, about: 'Seconds between the first and last notes, leaving the rest for their ascent.' },
  weight: { default: 1, min: 0.82, max: 1.16, about: 'Thickness of the stems, flags and noteheads.' },
  glints: { default: 15, min: 5, max: 28, about: 'Number of tiny twinkles drifting between notes.' },
};

function phrase(calm: boolean) {
  return function build(fx: Fx<keyof typeof params>) {
    const { count, size, height, spread, sway, phrasing, weight, glints } = fx.p;
    const n = Math.max(3, Math.round(count * Math.sqrt(fx.intensity) * (calm ? 0.58 : 1)));
    const life = fx.duration - phrasing - 0.09;
    const scale = Math.pow(fx.intensity, 0.22);
    const side = fx.rand.range(-1, 1) < 0 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const pair = i % 3 === 0;
      const lane = [0, -1, 1, -0.28, 0.87, -0.88][i % 6]! * side;
      const at = phrasing * i / (n - 1);
      const phase = fx.rand.range(0, 2 * Math.PI);
      const radius = size * scale * (pair ? 1.09 : fx.rand.range(0.8, 1.02));
      const drift = sway * (calm ? 0.2 : 1);
      const rise = height * fx.rand.range(0.89, 1.02) * fx.look.gravity;
      fx.shape(songNote, {
        name: pair ? 'beamedNotes' : 'singleNotes', at, dur: life,
        pos: u => {
          const t = u * life;
          const x = spread * lane * (calm ? 0.88 : 0.58 + 0.47 * Math.sin(u * 2.3));
          const y = calm ? 0.25 + 0.21 * (i % 3) + 0.22 * u : 1.26 * u - 0.26 * u * u;
          return [x + drift * Math.sin(phase + u * 5.5) + 0.5 * fx.look.wind * t * t, rise * y];
        },
        size: u => radius * Math.min(1, Math.sin(Math.min(1, u / 0.16) * Math.PI / 2)) * Math.min(1, (1 - u) / 0.27),
        rot: u => drift * 1.28 * Math.sin(phase + u * 5.5 + 1.1),
        color: pair ? 'primary' : i % 3 === 1 ? 'accent' : 'secondary',
        color2: pair ? 'secondary' : i % 3 === 1 ? 'primary' : 'accent', color3: 'core',
        glow: 0.32, p: { pair: pair ? 1 : 0, weight },
      });
    }
    fx.sprites({
      name: 'twinkles', sprite: 'flare', count: glints * fx.intensity, emit: phrasing,
      from: { shape: 'box', w: spread * 1.95, h: height * 0.32, at: [0, height * 0.21] },
      life: [life * 0.49, life * 0.94], gravity: -(calm ? 0.35 : 1.8) * height / (life * life),
      size: [size * 0.12, size * (fx.look.theme.pixel > 0 ? 0.21 : 0.34)], sizeOver: u => Math.sin(Math.PI * u),
      color: ['primary', 'core', 'accent'], glow: 0.7,
    });
    fx.sound('sparkle', { volume: 0.29, pitch: 0.88 });
    fx.sound('sparkle', { at: phrasing * 0.5, volume: 0.23, pitch: 1.1 });
    fx.sound('sparkle', { at: phrasing, volume: 0.2, pitch: 1.32 });
  };
}

export default defineEffect({
  id: 'ambient.rising-music-notes',
  title: 'Rising musical notes', category: 'ambient',
  use: 'Play at a singer’s mouth or a musical instrument to float a short melody into the air.',
  find: {
    en: ['floating musical notes rising', 'singing emote', 'music notes drifting up', 'eighth notes', 'bard song', 'whistling a tune'],
    zh: ['音符上飘', '漂浮的音符', '唱歌表情', '八分音符', '吟游诗人演奏', '吹口哨'],
  },
  events: ['spell.cast', 'victory'], timing: 'once', duration: 2.65,
  center: [0, 1.38], extent: 1.95, extentMax: 2.65,
  kind: 'glyph', objects: [], params,
  variants: {
    lullaby: { about: 'A few slow lavender notes for a lullaby.', speed: 0.72, colors: ['#a688ff', '#6295e9', '#f4acea'], params: { count: 3, sway: 0.09, glints: 6, spread: 0.83 } },
    fanfare: { about: 'Broad gold notes and bright flourishes announce a victory.', colors: ['#ffcb36', '#ff722d', '#fff69b'], speed: 1.22, params: { count: 8, spread: 1.5, glints: 27, weight: 1.13 } },
    whistle: { about: 'A lilting turquoise whistle with single notes and no chords.', colors: ['#0ca7aa', '#3361dc', '#10b581'], parts: { beamedNotes: { off: true } }, params: { size: 0.56, weight: 1.12, sway: 0.34, height: 3.15, count: 9 } },
  },
  build: phrase(false), reduced: phrase(true),
});
