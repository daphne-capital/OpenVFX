import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Params = 'size' | 'puffs' | 'rise' | 'fadeTime' | 'wisps' | 'grit' | 'glowAmount' | 'drift';

const DURATION = 1.25;

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const R = 0.62 * fx.p.size * k;
  const soft = fx.look.edge > 0.2;
  const rise = (calm ? 0.5 : 1) * fx.p.rise;
  const fadeT = fx.p.fadeTime;
  const life: [number, number] = [0.5 * fadeT, 0.78 * fadeT];

  // ---- 1. Faint glow at the start of the puff, fading with it.
  if (soft && fx.p.glowAmount > 0.02) {
    fx.shape(glow, {
      name: 'puffGlow', dur: 0.7 * fadeT, size: R * 2.6, pos: [0, R * 0.3],
      color: 'accent', color2: 'core', glow: 1,
      alpha: keys([0, 0], [0.12, 0.7 * fx.p.glowAmount], [1, 0]),
      p: { power: 1.8 },
    });
  }

  // ---- 2. The few round puffs that make the single small cloud.
  fx.sprites({
    name: 'puffBody', sprite: 'disc', count: fx.p.puffs * fx.intensity, emit: 0.06, life,
    from: { shape: 'disc', r: R * 0.25 }, speed: [0.2 * R, 0.8 * R], drag: 1.6,
    gravity: -0.9 * rise, wobble: calm ? undefined : { amp: 0.03 * R * 4, freq: 1.6 },
    size: [0.8 * R, 1.25 * R],
    sizeOver: keys([0, 0.3], [0.22, 0.95], [0.65, 1.2], [1, 1.35]),
    alpha: soft ? 0.7 : 0.95, alphaOver: fade(0.08, 0.7),
    color: ['primary', 'primary', 'secondary'], glow: soft ? 0.12 : 0.05,
  });

  // ---- 3. Smaller, paler wisps peeling upward off the top.
  if (fx.p.wisps >= 1) {
    fx.sprites({
      name: 'wisps', at: 0.08, sprite: 'puff', count: fx.p.wisps * fx.intensity, emit: 0.18,
      life: [0.55 * fadeT, 0.95 * fadeT], from: { shape: 'disc', r: R * 0.35 },
      speed: [0.3 * R, 0.9 * R], drag: 2.4, gravity: -1.3 * rise,
      wobble: calm ? undefined : { amp: 0.05 * R * 4, freq: 2.1 },
      size: [0.35 * R, 0.6 * R], sizeOver: keys([0, 0.4], [0.3, 1], [1, 1.5]),
      alpha: soft ? 0.5 : 0.9, alphaOver: fade(0.1, 0.65),
      color: ['core', 'accent', 'primary'], glow: soft ? 0.4 : 0.05,
    });
  }

  // ---- 4. Fine dust specks thrown out of the puff and falling back.
  if (fx.p.grit >= 1) {
    fx.sprites({
      name: 'grit', sprite: 'mote', count: fx.p.grit * fx.intensity, emit: 0.1,
      life: [0.4 * fadeT, 0.85 * fadeT], from: { shape: 'disc', r: R * 0.3 },
      speed: [R * 1.4, R * 3.2], drag: 3.5, gravity: 0.7,
      size: [0.07 * R * 2, 0.14 * R * 2], sizeOver: keys([0, 0.6], [0.2, 1], [1, 0.3]),
      alphaOver: fade(0.05, 0.6), color: ['secondary', 'core', 'accent'], glow: soft ? 0.6 : 0.1,
    });
  }

  // ---- 5. Sideways drift of the leftover haze, lazily pulled by the air.
  if (fx.p.drift >= 1) {
    fx.sprites({
      name: 'haze', at: 0.2, sprite: 'disc', count: fx.p.drift * fx.intensity, emit: 0.2,
      life: [0.5 * fadeT, 0.8 * fadeT], from: { shape: 'disc', r: R * 0.6 }, dir: 0,
      speed: [0.1 * R, 0.4 * R], drag: 2, gravity: -0.5 * rise,
      size: [0.9 * R, 1.4 * R], sizeOver: keys([0, 0.5], [0.4, 1], [1, 1.25]),
      alpha: soft ? 0.28 : 0.8, alphaOver: fade(0.2, 0.75),
      color: ['secondary', 'primary', 'accent'], glow: soft ? 0.2 : 0.03,
    });
  }

  fx.sound('whoosh', { volume: 0.2, pitch: 1.5 });
}

