import { bump, clamp01, defineEffect, ease, fall, keys, pulse } from '../../core/index.ts';
import type { Particle, Role, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { granitePost, scallopRelief, sunShaft } from '../../shapes/ambient-waymark.ts';

/** One slow turn of the morning: the sun creeps and comes back, so the loop joins. A whole number of frames at 12 and 15 fps. */
const PERIOD = 3;
const RELEASE = 0.7;
const ATTACK = 0.5;
/** Post half-width, and the shell's radius, in units. */
const POST_HW = 0.9;
const SHELL_R = 0.8;
/** Half the length of the shaft of sunlight. */
const BEAM_HALF = 2.2;

type Param = 'ridges' | 'ridgeDepth' | 'sunAngle' | 'weathering' | 'wornGlow' | 'sway' | 'postHeight' | 'motes' | 'glints';

export default defineEffect({
  id: 'ambient.pilgrimage-journeys',
  title: 'Scallop waymark',
  category: 'ambient',
  use: 'A carved scallop-shell waymark on a post at a crossroads, lit by a low morning sun: place it where a trail marker, shrine or signpost stands, and stop it when the player moves on.',
  find: {
    en: ['scallop shell', 'waymark', 'pilgrim road', 'trail marker', 'carved relief', 'raking light', 'granite post', 'signpost', 'camino', 'shrine'],
    zh: ['扇贝', '路标', '朝圣之路', '浮雕', '侧光', '花岗岩', '界碑'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.5,
  extentMax: 3.4,
  source: 'pilgrimage-journeys/scallop-on-the-post',
  params: {
    ridges: { default: 9, min: 5, max: 15, about: 'How many ridges fan across the shell. Rounded to a whole number.' },
    ridgeDepth: { default: 1, min: 0.3, max: 1.8, about: 'How deeply the ridges are carved: shallow ones throw faint shadows, deep ones throw dark grooves.' },
    sunAngle: { default: 0.5, min: -0.5, max: 1.3, about: 'Height of the low sun in radians, shining from the left: 0 rakes level across the stone, 1.3 is nearly overhead.' },
    weathering: { default: 0.35, min: 0, max: 1, about: 'How worn the stone is: 0 for crisp ridges, 1 for ridges rubbed smooth, pitted and bright at the edges.' },
    wornGlow: { default: 1, min: 0.2, max: 2, about: 'How brightly the worn rim of the shell and the edge of the post glow in the sun.' },
    sway: { default: 0.5, min: 0, max: 1, about: 'How far the sun creeps across the stone and back each turn of the loop; 0 holds it still.' },
    postHeight: { default: 1, min: 0.7, max: 1.6, about: 'How tall the granite post stands, as a share of the usual height.' },
    motes: { default: 9, min: 0, max: 30, about: 'Specks of dust drifting through the sunlight per second; 0 for none.' },
    glints: { default: 5, min: 0, max: 14, about: 'Sparkles twinkling on the worn rim of the shell per second; 0 for none.' },
  },
  variants: {
    dawn: {
      about: 'A cold, pink dawn: the sun low and level, the ridges throwing long dark grooves.',
      colors: ['#ffb08a', '#6a5a82', '#ffd9a8', '#fff2dc'], params: { sunAngle: 0.05, ridgeDepth: 1.5, wornGlow: 1.4 },
    },
    weathered: {
      about: 'A shell rubbed almost smooth by centuries of hands: shallow ridges and a bright, glowing rim.',
      params: { weathering: 1, ridgeDepth: 0.5, wornGlow: 1.8, motes: 4 }, parts: { glints: { density: 2 } },
    },
    noon: {
      about: 'High noon: the sun nearly overhead, a steadier light and dust rising in the heat.',
      params: { sunAngle: 1.2, sway: 0, motes: 22, ridgeDepth: 0.7 },
    },
    moss: {
      about: 'A mossy marker in green shade: a taller post, a deeper carving and no sparkle.',
      colors: { primary: '#bff08a', secondary: '#2b4a2a', accent: '#6f9a4e', core: '#f2ffd0' },
      params: { postHeight: 1.4, ridgeDepth: 1.3, weathering: 0.6 }, parts: { glints: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const N = Math.round(fx.p.ridges);
    const sun = fx.p.sunAngle;
    const hh = 1.25 * fx.p.postHeight;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const shellAt: Vec2 = [0, 0.3 * hh];
    const swing = 0.16 * fx.p.sway;
    const sunNow = (u: number): number => sun + swing * Math.sin(u * 2 * Math.PI);

    // Granite is grey unless the game gives it colours of its own, when the stone takes them.
    const own = (part: string, plain: Role, painted: Role): Role => (fx.recoloured(part) ? painted : plain);

    // ---- the post
    fx.shape(granitePost, {
      name: 'post', pos: [0, 0], size: [POST_HW + 0.1, hh + 0.1], color: own('post', 'dark', 'accent'), color2: own('post', 'light', 'secondary'),
      color3: 'core', p: { hw: POST_HW, hh, sun: (u) => sunNow(u) }, close: { size: fall(0, ease.in), p: { hw: fall(0, ease.in), hh: fall(0, ease.in) } },
    });

    // ---- the shell, carved in relief
    fx.shape(scallopRelief, {
      name: 'shell', pos: shellAt, size: [0.95 * SHELL_R + 0.1, 0.62 * SHELL_R + 0.1],
      color: own('shell', 'dark', 'secondary'), color2: own('shell', 'light', 'primary'), color3: own('shell', 'core', 'accent'),
      p: { radius: SHELL_R, ridges: N, depth: fx.p.ridgeDepth, sun: (u) => sunNow(u), wear: fx.p.weathering, glow: fx.p.wornGlow * (soft ? 1 : 0.8) },
      close: { size: fall(0, ease.in), p: { radius: fall(0, ease.in) } },
    });

    // ---- the sun, a slanted shaft across the shell
    fx.shape(sunShaft, {
      name: 'sun', pos: shellAt, rot: (u) => -sunNow(u), size: [BEAM_HALF, 0.42], color: 'core', color2: 'secondary', color3: 'accent', glow: 0.9,
      alpha: (u) => 0.22 + 0.1 * pulse(1)(u), p: { rays: flat ? 2 : 3, gap: 0.5 }, close: { alpha: fall(0) },
    });
    fx.light({ name: 'sun', pos: shellAt, color: 'core', radius: 3.5, intensity: (u) => 0.55 + 0.2 * pulse(1)(u), close: { alpha: fall(0) } });

    // The beam: dust is lit only where the sun finds it.
    const ba = -sun;
    const bc = Math.cos(ba);
    const bs = Math.sin(ba);
    const lit = (p: Particle): void => {
      const across = Math.abs((p.x - shellAt[0]) * -bs + (p.y - shellAt[1]) * bc);
      const k = 1 - ease.smooth(clamp01((across - 0.3) / 0.45));
      p.alpha *= 0.2 + 0.8 * k;
      p.size *= 0.75 + 0.45 * k;
    };
    if (fx.p.motes > 0) {
      fx.sprites({
        name: 'motes', sprite: 'mote', rate: fx.p.motes * n * (flat ? 0.7 : 1), life: [1.5, PERIOD],
        from: { shape: 'line', from: [-BEAM_HALF * Math.cos(sun), shellAt[1] + BEAM_HALF * Math.sin(sun)], to: [0.6 * Math.cos(sun), shellAt[1] - 0.6 * Math.sin(sun)] },
        dir: -sun, spread: 0.5, speed: [0.4, 0.9], drag: 0.1, gravity: 0.06,
        size: [0.04, 0.075], sizeOver: keys([0, 0.2], [0.2, 1], [0.8, 1], [1, 0.2]), alphaOver: bump(0.5),
        wobble: { amp: 0.05, freq: 0.9 }, color: ['core', 'accent', 'primary', 'accent'], glow: 0.9, each: lit, close: { size: fall(0, ease.in) },
      });
    }
    // Sparkles on the worn rim.
    if (fx.p.glints > 0) {
      fx.sprites({
        name: 'glints', sprite: 'flare', rate: fx.p.glints * n, life: [0.9, 1.5],
        from: { shape: 'arc', r: 0.93 * SHELL_R, a0: Math.PI / 2 - 0.9, a1: Math.PI / 2 + 0.9, at: [shellAt[0], shellAt[1] - 0.5 * SHELL_R] },
        speed: 0, size: [0.06, 0.12], sizeOver: bump(0.5), rot: [0, 6.28], spin: [-1, 1], alphaOver: bump(0.5),
        color: ['core', 'accent', 'primary'], glow: 1, close: { size: fall(0, ease.in) },
      });
    }
    if (soft) {
      fx.shape(glow, {
        name: 'sun', pos: [shellAt[0] - 0.7 * Math.cos(sun), shellAt[1] + 0.7 * Math.sin(sun)], size: [1.3, 0.8], rot: (u) => -sunNow(u),
        color: 'primary', color2: 'core', alpha: (u) => 0.07 + 0.04 * pulse(1)(u), glow: 1, p: { power: 1.8 }, close: { alpha: fall(0) },
      });
    }
    fx.sound('sparkle', { volume: 0.25, pitch: 0.8 });
  },
});
