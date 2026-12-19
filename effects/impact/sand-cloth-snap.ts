import { defineEffect, keys } from '../../core/index.ts';
import { sandBed, snapCanvas } from '../../shapes/sand-cloth-snap.ts';

const unit = (x: number) => Math.max(0, Math.min(1, x));

export default defineEffect({
  id: 'impact.sand-cloth-snap', title: 'Taut fabric snapping over sand', category: 'impact',
  use: 'Place at the midpoint of a low canvas sheet when a gust pulls it tight and kicks up sand below it.',
  find: {
    en: ['taut fabric snapping over sand', 'canvas snaps tight', 'cloth whipping up sand', 'sailcloth dust kick'],
    zh: ['绷紧的布料在沙地上抽响', '帆布抖沙', '布面绷紧扬尘'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 1.16, elemental: true,
  kind: 'strips', objects: ['canvas', 'dunes'], extent: 2.38, extentMax: 3.18,
  params: {
    span: { default: 2.02, min: 1.42, max: 2.62, about: 'Distance from the middle of the fabric to either corner.' },
    breadth: { default: 0.45, min: 0.28, max: 0.62, about: 'Half the depth of the stitched panel.' },
    slack: { default: 0.47, min: 0.18, max: 0.68, about: 'Initial sag of the fabric between the corners.' },
    tension: { default: 0.29, min: 0.19, max: 0.4, about: 'Seconds to draw the fabric taut.' },
    recoil: { default: 0.42, min: 0.17, max: 0.7, about: 'Height of the travelling fold and curl of the broken air lines.' },
    grains: { default: 42, min: 14, max: 80, about: 'Number of grains thrown up by the snap.' },
    throwSpeed: { default: 3.9, min: 2.6, max: 5, about: 'Launch speed of the two fans of grit.' },
  },
  variants: {
    airTrail: {
      about: 'A taut air trail splits down the middle and whips back into two curling tips.',
      colors: ['#6fe5ff', '#669afb', '#e1ffff'], speed: 1.3,
      params: { recoil: 0.67, slack: 0.2, span: 2.35 },
      parts: { canvas: { off: true }, dunes: { off: true }, sand: { off: true }, gust: { size: 1.85, offset: [0, -0.82] } },
    },
    heavyAwning: {
      about: 'A broad striped awning heaves slowly and sends a thick fan of sand outwards.',
      colors: ['#e45632', '#783349', '#ffd27c'], speed: 0.83,
      params: { breadth: 0.62, span: 2.4, tension: 0.4, grains: 78, throwSpeed: 4.7 },
    },
    silk: {
      about: 'A narrow strip of silk flicks sharply with barely a trace of loose grit.',
      colors: ['#cf8df6', '#5436aa', '#fedceb'], speed: 1.4,
      params: { tension: 0.2, breadth: 0.28, slack: 0.27, recoil: 0.62, grains: 15, throwSpeed: 2.7 },
    },
  },
  build(fx) {
    const { span, breadth, slack, tension, recoil, grains, throwSpeed } = fx.p as
      Record<'span' | 'breadth' | 'slack' | 'tension' | 'recoil' | 'grains' | 'throwSpeed', number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.42 : 1;
    const phase = fx.rand.angle();
    const ground = -0.88 * k;
    const pull = (t: number) => unit(t / tension) ** 3;
    const crest = (t: number) => unit((t - tension) / 0.32);
    const clothTime = tension + 0.54;
    const opening = keys([0, 0.8], [0.13, 1], [0.66, 1], [0.89, 0.58], [1, 0]);

    const settle = keys([0, 0.5], [0.12, 1], [0.62, 1], [0.83, 0.65], [1, 0]);
    fx.shape(sandBed, { name: 'dunes', dur: 1.06, pos: [0, ground - 0.085*k],
      size: [u => k*span*1.08*settle(u), u => 0.36*k*settle(u)],
      color: 'gold', color2: 'secondary', color3: 'core', p: { phase, depth: 0.86, spread: 1 },
    });
    fx.shape(snapCanvas, { name: 'canvas', dur: clothTime, size: span*k, pos: [0, 0.25*k],
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { phase, depth: breadth/span, open: opening,
        sag: u => motion * slack * (1-pull(u*clothTime)) / span,
        travel: u => 1.35 * crest(u*clothTime),
        wave: u => motion * recoil / span * Math.sin(3.8*crest(u*clothTime)),
      },
    });

    // The pressure line parts at the centre; each cut end folds back on itself.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const speed = fx.rand.range(0.9, 1.1);
        fx.ribbon({ name: 'gust', dur: clothTime, segments: 24,
          path: (s, u) => {
            const t = u*clothTime;
            const split = unit((t - tension)*speed/0.5);
            const run = 1 - (1-split)**1.6;
            const tip = (1-s)**3 * Math.sin(Math.PI*split);
            return [side*k*span*(s*(1-run) + run*(0.82 + 0.22*s) - 0.07*tip),
              k*(0.34 + breadth + i*0.092 + 0.08*s*side + motion * (
                -slack*(1-s*s)*(1-pull(t)) + recoil * (side*tip + 0.35*Math.sin(6*s + phase + i)*run)))];
          },
          width: u => k * (i === 0 ? 0.09 : 0.043) * unit(9*u) * unit((0.97-u)*3.5),
          taper: s => (1-s*s) * (1-i*0.14), color: i === 0 ? ['core', 'primary', 'accent'] : ['accent', 'secondary'],
          glow: 0.32,
        });
      }
      fx.sprites({ name: 'sand', at: tension, emit: 0.096, count: grains*fx.intensity*0.5,
        sprite: 'shard', from: { shape: 'line', from: [0, ground], to: [side*0.39*span*k, ground] },
        dir: side > 0 ? 0.97 : Math.PI - 0.97, spread: 1.04, drag: 1.85,
        speed: [throwSpeed*0.58*k*motion, throwSpeed*k*motion], gravity: 8.6*k*motion,
        life: [0.34, 0.61], size: [0.038*k, 0.084*k], sizeOver: u => 1-u*u,
        color: ['core', 'gold', 'gold', 'secondary'],
      });
    }
    fx.feel({ at: tension, shake: 0.1 });
    fx.sound('hit', { at: tension, pitch: 1.68, volume: 0.48 });
  },
});
