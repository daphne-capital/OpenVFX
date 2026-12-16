import { clamp01, defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { boardDustPlume, boardScuff, boardStrip, gamePiece } from '../../shapes/board-piece-dust.ts';

type Params = 'pieces' | 'hops' | 'stride' | 'hopHeight' | 'dustAmount' | 'grit' | 'pieceSize';

const DURATION = 1.6;
const BACK_UP = Math.PI - 0.48;

interface PieceSpec {
  index: number;
  laneY: number;
  startX: number;
  endX: number;
  delay: number;
  crown: number;
  c0: Role;
  c1: Role;
  c2: Role;
}

interface PulseEvent {
  at: number;
  dur: number;
  x: number;
  scale: number;
  isFinal: boolean;
}

/** Smooth scale curve (0 -> 1 -> 0) so flat themes pop in and clear cleanly with zero ghosting. */
function popShrink(t: number, enterEnd: number, exitStart: number, exitEnd: number): number {
  if (t <= 0 || t >= exitEnd) return 0;
  if (t < enterEnd) return ease.outBack(clamp01(t / enterEnd));
  if (t > exitStart) return 1 - ease.smooth(clamp01((t - exitStart) / Math.max(1e-4, exitEnd - exitStart)));
  return 1;
}

/** Find the currently active non-overlapping pulse event at local time `t`, if any. */
function activePulse(t: number, events: readonly PulseEvent[]): { ev: PulseEvent; u: number } | null {
  let found: { ev: PulseEvent; u: number } | null = null;
  for (let j = 0; j < events.length; j += 1) {
    const ev = events[j];
    if (ev && t >= ev.at && t < ev.at + ev.dur) {
      found = { ev, u: clamp01((t - ev.at) / Math.max(1e-4, ev.dur)) };
    }
  }
  return found;
}

/** Smooth rise-hold-shrink profile for a single scuff or dust plume pulse. */
function pulseShrink(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.2) return 0.45 + 0.55 * (u / 0.2);
  if (u < 0.62) return 1 - 0.14 * ((u - 0.2) / 0.42);
  return 0.86 * (1 - ease.smooth((u - 0.62) / 0.38));
}

