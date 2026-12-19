import { defineEffect, ease, keys, ramp, Rng } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { deskTray, paperStack } from '../../shapes/ambient-office.ts';

type Params =
  | 'sheetCount' | 'slideAngle' | 'fanSpread' | 'throwSpeed' | 'stackHeight' | 'sheetSize' | 'driftSheets' | 'dust' | 'tilt';

const DURATION = 2.2;
// The story in seconds: the stack leans, the top sheets let go, the rest collapse, and what is left shrinks away.
const LEAN_END = 0.5;
const SLIDE_FROM = 0.3;
const SLIDE_TO = 1.05;
const COLLAPSE_FROM = 0.75;
const COLLAPSE_TO = 1.3;
const GONE_FROM = 1.55;
const GONE_TO = 2.05;
const FAN_AT = 0.36;
const DRIFT_AT = 0.7;
const THUD_AT = 0.85;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default defineEffect({
  id: 'ambient.office',
  title: 'Paper avalanche',
  category: 'ambient',
  use: 'A tall stack of papers on a desk tips over: the top sheets slide off in a fan and the rest collapse across the desk. Play it at the foot of the stack; it spills toward +x.',
  find: {
    en: ['paper avalanche', 'paper stack', 'falling papers', 'memos', 'office desk', 'documents spill', 'tray', 'paperwork', 'sliding sheets'],
    zh: ['纸张雪崩', '文件堆', '纸堆倒塌', '办公桌', '文件散落', '公文', '备忘录'],
  },
  events: ['item.drop', 'ui.error'],
  timing: 'once',
  duration: DURATION,
  extent: 2.4,
  center: [1.2, 0.8],
  extentMax: 4.7,
  source: 'office/tray-avalanche',
  params: {
    sheetCount: { default: 18, min: 6, max: 40, about: 'Sheets that slide off the top of the stack and fan out.' },
    slideAngle: { default: 0.35, min: 0.1, max: 1, about: 'Slope the sheets slide down, in radians below level: low skims them along the desk, steep drops them.' },
    fanSpread: { default: 0.8, min: 0.2, max: 1.6, about: 'Width of the fan the sheets spread into, in radians.' },
    throwSpeed: { default: 4.5, min: 2.5, max: 8, about: 'How fast the sheets slide off, in units per second: faster ones spill further.' },
    stackHeight: { default: 1.4, min: 0.8, max: 2, about: 'Height of the stack before it tips, in units.' },
    sheetSize: { default: 1, min: 0.6, max: 1.8, about: 'Size of each loose sheet, as a share of the usual memo.' },
    driftSheets: { default: 10, min: 0, max: 24, about: 'Sheets that slip loose as the rest collapses and drift over the desk; 0 for none.' },
    dust: { default: 10, min: 0, max: 24, about: 'Puffs of paper dust raised when the stack collapses; 0 for none.' },
    tilt: { default: 0.22, min: 0.05, max: 0.45, about: 'How far the stack leans before it goes, in radians.' },
  },
  variants: {
    scatter: {
      about: 'A heavy, wide spill: many sheets thrown fast and fanned almost flat across the desk.',
      params: { sheetCount: 36, fanSpread: 1.5, throwSpeed: 7, driftSheets: 22, dust: 18 }, shake: 1.5,
    },
    tidy: {
      about: 'A small slip: a short stack sheds a few sheets in a narrow fan and settles, with no dust.',
      params: { sheetCount: 8, fanSpread: 0.3, throwSpeed: 3, stackHeight: 0.9, driftSheets: 4, dust: 0, tilt: 0.12 },
    },
    legal: {
      about: 'A legal pad pile: a tall yellow stack spilling large sheets of canary paper.',
      colors: ['#ffe27a', '#b98600', '#fff6c8', '#ffffff'], params: { stackHeight: 1.9, sheetSize: 1.4, sheetCount: 14 },
    },
    slow: {
      about: 'A slow motion collapse: the same spill at half speed, for a dramatic reveal.',
      speed: 0.5,
    },
    blueprint: {
      about: 'A pile of blueprints: pale blue sheets that skid off steeply, with no dust and no tray.',
      colors: ['#5fa8ff', '#143a7a', '#bfe0ff', '#ffffff'], params: { slideAngle: 0.8, dust: 0 }, parts: { tray: { off: true } },
    },
  },
  build(fx) {
    make(fx);
  },
});

