import { clamp01, defineEffect, ease, keys, Rng } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { screenTint } from '../../shapes/basic.ts';

type Params =
  | 'cutLength' | 'pullBack' | 'holdTime' | 'fighters' | 'gap' | 'eyeSize' | 'cracks' | 'vignette' | 'dust' | 'zoom';

/** Seconds before the slide starts, in which the field grows out of the ground. */
const LEAD = 0.15;
/** Seconds the whole picture takes to leave at the end. */
const LEAVE = 0.3;
/** The effect's half-size in units: marks are drawn inside it and shrink away near its edge. */
const EXTENT = 4;
/** Seconds the first marks take to grow in. */
const GROW = 0.25;
/** Height of a fighter's head above its feet, and the spacing of ranks in depth, in units. */
const HEAD = 1.25;
const DEPTH = 1.8;

interface Fighter { x: number; y: number; d: number; side: -1 | 1; late: number; tilt: number; alt: boolean }
interface Crack { x: number; y: number; angles: number[]; length: number; late: number }

/** The shot, shared by the full and the calm (reduced-motion) version. */
function standoff(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const rng = new Rng(fx.rand.int(0x7fffffff));
  const per = Math.max(2, Math.round(p.fighters));
  const half = p.gap / 2;
  const slideEnd = LEAD + p.cutLength;
  const holdEnd = slideEnd + p.holdTime;
  const endsAt = holdEnd + LEAVE;
  const endZoom = p.zoom;
  const startZoom = calm ? endZoom : endZoom / (1 + 1.6 * p.pullBack);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const outlined = fx.look.outline > 0;
  const chunk = fx.look.chunk;
  const recoloured = fx.recoloured();

  // The two ranks, one fighter of each in every row, the front pair at the centre of the picture's depth. The hero,
  // whose eyes the shot stops on, is the front fighter of the right rank.
  const fighters: Fighter[] = [];
  for (let i = 0; i < per; i += 1) {
    const d = per > 1 ? i / (per - 1) : 0;
    for (const side of [-1, 1] as const) {
      fighters.push({
        x: side * (half + 0.3 * d + (i % 2 === 1 ? 0.55 : 0) + (i === 0 ? 0 : rng.range(-0.1, 0.1))), y: DEPTH * d * (i === 0 ? 0 : rng.range(0.85, 1.05)), d, side,
        late: rng.next(), tilt: rng.range(-0.08, 0.08), alt: i % 2 === 1,
      });
    }
  }
  const hero = fighters.find((f) => f.d === 0 && f.side === 1) ?? fighters[0]!;
  // Far fighters first, so near ones stand in front of them.
  fighters.sort((a, b) => b.y - a.y || a.late - b.late);
  const front = fighters.filter((f) => f !== hero);

  const cracks: Crack[] = [];
  const reach = half + 1.1;
  for (let i = 0; i < Math.round(p.cracks); i += 1) {
    const a = rng.range(-0.5, 0.5);
    cracks.push({
      x: rng.range(-reach, reach), y: rng.range(-0.15, DEPTH * 0.7), length: rng.range(0.35, 0.7) * (1 + 0.2 * rng.next()),
      angles: [a, a + rng.range(-0.7, 0.7), a + rng.range(-0.9, 0.9), a + rng.range(-1, 1), a + rng.range(-1, 1), a + rng.range(-1, 1)],
      late: rng.next(),
    });
  }

  /** The camera at time t: where it looks, how close it is. It slides over the cut, then creeps in during the hold. */
  const camera = (t: number): { x: number; y: number; zoom: number } => {
    const k = clamp01((t - LEAD) / p.cutLength);
    const e = ease.inOut(k);
    const creep = 1 + 0.06 * ease.out(clamp01((t - slideEnd) / Math.max(0.1, p.holdTime)));
    return {
      x: -half - 0.4 + (hero.x + half + 0.4) * e, y: 0.45 + (HEAD - 0.45) * e,
      zoom: (startZoom + (endZoom - startZoom) * ease.outCubic(k)) * creep,
    };
  };
  /** Where a point at ground depth d is on the picture, farther things sliding less as the camera passes. */
  const place = (x: number, y: number, d: number, t: number): { x: number; y: number; z: number } => {
    const cam = camera(t);
    return { x: (x - cam.x * (1 - 0.35 * d)) * cam.zoom, y: (y - cam.y) * cam.zoom, z: cam.zoom };
  };
  /** Marks inside the picture draw at full size and shrink toward its edge, so nothing pops at a border. */
  const inside = (x: number, y: number): number => clamp01((EXTENT - 0.5 - Math.max(Math.abs(x), Math.abs(y))) / 0.7);
  /** The field growing in at the start and leaving at the end: 0 to 1 to 0. */
  const alive = (t: number, late: number): number => ease.smooth(clamp01((t - 0.03 - 0.1 * late) / GROW)) * (1 - ease.smooth(clamp01((t - holdEnd) / LEAVE)));

  const stem = 0.045 + (outlined ? 0.025 : 0) + (flat ? 0.01 * chunk : 0);
  const leftPaint: Role = 'secondary';
  const rightPaint: Role = 'primary';
  const eyePaint: Role = recoloured || fx.look.backdrop === 'light' ? 'accent' : 'core';

  const sim = (part: string, draw: (pen: Pen, t: number, io: SimIo) => void): void => {
    fx.sim<null>({ name: part, init: () => null, step: () => undefined, draw: (_s, pen, t, io) => draw(pen, t, io) });
  };

  // ---- the ground, cracked between the ranks
  sim('cracks', (pen, t) => {
    const reveal = ease.out(clamp01((t - 0.05) / (p.cutLength * 0.9 + 0.2)));
    for (const c of cracks) {
      const pieces = 6;
      let x = c.x;
      let y = c.y;
      for (let i = 0; i < pieces; i += 1) {
        const a = c.angles[i]!;
        const len = (c.length / 2) * (1 - 0.1 * i);
        const upto = clamp01(reveal * 1.4 - c.late * 0.4 - i * 0.08);
        const nx = x + Math.cos(a) * len * 2;
        const ny = y + Math.sin(a) * len * 0.8;
        const d = clamp01(y / DEPTH);
        const m = place((x + nx) / 2, (y + ny) / 2, d, t);
        const keep = upto * alive(t, c.late) * inside(m.x, m.y);
        const w = stem * 0.6 * m.z * keep;
        if (keep > 0.05 && w > 0.01) {
          pen.mark({
            x: m.x, y: m.y, size: w, aspect: Math.max(1, (len * m.z) / w), rot: Math.atan2(ny - y, nx - x), sprite: 'streak', color: 'accent',
            alpha: soft ? 0.85 * keep : 1, glow: 0.3, rand: c.late,
          });
        }
        x = nx;
        y = ny;
      }
    }
  });

  // ---- the two ranks facing each other, as plain figures: a body, a head and a raised weapon
  const figure = (pen: Pen, f: Fighter, t: number): void => {
    const scale = 1 - 0.3 * f.d;
    const m = place(f.x, f.y, f.d, t);
    const k = alive(t, f.late);
    const z = m.z * scale * k;
    if (z <= 0.02) return;
    const paint: Role = f.alt ? 'accent' : f.side < 0 ? leftPaint : rightPaint;
    const around = (dx: number, dy: number): { x: number; y: number } => ({ x: m.x + dx * z, y: m.y + dy * z });
    const out = (q: { x: number; y: number }): number => inside(q.x, q.y);
    const w = 0.26;
    const lit = soft ? (fx.look.backdrop === 'light' ? 0.3 : 0.9) : 0;
    const body = around(0, 0.52);
    const head = around(0, HEAD);
    const weapon = around(-f.side * 0.4, 0.8);
    const bk = out(body);
    if (bk > 0.02) {
      pen.mark({ x: body.x, y: body.y, size: w * z * bk, aspect: 2, rot: Math.PI / 2 + f.tilt, sprite: 'mote', color: paint, alpha: 1, glow: lit, rand: f.late });
    }
    const wk = out(weapon);
    if (wk > 0.02) {
      pen.mark({
        x: weapon.x, y: weapon.y, size: stem * 0.7 * z * wk, aspect: Math.max(1, (0.6 * z) / Math.max(0.01, stem * 0.7 * z * wk)), rot: Math.PI / 2 - f.side * 0.12,
        sprite: 'streak', color: 'accent', alpha: 1, glow: 0.2, rand: f.late,
      });
    }
    const hk = out(head);
    if (hk > 0.02) {
      pen.mark({ x: head.x, y: head.y, size: 0.19 * z * hk, sprite: 'mote', color: paint, alpha: 1, glow: lit, rand: f.late });
    }
  };
  sim('ranks', (pen, t) => {
    for (const f of front) figure(pen, f, t);
    figure(pen, hero, t);
  });

  // ---- the pair of eyes the shot stops on: they open as it stops, blink once, then flare as the hold ends
  sim('eyes', (pen, t) => {
    const open = ease.out(clamp01((t - slideEnd - 0.04) / 0.18));
    if (open <= 0) return;
    const blinkAt = slideEnd + 0.55 * p.holdTime;
    const blink = 1 - clamp01(1 - Math.abs(t - blinkAt) / 0.05);
    const flare = ease.in(clamp01((t - (holdEnd - 0.18)) / 0.18));
    const k = alive(t, 0);
    const head = place(hero.x, HEAD, 0, t);
    // A soft light round the head in the effect's third colour, brightening as the hold goes on.
    if (soft) pen.mark({ x: head.x, y: head.y, size: 2 * head.z, sprite: 'glow', color: 'accent', alpha: 0.5 * open * k * (0.6 + 0.4 * ease.out(clamp01((t - slideEnd) / Math.max(0.1, p.holdTime)))), rand: 0.5 });
    for (const side of [-1, 1]) {
      const x = head.x + side * 0.075 * head.z;
      const y = head.y + 0.03 * head.z;
      const size = (0.075 + 0.012 * chunk) * p.eyeSize * head.z * k * (0.4 + 0.6 * open) * (0.15 + 0.85 * blink) * (1 + (soft ? 1.1 : 0.4) * flare);
      if (size > 0.012) {
        pen.mark({ x, y, size, aspect: 2.6, rot: 0, sprite: 'streak', color: eyePaint, alpha: 1, glow: 1, rand: side });
        if (soft && flare > 0.05) pen.mark({ x, y, size: size * 2.6, sprite: 'glow', color: eyePaint, alpha: 0.6 * flare * k, rand: side });
      }
    }
  });

  // ---- the frame closing in on them
  const closing = keys([0, 0], [slideEnd / endsAt, 0.55], [holdEnd / endsAt, 1], [1, 0.6]);
  if (p.vignette > 0) {
    fx.post(screenTint, {
      name: 'vignette', anchored: true, color: recoloured ? 'secondary' : 'dark', alpha: (u) => Math.min(0.85, 0.6 * p.vignette * closing(u)) * (1 - ease.smooth(clamp01((u * fx.duration - holdEnd) / LEAVE))), p: { radial: 1 },
    });
  }

  // ---- dust hanging in the light, drifting against the slide
  if (p.dust > 0) {
    fx.sprites({
      name: 'dust', sprite: 'mote', count: 26 * p.dust * fx.intensity, emit: 0.4, life: [1.2, 1.8], from: { shape: 'box', w: 5, h: 2 * EXTENT * 0.7, at: [1.3, 0] },
      dir: Math.PI, spread: 0.5, speed: [0.4, 1.1], drag: 0.2, gravity: -0.15, size: [0.035, 0.07], sizeOver: keys([0, 0], [0.2, 1], [0.8, 1], [1, 0]),
      alphaOver: keys([0, 0], [0.2, 0.9], [0.8, 0.9], [1, 0]), color: 'core', glow: 1,
    });
  }

  fx.signal('begin', holdEnd);
  fx.sound('sweep', { volume: 0.5 });
}

