import { clamp01, defineEffect, ease, keys, lerp } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { paintedHem } from '../../shapes/ambient-painted-hem.ts';

const UP = Math.PI / 2;
/** One pass of the lamp, in seconds: a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 3;
const RELEASE = 0.5;
/** How far the lamp stands from the stone, in units. */
const STAND = 0.95;
/** Pieces the lit path is cut into for shedding pigment flecks where the light has just been. */
const PIECES = 8;
/** The painted rows, top to bottom: their share of the band's height, centre (from the middle, in heights) and kind. */
const ROWS = [
  { name: 'rosettes', kind: 2, mid: 0.33, half: 0.17 },
  { name: 'meander', kind: 0, mid: -0.05, half: 0.21 },
  { name: 'waves', kind: 1, mid: -0.38, half: 0.12 },
] as const;

export default defineEffect({
  id: 'ambient.classical-greece',
  title: 'Raking light traces',
  category: 'ambient',
  kind: 'lightcast',
  objects: ['lamp'],
  use: 'A low lamp skims a pale statue, wall or relief and lifts faint painted ornament out of the stone, then lets it fade as the light moves on; play it on the statue and stop it when the scene ends.',
  find: {
    en: ['raking light', 'painted statue', 'polychrome', 'greek key', 'meander', 'lamp sweep', 'hidden paint', 'ancient pigment', 'museum reveal', 'torch reveal', 'ornament reveal'],
    zh: ['侧光', '彩绘雕像', '古希腊', '回纹', '灯光扫描', '隐藏图案', '古代颜料'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 3.4,
  center: [0, -0.35],
  extentMax: 5.2,
  params: {
    span: { default: 2, min: 1, max: 3, about: 'Half the width of the painted band the lamp passes along, in units.' },
    height: { default: 1.4, min: 0.8, max: 2.2, about: 'Height of the band of ornament, in units.' },
    rake: { default: 25, min: 8, max: 65, about: 'Angle in degrees the lamp stands at over the stone: 8 skims it almost flat from far to the side, 65 lights it from nearly in front.' },
    density: { default: 6, min: 3, max: 12, about: 'How many repeats of the ornament run along the band. Rounded to a whole number.' },
    reveal: { default: 0.9, min: 0.4, max: 1.8, about: 'How wide the pool of light is, in units: the paint shows ahead of the lamp by this much.' },
    linger: { default: 1, min: 0.25, max: 2.5, about: 'How long the paint stays lit behind the lamp, in units of the band, before it fades.' },
    sweep: { default: 0.75, min: 0.5, max: 0.9, about: 'The share of each pass the lamp takes crossing the band; the rest it is dark and the paint fades.' },
    lampSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of the lamp\'s flame and glow.' },
    flecks: { default: 10, min: 0, max: 30, about: 'Flecks of pigment lifted off the stone as the light touches it, per pass; 0 for none.' },
  },
  variants: {
    polychrome: {
      about: 'Ancient pigments: madder red and Egyptian blue ornament over a gold flame.',
      colors: ['#c8402e', '#2f6fc9', '#e3b64a', '#fff0cc'], params: { density: 8 },
    },
    candle: {
      about: 'A hand-held candle: a small, warm, slow pool of light that lets the paint linger a long time.',
      colors: ['#ff9a3c', '#c2501e', '#ffd36b'], params: { lampSize: 0.6, reveal: 0.6, linger: 2.2, sweep: 0.9, flecks: 4 },
    },
    dig: {
      about: 'An archaeologist\'s torch: a wide, cold, steep beam over a tall band with a shower of dust.',
      colors: ['#7fd8ff', '#3a7bd5', '#e6f6ff'], params: { rake: 55, reveal: 1.5, height: 1.9, flecks: 28 },
    },
    skim: {
      about: 'A very low raking light: a long flat beam from the side that shows the key and the waves only, in a tall band that stays lit a long while.',
      params: { rake: 8, height: 1.9, linger: 1.5, density: 9 }, parts: { rosettes: { off: true } },
    },
    plasterPulse: {
      about: 'Warm light pulsing gently across pale plaster ornament, glowing bright then fading smoothly.',
      colors: ['#f5ead6', '#dfd0b8', '#ffdf9e', '#fff6dc'],
      speed: 1.25,
      glow: 2.0,
      params: { span: 1.35, height: 1.9, density: 4, reveal: 1.8, linger: 2.5, sweep: 0.5, flecks: 0 },
      parts: { lamp: { off: true }, beam: { off: true } },
    },
    woodSpotlight: {
      about: 'A warm spotlight beam and pool sliding across lacquered red, green and ochre painted wooden ornament.',
      colors: ['#e04832', '#389474', '#f0b243', '#fff4d4'],
      speed: 0.85,
      glow: 1.25,
      params: { span: 2.2, height: 1.5, rake: 48, density: 6, reveal: 1.15, linger: 0.65, sweep: 0.85, flecks: 8 },
      parts: { lamp: { off: true }, beam: { colors: '#ffedc2', brightness: 1.35 } },
    },
  },
  source: 'classical-greece/traces-under-raking-light',
  build(fx) {
    const { span, height, linger } = fx.p;
    const cells = Math.round(fx.p.density);
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const chunk = fx.look.chunk;
    const pixel = fx.look.theme.pixel > 0;
    const rake = (fx.p.rake * Math.PI) / 180;
    const sweep = fx.p.sweep;
    const win = fx.p.reveal;
    const H = height;
    const bottom = -H / 2;

    // The light's touch point crosses the band from its left end to past its right end once a pass, and the lamp
    // stands behind it at the raking angle, low and to the left. The pool of light comes up from nothing and leaves
    // as it ends, so the pass joins up with the next one.
    const x0 = -span - 0.25;
    const x1 = span + 0.25;
    const along = (u: number): number => ease.inOut(clamp01(u / sweep));
    const touch = (u: number): number => lerp(x0, x1, along(u));
    const life = (u: number): number => ease.smooth(clamp01(u / 0.1)) * (u < sweep ? 1 : 1 - ease.smooth((u - sweep) / (1 - sweep)));
    const lampAt = (u: number): [number, number] => [touch(u) - STAND * Math.cos(rake), bottom - STAND * Math.sin(rake) + 0.05];

    // ---- the traces: three rows of paint. Each shows only where the light has touched it, brightest at the touch
    // point and dying away behind it, over `linger`. Flat themes draw it as solid lines that thin away.
    // The quad is a little wider than the band, so the ornament fades out before the quad's edge.
    const wide = span * 1.08;
    const line = (0.05 + 0.025 * Math.sqrt(chunk)) * (pixel ? 1.4 : 1);
    for (const row of ROWS) {
      const half = row.half * H;
      fx.shape(paintedHem, {
        name: row.name, pos: [0, row.mid * H], size: [wide, half], color: row.kind === 0 ? 'primary' : row.kind === 1 ? 'secondary' : 'accent', color2: 'core',
        alpha: 0.95, glow: 0.35, close: { size: (e) => 1 - ease.smooth(e) },
        p: {
          kind: row.kind, cells: cells * (row.kind === 2 ? 1 : 1), line: Math.min(0.3, line / half),
          reveal: (u) => touch(u) / wide, win: win / wide, trail: (linger * 1.2) / wide, life,
        },
      });
    }

    // ---- the lamp: a small flame with a glow, riding behind the touch point.
    const lamp = fx.p.lampSize;
    fx.shape(disc, {
      name: 'lamp', pos: lampAt, size: (u) => 0.16 * lamp * Math.sqrt(chunk) * (0.2 + 0.8 * life(u)), color: 'accent', color2: 'core', glow: 1,
      alpha: 1, p: { radius: 0.55, bloom: 0.3 }, close: { size: (e) => 1 - ease.smooth(e) },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'lamp', pos: lampAt, size: 0.7 * lamp, color: 'accent', color2: 'core', glow: 1, alpha: (u) => 0.55 * life(u), p: { power: 1.6 },
      });
    }

    // ---- the beam: a cone of light from the lamp to the stone, and a pale pool where it grazes.
    fx.ribbon({
      name: 'beam',
      path: (s, u) => {
        const [lx, ly] = lampAt(u);
        return [lerp(lx, touch(u), s), lerp(ly, 0, s)];
      },
      width: (u) => (soft ? 0.9 : 0.5) * win * life(u), taper: (q) => 0.04 + 0.96 * q ** 1.2,
      color: soft ? ['accent', 'core'] : 'accent', alpha: soft ? 0.3 : 0.5, glow: 0.9, segments: 14,
      close: { size: (e) => 1 - ease.smooth(e), alpha: (e) => 1 - ease.smooth(e) },
    });
    if (soft) {
      fx.shape(glow, {
        name: 'beam', pos: (u) => [touch(u) + 0.2 * win, 0], size: [win, 0.55 * H], color: 'core', color2: 'accent', glow: 1,
        alpha: (u) => 0.28 * life(u), p: { power: 1.8 },
      });
    }
    fx.light({ name: 'lamp', pos: [0, 0], color: 'accent', intensity: (u) => 0.9 * life(u), radius: span + 2 });

    // ---- flecks of pigment lifted off the stone where the light has just touched it, a slice of the band at a time.
    const pieceWidth = (2 * span) / PIECES;
    for (let i = 0; i < PIECES; i += 1) {
      const cx = -span + (i + 0.5) * pieceWidth;
      // The time the touch point reaches this piece, by halving.
      let lo = 0;
      let hi = sweep;
      for (let k = 0; k < 14; k += 1) {
        const mid = (lo + hi) / 2;
        if (touch(mid) < cx) lo = mid; else hi = mid;
      }
      const at = ((lo + hi) / 2) * PERIOD;
      const count = Math.round((fx.p.flecks * (i + 1)) / PIECES) - Math.round((fx.p.flecks * i) / PIECES);
      const room = Math.max(0.15, PERIOD - at - 0.25);
      if (count > 0) fx.sprites({
        name: 'flecks', sprite: 'mote', count: count * n, at, emit: 0.22, life: [Math.min(0.3, room * 0.5), Math.min(0.9, room)],
        from: { shape: 'box', w: pieceWidth, h: 0.7 * H, at: [cx, 0] }, dir: UP, spread: 1.6, speed: [0.05, 0.35], gravity: -0.12, drag: 0.8,
        size: pixel ? [0.045, 0.07] : [0.03 * chunk, 0.055 * chunk], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]),
        alphaOver: pixel ? undefined : keys([0, 0], [0.15, 0.9], [1, 0]), color: ['secondary', 'primary', 'accent', 'core'], glow: 0.7,
        close: { size: keys([0, 1], [0.4, 0]) },
      });
    }

    fx.sound('sparkle', { volume: 0.25 });
  },
});
