import { defineEffect, ease } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';
import { bubbleNote, melodyFilm } from '../../shapes/melody-film.ts';

const params = {
  count: { default: 5, min: 3, max: 7, about: 'Number of bubbles in the melody.' },
  radius: { default: 0.53, min: 0.39, max: 0.62, about: 'Radius of a full bubble before it pops.' },
  height: { default: 2.32, min: 1.8, max: 2.82, about: 'Height of the highest pop above the source.' },
  spread: { default: 1.12, min: 0.87, max: 1.42, about: 'Distance to the outer voices of the phrase.' },
  sway: { default: 0.14, min: 0.04, max: 0.24, about: 'Sideways drift as the notes rock in their shells.' },
  phrase: { default: 1.54, min: 1.26, max: 1.81, about: 'Seconds between the first and last launches, trading float time for spacing.' },
  weight: { default: 1.02, min: 0.83, max: 1.2, about: 'Weight of the note heads and stems.' },
  drops: { default: 9, min: 4, max: 16, about: 'Beads of film flung out by each burst.' },
};

function melody(calm: boolean) {
  return function build(fx: Fx<keyof typeof params>) {
    const { count, radius, height, spread, sway, phrase, weight, drops } = fx.p as Record<keyof typeof params, number>;
    const n = Math.round(count);
    const flight = fx.duration - phrase - 0.49;
    const mirror = fx.rand.next() < 0.5 ? -1 : 1;
    const { wind, gravity } = fx.look;
    for (let i = 0; i < n; i++) {
      const lane = [0, -1, 1][i % 3]! * mirror;
      const pair = lane === 0;
      const at = phrase * i / (n - 1);
      const pop = at + flight;
      const phase = fx.rand.angle();
      const spacing = 1 - 0.064 * Math.max(0, n - 5);
      const r = radius * spacing * Math.pow(fx.intensity, 0.22) * (pair ? 1.07 : fx.rand.range(0.81, 0.97));
      const lift = height * gravity * (pair ? 1 : fx.rand.range(0.76, 0.94));
      const swing = sway * (calm ? 0.12 : 1);
      const position = (t: number): Vec2 => {
        const u = Math.min(1, t / flight);
        const x = lane * spread * (calm ? 1 : 0.63 + 0.41 * ease.out(u));
        const y = calm ? (Math.floor(i / 3) % 2 ? 0.14 : 0.73) + 0.09 * u : 1.14 * u - 0.14 * u * u;
        return [x + swing * Math.sin(phase + u * 5) + 0.5 * wind * t * t, lift * y];
      };
      const inflate = (t: number) => ease.outBack(Math.min(1, t / 0.27));
      const shellLife = flight + 0.235;
      const filmSize = (u: number) => {
        const t = u * shellLife;
        const swell = ease.smooth(Math.max(0, Math.min(1, (t - flight + 0.11) / 0.11)));
        return r * inflate(t) * (1 + 0.085 * swell) / 0.616;
      };
      const squash = (u: number) => 1 + swing * 0.38 * Math.sin(phase + u * 12);
      fx.shape(melodyFilm, {
        name: 'bubbles', at, dur: shellLife, pos: u => position(u * shellLife),
        size: [u => filmSize(u) * squash(u), u => filmSize(u) / squash(u)],
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.24,
        p: { turn: phase, tear: u => Math.max(0, (u * shellLife - flight) / 0.235) },
      });
      const noteLife = flight + 0.32;
      fx.shape(bubbleNote, {
        name: 'notes', at, dur: noteLife,
        pos: u => {
          const t = u * noteLife;
          const [x, y] = position(t);
          return [x, y + (calm ? 0 : r * 0.83 * ease.out(Math.max(0, (t - flight) / 0.32)) * gravity)];
        },
        size: u => {
          const t = u * noteLife;
          const release = Math.max(0, (t - flight) / 0.32);
          return r * (pair ? 0.75 : 0.8) * inflate(t) * (1 + 0.5 * Math.sin(release * Math.PI)) * (1 - release ** 3);
        },
        rot: u => swing * 1.45 * Math.sin(phase + u * 6),
        color: 'accent', color2: 'primary', color3: 'core', p: { pair: pair ? 1 : 0, weight }, glow: 0.34,
      });
      fx.sprites({
        name: 'droplets', at: pop, sprite: 'mote', count: drops * fx.intensity,
        from: { shape: 'ring', r: r * 1.04, at: position(flight) }, life: [0.24, 0.42],
        speed: calm ? [0.2, 0.53] : [r * 2.9, r * 5.1], drag: 3.8, gravity: calm ? 0.25 : 2.3,
        size: [r * 0.076, r * 0.155], sizeOver: u => 1 - u * u,
        color: ['core', 'primary', 'secondary'], glow: 0.53,
      });
      fx.sound('sparkle', { at: pop, pitch: [0.8, 1, 1.2, 1.6, 1.2, 1, 0.8][i]!, volume: 0.26 });
    }
  };
}

export default defineEffect({
  id: 'ambient.music-note-bubbles', category: 'ambient', title: 'Popping music note bubbles',
  use: 'Play above a singer or instrument to send up soap bubbles that burst on successive notes of a tune.',
  find: {
    en: ['floating music note bubbles popping', 'melody in soap bubbles', 'singing bubbles burst', 'floating eighth notes', 'musical bubble pop'],
    zh: ['漂浮的音符泡泡破裂', '音乐气泡', '音符泡泡爆开', '歌声化作泡泡', '上升的八分音符'],
  },
  timing: 'once', duration: 3.32, events: ['spell.cast', 'victory'], elemental: true,
  kind: 'glyph', objects: [], center: [0, 1.14], extent: 2.26, extentMax: 3.03, params,
  variants: {
    lullaby: { about: 'Three large pearly bubbles drift slowly up before bedtime.', speed: 0.74,
      colors: ['#a0dfff', '#9981ea', '#ec98cf'], params: { count: 3, radius: 0.62, sway: 0.07, drops: 5, phrase: 1.3 } },
    staccato: { about: 'Seven small bubbles snap in quick succession for a brisk tune.', speed: 1.35,
      colors: ['#ffe269', '#ec5823', '#ff9c40'], params: { count: 7, radius: 0.4, phrase: 1.8, height: 2.75, weight: 1.18 } },
    seaSong: { about: 'A wide swaying chorus breaks into a shower of sea foam.',
      colors: ['#4eefe0', '#4172db', '#a9f767'], params: { spread: 1.4, sway: 0.24, drops: 16, height: 1.86, count: 4 } },
  },
  build: melody(false), reduced: melody(true),
});
