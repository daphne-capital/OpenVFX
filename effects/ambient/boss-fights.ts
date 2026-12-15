import { bump, clamp01, defineEffect, ease, fall, lerp, ramp } from '../../core/index.ts';
import { burst, screenTint } from '../../shapes/basic.ts';
import { figure, nameCard } from '../../shapes/ambient-name-card.ts';

export default defineEffect({
  id: 'ambient.boss-fights',
  title: 'Boss name card',
  category: 'ambient',
  use: 'Play it centred on screen when a boss is revealed: a jagged title card slashes in with its name, holds, then tears as the boss\'s silhouette bursts through.',
  find: {
    en: ['boss', 'boss intro', 'name card', 'title card', 'boss reveal', 'versus card', 'enemy name', 'boss banner'],
    zh: ['boss', '首领', '名牌', '标题卡', 'boss 登场', '对决卡片'],
  },
  events: ['spawn.enemy'],
  timing: 'once',
  needs: ['text'],
  duration: 3.5,
  center: [0, 0.1],
  extent: 4.8,
  // At reach 5.4, cardHeight 2.1 and figureSize 1.8 together the card's diagonal and the figure's height both grow.
  extentMax: 6.6,
  params: {
    slashAngle: { default: 0.4, min: -0.9, max: 0.9, about: 'How steeply the card slants as it cuts across the frame, in radians: 0 is a level band.' },
    inkSpeed: { default: 0.5, min: 0.22, max: 0.9, about: 'Seconds the card and its lettering take to slide in from opposite edges.' },
    holdTime: { default: 0.9, min: 0.25, max: 1.6, about: 'Seconds the card holds once it has fully drawn in, before it tears.' },
    tearSpeed: { default: 0.32, min: 0.16, max: 0.55, about: 'Seconds the tear takes to rip the card open and clear it away.' },
    reach: { default: 3.6, min: 1.8, max: 5.4, about: 'Half-length of the card across the screen, in units.' },
    cardHeight: { default: 1.3, min: 0.6, max: 2.1, about: 'Half-height of the card band, in units.' },
    figureSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the silhouette that tears through, against the card\'s height.' },
    sparks: { default: 18, min: 0, max: 45, about: 'Ink shards thrown off as the card slashes in and as it tears; 0 for none.' },
  },
  variants: {
    quickCut: {
      about: 'A snap reveal: the card slashes in fast and barely holds before it tears away.',
      params: { inkSpeed: 0.26, holdTime: 0.3, tearSpeed: 0.2 },
    },
    towering: {
      about: 'A towering boss: a taller card and a much larger silhouette that fills the frame as it tears through.',
      params: { cardHeight: 2, figureSize: 1.7, reach: 4.6, holdTime: 1.3 },
    },
    crimson: {
      about: 'A blood-red card with a fiercer tear, for a villain or a rival.',
      colors: ['#ff2d3a', '#7a0b14', '#ffd1a8'], params: { sparks: 32 },
    },
    whisper: {
      about: 'A hushed, narrow card with a slow reveal and a small, quiet tear: a lesser foe or a quiet threat.',
      params: { reach: 2.2, cardHeight: 0.75, inkSpeed: 0.75, sparks: 4, figureSize: 0.6 },
    },
  },
  build(fx) {
    const inkSpeed = fx.p.inkSpeed;
    const holdTime = fx.p.holdTime;
    const tearSpeed = fx.p.tearSpeed;
    const linger = 0.4;
    // The timeline: the card finishes sliding in, the hold ends and the tear begins, the tear finishes and the
    // figure stands clear, and the figure has faded away.
    const tDrawn = inkSpeed;
    const tTear = tDrawn + holdTime;
    const tOpen = tTear + tearSpeed;

    const reach = fx.p.reach;
    const cardHeight = fx.p.cardHeight;
    const slant = fx.p.slashAngle;
    const label = fx.label;
    const mid = Math.ceil(label.length / 2);
    const left = label.slice(0, mid);
    const right = label.slice(mid);
    const letterSize = Math.min(0.9, cardHeight * 0.62);
    const leftGap = letterSize * 0.17 * Math.max(1, mid);
    const rightGap = letterSize * 0.17 * Math.max(1, label.length - mid);

    // The card: a zigzag slanted band that wipes in from the left over `inkSpeed`, holds, then is torn open and
    // wiped away over `tearSpeed`.
    fx.shape(nameCard, {
      name: 'card', dur: tOpen, size: [reach + 1.2, cardHeight + 1], color: 'primary', color2: 'secondary', color3: 'accent',
      p: {
        len: reach, hh: cardHeight, slant, teeth: 0.55 + cardHeight * 0.3, jag: 0.12 + cardHeight * 0.04,
        in: (u) => ease.outCubic(clamp01((u * tOpen) / inkSpeed)),
        out: (u) => ease.in(clamp01(((u * tOpen) - tTear) / tearSpeed)),
      },
    });

    // The title: the game's label, split in two, each half sliding in from its own edge and meeting at the centre,
    // then fading as the hold ends. Letters are text, so a game's own art cannot swap them, but their role and size
    // are still the game's to change.
    const titleFade = Math.min(0.16, tearSpeed * 0.5);
    const titleAlpha = (t: number): number =>
      t < tTear - titleFade ? 1 : 1 - ease.in(clamp01((t - (tTear - titleFade)) / titleFade));
    const edgeIn = reach + 0.9;
    fx.text({
      name: 'title', text: left, dur: tTear, size: letterSize, color: 'core',
      pos: (u) => {
        const t = u * tTear;
        return [lerp(-edgeIn, -leftGap, ease.outCubic(clamp01(t / inkSpeed))), 0.02];
      },
      alpha: (u) => titleAlpha(u * tTear),
    });
    fx.text({
      name: 'title', text: right, dur: tTear, size: letterSize, color: 'core',
      pos: (u) => {
        const t = u * tTear;
        return [lerp(edgeIn, rightGap, ease.outCubic(clamp01(t / inkSpeed))), 0.02];
      },
      alpha: (u) => titleAlpha(u * tTear),
    });

    // Ink shards shed from the card's own leading edge as it slashes in: the edge's own path over `inkSpeed`, cut
    // into short pieces, each shedding its share as the edge sweeps over it. Part of the card itself.
    const edgeX = (k: number): number => lerp(-edgeIn, reach * 0.1, ease.outCubic(k)) + slant * (cardHeight * 0.6);
    const EDGE_PIECES = 5;
    for (let i = 0; i < EDGE_PIECES; i += 1) {
      const k0 = i / EDGE_PIECES;
      const k1 = (i + 1) / EDGE_PIECES;
      const n = Math.round((fx.p.sparks * (i + 1)) / EDGE_PIECES) - Math.round((fx.p.sparks * i) / EDGE_PIECES);
      fx.sprites({
        name: 'card', sprite: 'shard', count: n * fx.intensity, at: inkSpeed * k0, emit: inkSpeed * (k1 - k0),
        life: [0.2, 0.4], from: { shape: 'line', from: [edgeX(k0), cardHeight * 0.6], to: [edgeX(k1), cardHeight * 0.6] },
        dir: Math.PI - 0.5, spread: 1.1, speed: [1.5, 4], gravity: 3, drag: 1.5,
        size: [0.05, 0.1], aspect: [1.6, 2.6], sizeOver: fall(0.5), color: ['secondary', 'primary', 'accent'], glow: 0.8,
      });
    }

    // The tear: a jagged burst at the card's centre as the silhouette rips through, the shards it throws and the
    // brief flash as it rips the card open. One part, one moment.
    const figH = (cardHeight + 1) * fx.p.figureSize;
    fx.shape(burst, {
      name: 'tear', at: tTear, dur: 0.22, size: ramp(0.3, 1.6 + figH * 0.5, ease.outExpo), rot: fx.rand.angle(),
      color: 'core', color2: 'accent', alpha: fall(0.35), glow: 1, p: { spikes: 7, sharp: 2.2 },
    });
    fx.sprites({
      name: 'tear', sprite: 'shard', count: Math.round(fx.p.sparks * 0.8) * fx.intensity, at: tTear, life: [0.25, 0.5],
      from: { shape: 'point' }, spread: Math.PI * 2, speed: [2, 6], gravity: 5, drag: 1.5, size: [0.05, 0.12],
      aspect: [1.5, 3], sizeOver: fall(0.4), color: ['accent', 'primary', 'secondary'], glow: 0.9,
    });
    fx.post(screenTint, {
      name: 'tear', at: tTear, dur: 0.12, flash: true, color: 'core', alpha: bump(0.3),
    });

    // The silhouette: it tears through at `tTear`, stands through the tear, then fades with the linger.
    fx.shape(figure, {
      name: 'figure', at: tTear, dur: tearSpeed + linger, size: [figH * 0.62, figH], color: 'secondary', color2: 'core',
      alpha: (u) => {
        const t = u * (tearSpeed + linger);
        const grow = ease.outBack(clamp01(t / tearSpeed));
        const gone = 1 - ease.in(clamp01((t - tearSpeed) / linger));
        return Math.max(0, grow) * gone;
      },
      glow: 0.3,
    });

    fx.sound('whoosh', { volume: 0.7 });
    fx.sound('hit', { at: tTear, volume: 0.9, pitch: 0.8 });
    fx.feel({ shake: 0.15 });
    fx.feel({ at: tTear, shake: 0.4, hitstop: 60, zoom: 0.08 });
    fx.signal('reveal', tTear);
  },
});
