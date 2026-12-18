import { clamp01, defineEffect } from '../../core/index.ts';
import { readingRoom, recessedLights, lampSpill, pleatedLamp } from '../../shapes/light-room-dim-to-lamp.ts';

export default defineEffect({
  id: 'light.room-dim-to-lamp',
  title: 'Room lights dim to a table lamp',
  category: 'light',
  use: 'Center on a reading nook as the ceiling lights dim in sequence, leaving one table lamp and its pool of light.',
  find: {
    en: ['room lights dimming to lamp', 'turn down the overhead lights', 'only the bedside lamp stays on', 'room fades to lamplight', 'reading light at night'],
    zh: ['室内灯光渐暗只剩台灯', '顶灯依次熄灭', '床头灯亮着', '夜间阅读灯', '房间灯光变暗'],
  },
  events: ['level.complete'],
  kind: 'glow',
  objects: ['room', 'lamp'],
  timing: 'once', duration: 3, extent: 3,
  params: {
    lights: { default: 3, min: 2, max: 5, about: 'Number of recessed lights across the ceiling.' },
    dimTime: { default: 0.48, min: 0.24, max: 0.65, about: 'Fraction of the scene spent dimming the overhead lights.' },
    stagger: { default: 0.45, min: 0, max: 0.8, about: 'Delay between lights as a share of the dimming time, with 0 for simultaneous dimming.' },
    depth: { default: 1, min: 0.58, max: 1, about: 'How much of the ambient light drains from the room.' },
    shade: { default: 0.31, min: 0.22, max: 0.39, about: 'Width of the pleated lampshade and the top of its beam.' },
    pool: { default: 0.56, min: 0.4, max: 0.76, about: 'Reach of the lamplight across the tabletop.' },
    position: { default: 0.1, min: -0.18, max: 0.18, about: 'Position of the lamp along the table from left to right.' },
  },
  variants: {
    bedtime: { about: 'Two lights dim together above a broad amber bedside lamp.',
      colors: ['#ffbe60', '#423465', '#ff824c'], speed: 0.8, params: { lights: 2, stagger: 0, shade: 0.38, position: -0.15 } },
    lastDesk: { about: 'Five office lights go out in quick succession over a small blue desk light.',
      colors: ['#7cdcff', '#26346f', '#92afff'], params: { lights: 5, stagger: 0.8, dimTime: 0.36, shade: 0.23, pool: 0.41 } },
    dusk: { about: 'A little rose light remains in the room around a wide reading pool.',
      colors: ['#ff9482', '#542252', '#f1ade2'], params: { depth: 0.61, dimTime: 0.62, pool: 0.75, position: 0, lights: 4 } },
  },
  build(fx) {
    const { lights, dimTime, stagger, depth, shade, pool, position } = fx.p as Record<
      'lights' | 'dimTime' | 'stagger' | 'depth' | 'shade' | 'pool' | 'position', number>;
    const count = Math.round(lights);
    const offset = position + fx.rand.range(-0.025, 0.025);
    const direction = fx.rand.range(0, 1) < 0.5 ? -1 : 1;
    const pleats = Math.round(fx.rand.range(8, 13));
    const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
    const phase = (u: number) => clamp01((u - 0.1) / dimTime);
    const dusk = (u: number) => depth * smooth(phase(u));
    const power = (u: number) => 0.25 + 0.75 * smooth((phase(u) - 0.14) / 0.76);
    const span = 3 * Math.sqrt(fx.intensity);
    const size = (u: number) => span * (0.75 + 0.25 * smooth(u / 0.09)) * smooth((0.97 - u) / 0.17);
    const dur = fx.duration;
    fx.shape(readingRoom, { name: 'room', dur, size, color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      p: { dusk, count } });
    fx.shape(recessedLights, { name: 'overhead', dur, size, color: 'accent', color2: 'primary', color3: 'core', glow: 0.25,
      p: { count, phase, stagger, depth, direction } });
    fx.shape(lampSpill, { name: 'lamplight', dur, size, color: 'primary', color2: 'accent', color3: 'core', glow: 0.32,
      p: { offset, power, shade, pool } });
    fx.shape(pleatedLamp, { name: 'lamp', dur, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { offset, power, shade, pleats } });
    fx.sound('hit', { at: 0.1 * dur, pitch: 1.45, volume: 0.09 });
  },
});