/** Pick evenly distributed lane indices up to `limit` so draw items always stay under budget. */
function pickTracked(total: number, limit: number): Set<number> {
  const out = new Set<number>();
  if (total <= limit) {
    for (let i = 0; i < total; i += 1) out.add(i);
    return out;
  }
  for (let k = 0; k < limit; k += 1) {
    out.add(Math.round((k * (total - 1)) / Math.max(1, limit - 1)));
  }
  return out;
}

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const nPieces = Math.round(fx.p.pieces);
  const nHops = Math.round(fx.p.hops);
  const stride = fx.p.stride;
  const hopH = fx.p.hopHeight * (calm ? 0.45 : 1);
  const dustK = fx.p.dustAmount;
  const gritN = fx.p.grit;
  const pieceH = fx.p.pieceSize;
  const k = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0;
  const puffScale = dustK / Math.sqrt(fx.look.chunk);

  // ---- 1. Checkered board-game strip lying on the tabletop plane (object part: 'board').
  const laneSpanY = nPieces > 1 ? 0.4 : 0.12;
  const boardHalfW = Math.min(2.38, stride * 0.56 + 0.66 + pieceH * 0.55);
  const boardHalfH = Math.min(1.04, laneSpanY + 0.36 + pieceH * 0.14);
  const boardDur = 1.44;
  fx.shape(boardStrip, {
    name: 'board', space: 'ground', dur: boardDur,
    pos: [0.04, -0.08],
    size: [boardHalfW, boardHalfH],
    color: 'primary', color2: 'accent', color3: 'secondary',
    glow: soft ? 0.16 : 0,
    alpha: (u) => {
      const t = u * boardDur;
      if (t >= boardDur - 0.01) return 0;
      if (solid) return t > 1.38 ? 0 : 1;
      const out = t > 1.24 ? 1 - ease.smooth(clamp01((t - 1.24) / 0.18)) : 1;
      return 0.86 * out;
    },
    p: {
      tilesX: Math.max(4, Math.min(8, Math.round(stride * 3.0 + 1))),
      tilesY: Math.max(2, Math.min(4, nPieces > 3 ? 4 : 3)),
      shrink: (u) => Math.min(1, popShrink(u * boardDur, 0.08, 1.24, 1.4)),
    },
  });

  // ---- 2. Arrange pieces in back-to-front lanes so closer pieces draw cleanly over farther ones.
  const specs: PieceSpec[] = [];
  const roles: readonly (readonly [Role, Role, Role])[] = [
    ['primary', 'core', 'secondary'],
    ['accent', 'core', 'primary'],
    ['secondary', 'core', 'accent'],
  ];
  const crownOffset = Math.floor(fx.rand.next() * 3);

  for (let i = 0; i < nPieces; i += 1) {
    const frac = nPieces === 1 ? 0.5 : i / (nPieces - 1);
    const laneY = nPieces === 1 ? -0.06 : laneSpanY * (1 - 2 * frac) - 0.04;
    const staggerX = nPieces === 1
      ? 0
      : ((i % 2 === 0 ? 1 : -1) * 0.27 + (frac - 0.5) * 0.16) * (0.65 + 0.35 * (stride / 1.5));
    const jitterX = fx.rand.range(-0.05, 0.05);
    const startX = -stride * 0.5 + staggerX + jitterX;
    const endX = startX + stride;
    const delay = (i * 0.048) + fx.rand.range(0, 0.018);
    const crown = ((i + crownOffset) % 3) * 0.5;
    const [c0, c1, c2] = roles[i % roles.length] ?? (['primary', 'core', 'secondary'] as const);
    specs.push({ index: i, laneY, startX, endX, delay, crown, c0, c1, c2 });
  }

  // Timing inside each piece's own local life (seconds).
  const moveStart = 0.05;
  const hopsDur = 0.64;
  const hopDt = hopsDur / nHops;
  const skidStart = moveStart + hopsDur;
  const skidDur = 0.2;
  const skidEnd = skidStart + skidDur;

  const crowdScale = 1 / Math.sqrt(Math.max(1, nPieces * 0.58));
  const dustAlpha = soft ? 0.82 : 0.96;
  const hopSpan = stride * 0.78;
  const skidDist = stride * 0.22;
  const stepPulseDur = Math.min(0.21, hopDt * 0.94);

  // Keep concurrent shape draw items <= 14 even at pieces=5 (budget is 16).
  const ringLanes = pickTracked(nPieces, nPieces >= 5 ? 2 : 3);
  const scuffLanes = pickTracked(nPieces, 3);
  const plumeLanes = pickTracked(nPieces, 3);

  const pieceMotion = (sp: PieceSpec, holdEnd: number) => {
    const skidStartX = sp.startX + hopSpan;
    const posAt = (t: number): readonly [number, number] => {
      if (t <= moveStart) return [sp.startX, sp.laneY];
      if (t < skidStart) {
        const elapsed = t - moveStart;
        const h = Math.min(nHops - 1, Math.floor(elapsed / hopDt));
        const s = clamp01((elapsed - h * hopDt) / hopDt);
        const hx0 = sp.startX + (h / nHops) * hopSpan;
        const hx1 = sp.startX + ((h + 1) / nHops) * hopSpan;
        const arcH = hopH * (1 - 0.1 * h);
        const x = hx0 + (hx1 - hx0) * Math.pow(s, 0.92);
        const y = sp.laneY + 4 * arcH * s * (1 - s);
        return [x, y];
      }
      if (t < skidEnd) {
        const s = clamp01((t - skidStart) / skidDur);
        return [skidStartX + skidDist * ease.outCubic(s), sp.laneY];
      }
      return [sp.endX, sp.laneY];
    };
    const rotAt = (t: number): number => {
      if (calm || t <= moveStart || t >= skidEnd) return 0;
      if (t < skidStart) {
        const elapsed = t - moveStart;
        const h = Math.min(nHops - 1, Math.floor(elapsed / hopDt));
        const s = clamp01((elapsed - h * hopDt) / hopDt);
        return -0.24 * Math.sin(Math.PI * s) * (1 - 0.6 * s) + 0.11 * Math.sin(Math.PI * s) * s;
      }
      const s = clamp01((t - skidStart) / skidDur);
      return 0.22 * (1 - ease.outCubic(s));
    };
    const squashAt = (t: number): number => {
      if (calm || t <= moveStart || t >= holdEnd) return 0;
      if (t < skidStart) {
        const elapsed = t - moveStart;
        const h = Math.min(nHops - 1, Math.floor(elapsed / hopDt));
        const s = clamp01((elapsed - h * hopDt) / hopDt);
        if (s < 0.16) return -0.25 * (1 - s / 0.16);
        if (s > 0.88) return -0.24 * ((s - 0.88) / 0.12);
        return 0.2 * Math.sin(Math.PI * ((s - 0.16) / 0.72));
      }
      if (t < skidEnd) {
        const s = clamp01((t - skidStart) / skidDur);
        return -0.28 * (1 - ease.outCubic(s));
      }
      return 0;
    };
    return { posAt, rotAt, squashAt };
  };

  // ---- Pass A: Ground scuffs, impact rings, and back-kicked dust plumes underneath the pawns.
  for (let i = 0; i < specs.length; i += 1) {
    const sp = specs[i];
    if (sp) {
      const dustEvents: PulseEvent[] = [
        { at: moveStart, dur: stepPulseDur, x: sp.startX, scale: 0.84, isFinal: false },
      ];
      const landEvents: PulseEvent[] = [];
      for (let h = 0; h < nHops; h += 1) {
        const landLocal = moveStart + (h + 1) * hopDt;
        const landX = sp.startX + ((h + 1) / nHops) * hopSpan;
        const isFinal = h === nHops - 1;
        const stompScale = (isFinal ? 1.24 : 0.96) * (0.76 + 0.24 * (hopH / 0.58));
        const ev: PulseEvent = {
          at: landLocal,
          dur: isFinal ? 0.34 : stepPulseDur,
          x: landX,
          scale: stompScale,
          isFinal,
        };
        dustEvents.push(ev);
        landEvents.push({ ...ev, dur: isFinal ? 0.22 : Math.min(0.19, hopDt * 0.88) });
        fx.sound('pop', { at: sp.delay + landLocal, pitch: 0.88 + 0.1 * i + 0.06 * h, volume: Math.min(0.45, 0.32 * crowdScale) });
      }

      const laneDur = Math.min(1.26, skidStart + 0.36);

      // 1 ground impact ring layer per tracked lane, pulsing cleanly on every stomp landing.
      if (ringLanes.has(i)) {
        fx.shape(ring, {
          name: 'rings', space: 'ground', at: sp.delay, dur: laneDur,
          pos: (u) => {
            const p = activePulse(u * laneDur, landEvents);
            return [p ? p.ev.x : sp.endX, sp.laneY - 0.02];
          },
          size: (u) => {
            const p = activePulse(u * laneDur, landEvents);
            return p ? (0.44 + pieceH * 0.58) * p.ev.scale : 0.01;
          },
          color: i % 2 === 0 ? 'accent' : 'primary', color2: 'core',
          glow: soft ? 0.55 : 0.06,
          alpha: (u) => {
            const p = activePulse(u * laneDur, landEvents);
            if (!p) return 0;
            if (solid) return p.u < 0.82 ? 1 : 0;
            return p.u < 0.2 ? 0.88 : 0.88 * (1 - (p.u - 0.2) / 0.8);
          },
          p: {
            radius: (u) => {
              const p = activePulse(u * laneDur, landEvents);
              return p ? 0.2 + 0.72 * ease.outCubic(p.u) : 0.2;
            },
            width: (u) => {
              const p = activePulse(u * laneDur, landEvents);
              return p ? 0.24 * (1 - 0.9 * ease.out(p.u)) : 0;
            },
            bloom: soft ? 0.7 : 0,
          },
        });
      }

      // 1 ground chalk scuff layer per tracked lane, streaking backward on launch, landings and final skid.
      if (scuffLanes.has(i)) {
        fx.shape(boardScuff, {
          name: 'scuffs', space: 'ground', at: sp.delay, dur: laneDur,
          pos: (u) => {
            const p = activePulse(u * laneDur, dustEvents);
            if (!p) return [sp.startX, sp.laneY - 0.02];
            const drift = (p.ev.isFinal ? skidDist * 0.48 : -0.1) - 0.2 * dustK;
            return [p.ev.x + drift * ease.outCubic(p.u), sp.laneY - 0.02];
          },
          size: [
            (u) => {
              const p = activePulse(u * laneDur, dustEvents);
              return p ? (p.ev.isFinal ? 0.62 : 0.42) * (0.65 + 0.35 * dustK) : 0.01;
            },
            (u) => {
              const p = activePulse(u * laneDur, dustEvents);
              return p ? 0.16 * dustK * p.ev.scale : 0.01;
            },
          ],
          color: i % 2 === 0 ? 'secondary' : 'accent', color2: 'core', color3: 'primary',
          glow: soft ? 0.22 : 0,
          alpha: (u) => {
            const p = activePulse(u * laneDur, dustEvents);
            if (!p) return 0;
            if (solid) return p.u < 0.84 ? 0.96 : 0;
            return p.u < 0.2 ? 0.78 + 0.12 * (p.u / 0.2) : 0.9 * (1 - (p.u - 0.2) / 0.8);
          },
          p: {
            length: (u) => {
              const p = activePulse(u * laneDur, dustEvents);
              return p ? 0.45 + 0.38 * ease.outCubic(p.u) : 0.45;
            },
            width: 0.26,
            shrink: (u) => {
              const p = activePulse(u * laneDur, dustEvents);
              return p ? pulseShrink(p.u) : 0;
            },
          },
        });
      }

      // 1 curling dust plume layer per tracked lane, billowing backward on launch, every landing and final skid.
      if (plumeLanes.has(i)) {
        const tiltBase = fx.rand.range(-0.14, 0.14);
        fx.shape(boardDustPlume, {
          name: 'dust', at: sp.delay, dur: laneDur,
          pos: (u) => {
            const p = activePulse(u * laneDur, dustEvents);
            if (!p) return [sp.startX, sp.laneY];
            const t = ease.outCubic(p.u);
            const calmK = calm ? 0.55 : 1;
            return [
              p.ev.x - (0.18 + 0.48 * dustK * p.ev.scale * calmK * t),
              sp.laneY + 0.12 + 0.3 * dustK * p.ev.scale * calmK * t,
            ];
          },
          size: (u) => {
            const p = activePulse(u * laneDur, dustEvents);
            if (!p) return 0.01;
            return 0.48 * dustK * p.ev.scale * (0.56 + 0.56 * ease.outCubic(Math.min(1, p.u / 0.4)));
          },
          rot: (u) => {
            const p = activePulse(u * laneDur, dustEvents);
            if (!p || calm) return tiltBase;
            return tiltBase + 0.34 * ease.out(p.u);
          },
          color: i % 2 === 0 ? 'primary' : 'accent', color2: 'core', color3: 'secondary',
          glow: soft ? 0.3 : 0,
          alpha: (u) => {
            const p = activePulse(u * laneDur, dustEvents);
            if (!p) return 0;
            if (solid) return p.u < 0.84 ? 0.96 : 0;
            return p.u < 0.2 ? 0.8 + 0.14 * (p.u / 0.2) : 0.94 * (1 - (p.u - 0.2) / 0.8);
          },
          p: {
            shrink: (u) => {
              const p = activePulse(u * laneDur, dustEvents);
              return p ? pulseShrink(p.u) : 0;
            },
            billow: clamp01((dustK - 0.35) / 1.65) * 0.75 + 0.7,
            curl: (u) => {
              const p = activePulse(u * laneDur, dustEvents);
              return p ? (calm ? 0.25 : 0.1 + 0.9 * ease.out(p.u)) : 0.2;
            },
          },
        });
      }
    }
  }

  // ---- Pass B: Hopping, tilting, squashing board-game pawns (drawn crisp back-to-front).
  for (let i = 0; i < specs.length; i += 1) {
    const sp = specs[i];
    if (sp) {
      const pieceDur = Math.max(skidEnd + 0.14, 1.26 - sp.delay);
      const holdEnd = pieceDur - 0.12;
      const { posAt, rotAt, squashAt } = pieceMotion(sp, holdEnd);

      fx.shape(gamePiece, {
        name: 'pieces', at: sp.delay, dur: pieceDur,
        pos: (u) => {
          const [bx, by] = posAt(u * pieceDur);
          return [bx, by + pieceH * 0.62];
        },
        size: [pieceH * 0.98, pieceH * 1.14],
        rot: (u) => rotAt(u * pieceDur),
        color: sp.c0, color2: sp.c1, color3: sp.c2,
        glow: soft ? 0.32 : 0,
        alpha: (u) => {
          const t = u * pieceDur;
          if (t >= pieceDur - 0.005) return 0;
          if (solid) return t > pieceDur - 0.015 ? 0 : 1;
          return t > holdEnd ? 1 - ease.smooth(clamp01((t - holdEnd) / Math.max(1e-4, pieceDur - holdEnd))) : 1;
        },
        p: {
          shrink: (u) => Math.min(1, popShrink(u * pieceDur, 0.08, holdEnd, pieceDur)),
          squash: (u) => squashAt(u * pieceDur),
          crown: sp.crown,
        },
      });
    }
  }

  // ---- Pass C: Foreground buoyant dust puff wisps and ballistic chalk grit specks on every piece.
  for (let i = 0; i < specs.length; i += 1) {
    const sp = specs[i];
    if (sp) {
      const launchAt = sp.delay + moveStart;
      fx.sprites({
        name: 'dust', sprite: 'puff', at: launchAt + 0.01,
        count: Math.max(2, Math.round(2.6 * dustK * crowdScale * (calm ? 0.55 : 1) * k)),
        emit: 0.025, life: [0.18, 0.28],
        from: { shape: 'point', at: [sp.startX - 0.14, sp.laneY + 0.06] },
        dir: BACK_UP, spread: 0.72,
        speed: calm ? [0.45 * dustK, 0.85 * dustK] : [0.95 * dustK, 1.8 * dustK],
        drag: 2.8, gravity: -1.6 * (0.7 + 0.3 * dustK),
        size: [0.115 * puffScale, 0.19 * puffScale],
        sizeOver: keys([0, 0.45], [0.26, 1.08], [0.7, 0.84], [1, 0]),
        rot: [0, TAU], spin: [-2.4, 2.4],
        color: ['core', 'primary', 'secondary'],
        alpha: dustAlpha, alphaOver: fade(0.08, 0.42), glow: soft ? 0.24 : 0,
      });

      for (let h = 0; h < nHops; h += 1) {
        const landAt = sp.delay + moveStart + (h + 1) * hopDt;
        const landX = sp.startX + ((h + 1) / nHops) * hopSpan;
        const isFinal = h === nHops - 1;
        const stompScale = (isFinal ? 1.24 : 0.94) * (0.76 + 0.24 * (hopH / 0.58));

        const puffCount = Math.max(2, Math.round((isFinal ? 6 : 3.5) * dustK * crowdScale * (calm ? 0.55 : 1) * k));
        fx.sprites({
          name: 'dust', sprite: 'puff', at: landAt + 0.012, count: puffCount, emit: isFinal ? 0.06 : 0.03,
          life: isFinal ? [0.22, 0.36] : [0.18, 0.28],
          from: { shape: 'line', from: [landX - 0.22, sp.laneY + 0.06], to: [landX + (isFinal ? skidDist * 0.65 : 0.04), sp.laneY + 0.08] },
          dir: BACK_UP, spread: isFinal ? 1.0 : 0.78,
          speed: calm ? [0.5 * dustK, 0.95 * dustK] : [1.05 * dustK, 2.1 * dustK],
          drag: 2.7, gravity: -1.8 * (0.7 + 0.3 * dustK),
          size: [0.12 * puffScale * stompScale, 0.2 * puffScale * stompScale],
          sizeOver: keys([0, 0.45], [0.26, 1.08], [0.7, 0.84], [1, 0]),
          rot: [0, TAU], spin: [-2.6, 2.6],
          color: (i + h) % 2 === 0 ? ['core', 'primary', 'secondary'] : ['core', 'accent', 'secondary'],
          alpha: dustAlpha, alphaOver: fade(0.08, 0.42), glow: soft ? 0.26 : 0,
        });

        if (!calm && gritN >= 1) {
          const perHitGrit = Math.max(1, Math.round(gritN * (isFinal ? 1.15 : 0.78) * crowdScale / Math.sqrt(nHops) * k));
          fx.sprites({
            name: 'grit', sprite: 'shard', at: landAt + 0.01, count: perHitGrit, emit: isFinal ? 0.045 : 0.025,
            life: [0.18, 0.32],
            from: { shape: 'box', w: 0.16, h: 0.06, at: [landX - 0.08, sp.laneY + 0.08] },
            dir: BACK_UP - 0.18, spread: 0.62,
            speed: [1.9 * stompScale, 3.5 * stompScale], drag: 0.95, gravity: 10.5,
            size: [0.052, 0.088], aspect: [1.15, 1.85], rot: [0, TAU], spin: [-9, 9],
            sizeOver: keys([0, 0.5], [0.16, 1], [0.72, 0.85], [1, 0]),
            alpha: soft ? 0.95 : 1, alphaOver: fall(0.55),
            color: ['core', 'accent', 'primary'], glow: soft ? 0.48 : 0,
          });
        }
      }
    }
  }

  // ---- 6. Dry braking brush sound and subtle tabletop thud feel.
  fx.sound('whoosh', { at: skidStart + 0.02, pitch: 1.38, volume: 0.28 });
  fx.sound('hit', { at: skidStart, pitch: 1.2, volume: 0.3 });
  if (!calm) fx.feel({ at: skidStart, shake: 0.065 });
}

