import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { burst, glow, ring, screenTint } from '../../shapes/basic.ts';
import { mushroomCap, mushroomStem } from '../../shapes/mushroom.ts';
import { solidRing } from '../../shapes/solid.ts';
import { ripple } from '../../shapes/warp.ts';

type Params = 'size' | 'riseHeight' | 'capWidth' | 'stemWidth' | 'shockwave' | 'skirt' | 'billows' | 'embers';

const DUR = 4;

/** Hot puffs glow brightly while burning, then lose glow as they cool into smoke. */
const cooling = (p: Particle): void => {
  p.glow *= (1 - p.u) * (1 - p.u);
};

/**
 * Shared builder for the 4 s mushroom cloud. `calm` is the reduced-motion version: no whole-screen flash,
 * no scene warp, no camera shake/zoom, slower convective roll and gentler embers while keeping the full silhouette.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const H = fx.p.riseHeight * S;
  const capW = fx.p.capWidth * S;
  const stemW = fx.p.stemWidth * S;
  const waveR = fx.p.shockwave * S;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  // Large puffs already read in flat themes; keep part of chunk so toon/pixel billows stay well-proportioned.
  const P = S / Math.sqrt(chunk);

  // Use the foot and the moving crown as the two resize origins. Each shader works
  // in its own original units so scaling a part also scales its internal detail.
  const stemHalfW = 2.25 * stemW + 0.42 * S;
  const stemHalfH = 1.23 * H + 0.34 * S;
  const capHalfW = 1.46 * capW;
  const capHalfH = 1.08 * capW;

  // ---- 1. Ignition wash (0..0.24 s): one brief whole-screen bright pulse + ground flash burst.
  // A tinted wash carries the main hue. Keep the white-hot highlights local to the fireball.
  if (!calm && fx.look.backdrop !== 'light') {
    fx.post(screenTint, {
      name: 'flash', dur: 0.24, flash: true, color: fx.recoloured('flash') ? 'primary' : 'core',
      alpha: keys([0, 0.24], [0.22, 0.15], [1, 0]),
    });
  }
  if (!calm && soft) {
    fx.shape(glow, {
      name: 'flash', dur: 0.26, pos: [0, 0.75 * S], size: ramp(1.8 * S, 3.1 * S, ease.outExpo),
      color: 'primary', color2: 'core', glow: 1, alpha: keys([0, 0.95], [0.25, 0.65], [1, 0]),
      p: { power: 1.5 },
    });
    fx.shape(burst, {
      name: 'flash', dur: 0.16, pos: [0, 0.8 * S], size: ramp(1.1 * S, 2.3 * S, ease.outExpo),
      rot: fx.rand.angle(), color: 'primary', color2: 'core', glow: 0.95, alpha: fall(0.25),
      p: { spikes: 14, sharp: 2.0, inner: ramp(0.55, 0.18), jitter: 0.5 },
    });
  }

  // ---- 2. Ground shockwave ring (0.02..1.05 s): tears outward far past the fireball along the floor.
  const waveQuad = waveR * 1.06;
  if (flat) {
    fx.shape(solidRing, {
      name: 'shockwave', space: 'ground', at: 0.02, dur: calm ? 1.05 : 0.82, size: waveQuad,
      color: 'primary', color2: 'core', glow: 0.3,
      p: {
        radius: ramp(0.16, 0.92, ease.outCubic),
        width: (u) => {
          const w = 0.22 * (1 - ease.out(u));
          return w > 0.042 ? w : 0;
        },
      },
    });
  } else {
    fx.shape(ring, {
      name: 'shockwave', space: 'ground', at: 0.02, dur: calm ? 1.25 : 0.95, size: waveQuad,
      color: 'primary', color2: 'core', glow: 0.9,
      alpha: calm ? keys([0, 0], [0.15, 0.65], [1, 0]) : keys([0, 0.95], [0.45, 0.7], [1, 0]),
      p: { radius: ramp(0.12, 0.92, ease.outCubic), width: ramp(0.18, 0.025, ease.out), bloom: 0.85 },
    });
    // Secondary trailing pressure wave just behind the lead ring.
    fx.shape(ring, {
      name: 'shockwave', space: 'ground', at: 0.1, dur: calm ? 1.2 : 0.95, size: waveQuad * 0.88,
      color: 'secondary', color2: 'primary', glow: 0.65,
      alpha: keys([0, 0], [0.15, 0.55], [1, 0]),
      p: { radius: ramp(0.1, 0.9, ease.outCubic), width: ramp(0.11, 0.02, ease.out), bloom: 0.6 },
    });
  }
  if (!calm) {
    fx.post(ripple, {
      name: 'shockwave', anchored: true, at: 0.02, dur: 0.9, alpha: fall(0.3, ease.out), fallback: 'none',
      p: { radius: ramp(0.4 * S, waveR * 1.05, ease.outCubic), width: ramp(0.45 * S, 0.9 * S), strength: 0.18 * S },
    });
  }

  // ---- 3. Dust skirt circling the base (0.12..3.1 s): wide ring of dust & smoke hugging the ground.
  if (fx.p.skirt > 0) {
    const sk = fx.p.skirt;
    const skirtR = Math.min(waveR * 0.68, (1.65 + 0.65 * sk) * S);
    if (soft) {
      fx.shape(ring, {
        name: 'skirt', space: 'ground', at: 0.12, dur: 2.4, size: skirtR * 1.12,
        color: 'secondary', color2: 'primary', glow: 0.25,
        alpha: keys([0, 0], [0.12, 0.52], [0.65, 0.35], [1, 0]),
        p: { radius: ramp(0.28, 0.88, ease.outCubic), width: ramp(0.24, 0.12, ease.out), bloom: 0.55 },
      });
    }
    // Low outward fans form a skirt at the foot of the column. A breeze
    // or a lifting force can carry the dust away from that initial plane.
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'skirt', at: 0.12, sprite: 'puff', count: Math.max(4, Math.round(10 * sk)) * n, emit: 0.4,
        life: [1.35, 2.45], from: { shape: 'box', w: 0.92 * S, h: 0.18 * S, at: [side * 0.65 * S, 0.12 * S] },
        dir: side < 0 ? Math.PI - 0.08 : 0.08, spread: 0.18,
        speed: [0.85 * S * Math.sqrt(sk), 2.4 * S * Math.sqrt(sk)], drag: 1.35, gravity: -0.09 * S,
        size: [0.46 * P * (0.7 + 0.3 * sk), 0.78 * P * (0.7 + 0.3 * sk)],
        sizeOver: keys([0, 0.35], [0.2, 1.05], [0.75, 1.25], [1, 0]),
        rot: [0, TAU], spin: calm ? 0 : [-0.7, 0.7],
        color: ['primary', 'secondary', 'secondary'],
        alpha: soft ? 0.62 : 0.9, alphaOver: fade(0.1, 0.35), glow: 0.2, each: cooling,
      });
    }
  }

  // Shared centre and radii keep the rising stem inside even the narrowest crown.
  const capDur = 3.92;
  const ct = (sec: number): number => sec / capDur;

  const capCy = (u: number): number => {
    const t = u * capDur;
    if (t < 0.35) return (0.32 + 0.42 * ease.outCubic(t / 0.35)) * S;
    const climb = ease.outCubic(Math.min(1, (t - 0.35) / 1.85));
    const tailRise = Math.max(0, (t - 2.2) / 1.72) * 0.22;
    return 0.74 * S + (H - 0.74 * S) * (climb + tailRise * 0.85);
  };
  const capRx = (u: number): number => {
    const t = u * capDur;
    if (t < 0.35) return capW * (0.48 + 0.26 * ease.outExpo(t / 0.35));
    const spread = ease.outCubic(Math.min(1, (t - 0.35) / 1.75));
    const driftW = Math.max(0, (t - 2.1) / 1.82) * 0.16;
    return capW * (0.74 + 0.26 * spread + driftW);
  };
  const capRy = (u: number): number => {
    const t = u * capDur;
    if (t < 0.35) return capW * (0.42 + 0.24 * ease.outExpo(t / 0.35));
    const settle = ease.outCubic(Math.min(1, (t - 0.35) / 1.65));
    return capW * (0.66 - 0.04 * settle + 0.05 * Math.max(0, (t - 2.0) / 1.92));
  };

  // ---- 4. Rising narrowing stem (0.2..3.3 s): fire column lifts the cap and narrows through its waist, then thins out.
  const stemDur = 3.25;
  const st = (sec: number): number => sec / stemDur;
  const domeTime = (u: number): number => ct(u * stemDur + 0.18);
  fx.shape(mushroomStem, {
    name: 'stem', at: 0.18, dur: stemDur, pos: [0, 0], size: [stemHalfW, stemHalfH],
    color: 'primary', color2: 'secondary', color3: 'core', glow: 0.35,
    p: {
      top: (u) => capCy(domeTime(u)),
      shoulder: (u) => 0.48 * capRx(domeTime(u)),
      width: stemW,
      narrow: keys([0, 0.05], [st(0.6), 0.75], [st(1.6), 1], [1, 1]),
      halfW: stemHalfW, halfH: stemHalfH,
      roll: calm ? ramp(0, 0.9) : ramp(0, 3.2),
      cool: keys([0, 0.08], [st(1.1), 0.45], [st(2.2), 0.78], [1, 0.92]),
      thin: keys([0, 0], [st(1.9), 0], [st(2.65), 0.48], [st(3.15), 1], [1, 1]),
    },
    alpha: keys([0, 0], [st(0.14), 1], [st(3.05), 1], [1, 0]),
  });

  // Rising stem billows (using real negative gravity so Styling.gravity & wind act on the rising column).
  const billowCount = fx.p.billows;
  fx.sprites({
    name: 'stem', at: 0.22, sprite: 'puff', count: Math.max(4, Math.round(billowCount * 0.65)) * n, emit: 1.45,
    life: [1.1, 1.85], from: { shape: 'box', w: stemW * 1.15, h: 0.45 * S, at: [0, 0.35 * S] },
    dir: Math.PI / 2, spread: 0.3, speed: [0.6 * S, 1.35 * S], gravity: -1.75 * (H / 4.2), drag: 0.85,
    size: [0.3 * P, 0.52 * P], sizeOver: keys([0, 0.3], [0.2, 0.95], [0.72, 1.1], [1, 0]),
    rot: [0, TAU], spin: calm ? 0 : [-0.9, 0.9], wobble: { amp: 0.08 * S, freq: 1.3 },
    color: ['core', 'primary', 'secondary', 'secondary'], alpha: soft ? 0.78 : 0.9,
    alphaOver: fade(0.1, 0.32), glow: 0.5, each: cooling,
  });

  // ---- 5. Fire dome -> rolling mushroom cap (0..3.92 s): swells on ground, rises over 2 s, rolls over into cap,
  // underside lit hot, top cooling to smoke, keeps rising and thinning until 4 s.
  // Soft warm under-cap glow on soft-light themes, rising with the cap and fading as the fire cools.
  if (soft) {
    fx.shape(glow, {
      name: 'cap', dur: 3.1, pos: (u) => [0, capCy(Math.min(1, (u * 3.1) / capDur)) - 0.22 * capW],
      size: [capW * 1.15, capW * 0.8], color: 'primary', color2: 'core', glow: 0.9,
      alpha: keys([0, 0.85], [0.18, 0.75], [0.55, 0.42], [1, 0]), p: { power: 1.8 },
    });
  }

  fx.shape(mushroomCap, {
    name: 'cap', dur: capDur, pos: (u) => [0, capCy(u)], size: [capHalfW, capHalfH],
    color: 'primary', color2: 'secondary', color3: fx.recoloured('cap') ? 'accent' : 'core', glow: 0.3,
    p: {
      cy: capCy,
      rx: capRx,
      ry: capRy,
      halfW: capHalfW, halfH: capHalfH,
      curl: keys([0, 0], [ct(0.32), 0.05], [ct(1.15), 0.78], [ct(2.0), 1], [1, 1]),
      roll: calm ? ramp(0, 0.95) : ramp(0, 3.6),
      cool: keys([0, 0], [ct(0.35), 0.14], [ct(1.3), 0.65], [ct(2.4), 0.92], [1, 1]),
      thin: keys([0, 0], [ct(2.05), 0], [ct(3.0), 0.38], [ct(3.65), 0.86], [ct(3.86), 1], [1, 1]),
    },
    alpha: keys([0, 1], [ct(3.75), 1], [1, 0]),
  });

  // Billowing fire-to-smoke puffs rolling out around the mushroom cap's shoulders and thinning cleanly before 4 s.
  const batches = Math.min(8, Math.round(billowCount));
  const step = 1.5 / batches;
  for (let i = 0; i < batches; i += 1) {
    const birth = 0.35 + (i + 0.5) * step;
    const y = capCy(ct(birth)) - 0.15 * capW;
    const count = Math.round((i + 1) * billowCount / batches) - Math.round(i * billowCount / batches);
    fx.sprites({
      name: 'cap', at: 0.35 + i * step, sprite: 'puff', count: count * n, emit: step,
      life: [1.2, 1.95], from: { shape: 'box', w: capRx(ct(birth)) * 1.25, h: 0.4 * S, at: [0, y] },
      dir: Math.PI / 2, spread: 2.2, speed: [0.45 * S, 1.6 * S], gravity: -0.65 * (H / 4.2), drag: 1.35,
      size: [0.36 * P, 0.62 * P], sizeOver: keys([0, 0.3], [0.22, 1.05], [0.75, 1.18], [1, 0]),
      rot: [0, TAU], spin: calm ? 0 : [-0.8, 0.8],
      color: [fx.recoloured('cap') ? 'primary' : 'core', 'primary', 'secondary', 'secondary'], alpha: soft ? 0.64 : 0.86,
      alphaOver: fade(0.1, 0.34), glow: 0.45, each: cooling,
    });
  }

  // ---- 6. Hot embers & ejecta sparks (real gravity: heavy initial ejecta fall, buoyant embers rise up the stem).
  if (fx.p.embers > 0) {
    const emb = fx.p.embers;
    // Initial detonation sparks flung high and falling under gravity.
    fx.sprites({
      name: 'embers', at: 0.02, sprite: 'spark', count: emb * 0.55 * n, emit: 0.06,
      life: [0.55, 1.25], from: { shape: 'arc', r: 0.65 * S, a0: 0.15, a1: Math.PI - 0.15, at: [0, 0.15 * S] },
      spread: 0.5, speed: calm ? [1.8 * S, 3.8 * S] : [4.2 * S, 8.8 * S], drag: 2.6, gravity: 7.5 * S,
      size: [0.055 * S, 0.095 * S], aspect: calm ? [1.8, 2.8] : [2.4, 4.2],
      sizeOver: fall(0.4), alphaOver: fall(0.45), color: ['core', 'primary', 'secondary'], glow: 1,
    });
    // Convective embers drawn up the narrowing stem and curling beneath the glowing cap.
    fx.sprites({
      name: 'embers', at: 0.35, sprite: 'mote', count: emb * 0.8 * n, emit: 1.65,
      life: [1.0, 1.75], from: { shape: 'box', w: stemW * 1.4, h: 0.5 * S, at: [0, 0.4 * S] },
      dir: Math.PI / 2, spread: 0.75, speed: [0.9 * S, 2.2 * S], gravity: -1.85 * (H / 4.2), drag: 0.75,
      size: [0.055 * S, 0.1 * S], sizeOver: bump(0.25), alphaOver: fade(0.08, 0.35),
      wobble: { amp: 0.18 * S, freq: 1.6 }, color: ['core', 'primary', 'secondary'], glow: 1,
    });
  }

  // ---- 7. Dynamic light, long rumbling shake, and layered detonation sounds.
  fx.light({
    name: 'light', dur: 3.4, pos: [0, H * 0.45], color: 'primary', radius: 7 * S + H,
    intensity: calm
      ? keys([0, 0], [0.08, 1.8], [0.4, 1.2], [1, 0])
      : keys([0, 3.6], [0.07, 2.8], [0.35, 1.5], [0.7, 0.65], [1, 0]),
  });

  if (calm) {
    fx.feel({ at: 0, hitstop: 50 });
  } else {
    fx.feel({ at: 0, shake: 0.75, hitstop: 60, zoom: 0.04 });
    fx.feel({ at: 0.38, shake: 0.52 });
    fx.feel({ at: 0.9, shake: 0.36 });
    fx.feel({ at: 1.5, shake: 0.22 });
    fx.feel({ at: 2.15, shake: 0.1 });
  }

  fx.sound('explosion', { at: 0, volume: 1, pitch: 0.65 });
  fx.sound('heavy', { at: 0.08, volume: 0.85, pitch: 0.55 });
  fx.sound('thunder', { at: 0.45, volume: 0.7, pitch: 0.6 });
  fx.sound('whoosh', { at: 1.2, volume: 0.45, pitch: 0.55 });
}

export default defineEffect({
  id: 'explosion.mushroom-cloud',
  title: 'Mushroom cloud',
  category: 'explosion',
  use: 'The biggest blast a game shows, for a nuke, mega-bomb or boss death: place at ground zero where the blast rises upward.',
  find: {
    en: ['mushroom cloud', 'nuke', 'nuclear explosion', 'atomic blast', 'mega explosion', 'boss death', 'huge explosion', 'plume'],
    zh: ['蘑菇云', '核爆', '大爆炸', '巨型爆炸', '终极爆炸', '首领死亡'],
  },
  events: ['explode.large', 'death.boss'],
  timing: 'once',
  duration: DUR,
  extent: 6.4,
  center: [0, 1.4],
  // Combined max params (size 1.55, riseHeight 5.8, capWidth 3.2, shockwave 5.4) reach ~11.8 units from center [0, 1.4].
  extentMax: 12.2,
  elemental: true,
  needs: ['scene-image'],
  params: {
    size: { default: 1, min: 0.5, max: 1.55, about: 'Overall scale of the fireball, stem, cap and ground blast; 1 is a towering detonation.' },
    riseHeight: { default: 4.2, min: 2.2, max: 5.8, about: 'Height in units the mushroom cap climbs to above the ground at size 1.' },
    capWidth: { default: 2.35, min: 1.3, max: 3.2, about: 'Half-width of the rolling mushroom cap at full spread, in units at size 1.' },
    stemWidth: { default: 0.62, min: 0.3, max: 1.1, about: 'Base half-width of the rising stem before it narrows, in units at size 1.' },
    shockwave: { default: 4.2, min: 2.0, max: 5.4, about: 'Radius in units the ground shockwave ring tears out to at size 1.' },
    skirt: { default: 1, min: 0, max: 2, about: 'Density and spread of the dust skirt circling the base; 0 removes the skirt.' },
    billows: { default: 18, min: 4, max: 34, about: 'Rolling fire-to-smoke puffs churning around the cap and rising stem.' },
    embers: { default: 22, min: 0, max: 44, about: 'Hot sparks flung from the blast and embers drawn upward around the stem, 0 for none.' },
  },
  variants: {
    atomic: {
      about: 'A blinding thermonuclear detonation: searing white-gold heat, towering high stem and a vast shockwave.',
      colors: ['#ffb84d', '#b83c18', '#fff8d6'],
      params: { size: 1.3, riseHeight: 5.4, capWidth: 2.9, shockwave: 5.2, embers: 36 },
      shake: 1.4,
    },
    toxic: {
      about: 'A chemical plague cloud: acid-green dome and billowing toxic smoke cap rising slowly with a heavy dust skirt.',
      colors: ['#95ff38', '#2a6b18', '#ecff99'],
      speed: 0.8,
      params: { capWidth: 2.95, stemWidth: 0.85, skirt: 1.75, billows: 30, embers: 6 },
    },
    plasma: {
      about: 'An arcane plasma detonation: electric violet-cyan mushroom burst with dense rising sparks and no dust skirt.',
      colors: ['#8d5cff', '#2d1c8c', '#7ef6ff'],
      params: { stemWidth: 0.42, shockwave: 5.0, embers: 42, skirt: 0 },
      parts: { skirt: { off: true } },
    },
    volcanic: {
      about: 'A pyroclastic eruption: deep magma-red plume on a thick column, belching dense ash billows and heavy embers.',
      colors: ['#ff4b1f', '#5c140a', '#ffd06b'],
      speed: 0.85,
      params: { stemWidth: 1.0, riseHeight: 5.1, billows: 32, embers: 38, shockwave: 2.6 },
    },
    mini: {
      about: 'A compact cartoon nuke: short, stubby mushroom puff with a quick pop and gentle shake.',
      speed: 1.35,
      params: { size: 0.6, riseHeight: 2.4, capWidth: 1.55, shockwave: 2.4, billows: 10, embers: 8 },
      shake: 0.4,
      volume: 0.7,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