export default defineEffect({
  id: 'smoke.tiny-puff-fade',
  title: 'Tiny puff fade',
  category: 'smoke',
  kind: 'vapour',
  objects: [],
  use: 'A single small puff of smoke or dust that pops out, drifts up a little and fades away; place it at a vent, a pipe, a footstep or a tiny hit.',
  find: {
    en: ['tiny smoke puff fading', 'smoke puff', 'small puff of smoke', 'dust puff', 'vent dust puff fading glow', 'puff fade', 'little smoke puff'],
    zh: ['小烟团', '烟雾渐隐', '一小团烟', '尘土小团', '通风口灰尘'],
  },
  events: ['hit.light', 'footstep'],
  timing: 'once',
  duration: DURATION,
  center: [0, 0.25],
  extent: 1.9,
  // At size 1.8 with rise 2 and drift, the puffs and wisps climb about 2.4 units from the centre.
  extentMax: 3.2,
  elemental: true,
  params: {
    size: { default: 1, min: 0.5, max: 1.8, about: 'Overall size of the puff in units.' },
    puffs: { default: 6, min: 2, max: 14, about: 'How many round puffs make up the little cloud.' },
    rise: { default: 1, min: 0.2, max: 2, about: 'How briskly the puff climbs as it fades; 0.2 hangs low.' },
    fadeTime: { default: 1, min: 0.5, max: 1.5, about: 'How long the puff lingers before it is gone, as a share of the usual time.' },
    wisps: { default: 5, min: 0, max: 14, about: 'Paler thin wisps peeling off the top; 0 for none.' },
    grit: { default: 4, min: 0, max: 16, about: 'Dust specks flung out and falling back; 0 for none.' },
    glowAmount: { default: 0.5, min: 0, max: 1, about: 'Strength of the faint glow inside the puff; 0 for none.' },
    drift: { default: 3, min: 0, max: 8, about: 'Wide faint haze left behind that fades last; 0 for none.' },
  },
  variants: {
    ventDust: {
      about: 'Dust puffing out of a vent with a warm glow fading inside it and a handful of specks.',
      colors: ['#c9b79a', '#8a7358', '#ffcf7a', '#fff1c9'],
      params: { grit: 12, glowAmount: 1, puffs: 8, fadeTime: 1.2 },
    },
    steamWisp: {
      about: 'A thin cool white wisp that climbs quickly with no grit or glow.',
      colors: ['#e8f4ff', '#a9c4de', '#ffffff', '#dcefff'],
      params: { puffs: 3, wisps: 12, rise: 1.7, grit: 0, glowAmount: 0, size: 0.8 },
    },
    fatPuff: {
      about: 'A big soft grey puff that hangs low and lingers.',
      colors: ['#9aa0aa', '#5a6070', '#c8ccd4', '#e8eaee'],
      params: { size: 1.5, puffs: 12, rise: 0.4, fadeTime: 1.45, drift: 7, wisps: 2, glowAmount: 0 },
    },
    emberPuff: {
      about: 'A quick dark puff lit orange from inside, with sparks of grit thrown out.',
      colors: ['#4a3a34', '#2a2220', '#ff8a2a', '#ffd27a'],
      params: { glowAmount: 1, grit: 14, fadeTime: 0.7, puffs: 5, size: 0.8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
