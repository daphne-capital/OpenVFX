// Horizontal glitch-slice body silhouette for teleport.glitch-jump: splits into jittering horizontal bars,
// breaks into square cells on departure, and stacks back into alignment on arrival.
import { defineShape } from '../core/define.ts';

export const glitchSlices = defineShape({
  name: 'glitch-slices',
  about:
    'A digital character silhouette split into horizontal slices that jitter sideways and break into square blocks: ' +
    'c0 main slices, c1 offset chromatic echo slices, c2 accent scan bars and alignment snap.',
  params: {
    /** Number of horizontal slices across the body silhouette. */
    slices: 9,
    /** Sideways slice slip amplitude in uv units (0 is aligned). */
    jitter: 0.24,
    /** 0 = intact horizontal slices; toward 1 slices divide into square blocks and drop out until empty. */
    breakup: 0,
    /** Width of square block cells when breaking up, in uv units. */
    blockW: 0.14,
    /** Vertical gap between slices as a fraction of slice height (0..0.5; 0.5 closes slices to empty). */
    gap: 0.12,
    /** Horizontal chromatic echo offset in uv units. */
    split: 0.07,
    /** Directional bias along x: +1 pulls slices right (departure), -1 pulls left (arrival). */
    dir: 1,
    /** Discrete glitch ticks across layer time U; 0 holds a steady pattern (reduced motion). */
    ticks: 7,
    /** 0..1 bright snap flash toward c2 when slices align. */
    flash: 0,
    /** 1 draws opaque flat slices with no see-through echo or halo (for flat themes where solid > 0). */
    solid: 0,
    /** Per-layer pattern offset so departure and arrival differ. */
    seed: 0.17,
  },
  thin: '',
  glsl: `
// Stylized digital character silhouette half-width in uv.x for normalised height ny in 0..1.
float glitchBodyW(float ny) {
  float head = smoothstep(0.75, 0.79, ny) * (1.0 - smoothstep(0.95, 0.99, ny)) * 0.22;
  float neck = smoothstep(0.68, 0.72, ny) * (1.0 - smoothstep(0.76, 0.80, ny)) * 0.17;
  float torso = smoothstep(0.35, 0.39, ny) * (1.0 - smoothstep(0.69, 0.73, ny)) * 0.37;
  float legs = smoothstep(0.01, 0.05, ny) * (1.0 - smoothstep(0.36, 0.40, ny)) * 0.28;
  return max(max(head, neck), max(torso, legs));
}

// Returns vec3(signedDistance, rowIndex, sliceFillHalfHeight) for one sliced/blocky body layer shifted by shiftX.
vec3 glitchLayerD(
  vec2 uv,
  float shiftX,
  float rowCount,
  float tickStep,
  float seedOff,
  float px
) {
  float span = 1.66;
  float yNorm = (uv.y + 0.83) / span;
  float insideY = step(0.0, yNorm) * step(yNorm, 1.0);
  float row = floor(clamp(yNorm, 0.0, 0.9999) * rowCount);
  float localY = fract(clamp(yNorm, 0.0, 0.9999) * rowCount);

  float rowCenter = (row + 0.5) / rowCount;
  float bw = glitchBodyW(rowCenter);

  float h1 = hash21(vec2(row + 1.3, fract(tickStep * 0.17 + seedOff) * 29.3));
  float h2 = hash21(vec2(row + 7.9, fract(tickStep * 0.31 + seedOff) * 19.7));
  float tear = mix(0.6, 1.55, step(0.68, h2));
  float slip = clamp(((h1 * 2.0 - 1.0) * tear + p_dir * 0.32 * h2) * p_jitter, -0.44, 0.44);
  float sx = uv.x - slip - shiftX;

  float sliceH = span / rowCount;
  float fillHalf = max(0.0, 0.5 - clamp(p_gap, 0.0, 0.5)) * sliceH;

  float dy = abs((localY - 0.5) * sliceH) - fillHalf;
  float dx = abs(sx) - bw;

  // Break horizontal slice into square-ish blocks as p_breakup rises from 0 to 1.
  float cw = max(p_blockW, 0.055);
  float col = floor((sx + 1.2) / cw);
  float localX = fract((sx + 1.2) / cw);
  float cellRand = hash21(vec2(col + row * 11.3, fract(seedOff + 0.43) * 37.1));
  float cellShrink = smoothstep(0.02, 0.45, p_breakup) * 0.22 * cw;
  float dxCell = abs((localX - 0.5) * cw) - max(0.0, 0.5 * cw - cellShrink);
  float cellBlend = smoothstep(0.0, 0.16, p_breakup);
  float dHoriz = mix(dx, max(dx, dxCell), cellBlend);
  float dBox = max(dHoriz, dy);

  // Drop cells progressively as p_breakup -> 1; also drop slices when gap closes or outside y.
  float keepCell = step(p_breakup * 1.04, cellRand + 0.001) * step(p_breakup, 0.985);
  float hasHeight = step(0.55 * px, fillHalf) * step(0.02, bw) * insideY;
  return vec3(mix(1.0, dBox, keepCell * hasHeight), row, fillHalf);
}

vec4 shape(vec2 uv) {
  float isSolid = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rowCount = max(3.0, floor(p_slices + 0.5));
  float tickStep = p_ticks > 0.5 ? floor(U * p_ticks) : 0.0;
  float seedOff = fract(SEED * 0.73 + p_seed);

  vec3 resMain = glitchLayerD(uv, 0.0, rowCount, tickStep, seedOff, px);
  float dMain = resMain.x;
  float rowMain = resMain.y;
  float halfHMain = resMain.z;

  // Chromatic echo slice offset horizontally opposite the jump bias.
  float echoShift = -p_split * (p_dir >= 0.0 ? 1.0 : -1.0);
  vec3 resEcho = glitchLayerD(uv, echoShift, rowCount, tickStep, seedOff, px);
  float dEcho = resEcho.x;

  // Accent slices and a sweeping digital scanline band in c2.
  float yNorm = clamp((uv.y + 0.83) / 1.66, 0.0, 1.0);
  float slicePick = hash21(vec2(rowMain + 4.7, fract(tickStep * 0.23 + seedOff) * 23.1));
  float scanPos = fract(U * 1.5 + p_seed);
  float scanBand = step(abs(yNorm - scanPos), 0.09);
  float accentMask = clamp(step(0.68, slicePick) + scanBand * 0.85 + p_flash, 0.0, 1.0);

  // Soft-edge quad border taper so glow halos never clip flat against the quad edge.
  float borderFade = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));

  float mainFill = fill(dMain);
  float echoFill = fill(dEcho);

  // Soft themes: glowing slices + chromatic echo + bloom halo.
  float mainSoft = max(mainFill, (1.0 - isSolid) * EDGE * 0.45 * halo(max(dMain, 0.0), 0.075) * borderFade);
  float echoSoft = max(echoFill * 0.85, (1.0 - isSolid) * EDGE * 0.3 * halo(max(dEcho, 0.0), 0.065) * borderFade);

  // Flat themes: opaque crisp slices, chromatic echo only where main is not covering it.
  float mainA = mix(mainSoft, mainFill, isSolid);
  float echoA = mix(echoSoft, echoFill, isSolid);

  vec3 mainRgb = mix(c0, c2, accentMask);
  float outA = mainA + echoA * (1.0 - mainA);
  vec3 rawRgb = (mainRgb * mainA + c1 * echoA * (1.0 - mainA)) / max(outA, 1e-4);

  // Keep ink outline to a crisp sliver (~20% of slice height) so thin slices keep vibrant colour in toon.
  float dInk = min(dMain, dEcho) * max(1.0, 0.16 / max(halfHMain, 0.015));
  return vec4(inked(rawRgb, dInk), clamp(outA, 0.0, 1.0));
}`,
});
