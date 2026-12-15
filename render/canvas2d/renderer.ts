// Canvas 2D fallback for games where the bridge cannot acquire WebGL2. The player still owns timing,
// placement and styling. This renderer reads the same Frame as the shader renderers.
import { PICTURE_MARK } from '../../core/frame.ts';
import type { ClipArea, DrawItem, Frame, ShapeItem } from '../../core/frame.ts';
import { MARK_FLOATS, pictureSize, RIBBON_FLOATS } from '../../core/glsl.ts';
import { MARK_SHAPES } from '../../core/types.ts';
import type { Picture } from '../../core/types.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = 2 * Math.PI;
const unit = (x: number) => Math.max(0, Math.min(1, x));
function colour(c: ArrayLike<number>, i = 0, alpha = 1): string {
  return `rgba(${Math.round(255 * c[i]!)},${Math.round(255 * c[i + 1]!)},${Math.round(255 * c[i + 2]!)},${unit(alpha)})`;
}
function context(canvas = document.createElement('canvas')): Ctx {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('OpenVFX could not create a Canvas 2D context.');
  return ctx;
}

function circle(ctx: Ctx, radius: number): void {
  if (!(radius > 0)) return;
  ctx.moveTo(radius, 0);
  ctx.arc(0, 0, radius, 0, TAU);
}

function spikes(ctx: Ctx, count: number, outer: number, inner: number, turn = 0): void {
  for (let i = 0; i < count * 2; i++) {
    const angle = turn + Math.PI * i / count;
    const r = i % 2 ? inner : outer;
    ctx.lineTo(r * Math.cos(angle), r * Math.sin(angle));
  }
}

function paint(ctx: Ctx, outline: number, ink: string): void {
  ctx.closePath();
  ctx.fill('evenodd');
  if (outline > 0) {
    ctx.strokeStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineWidth = outline;
    ctx.stroke();
  }
}

