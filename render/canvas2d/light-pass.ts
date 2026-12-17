// Canvas fallback: use the game's current picture as the destination for colour dodge, then screen a
// blurred mask of bright local effects over it. Never read a full-sized image back into JavaScript.
import type { Frame } from '../../core/frame.ts';
import type { LightMap } from './light-map.ts';

type Game = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Screen layers include the game's picture (warps), transitions and safety-limited flashes. None emits bloom. */
export function localLayers(frame: Frame): Frame {
  if (!frame.items.some((item) => item.kind === 'shape' && item.screen)) return frame;
  // Share the player's marks and ribbon storage. Do not edit the frame, which another view may still draw.
  const local: Frame = Object.create(frame);
  local.items = frame.items.filter((item) => item.kind !== 'shape' || !item.screen);
  return local;
}

/** Source for colour dodge: 1 / (1 - 112/255) < 1.8, even before the light's opacity is applied. */
export function dodge(map: LightMap, out: Uint8ClampedArray): void {
  const light = map.data;
  for (let i = 0; i < light.length; i += 4) {
    const a = light[i + 3]!;
    const k = a ? 112 / a : 0;
    out[i] = light[i]! * k;
    out[i + 1] = light[i + 1]! * k;
    out[i + 2] = light[i + 2]! * k;
    out[i + 3] = a;
  }
}

/** Read only the small effects picture. Squaring premultiplied colour suppresses both dark and faint shapes.
 * Keep a straight colour and coverage for putImageData, so the halo adds no black on a transparent destination. */
export function bright(map: LightMap, rgba: Uint8ClampedArray): void {
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i]!, g = rgba[i + 1]!, b = rgba[i + 2]!, a = rgba[i + 3]! / 255;
    const peak = Math.max(r, g, b);
    const energy = peak * a / 255;
    if (energy < 0.22 || !map.data[i + 3]) {
      rgba[i + 3] = 0;
      continue;
    }
    const k = 255 / (peak * peak);
    rgba[i] = r * r * k;
    rgba[i + 1] = g * g * k;
    rgba[i + 2] = b * b * k;
    rgba[i + 3] = map.data[i + 3]! * energy * energy;
  }
}

function surface() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('OpenVFX could not create a light surface.');
  return ctx;
}

export function createCanvasLightPass() {
  let small: CanvasRenderingContext2D | undefined;
  let halo: CanvasRenderingContext2D | undefined;
  let mask: ImageData | undefined;
  const fit = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (ctx.canvas.width !== width) ctx.canvas.width = width;
    if (ctx.canvas.height !== height) ctx.canvas.height = height;
    return ctx;
  };
  const blend = (ctx: Game, layer: HTMLCanvasElement, w: number, h: number, mode: GlobalCompositeOperation, strength: number) => {
    ctx.save();
    try {
      ctx.resetTransform();
      ctx.globalCompositeOperation = mode;
      ctx.globalAlpha *= strength;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(layer, 0, 0, w, h);
    } finally {
      ctx.restore();
    }
  };
  return {
    relight(ctx: Game, map: LightMap) {
      const { width, height } = map;
      const source = fit(small ??= surface(), width, height);
      if (!mask || mask.width !== width || mask.height !== height) mask = source.createImageData(width, height);
      dodge(map, mask.data);
      source.putImageData(mask, 0, 0);
      // Do not cast coloured light into a hole in the game canvas. Never read game pixels back into JavaScript.
      source.globalCompositeOperation = 'destination-in';
      source.drawImage(ctx.canvas, 0, 0, width, height);
      source.globalCompositeOperation = 'source-over';
      blend(ctx, source.canvas, ctx.canvas.width, ctx.canvas.height, 'color-dodge', map.relight);
    },
    bloom(ctx: Game, map: LightMap, effects: HTMLCanvasElement, w: number, h: number, sw = w, sh = h) {
      const { width, height } = map;
      const source = fit(small ??= surface(), width, height);
      source.globalCompositeOperation = 'copy';
      source.drawImage(effects, 0, effects.height - sh, sw, sh, 0, 0, width, height);
      const image = source.getImageData(0, 0, width, height);
      bright(map, image.data);
      source.putImageData(image, 0, 0);
      const blur = fit(halo ??= surface(), width, height);
      blur.globalCompositeOperation = 'copy';
      blur.filter = `blur(${Math.max(1.5, Math.min(width, height) / 42)}px)`;
      blur.drawImage(source.canvas, 0, 0);
      blend(ctx, blur.canvas, w, h, 'screen', map.bloom);
    },
    dispose() {
      for (const ctx of [small, halo]) if (ctx) ctx.canvas.width = ctx.canvas.height = 0;
      small = halo = mask = undefined;
    },
  };
}
