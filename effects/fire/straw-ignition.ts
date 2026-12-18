import { defineEffect, ease, keys } from '../../core/index.ts';
import { strawLick } from '../../shapes/straw-ignition.ts';

export default defineEffect({
  id: 'fire.straw-ignition',
  title: 'Torch lighting dry straw',
  category: 'fire',
  use: 'Place at the top of a straw pile when a torch lights a checkpoint signal fire or sets dry tinder ablaze.',
  find: {
    en: ['torch lighting dry straw fire', 'set hay alight', 'ignite tinder with a torch', 'straw pile catching fire', 'dry grass kindling flare'],
    zh: ['火把点燃干稻草', '引燃草堆', '干草起火', '火焰沿草堆蔓延', '点燃引火物'],
  },
  events: ['checkpoint'],
  timing: 'once', duration: 2.1, extent: 1.74, extentMax: 2.13, center: [0, 0.58],
  kind: 'flame', objects: ['straw', 'torch'], elemental: true,
  params: {
    spread: { default: 1.24, min: 0.83, max: 1.62, about: 'Half the span of the straw and the fire front.' },
    stalks: { default: 24, min: 14, max: 34, about: 'Number of cut stalks laid across the heap.' },
    torchSize: { default: 1, min: 0.72, max: 1.23, about: 'Size of the wrapped torch and its pilot flame.' },
    height: { default: 1.55, min: 0.94, max: 2.02, about: 'Height of the central flames as the straw catches.' },
    curl: { default: 0.29, min: 0.09, max: 0.47, about: 'Sideways curl in the tips of the flames.' },
    catchTime: { default: 0.47, min: 0.22, max: 0.71, about: 'Seconds for the fire to run to the far end of the heap.' },
    embers: { default: 28, min: 8, max: 50, about: 'Number of glowing husks carried up in the draught.' },
  },
  variants: {
    tinder: { about: 'A small, quick flare for a handful of kindling.', scale: 0.74, speed: 1.28, params: { spread: 0.86, stalks: 16, torchSize: 0.8, height: 1.1, embers: 12 } },
    haystack: { about: 'A broad stack catches slowly and throws a shower of sparks.', params: { spread: 1.6, height: 1.94, stalks: 34, catchTime: 0.7, embers: 48 }, speed: 0.82 },
    flashFire: { about: 'A fierce orange rush races across loose straw in a gust.', colors: ['#ff8218', '#ad3415', '#ffd347', '#fff8cd'], speed: 1.4, params: { curl: 0.46, height: 1.9, catchTime: 0.22, embers: 40 } },
  },
  build(fx) {
    const { spread, stalks, torchSize, height, curl, catchTime, embers } = fx.p as Record<
      'spread' | 'stalks' | 'torchSize' | 'height' | 'curl' | 'catchTime' | 'embers', number>;
    const heat = Math.sqrt(fx.intensity);
    const phase = fx.rand.next() * 6.28;
    const contact = 0.38;
    const startX = -0.32 * spread;
    const flat = fx.look.solid > 0;

    // Stems cross the centre ridge, then fall away at their cut ends.
    // Retire each stem from the lit side, leaving the unburnt tips last.
    const stems = Math.round(stalks);
    for (let i = 0; i < stems; i++) {
      const side = i % 2 ? 1 : -1;
      const endX = side * spread * (0.52 + 0.48 * fx.rand.next());
      const rootX = -side * spread * (0.08 + fx.rand.next() * 0.49);
      const rootY = 0.13 - 0.48 * (i / stems) - fx.rand.next() * 0.12;
      const endY = -0.53 + 0.51 * fx.rand.next();
      const bend = -0.075 + fx.rand.next() * 0.32;
      const ear = i % 5 === 1 || i % 5 === 3;
      const thick = (0.04 + fx.rand.next() * 0.034) * (flat ? 1.16 : 1);
      const dur = 1.55 + 0.19 * fx.rand.next() + (side > 0 ? 0.37 : 0.14) * catchTime;
      fx.ribbon({ name: 'straw', dur, segments: ear ? 14 : 6,
        path: s => [rootX + s * (endX - rootX), rootY + s * (endY - rootY) + bend * Math.sin(s * Math.PI)],
        width: u => thick * (1 - ease.in(Math.max(0, (u - 0.7) / 0.3))),
        taper: s => ear && s > 0.69 ? 0.16 + 2.15 * Math.sin((s - 0.69) * Math.PI / 0.31) : 0.98 - 0.28 * s,
        tail: u => ease.inOut(Math.max(0, (u - 0.61) / 0.39)),
        color: i % 3 === 0 ? ['secondary', 'primary', 'accent'] : ['primary', 'secondary', 'primary'], glow: 0,
      });
    }

    // The wrapped end of the shaft is the pivot shared by the wick and the flame.
    const torchLife = 0.95;
    const withdraw = (u: number) => 1 - ease.inOut(Math.min(1, u / 0.4)) + ease.inOut(Math.max(0, (u - 0.56) / 0.44));
    const grip = (u: number) => torchSize * (1 - ease.inOut(Math.max(0, (u - 0.71) / 0.29)));
    const tx = (u: number) => startX - 0.29 * withdraw(u);
    const ty = (u: number) => 0.09 + 0.84 * withdraw(u);
    for (const [offset, length, width, shade] of [
      [0, 1.04, 0.155, 'secondary'], [0.08, 0.92, 0.048, 'primary'],
      [0, 0.48, 0.29, 'secondary'], [0.16, 0.075, 0.306, 'accent'], [0.34, 0.075, 0.293, 'primary'],
    ] as const) {
      fx.ribbon({ name: 'torch', dur: torchLife, segments: 2,
        path: (s, u) => [tx(u) - (offset + s * length) * grip(u) * 0.79, ty(u) + (offset + s * length) * grip(u) * 0.61],
        width: u => width * grip(u), taper: s => 1 - 0.12 * s, color: shade, glow: 0,
      });
    }
    fx.shape(strawLick, { name: 'pilot', dur: torchLife,
      pos: u => [tx(u), ty(u) + 0.225 * grip(u)], size: [u => 0.336 * grip(u), u => 0.403 * grip(u)],
      color: 'core', color2: 'accent', color3: 'primary', glow: 0.48,
      p: { phase: u => phase + 9 * u, curl },
    });

    // Start at the contact stalk, then travel in both directions, not in unison.
    for (const i of [0, 6, 1, 5, 2, 4, 3]) {
      const x = (i - 3) * 0.26;
      const at = contact + Math.abs(x + 0.32) / 1.1 * catchTime;
      const dur = 1.62 + 0.33 * (x + 0.78) / 1.56 - at;
      const h = height * (1 - 0.52 * Math.abs(x)) * (0.92 + 0.15 * fx.rand.next()) * (0.85 + 0.15 * heat);
      const w = spread * (0.29 + 0.07 * fx.rand.next());
      const seed = phase + 5 * fx.rand.next();
      const burn = keys([0, 0], [0.12, 0.68], [0.31, 1], [0.55, 0.89], [0.74, 0.69], [0.92, 0.2], [1, 0]);
      const rise = (u: number) => h * burn(u) * (0.94 + 0.09 * Math.sin(seed + u * 17));
      fx.shape(strawLick, { name: 'flames', at, dur,
        pos: u => [spread * x, -0.14 - 0.16 * Math.abs(x) + 0.46 * rise(u)],
        size: [u => 1.37 * w * Math.sqrt(burn(u)), u => 0.706 * rise(u)],
        color: 'core', color2: i % 2 ? 'accent' : 'primary', color3: 'secondary', glow: 0.36,
        p: { phase: u => seed + 13 * dur * u, curl },
      });
    }
    fx.sprites({ name: 'embers', at: contact, count: Math.round(embers * fx.intensity * 0.25), emit: 0.12,
      from: { shape: 'point', at: [startX, 0.12] }, sprite: 'spark', life: [0.21, 0.42],
      speed: [1.2, 2.3], dir: 1.32, spread: 1.03, gravity: -1.9, drag: 1.1,
      size: [0.038, 0.065], aspect: [1.5, 2.6], sizeOver: u => 1 - u * u,
      color: ['core', 'primary', 'secondary'], glow: 0.8,
    });
    fx.sprites({ name: 'embers', at: contact + 0.45 * catchTime, count: Math.round(embers * fx.intensity * 0.75), emit: 0.68,
      from: { shape: 'box', w: spread * 1.23, h: 0.19, at: [0, 0.15] },
      sprite: 'spark', life: [0.33, 0.65], speed: [1.1, 2.45], dir: Math.PI / 2, spread: 0.56,
      gravity: -3.1, drag: 1.35, size: [0.029, 0.06], aspect: [1.2, 2.5],
      sizeOver: keys([0, 0.25], [0.18, 1], [0.66, 0.78], [1, 0]), color: ['core', 'accent', 'primary', 'secondary'], glow: 0.89,
    });
    fx.light({ name: 'flames', at: contact, dur: 1.55, radius: spread * 1.48, color: 'primary', intensity: keys([0, 0], [0.33, heat], [1, 0]) });
    fx.signal('ignite', contact);
    fx.sound('whoosh', { at: contact, volume: 0.62, pitch: 1.19 });
  },
});