function make(fx: Fx<Params>): void {
  const k = fx.intensity;
  const kk = Math.sqrt(fx.intensity);
  const chunk = fx.look.chunk;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const H = fx.p.stackHeight;
  const W = 0.9;
  const slope = fx.p.slideAngle;
  const reach = 1 + 0.28 * fx.p.throwSpeed;
  const sheet = fx.p.sheetSize;

  // Colour. Plain paper is `core`; memos in the main colour, sticky notes in the accent, the tray's wood in the second.
  const tint: Role = 'primary';
  const wood: Role = 'secondary';

  // ---- the tray under the stack, seen from the side, drawn first so everything sits on it
  const keep = (u: number): number => 1 - smooth(GONE_FROM, GONE_TO, u * DURATION);
  fx.shape(deskTray, {
    name: 'tray', pos: [0.1, -0.1], size: [(u) => (0.85 / 0.8) * keep(u), (u) => (0.2 * Math.sqrt(chunk) / 0.7) * keep(u)], color: wood, color2: 'core', glow: 0.1,
    p: { lip: 0.22 },
  });

  // ---- the stack: leans, lets the top bands go, collapses, and dwindles away
  const lean = (u: number): number => {
    const t = u * DURATION;
    const rock = Math.sin(t * 17) * 0.012 * smooth(0, 0.3, t) * (1 - smooth(0.4, 0.8, t));
    return fx.p.tilt * ease.in(smooth(0, LEAN_END, t)) * (1 - smooth(0.8, 1.2, t)) + rock;
  };
  const top = H + 0.9;
  const qw = (reach + W) / 2 + 0.7;
  const qh = (top + 0.45) / 2;
  const cx = reach / 2;
  const cy = qh - 0.45;
  fx.shape(paperStack, {
    name: 'stack', pos: [cx, cy], size: [(u) => (u * DURATION >= GONE_TO ? 0.001 : qw), qh], color: tint, color2: 'core', color3: 'accent', glow: 0.2,
    p: {
      cx, cy, h: H, w: W, lean, slide: (u) => smooth(SLIDE_FROM, SLIDE_TO, u * DURATION),
      collapse: (u) => smooth(COLLAPSE_FROM, COLLAPSE_TO, u * DURATION), gone: (u) => smooth(GONE_FROM, GONE_TO, u * DURATION),
      reach, drop: 0.25, turn: 0.6,
    },
  });

  // ---- the sheets that fan off the top, three kinds of paper: plain, memo-tinted and accent-tinted
  const fan = fx.p.sheetCount * k;
  const shrink = keys([0, 1], [0.7, 0.9], [1, 0]);
  const sizeOf = [0.19 * sheet * Math.sqrt(chunk), 0.27 * sheet * Math.sqrt(chunk)] as const;
  const paper = (role: Role, share: number) => {
    fx.sprites({
      name: 'sheets', at: FAN_AT, dur: DURATION - FAN_AT, loop: false, sprite: 'square', count: fan * share, emit: 0.4, life: [0.7, 1.05],
      from: { shape: 'box', w: W, h: 0.4, at: [0, H * 0.85] }, dir: -slope, spread: fx.p.fanSpread,
      speed: [fx.p.throwSpeed * 0.55, fx.p.throwSpeed], gravity: 3, drag: 1.2, size: sizeOf, aspect: [1.25, 1.45],
      rot: [-0.9, 0.9], spin: [-5, 5], sizeOver: shrink, color: role, glow: 0, wobble: { amp: 0.08, freq: 3 },
    });
  };
  // A soft mark feathers almost to its centre. Tile smaller, overlapping marks in the sheet's
  // own axes so the interior stays solid and only a narrow margin softens as the paper turns.
  const loosePaper = (name: 'sheets' | 'drift', count: number) => {
    const fanOut = name === 'sheets';
    const drag = fanOut ? 1.2 : 1.8;
    const start = fanOut ? FAN_AT : DRIFT_AT;
    const seed = fx.rand.int(0x7fffffff);
    const spawn = (rng: Rng) => {
      const angle = fanOut ? -slope + rng.range(-0.5, 0.5) * fx.p.fanSpread : rng.range(-0.45, 0.25);
      const speed = fanOut ? fx.p.throwSpeed * rng.range(0.55, 1) : rng.range(1, 2.6);
      return {
        birth: rng.next() * (fanOut ? 0.4 : 0.45),
        life: fanOut ? rng.range(0.7, 1.05) : rng.range(0.8, 1.2),
        x: fanOut ? W * rng.range(-0.5, 0.5) : rng.range(-0.1, 1.1),
        y: fanOut ? H * 0.85 + rng.range(-0.2, 0.2) : rng.range(0.25, 0.55),
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        rot: fanOut ? rng.range(-0.9, 0.9) : rng.range(-0.6, 0.6),
        spin: fanOut ? rng.range(-5, 5) : rng.range(-2, 2),
        size: rng.range(0.19, 0.27) * sheet / Math.sqrt(chunk), aspect: rng.range(1.25, 1.45),
        phase: rng.angle(),
      };
    };
    type Page = ReturnType<typeof spawn>;
    fx.sim<Page[]>({
      name, at: start,
      init: () => [],
      step(state, dt, t, _rng, io) {
        if (!state.length) {
          const rng = new Rng(seed);
          for (let i = 0; i < Math.round(count * io.density); i++) state.push(spawn(rng));
        }
        const decay = Math.exp(-drag * dt);
        state.forEach(page => {
          if (t < page.birth || t > page.birth + page.life) return;
          page.vx = (page.vx + io.wind * dt) * decay;
          page.vy = (page.vy + (fx.look.lift - (fanOut ? 3 : 1.6) * io.gravity) * dt) * decay;
          page.x += page.vx * dt;
          const y = page.y + page.vy * dt;
          if (io.floor && page.y >= io.floor.y && y < io.floor.y) {
            page.y = io.floor.y;
            page.vy *= -io.floor.bounce;
            page.vx *= 1 - io.floor.friction;
          } else page.y = y;
        });
      },
      draw(state, pen, t) {
        state.forEach((page, i) => {
          const age = t - page.birth;
          const life = Math.min(page.life, GONE_TO - start - page.birth);
          if (age < 0 || age >= life) return;
          const flutter = Math.sin(page.phase + age * (fanOut ? 19 : 14));
          const rot = page.rot + page.spin * age + 0.14 * flutter;
          const c = Math.cos(rot), s = Math.sin(rot);
          const size = page.size * shrink(age / life);
          const height = size * (0.76 + 0.2 * flutter);
          const width = size * page.aspect;
          const color = i % 5 < 3 ? 'core' : fanOut ? (i % 5 === 3 ? tint : 'accent') : wood;
          const edge = color === 'core' ? wood : 'core';
          for (const side of [-1, 1]) {
            const dy = side * height * chunk * 0.52;
            pen.mark({ sprite: 'square', x: page.x - s * dy, y: page.y + c * dy,
              rot, size: height * 0.24, aspect: 5 * width / height, color: edge, glow: 0 });
          }
          for (let row = -1; row <= 1; row++) {
            for (let col = -1; col <= 1; col++) {
              const dx = col * width * chunk * 0.32, dy = row * height * chunk * 0.32;
              pen.mark({ sprite: 'square', x: page.x + c * dx - s * dy, y: page.y + s * dx + c * dy,
                rot, size: height * 0.62, aspect: width / height, color, glow: 0 });
            }
          }
        });
      },
    });
  };
  if (soft) loosePaper('sheets', fan);
  else {
    paper('core', 0.55);
    paper(tint, 0.25);
    paper('accent', 0.2);
  }

  // ---- sheets slipping loose as the pile gives way, drifting low across the desk
  const drift = fx.p.driftSheets * k;
  const drifting = (role: Role, share: number) => {
    fx.sprites({
      name: 'drift', at: DRIFT_AT, dur: DURATION - DRIFT_AT, loop: false, sprite: 'square', count: drift * share, emit: 0.45, life: [0.8, 1.2],
      from: { shape: 'box', w: 1.2, h: 0.3, at: [0.5, 0.4] }, dir: -0.1, spread: 0.7, speed: [1, 2.6], gravity: 1.6, drag: 1.8,
      size: sizeOf, aspect: [1.25, 1.45], rot: [-0.6, 0.6], spin: [-2, 2], sizeOver: shrink, color: role, glow: 0, wobble: { amp: 0.12, freq: 2.2 },
    });
  };
  if (soft) loosePaper('drift', drift);
  else {
    drifting('core', 0.6);
    drifting('secondary', 0.4);
  }

  // ---- dust raised along the desk when it lands
  fx.sprites({
    name: 'dust', at: THUD_AT, dur: DURATION - THUD_AT, loop: false, sprite: 'puff', count: fx.p.dust * k, emit: 0.3, life: [0.4, 0.8],
    from: { shape: 'box', w: 1.8, h: 0.15, at: [0.6, 0.05] }, dir: 0.25, spread: 1.4, speed: [0.5, 1.6], drag: 3, gravity: -0.4,
    size: [0.14, 0.26], sizeOver: pix ? keys([0, 0.4], [0.2, 1], [1, 0]) : keys([0, 0.5], [0.25, 1], [1, 0.1]),
    alphaOver: flat ? undefined : keys([0, 0], [0.15, 0.4], [1, 0]), color: ['core', 'secondary'], glow: 0,
  });

  // ---- the thud: a ring spreading over the desk as the pile hits it
  if (flat) {
    fx.shape(solidRing, {
      name: 'thud', at: THUD_AT, dur: 0.35, space: 'ground', size: 1.5 * kk, color: 'primary', color2: 'core', glow: 0,
      p: { radius: ramp(0.15, 0.9, ease.outCubic), width: ramp(0.12 * chunk, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'thud', at: THUD_AT, dur: 0.35, space: 'ground', size: 1.5 * kk, color: 'primary', color2: 'core', glow: 0.5,
      alpha: keys([0, 0], [0.12, 0.5], [1, 0]), p: { radius: ramp(0.15, 0.9, ease.outCubic), width: ramp(0.1, 0.02, ease.out), bloom: 0.5 },
    });
  }

  fx.feel({ at: THUD_AT, shake: 0.1 });
  fx.sound('whoosh', { at: FAN_AT - 0.04, volume: 0.45, pitch: 1.3 });
  fx.sound('hit', { at: THUD_AT, volume: 0.5, pitch: 0.7 });
}
