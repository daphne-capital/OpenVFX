import { simulate, resample } from './simbake.ts';

import { jets, type JetPlan } from './simbake-jets.ts';

// Use the jet solver's actual centres, before projection loses their depth. The
// sheet is top-down in memory, the volume's local Y axis points up.
function ring(plan: JetPlan) {
  const data = new Uint8Array(plan.frames * 32 * 32 * 24);
  jets(plan, undefined, (frame, x, y, z, r, tilt, opacity) => {
    const c = Math.cos(tilt), s = Math.sin(tilt);
    for (let k = Math.max(0, Math.floor((z-r)*24)); k < Math.min(24,(z+r)*24); k++)
      for (let j = Math.max(0, Math.floor((y-r)*32)); j < Math.min(32,(y+r)*32); j++)
        for (let i = Math.max(0, Math.floor((x-r)*32)); i < Math.min(32,(x+r)*32); i++) {
          const u = ((i+.5)/32-x)/r, v = ((j+.5)/32-y)/r, w = ((k+.5)/24-z)/r;
          const d = 1 - (u*c+v*s)**2 - ((v*c-u*s)/.84)**2 - w*w;
          if (d <= 0) continue;
          const at = ((frame*24+k)*32+31-j)*32+i;
          data[at] = Math.min(255, data[at]! + Math.round(255*opacity*d**1.5/(24*r)));
        }
  });
  return data;
}

/** Two-by-two-by-two box filter from the fluid solver's eight-column slice atlas. */
function fluid(plan: Parameters<typeof simulate>[0]) {
  const { grid: [w, h, d], steps, overlap, burst } = plan.solver;
  const atlas = new Float32Array(w * h * d * 4);
  const samples = simulate(plan, (gl, dye, tick) => {
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dye, 0);
    gl.readPixels(0, 0, w * 8, h * d / 8, gl.RGBA, gl.FLOAT, atlas);
    if (gl.getError() || gl.isContextLost()) throw new Error(`Failed density read at ${tick}`);
    const data = new Uint8Array(w * h * d / 2);
    const fade = burst ? Math.min(1, (steps - 1 - tick) / 18) : 1;
    let i = 0;
    for (let z = 0; z < d; z += 2) for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      const start = 4 * ((Math.floor(z / 8) * h + y) * w * 8 + (z % 8) * w + x);
      let sum = 0;
      for (const j of [start, start + 4 * w, start + 32 * w, start + 36 * w]) sum += atlas[j]! + atlas[j + 4]!;
      data[i] = data[i + 3] = Math.min(255, Math.round(sum * fade * 255 / 8));
      i += 4;
    }
    return data;
  });
  const frames = resample(samples, steps, overlap, plan.frames);
  if (!overlap) { frames[0]!.fill(0); frames[frames.length - 1]!.fill(0); }
  const density = new Uint8Array(plan.frames * w * h * d / 8);
  let offset = 0;
  for (const frame of frames) for (let i = 0; i < frame.length; i += 4) density[offset++] = frame[i]!;
  return density;
}

export function bake(plan: Parameters<typeof simulate>[0] | JetPlan) {
  const density = 'model' in plan.solver ? ring(plan as JetPlan) : fluid(plan as Parameters<typeof simulate>[0]);
  let text = '';
  for (let i = 0; i < density.length; i += 8192) text += String.fromCharCode(...density.subarray(i, i + 8192));
  return btoa(text);
}