export default defineEffect({
  id: 'ambient.board-piece-dust',
  title: 'Board piece dust',
  category: 'ambient',
  use: 'Board game pawns hop and skid across checkered tiles, kicking up curling dust plumes, floor scuffs and flying chalk specks: play it where pieces advance, land or race across a game board.',
  find: {
    en: [
      'board game pieces kicking dust',
      'board game pieces',
      'board piece dust',
      'pawn hop dust',
      'tabletop pieces dust',
      'chess piece dust',
      'game token skid',
      'meeple dust',
      'board tile stomp',
    ],
    zh: ['棋子扬尘', '桌游棋子尘土', '棋盘棋子跳跃扬尘', '桌面游戏灰尘', '棋子滑行烟尘'],
  },
  events: ['footstep', 'land', 'ui.select'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  center: [0, 0.25],
  // Holds pieces=5, hops=3, stride=2.3, hopHeight=1.15, dustAmount=2.0, grit=14, pieceSize=0.66 together.
  extentMax: 4.15,
  elemental: true,
  kind: 'vapour',
  objects: ['board', 'pieces'],
  params: {
    pieces: { default: 3, min: 1, max: 5, about: 'Number of board game pawns hopping across the tiles, from a lone piece to a cluster of five.' },
    hops: { default: 2, min: 1, max: 3, about: 'Number of tile-to-tile hops each piece makes before braking to a skid on its final square.' },
    stride: { default: 1.5, min: 0.7, max: 2.3, about: 'Forward distance in units each piece covers across the board from start to finish.' },
    hopHeight: { default: 0.58, min: 0.22, max: 1.15, about: 'Height of each hop arc above the board in units; higher leaps land harder with bigger dust kicks.' },
    dustAmount: { default: 1, min: 0.35, max: 2.0, about: 'Scale and billow volume of the curling dust clouds kicked up on launch, landing and braking.' },
    grit: { default: 6, min: 0, max: 14, about: 'Chalk specks and dust crumbs flicked backward on each landing; 0 for none, leaving pure dust puffs.' },
    pieceSize: { default: 0.46, min: 0.28, max: 0.66, about: 'Half-height of each board game pawn in units, scaling the pieces and their impact rings together.' },
  },
  variants: {
    wooden: {
      about: 'Warm walnut and ivory tabletop pawns hopping briskly across a parlour board with pale chalk dust.',
      colors: ['#d98c3f', '#7a451e', '#f5dfa6', '#fff8e6'],
      params: { pieces: 3, hops: 2, dustAmount: 1.15, hopHeight: 0.52 },
    },
    stampede: {
      about: 'Five pawns racing fast across a wide board in high leaps with thick billowing dust clouds and heavy grit.',
      colors: ['#ff5a36', '#a82218', '#ffd24d', '#fff4cc'],
      speed: 1.22,
      params: { pieces: 5, hops: 3, stride: 2.1, hopHeight: 0.95, dustAmount: 1.7, grit: 12 },
    },
    stealth: {
      about: 'A lone quiet pawn taking one low hop with soft dust wisps, no impact rings and no flying grit.',
      colors: ['#5ec4ff', '#265c99', '#b8ecff', '#eef9ff'],
      volume: 0.45, speed: 0.85,
      params: { pieces: 1, hops: 1, hopHeight: 0.28, dustAmount: 0.55, grit: 0 },
      parts: { rings: { off: true } },
    },
    chalk: {
      about: 'Bright arcade tabletop tokens bouncing high over a chalky board, leaving bold glowing rings and dust.',
      colors: ['#ff47a3', '#5222b8', '#ffe95c', '#ffffff'],
      glow: 1.35,
      params: { pieces: 4, hops: 3, hopHeight: 0.85, dustAmount: 1.45, pieceSize: 0.56 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
