// Two panels, +XYZ above -XYZ. Alpha is coverage, so both the GPU's premultiplied
// texture filter and the baker's temporal filter give priority to visible matter.
export const LIGHT_CELL = 64;
export type Lobes = [Uint8Array, Uint8Array];
export function lobes(side: number): Lobes {
  return [new Uint8Array(side * side * 4), new Uint8Array(side * side * 4)];
}

/** The same tiled volume the ray shader reads, before the screen-space detail noise.
 * Sweep each line both ways. Half a voxel of extinction to its own centre. The
 * camera starts at solver z=0, hence local +Z (towards the camera) is decreasing z. */
export function lightVolume(rgba: Float32Array, [width, height, depth]: readonly [number, number, number], opacity: number): Lobes {
  const plane = width * height;
  const tau = new Float32Array(plane * depth);
  for (let z = 0; z < depth; z++) for (let y = 0; y < height; y++) {
    let src = ((Math.floor(z / 8) * height + y) * 8 + z % 8) * width * 4;
    for (let x = 0; x < width; x++, src += 4) tau[z*plane+y*width+x] = Math.max(0, rgba[src]! - .009) * opacity;
  }
  const out = lobes(LIGHT_CELL);
  const weights = new Float32Array(tau.length), sums = new Float32Array(plane * 6);
  // Front-to-back visibility of each scattering site (not a surface normal).
  const alpha = new Float32Array(plane);
  for (let i = 0; i < tau.length; i++) {
    if (!tau[i]) continue;
    const p = i % plane;
    weights[i] = (1 - alpha[p]!) * (1 - Math.exp(-tau[i]!));
    alpha[p] = alpha[p]! + weights[i]!;
  }
  function line(start: number, stride: number, n: number, axis: number) {
    let total = 0, before = 0;
    for (let j = 0, i = start; j < n; j++, i += stride) total += tau[i]!;
    if (!total) return;
    for (let j = 0, i = start; j < n; j++, i += stride) {
      const t = tau[i]!;
      if (!t) continue;
      const k = i % plane * 6 + axis, mid = before + .5*t;
      sums[k] = sums[k]! + weights[i]! * Math.exp(mid - total);
      sums[k+3] = sums[k+3]! + weights[i]! * Math.exp(-mid);
      before += t;
    }
  }
  for (let z = 0; z < depth; z++) {
    for (let y = 0; y < height; y++) line(z*plane+y*width, 1, width, 0);
    for (let x = 0; x < width; x++) line(z*plane+x, width, height, 1);
  }
  for (let p = 0; p < plane; p++) line((depth-1)*plane+p, -plane, depth, 2);
  for (let y = 0; y < LIGHT_CELL; y++) for (let x = 0; x < LIGHT_CELL; x++) {
    const p = (height-1-Math.floor(y*height/LIGHT_CELL))*width + Math.floor(x*width/LIGHT_CELL);
    if (alpha[p]! < .5/255) continue;
    const k = (y*LIGHT_CELL+x)*4;
    for (let side = 0; side < 2; side++) {
      const dst = out[side]!;
      dst[k+3] = Math.round(255*alpha[p]!);
      for (let c = 0; c < 3; c++) dst[k+c] = Math.round(255*sums[p*6+3*side+c]!/alpha[p]!);
    }
  }
  return out;
}

/** Area filter the smaller ballistic parcels, retaining their subpixel highlights. */
export function shrink(input: Lobes, cell: number): Lobes {
  const out = lobes(LIGHT_CELL), scale = cell / LIGHT_CELL;
  for (let side = 0; side < 2; side++) {
    const src = input[side]!, dst = out[side]!;
    for (let y = 0; y < LIGHT_CELL; y++) for (let x = 0; x < LIGHT_CELL; x++) {
      let a = 0, r = 0, g = 0, b = 0;
      for (let j = 0; j < scale; j++) for (let i = 0; i < scale; i++) {
        const k = ((Math.floor(y*scale)+j)*cell+Math.floor(x*scale)+i)*4, w = src[k+3]!;
        a += w; r += w*src[k]!; g += w*src[k+1]!; b += w*src[k+2]!;
      }
      const k = (y*LIGHT_CELL+x)*4;
      dst[k+3] = Math.round(a/Math.ceil(scale)**2);
      if (dst[k+3]) { dst[k] = Math.round(r/a); dst[k+1] = Math.round(g/a); dst[k+2] = Math.round(b/a); }
    }
  }
  return out;
}