export default defineEffect({
  id: 'ambient.turn-based',
  title: 'Standoff glance',
  category: 'ambient',
  use: 'The opening of a turn-based battle: two ranks face each other, the view slides between them and stops on one fighter\'s eyes just before the first move. Play it centred on the battlefield.',
  find: {
    en: ['standoff', 'battle start', 'face off', 'stare down', 'turn based battle intro', 'opening glance', 'eyes close up', 'tension'],
    zh: ['对峙', '战斗开场', '对视', '回合制开场', '眼神特写', '对决前'],
  },
  events: ['level.start'],
  timing: 'once',
  duration: 2.7,
  extent: EXTENT,
  source: 'turn-based/standoff-glance',
  params: {
    cutLength: { default: 1.3, min: 0.6, max: 1.5, about: 'Seconds the view takes to slide from the first rank across to the eyes.' },
    pullBack: { default: 0.6, min: 0, max: 1.5, about: 'How far back the shot starts before it closes in: 0 slides at the final zoom without pulling in, 1.5 starts very wide.' },
    holdTime: { default: 0.6, min: 0.2, max: 0.7, about: 'Seconds the shot rests on the eyes before the frame leaves.' },
    fighters: { default: 4, min: 2, max: 7, about: 'Fighters in each rank. Rounded to a whole number.' },
    gap: { default: 5, min: 3, max: 8, about: 'Distance between the two ranks in units.' },
    eyeSize: { default: 1, min: 0.6, max: 2, about: 'Size of the eyes the shot stops on.' },
    cracks: { default: 6, min: 0, max: 12, about: 'Cracks in the ground between the ranks; 0 for none. Rounded to a whole number.' },
    vignette: { default: 1, min: 0, max: 1.4, about: 'How much the frame darkens round the eyes as the shot closes in; 0 for none.' },
    dust: { default: 1, min: 0, max: 3, about: 'Specks of dust drifting through the light; 0 for none.' },
    zoom: { default: 1.7, min: 1.2, max: 2.6, about: 'How close the shot ends on the eyes, as a multiple of the usual view.' },
  },
  variants: {
    quick: {
      about: 'A snap cut: a fast slide straight onto the eyes with a short hold.',
      params: { cutLength: 0.6, holdTime: 0.25, pullBack: 0.2 },
    },
    lingering: {
      about: 'A slow, dread-filled approach from far back with a long stare at the end.',
      params: { cutLength: 1.5, holdTime: 0.7, pullBack: 1.4, vignette: 1.3, dust: 1.6 },
    },
    desert: {
      about: 'A dry, sunlit plain: pale ground, hot orange light and heavy dust.',
      colors: ['#e8a24a', '#a8541e', '#ffe2a0'], params: { cracks: 11, dust: 2.4, vignette: 0.6 },
    },
    ghostly: {
      about: 'A cold, spectral stand-off: pale blue ranks, wide glowing eyes and a deep vignette.',
      colors: ['#9fd6ff', '#3a5dc0', '#eaf8ff'], params: { eyeSize: 1.7, vignette: 1.4, cracks: 3 },
    },
    skirmish: {
      about: 'A small band on each side, close together, with no ground cracks.',
      params: { fighters: 2, gap: 3.4, zoom: 2.2 }, parts: { cracks: { off: true } },
    },
  },
  build(fx) {
    standoff(fx, false);
  },
  // Reduced motion: the view still slides across between the ranks but never zooms.
  reduced(fx) {
    standoff(fx, true);
  },
});
