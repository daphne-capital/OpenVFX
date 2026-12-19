import { defineEffect } from '../../core/index.ts';
import { mixerStrip } from '../../shapes/mixer-strip.ts';

function smooth(t: number): number {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
}

export default defineEffect({
  id: 'ui.mixer-channel-dim',
  title: 'Dim inactive mixer channels',
  category: 'ui',
  use: 'Center on a mixer when a player solos a track so the other strips dim and their meters fall silent.',
  find: {
    en: ['dimming inactive mixer channels', 'solo track', 'fade unselected audio strips', 'mixer mute lights', 'channel isolation', 'fader level meters'],
    zh: ['调暗非活动混音通道', '调音台独奏', '淡化未选中的音轨', '静音指示灯', '推子电平表'],
  },
  events: ['ui.ready'],
  timing: 'once',
  duration: 1.65,
  extent: 2.05,
  extentMax: 3.4,
  kind: 'hud',
  objects: ['strips', 'controls'],
  params: {
    channels: { default: 5, min: 3, max: 7, about: 'Number of channel strips across the desk.' },
    focus: { default: 0.5, min: 0, max: 1, about: 'Position of the solo channel from the left end to the right end.' },
    spacing: { default: 0.76, min: 0.6, max: 0.91, about: 'Distance between neighboring strip centers.' },
    height: { default: 1.42, min: 1.08, max: 1.75, about: 'Half-height of the console including the trim knobs and solo keys.' },
    fadeTime: { default: 0.52, min: 0.2, max: 0.87, about: 'Seconds for the idle strips to settle to their low brightness.' },
    idle: { default: 0.3, min: 0.1, max: 0.49, about: 'Fraction of control light left on inactive channels.' },
    cap: { default: 1, min: 0.7, max: 1.23, about: 'Size of the slider handles relative to the rails.' },
    tempo: { default: 1.7, min: 0.6, max: 2.7, about: 'Level meter beats per second on live channels.' },
  },
  variants: {
    trio: { about: 'Three broad strips with the first track isolated for a small mixer.', params: { channels: 3, spacing: 0.9, focus: 0, cap: 1.19 }, hue: 46 },
    master: { about: 'A dense seven-track bank goes dark around the master on the right.', params: { channels: 7, focus: 1, spacing: 0.66, idle: 0.1, fadeTime: 0.29 }, hue: 165 },
    monitor: { about: 'A low, wide monitor leaves the muted controls readable during a slow fade.', params: { height: 1.08, idle: 0.45, fadeTime: 0.85, tempo: 0.8, spacing: 0.89 }, speed: 0.8, hue: -70 },
  },
  build(fx) {
    const { channels, focus, spacing, height, fadeTime, idle, cap, tempo } = fx.p as Record<
      'channels' | 'focus' | 'spacing' | 'height' | 'fadeTime' | 'idle' | 'cap' | 'tempo', number>;
    const count = Math.round(channels);
    const width = count * spacing / 1.92;
    const k = Math.sqrt(fx.intensity);
    const seed = fx.rand.angle();
    const size = (u: number) => k * (1 - smooth((u - 0.77) / 0.22));
    const bounds = [(u: number) => width * size(u), (u: number) => height * size(u)] as const;
    const p = {
      count, solo: Math.round(focus * (count - 1)), seed, cap, idle,
      fade: (u: number) => Math.max(0, (u * fx.duration - 0.22) / fadeTime),
      time: (u: number) => u * fx.duration * tempo * Math.PI * 2,
      swing: fx.reduced ? 0 : 1,
    };
    fx.shape(mixerStrip, { name: 'strips', size: bounds, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, p: { ...p, layer: 0 } });
    fx.shape(mixerStrip, { name: 'controls', size: bounds, color: 'primary', color2: 'core', color3: 'accent', glow: 0, p: { ...p, layer: 1 } });
    fx.shape(mixerStrip, { name: 'meters', size: bounds, color: 'primary', color2: 'accent', color3: 'core', glow: 0.24, p: { ...p, layer: 2 } });
    fx.shape(mixerStrip, { name: 'solo', size: bounds, color: 'accent', color2: 'primary', glow: 0.18, p: { ...p, layer: 3 } });
    fx.sound('pop', { at: 0.22, volume: 0.24, pitch: 0.82 });
  },
});
