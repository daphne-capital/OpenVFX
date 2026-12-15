import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring, screenTint } from '../../shapes/basic.ts';
import { speedStripe } from '../../shapes/finish-slam.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'slant' | 'hold' | 'stripeHeight' | 'stripeSpeed' | 'lines' | 'ringSize' | 'sparks';

const DURATION = 2.6;
// Timeline in seconds: fast 0.10 s slam down at a slant, a punchy beat, a crisp snap level, then hold and exit.
const SLAM = 0.1;
const BEAT = 0.17;
const SNAP = 0.09;
const SNAP_AT = SLAM + BEAT;
const LEVEL_AT = SNAP_AT + SNAP;
const EXIT = 0.28;

/** Both normal and reduced-motion versions share one builder so timing, parts and sounds stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const k = Math.sqrt(fx.intensity);
  const label = fx.label || 'K.O.';
  const size = fx.p.size;
  const slant = calm ? 0 : fx.p.slant;
  const hold = fx.p.hold;
  // Total active span for the word and stripe; even at hold.max (1.75) it clears well before DURATION (2.6 s).
  const wordEnd = Math.min(DURATION - 0.16, LEVEL_AT + hold + EXIT);
  const fadeStart = Math.max(LEVEL_AT + 0.05, wordEnd - EXIT);
  const uSlam = SLAM / wordEnd;
  const uSnapStart = SNAP_AT / wordEnd;
  const uLevel = LEVEL_AT / wordEnd;
  const uFade = fadeStart / wordEnd;

  // 1. Pick up the stripe's accent as the letters descend. Peak once at contact, then clear before the snap.
  const flashDuration = SLAM + 0.16;
  fx.post(screenTint, {
    name: 'flash', dur: flashDuration, color: 'accent', flash: true,
    alpha: keys([0, 0], [SLAM / flashDuration, 0.45], [(SLAM + 0.08) / flashDuration, 0.14], [1, 0]),
    p: { radial: 0.12 },
  });

  // 2. Soft luminous backing glow behind the word on soft-edged themes only (flat themes use the crisp banner).
  const bannerW = (1.84 * size + 0.62) * k;
  const bannerH = 0.72 * size * fx.p.stripeHeight * k;
  const stripeStart = calm ? 0 : SLAM - 0.01;
  const stripeDur = wordEnd - stripeStart;
  const sOpen = Math.min(0.11, 0.08 / stripeDur);
  const sClose = Math.max(sOpen + 0.1, (fadeStart - stripeStart) / stripeDur);
  if (soft) {
    fx.shape(glow, {
      name: 'stripe', at: stripeStart, dur: stripeDur,
      size: [bannerW * 0.92, bannerH * 1.04],
      color: 'primary', color2: 'accent', glow: 0.32,
      alpha: keys([0, 0], [sOpen, 0.14], [sClose, 0.12], [1, 0]),
      p: { radius: 1, power: 2.3 },
    });
  }

  // 3. Speed-line banner streaking behind the word: snaps open at slam, races during the hold, slices shut with the word.
  const bandCurve = (u: number): number => {
    if (u < sOpen) return 0.78 * ease.outExpo(u / sOpen);
    if (u < sClose) return 0.78;
    const e = (u - sClose) / Math.max(1e-4, 1 - sClose);
    // In flat themes slice shut cleanly slightly faster so no empty bar lingers around shrinking letters.
    return flat ? 0.78 * (1 - ease.inCubic(Math.min(1, e / 0.76))) : 0.78 * (1 - ease.inCubic(e));
  };
  const stripeSlant = (u: number): number => {
    if (calm) return 0;
    const t = stripeStart + u * stripeDur;
    if (t < SNAP_AT) return slant;
    if (t < LEVEL_AT) return slant * (1 - ease.outBack((t - SNAP_AT) / SNAP));
    return 0;
  };
  fx.shape(speedStripe, {
    name: 'stripe', at: stripeStart, dur: stripeDur,
    size: [bannerW, bannerH],
    color: 'primary', color2: 'secondary', color3: 'accent',
    glow: soft ? 0.3 : 0,
    alpha: flat ? 1 : keys([0, 0.65], [sOpen, 1], [sClose, 1], [1, 0]),
    p: {
      band: bandCurve,
      lines: Math.round(fx.p.lines),
      speed: calm ? 0 : fx.p.stripeSpeed,
      fill: flat ? 0.88 : 0.42,
      slant: stripeSlant,
    },
  });

  // 4. Angular impact starburst flashing right behind the word as it slams down.
  if (!calm) {
    fx.shape(burst, {
      name: 'burst', at: SLAM - 0.01, dur: 0.24,
      size: flat
        ? keys([0, size * 0.78 * k], [0.25, size * 1.18 * k], [0.78, size * 0.92 * k], [1, 0])
        : ramp(size * 0.65 * k, size * 1.15 * k, ease.outExpo),
      rot: slant + (fx.rand.next() - 0.5) * 0.25,
      color: 'accent', color2: 'primary',
      alpha: flat ? 1 : (u) => 0.62 * fall(0.24, ease.out)(u),
      glow: soft ? 0.32 : 0,
      p: { spikes: 10, sharp: 2.5, inner: ramp(0.26, 0.12), jitter: 0.48 },
    });
  }

  // 5. Wide impact shock ring (plus a fast inner secondary ring) expanding from the slam point.
  const ringR = fx.p.ringSize * k;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', at: SLAM - 0.01, dur: 0.36, size: ringR, color: 'primary', color2: 'accent', glow: 0,
      p: { radius: ramp(0.18, 0.94, ease.outCubic), width: ramp(0.2, 0, ease.out) },
    });
    if (!calm) {
      fx.shape(solidRing, {
        name: 'ring', at: SLAM + 0.03, dur: 0.26, size: ringR * 0.74, color: 'accent', color2: 'core', glow: 0,
        p: { radius: ramp(0.14, 0.9, ease.outCubic), width: ramp(0.15, 0, ease.out) },
      });
    }
  } else {
    fx.shape(ring, {
      name: 'ring', at: SLAM - 0.01, dur: 0.38, size: ringR, color: 'primary', color2: 'accent',
      alpha: calm ? keys([0, 0], [0.15, 0.46], [1, 0]) : (u) => 0.72 * fall(0.22, ease.out)(u), glow: 0.42,
      p: { radius: ramp(0.16, 0.94, ease.outCubic), width: ramp(0.13, 0.02, ease.out), bloom: calm ? 0.4 : 0.48 },
    });
    if (!calm) {
      fx.shape(ring, {
        name: 'ring', at: SLAM + 0.03, dur: 0.28, size: ringR * 0.74, color: 'accent', color2: 'primary',
        alpha: (u) => 0.65 * fall(0.18, ease.out)(u), glow: 0.45,
        p: { radius: ramp(0.12, 0.9, ease.outCubic), width: ramp(0.1, 0.018, ease.out), bloom: 0.42 },
      });
    }
  }

  // 6. Kinetic impact sparks bursting outward from the stamp and arcing down under real gravity.
  fx.sprites({
    name: 'sparks', at: SLAM - 0.01, sprite: 'spark', count: fx.p.sparks * fx.intensity, emit: 0.03,
    life: [0.34, 0.62], from: { shape: 'box', w: 2.2 * size, h: 0.65 * size },
    spread: 6.28, speed: calm ? [2.2, 4.8] : [5.2, 11.8], drag: 4.2, gravity: 6.8,
    size: [0.08, 0.15], aspect: [2.6, 5], sizeOver: fall(0.32), alphaOver: fade(0.04, 0.38),
    color: ['core', 'primary', 'accent'], glow: 0.65,
  });
  // Bright star glints popping along the banner when the word snaps level.
  fx.sprites({
    name: 'sparks', at: SNAP_AT, sprite: 'flare', count: Math.max(5, Math.round(fx.p.sparks * 0.32)) * fx.intensity, emit: 0.04,
    life: [0.26, 0.46], from: { shape: 'box', w: 2.5 * size, h: 0.7 * size },
    spread: 6.28, speed: [1.4, 3.6], drag: 3.4, gravity: 3.4,
    size: [0.16, 0.3], sizeOver: bump(0.28), rot: [0, 1.57], spin: [-2.6, 2.6], alphaOver: fade(0.05, 0.35),
    color: ['core', 'accent'], glow: 0.65,
  });

  // 7. Fit the entire tilted stamp, including its outline and drop plate. The host measures the
  // font, so estimate in ems here, allowing for full-width glyphs and the text texture padding.
  let advance = 0;
  for (const glyph of label) {
    advance += /[MW@%]|[^ -~]/.test(glyph) ? 1.2 : /[0-9Iil .!]/.test(glyph) ? 0.66 : 0.8;
  }
  const stroke = 2 * fx.look.theme.font.outline;
  const diagonal = Math.hypot(advance + stroke, 1 + stroke) / (1.7 + stroke);
  const room = 3.72 * size / diagonal;
  const stamp = Math.min(size, room / 1.22);
  const opening = Math.min(1.82 * stamp, room);
  const wordSize = (u: number): number => {
    if (calm) {
      if (u < uSlam) return stamp * (1.12 - 0.12 * ease.outCubic(u / uSlam));
      if (u < uFade) return stamp;
      const e = (u - uFade) / Math.max(1e-4, 1 - uFade);
      return flat ? stamp * (e < 0.76 ? 1 - 0.62 * ease.in(e / 0.76) : 0) : stamp * (1 - 0.06 * e);
    }
    if (u < uSlam) return opening - (opening - 0.92 * stamp) * ease.inCubic(u / uSlam);
    const bounceEnd = uSlam + 0.06 / wordEnd;
    if (u < bounceEnd) return stamp * (0.92 + 0.08 * ease.outBack((u - uSlam) / (bounceEnd - uSlam)));
    if (u >= uSnapStart && u < uLevel) {
      const s = (u - uSnapStart) / Math.max(1e-4, uLevel - uSnapStart);
      return stamp * (1 + 0.09 * Math.sin(Math.PI * s));
    }
    if (u < uFade) return stamp;
    const e = (u - uFade) / Math.max(1e-4, 1 - uFade);
    // Flat themes shrink quickly and cut off while still readable instead of turning into a speck or checkerboard.
    return flat ? stamp * (e < 0.74 ? 1 - 0.62 * ease.in(e / 0.74) : 0) : stamp * (1 + 0.07 * ease.out(e));
  };
  const wordRot = (u: number): number => {
    if (calm) return 0;
    if (u < uSnapStart) return slant;
    if (u < uLevel) return slant * (1 - ease.outBack((u - uSnapStart) / Math.max(1e-4, uLevel - uSnapStart)));
    return 0;
  };
  const wordAlpha = (u: number): number => {
    const enter = calm ? Math.min(1, 0.55 + 0.45 * (u / Math.max(1e-4, uSlam))) : Math.min(1, 0.82 + 0.18 * (u / Math.max(1e-4, uSlam * 0.4)));
    if (flat) return enter;
    if (u < uFade) return enter;
    return enter * (1 - ease.out((u - uFade) / Math.max(1e-4, 1 - uFade)));
  };

  // Impact echo: a brief expanding ghost stamp right when the word lands (soft themes only, so flat themes never ghost).
  if (!calm && soft) {
    fx.text({
      name: 'word', at: SLAM, dur: 0.22, text: label, color: 'accent',
      size: ramp(1.03 * stamp, Math.min(1.33 * stamp, room), ease.outCubic),
      rot: slant,
      alpha: (u) => 0.38 * (1 - ease.out(u)),
    });
  }

  // Extruded arcade drop plate on thin-outline themes (thick-outline themes like toon/pixel already frame crisp letters).
  if (fx.look.theme.font.outline < 0.16) {
    fx.text({
      name: 'word', at: 0, dur: wordEnd, text: label, color: 'secondary',
      pos: [0.06 * stamp, -0.06 * stamp],
      size: wordSize, rot: wordRot, alpha: wordAlpha,
    });
  }
  // Main stamped lettering on top in bright primary colour (vivid on dark, mid and light backgrounds).
  fx.text({
    name: 'word', at: 0, dur: wordEnd, text: label, color: 'primary',
    pos: [0, 0],
    size: wordSize, rot: wordRot, alpha: wordAlpha,
  });

  // 8. Impact light for 3D / lit hosts.
  fx.light({
    name: 'light', at: SLAM - 0.01, dur: 0.55, color: 'primary',
    intensity: keys([0, 0], [0.08, 2.6], [1, 0]), radius: 6.5,
  });

  // 9. Heavy fighting-game camera feel & timed audio.
  fx.feel({ at: SLAM, shake: 0.72, hitstop: 75, zoom: 0.09 });
  fx.feel({ at: SNAP_AT, shake: 0.22, zoom: 0.03 });
  fx.sound('whoosh', { at: 0, pitch: 0.75, volume: 0.75 });
  fx.sound('heavy', { at: SLAM, pitch: 0.85, volume: 1 });
  fx.sound('sweep', { at: SNAP_AT, pitch: 1.35, volume: 0.55 });
}

export default defineEffect({
  id: 'text.finish-slam',
  title: 'Finish slam',
  category: 'text',
  use: 'A huge word stamps across the screen to end a fight or boss encounter (pass K.O., FINISH or VICTORY as text); play centred on the screen.',
  find: {
    en: ['finish slam', 'knockout', 'ko', 'k.o.', 'finish', 'victory stamp', 'fight end', 'boss defeated', 'win banner', 'fighting game'],
    zh: ['终结字效', '击倒', '胜利字幅', '战斗结束', '大字砸屏', '完结'],
  },
  events: ['victory', 'death.boss'],
  timing: 'once',
  duration: DURATION,
  extent: 5,
  extentMax: 6.6,
  needs: ['text'],
  params: {
    size: { default: 2.45, min: 1.4, max: 3.1, about: 'Height of the landed stamp in units. Long labels scale down to fit the opening zoom.' },
    slant: { default: 0.24, min: -0.45, max: 0.45, about: 'Initial tilt of the word in radians when it slams down, before snapping level; negative tilts the other way.' },
    hold: { default: 1.5, min: 0.45, max: 1.75, about: 'Seconds the word and speed-line banner hold on screen after snapping level before exiting.' },
    stripeHeight: { default: 1, min: 0.45, max: 1.55, about: 'Height of the speed-line banner behind the word, as a share of the usual band.' },
    stripeSpeed: { default: 1, min: 0.25, max: 2.4, about: 'How fast the speed lines streak across the banner behind the word.' },
    lines: { default: 14, min: 5, max: 26, about: 'Number of horizontal speed-line lanes racing across the banner.' },
    ringSize: { default: 3.8, min: 2, max: 5, about: 'Radius of the impact shock ring in units when fully expanded.' },
    sparks: { default: 28, min: 6, max: 56, about: 'Number of impact sparks flung outward when the word slams down.' },
  },
  variants: {
    champion: {
      about: 'A golden championship finish: larger lettering, a wider shock ring and a denser shower of golden sparks.',
      colors: ['#ffd84a', '#b85c00', '#fff7d6'],
      params: { size: 2.8, ringSize: 4.6, sparks: 44 },
      shake: 1.3,
    },
    critical: {
      about: 'A fierce crimson-magenta knockout: a steeper slam slant and frantic, densely packed speed lines.',
      colors: ['#ff2d78', '#5e0a3c', '#ffe0f0'],
      params: { slant: 0.38, stripeSpeed: 2, lines: 22, sparks: 40 },
      volume: 1.25,
    },
    clean: {
      about: 'A crisp, minimal banner stamp with no shock ring, starburst or sparks, a sleek speed-line stripe and a shorter hold.',
      params: { stripeHeight: 0.65, lines: 9, slant: 0.08, hold: 1 },
      parts: { ring: { off: true }, burst: { off: true }, sparks: { off: true } },
    },
    arcade: {
      about: 'A brisk electric-cyan arcade finish tilting the opposite way over a tall, fast speed-line banner.',
      colors: ['#00f0ff', '#1b2aff', '#e8ffff'],
      speed: 1.3,
      params: { slant: -0.32, stripeHeight: 1.4, lines: 18, stripeSpeed: 1.8 },
    },
    dramatic: {
      about: 'A heavy slow-motion boss finish in deep violet and gold with a longer hold, wider ring and stronger hit-stop.',
      colors: ['#c46bff', '#3b1078', '#ffe88a'],
      speed: 0.7,
      hitstop: 1.6,
      zoom: 1.5,
      params: { hold: 1.7, ringSize: 4.8, size: 2.7 },
    },
  },
  source: 'fighting-games/knockout-stamp',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