/** Marks are in a unit square, with the same right and up vectors the player supplied to WebGL. */
function mark(ctx: Ctx, m: Float32Array, i: number, ink: string): void {
  const r = 0.86;
  const name = MARK_SHAPES[m[i + 3]!];
  ctx.beginPath();
  switch (name) {
    case 'glow': {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, colour(m, i + 12));
      g.addColorStop(0.5, colour(m, i + 12, 0.25));
      g.addColorStop(1, colour(m, i + 12, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      return;
    }
    case 'ring':
      circle(ctx, r);
      circle(ctx, r * (1 - Math.max(0.04, unit(m[i + 11]!))));
      break;
    case 'square': ctx.rect(-0.72, -0.72, 1.44, 1.44); break;
    case 'diamond': spikes(ctx, 4, r, r / Math.SQRT2); break;
    case 'star': spikes(ctx, 4, r, 0.2); break;
    case 'triangle': ctx.moveTo(r, 0); ctx.lineTo(-0.56, 0.64); ctx.lineTo(-0.56, -0.64); break;
    case 'cross':
      ctx.rect(-r, -0.27, r * 2, 0.54);
      ctx.rect(-0.27, -r, 0.54, r * 2);
      ctx.fill();
      return;
    case 'petal':
      ctx.moveTo(-r, 0);
      ctx.quadraticCurveTo(0, r, r, 0);
      ctx.quadraticCurveTo(0, -r, -r, 0);
      break;
    case 'drop':
    case 'streak': {
      const h = name === 'drop' ? 0.5 : r;
      ctx.moveTo(-0.94, 0);
      ctx.quadraticCurveTo(-0.3, h * 0.25, 0.4, h);
      ctx.ellipse(0.4, 0, 0.5, h, 0, Math.PI / 2, -Math.PI / 2, true);
      ctx.quadraticCurveTo(-0.3, -h * 0.25, -0.94, 0);
      break;
    }
    case 'smoke':
    case 'disc': {
      const soft = unit(m[i + 7]!);
      if (soft > 0) {
        const g = ctx.createRadialGradient(0, 0, r * (1 - soft), 0, 0, r);
        g.addColorStop(0, colour(m, i + 12));
        g.addColorStop(1, colour(m, i + 12, 0));
        ctx.fillStyle = g;
      }
      circle(ctx, r);
      break;
    }
  }
  paint(ctx, m[i + 17]!, ink);
}

/** For full-screen effects, draw only known layers. Keep transitions opaque at their scene-swap signal. */
function screen(ctx: Ctx, item: ShapeItem): boolean {
  const { width, height } = ctx.canvas;
  const { x, y } = item.anchor
    ? ctx.getTransform().transformPoint({ x: item.anchor[0], y: item.anchor[1] })
    : { x: width / 2, y: height / 2 };
  const keys = Object.keys(item.def.params);
  const p = (key: string) => item.p[keys.indexOf(key)] ?? 0;
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  ctx.resetTransform();
  ctx.fillStyle = colour(item.c);
  const wash = (amount: number) => {
    ctx.globalAlpha *= unit(amount);
    ctx.fillRect(0, 0, width, height);
    return amount > 0;
  };
  const outside = (cx: number, cy: number, radius: number) => {
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.rect(-cx, -cy, width, height);
    circle(ctx, radius);
    ctx.fill('evenodd');
    return true;
  };
  const edge = (strength: number, radial = 1) => {
    const g = ctx.createRadialGradient(x, y, 0.175 * height, x, y, 0.625 * height);
    g.addColorStop(0, colour(item.c, 0, 1 - radial));
    g.addColorStop(1, colour(item.c));
    ctx.fillStyle = g;
    return wash(strength);
  };
  switch (item.def.name) {
    case 'cover':
    case 'fade-screen':
    case 'flash-wash': return wash(1);
    case 'iris':
    case 'iris-cover': return outside(x, y, reach * p('open'));
    case 'curtain-panels': {
      const panel = width * unit(1 - p('gap')) / 2;
      ctx.fillRect(0, 0, panel, height);
      ctx.fillRect(width - panel, 0, panel, height);
      return panel > 0;
    }
    case 'wipe-cover': {
      const progress = p('prog');
      ctx.fillRect(width * unit(progress - 1), 0, width * (1 - Math.abs(1 - progress)), height);
      return progress > 0 && progress < 2;
    }
    // Curtain and iris have simple paths. More elaborate transitions fade through the same colour and beat.
    case 'blinds-slats': return wash(p('close') - p('open'));
    case 'block-tiles': return wash(p('phase') < 0 ? 1 - p('prog') : p('prog'));
    case 'burn-char': return wash(p('burn') - p('crumble'));
    case 'clock-cover': return wash(p('phase') > 0 ? 1 - p('sweep') : p('sweep'));
    case 'ink-cover': return wash(p('spread') - p('recede'));
    case 'light-wash-veil': return wash(p('bloom'));
    case 'page-sheet': return wash(1 - p('prog'));
    case 'shatter-panes': return wash(p('cover') * (1 - p('prog')));
    case 'screen-tint': return edge(1, p('radial'));
    case 'damage-vignette':
    case 'low-health-vignette':
    case 'drain-vignette': return edge(0.8);
    case 'speed-edge-tint': return edge(p('strength'));
    case 'focus-border': return edge(p('strength') * p('prog') * 0.6);
    case 'frost-tint': return edge(p('strength') * p('grow'));
    case 'lens-haze': return edge(p('haze') * 0.4);
    case 'scope-mask':
      return outside(x + p('sx') * height / 2, y - p('sy') * height / 2, p('radius') * p('open') * height / 2);
    case 'damage-arc': {
      const half = p('width') / 2;
      const angle = -p('angle');
      ctx.translate(width / 2, height / 2);
      ctx.scale(width / 2, height / 2);
      ctx.beginPath();
      ctx.arc(0, 0, 1.45, angle - half, angle + half);
      ctx.arc(0, 0, 1 - unit(p('depth')), angle + half, angle - half, true);
      ctx.fill();
      return true;
    }
    case 'splatter-blots': {
      const count = Math.min(6, Math.round(p('count')));
      for (let i = 0; i < count; i++) {
        const a = TAU * (i / count + item.t[2]);
        ctx.beginPath();
        ctx.arc(width * (0.5 + 0.4 * Math.cos(a)), height * (0.5 + 0.4 * Math.sin(a)),
          height * 0.06 * p('size'), 0, TAU);
        ctx.fill();
      }
      return count > 0;
    }
    default: return false; // An unknown screen shader must never turn into a solid flash.
  }
}

function shape(ctx: Ctx, item: ShapeItem, outline: number, ink: string): boolean {
  if (item.def.warp) return false;
  ctx.globalAlpha = unit(item.t[3]);
  if (item.screen) return screen(ctx, item);
  const { u, v, pos, p, c } = item;
  ctx.transform(u[0], u[1], v[0], v[1], pos[0], pos[1]);
  ctx.beginPath();
  const radius = Math.max(0, p[0]!);
  ctx.fillStyle = colour(c);
  switch (item.def.name) {
    case 'ring':
    case 'solid-ring':
      circle(ctx, radius + p[1]! / 2);
      circle(ctx, radius - p[1]! / 2);
      break;
    case 'disc':
      circle(ctx, radius);
      circle(ctx, p[1]!);
      break;
    case 'burst':
      spikes(ctx, Math.min(128, Math.round(p[1]!)), radius, radius * p[3]!, -item.t[2] * TAU);
      break;
    default: {
      // Arbitrary GLSL cannot run in a 2D context. Keep a local cue at its authored place, size and age.
      const glow = item.def.name === 'glow';
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, glow ? radius : 1);
      g.addColorStop(0, colour(c, glow ? 4 : 0, glow ? 1 : 0.6));
      g.addColorStop(0.5, colour(c, 0, glow ? 0.5 ** p[1]! : 0.14));
      g.addColorStop(1, colour(c, 0, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      return true;
    }
  }
  paint(ctx, outline, ink);
  return true;
}

// Pictures and masks use the same atlas coordinates. A picture still loading is skipped for this frame.
function picture(ctx: Ctx, pic: Picture, x: number, y: number, w: number, h: number): boolean {
  const size = pictureSize(pic.image);
  if (!size) return false;
  const [sx, sy, sw, sh] = pic.region ?? [0, 0, size[0], size[1]];
  ctx.drawImage(pic.image as CanvasImageSource, sx, sy, sw, sh, x, y, w, h);
  return true;
}

function clear(ctx: Ctx, w: number, h: number): void {
  if (ctx.canvas.width !== w) ctx.canvas.width = w;
  if (ctx.canvas.height !== h) ctx.canvas.height = h;
  ctx.resetTransform();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, w, h);
}

/** Keep the tint on the picture alone. The original alpha also cuts out transparent parts of a sprite. */
function tinted(ctx: Ctx, scratch: Ctx, pic: Picture, tint: string): boolean {
  const size = pictureSize(pic.image);
  if (!size) return false;
  const w = Math.max(1, Math.ceil(pic.region?.[2] ?? size[0]));
  const h = Math.max(1, Math.ceil(pic.region?.[3] ?? size[1]));
  clear(scratch, w, h);
  picture(scratch, pic, 0, 0, w, h);
  scratch.globalCompositeOperation = 'multiply';
  scratch.fillStyle = tint;
  scratch.fillRect(0, 0, w, h);
  scratch.globalCompositeOperation = 'destination-in';
  picture(scratch, pic, 0, 0, w, h);
  ctx.drawImage(scratch.canvas, -1, -1, 2, 2);
  return true;
}

function area(ctx: Ctx, clip: ClipArea, pad = 0): void {
  const { cx, cy, hx, hy } = clip;
  if (hx + pad <= 0 || hy + pad <= 0) return;
  if (clip.circle) {
    ctx.moveTo(cx + hx + pad, cy);
    ctx.arc(cx, cy, hx + pad, 0, TAU);
  } else ctx.rect(cx - hx - pad, cy - hy - pad, 2 * (hx + pad), 2 * (hy + pad));
}

/** Build alpha in isolation so a soft or picture clip never erases earlier items. */
function mask(ctx: Ctx, clip: ClipArea): void {
  const steps = clip.soft > 0 ? 16 : 1;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 1 / steps;
  ctx.fillStyle = '#fff';
  for (let i = 0; i < steps; ++i) {
    ctx.beginPath();
    area(ctx, clip, clip.soft * ((i + 0.5) / steps - 0.5));
    ctx.fill();
  }
  if (clip.mask) {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    picture(ctx, clip.mask, clip.cx - clip.hx, clip.cy - clip.hy, clip.hx * 2, clip.hy * 2);
  }
}

/** Draw into the bridge's private canvas. Allocate extra surfaces only for a tint or a soft or picture clip. */
export function createCanvas2dRenderer(canvas: HTMLCanvasElement) {
  const target = context(canvas);
  let tint: Ctx | undefined;
  let layer: Ctx | undefined;
  let alpha: Ctx | undefined;

  function drawItem(ctx: Ctx, frame: Frame, item: DrawItem): number {
    const ink = colour(item.art?.ink ?? frame.ink);
    const blend = (add: number) => item.blend ?? (add >= 0.5 ? 'lighter' : 'source-over');
    switch (item.kind) {
      case 'marks': {
        let calls = 0;
        const m = frame.marks;
        for (let n = item.first; n < item.first + item.count; n++) {
          const i = n * MARK_FLOATS;
          const image = m[i + 3] === PICTURE_MARK;
          const sign = image ? -1 : 1;
          ctx.save();
          ctx.transform(m[i + 4]!, m[i + 5]!, sign * m[i + 8]!, sign * m[i + 9]!, m[i]!, m[i + 1]!);
          ctx.globalAlpha = unit(m[i + 15]!);
          ctx.globalCompositeOperation = blend(m[i + 16]!);
          ctx.fillStyle = colour(m, i + 12);
          if (image && item.tex) {
            ctx.imageSmoothingEnabled = (item.art?.pixel ?? frame.style[0]) <= 0.5;
            const drawn = m[i + 11]! > 0.5
              ? tinted(ctx, tint ??= context(), item.tex, ctx.fillStyle)
              : picture(ctx, item.tex, -1, -1, 2, 2);
            if (drawn) calls++;
          } else if (!image) {
            mark(ctx, m, i, ink);
            calls++;
          }
          ctx.restore();
        }
        return calls;
      }
      case 'ribbon': {
        const v = frame.verts;
        const stride = RIBBON_FLOATS;
        // Draw the player's triangle mesh in order. Use the mean vertex colour for each face.
        for (let n = item.first; n + 2 < item.first + item.count; n += 3) {
          const i = n * stride;
          const j = i + stride;
          const k = j + stride;
          const mean = (offset: number) => (v[i + offset]! + v[j + offset]! + v[k + offset]!) / 3;
          ctx.globalCompositeOperation = blend(v[i + 3]!);
          ctx.fillStyle = colour([mean(8), mean(9), mean(10)], 0, mean(11));
          ctx.beginPath();
          ctx.moveTo(v[i]!, v[i + 1]!);
          ctx.lineTo(v[j]!, v[j + 1]!);
          ctx.lineTo(v[k]!, v[k + 1]!);
          ctx.fill();
        }
        return Math.floor(item.count / 3);
      }
      case 'shape':
        ctx.globalCompositeOperation = blend(item.add);
        return shape(ctx, item, item.art?.outline ?? frame.style[2], ink) ? 1 : 0;
      case 'text': {
        const { u, v, pos, rgba, outline } = item;
        ctx.globalCompositeOperation = blend(0);
        ctx.transform(u[0], u[1], -v[0], -v[1], pos[0], pos[1]);
        const scale = 2.6 / (1.7 + 2 * outline) / 64;
        ctx.scale(scale, scale);
        ctx.font = `${item.weight} 64px ${item.family}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = unit(rgba[3]);
        if (outline > 0) {
          ctx.strokeStyle = ink;
          ctx.lineWidth = 128 * outline;
          ctx.lineJoin = 'round';
          ctx.strokeText(item.text, 0, 0);
        }
        ctx.fillStyle = colour(rgba);
        ctx.fillText(item.text, 0, 0);
        return 1;
      }
    }
  }

  return {
    draw(frame: Frame, view: DOMMatrix): number {
      const { width, height } = canvas;
      clear(target, width, height);
      let calls = 0;
      let lastMask: ClipArea | undefined;
      for (const item of frame.items) {
        const clip = item.clip;
        const masked = clip && (clip.mask || clip.soft > 0);
        const ctx = masked ? (layer ??= context()) : target;
        if (masked) clear(ctx, width, height);
        ctx.save();
        ctx.setTransform(view);
        if (clip && !masked) {
          ctx.beginPath();
          if (clip.invert) {
            ctx.resetTransform();
            ctx.rect(0, 0, width, height);
            ctx.setTransform(view);
          }
          area(ctx, clip);
          ctx.clip('evenodd');
        }
        calls += drawItem(ctx, frame, item);
        ctx.restore();
        if (clip && masked) {
          alpha ??= context();
          if (clip !== lastMask) {
            clear(alpha, width, height);
            alpha.setTransform(view);
            mask(alpha, clip);
            lastMask = clip;
          }
          ctx.globalCompositeOperation = clip.invert ? 'destination-out' : 'destination-in';
          ctx.drawImage(alpha.canvas, 0, 0);
          target.globalCompositeOperation = item.blend ?? 'source-over';
          target.drawImage(ctx.canvas, 0, 0);
        }
      }
      return calls;
    },
    dispose() {
      for (const ctx of [target, layer, alpha, tint]) if (ctx) ctx.canvas.width = ctx.canvas.height = 0;
    },
  };
}
