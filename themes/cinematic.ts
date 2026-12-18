import type { Theme } from '../core/types.ts';

/** Amber key light with a cool rim and a dense, copper-coloured falloff. */
export const cinematic: Theme = {
  id: 'cinematic',
  title: 'Cinematic',
  about: 'Warm white cores, amber light and a cool rim. Soft smoke, fine sparks and weighted, continuous motion.',
  roles: {
    core: '#fff9eb', primary: '#ffb969', secondary: '#9d5150', accent: '#71c5ce', dark: '#26202a', light: '#ffe8c7',
    good: '#77dcac', bad: '#ea5950', gold: '#efc46b', ink: '#100f16',
  },
  onLight: {
    core: '#522215', primary: '#cb621f', secondary: '#78322a', accent: '#177488', light: '#ad7043',
    good: '#147753', bad: '#b43027', gold: '#a86b13',
  },
  sprites: { spark: 'streak', mote: 'glow', puff: 'smoke', shard: 'triangle', flare: 'glow' },
  sheets: { puff: 'puff', flare: 'flame' }, hdr: 1,
  edge: 0.7, outline: 0, glow: 0.84, fps: 0, pixel: 0, chunk: 1.12, solid: 0,
  motion: { speed: 0.92, snap: 0.12 },
  sound: { pitch: 0.9, bright: 0.68 },
  font: { family: '"Segoe UI", "Microsoft YaHei", system-ui, sans-serif', weight: 700, outline: 0.08 },
  styles: ['cinematic'],
};
