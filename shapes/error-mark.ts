// UI error icon shapes: a crisp rounded outline box (`errorBox`) and a bold rounded-cap X cross (`errorCross`).
// Both keep all geometry and soft halos comfortably inside [-1, 1] so quads never clip, and draw solid cel/pixel
// bands on flat themes with zero alpha dithering.
import { defineShape } from '../core/define.ts';

export const errorBox = defineShape({
  name: 'error-box',
  about:
    'A rounded rectangular UI outline with corner highlight ticks: c0 main border, c1 subtle inner tint on soft themes, ' +
    'c2 corner bracket accents. Keeps ink outlines clean on flat themes.',
  params: {
    /** Box half-width in uv units (leave room for border and halo). */
    w: 0.72,
    /** Box half-height in uv units. */
    h: 0.72,
    /** Corner radius in uv units (clamped to min(w, h)). */
    corner: 0.18,
    /** Border half-thickness in uv units. */
    thick: 0.065,
    /** Soft inner tint opacity (keep 0 on flat/pixel themes to prevent grey ghosts or dithering). */
    fill: 0.14,
    /** Outer glow strength on soft themes (0..1). */
    bloom: 1,
    /** Visibility of corner accent brackets (0..1). */
    brackets: 1,
    /** Blend the main rim from c0 (0) to c1 (1), for two- and three-colour restyles. */
    altRim: 0,
  },
  glsl: `float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 b = max(vec2(p_w, p_h), vec2(0.05));
  float r = clamp(p_corner, 0.01, min(b.x, b.y) * 0.96);
  float dBox = sdRoundBox(uv, b, r);
  float dRim = abs(dBox) - max(p_thick, 0.004);

  // Corner highlight accents: emphasise the four rounded corners so a 3-colour list shows its accent cleanly.
  vec2 norm = abs(uv) / max(b, vec2(0.05));
  float inCorner = fillw((0.68 - min(norm.x, norm.y)) * 0.5, 0.35);
  float cornerMask = clamp(inCorner * p_brackets, 0.0, 1.0);

  // Solid border: stroke() caps edge softness at half the line width so neon stays vivid instead of pastel.
  float rimA = stroke(dBox, max(p_thick, 0.004));
  vec3 baseRim = mix(c0, c1, clamp(p_altRim, 0.0, 1.0));
  vec3 rimCol = mix(baseRim, c2, cornerMask * 0.92);
  vec3 drawnRim = p_thick >= 0.048 ? inked(rimCol, dRim) : rimCol;

  // Soft outer halo and subtle inner fill on glowing themes only, fading cleanly before the quad edge.
  float edgeMask = (1.0 - smoothstep(0.80, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.80, 0.96, abs(uv.y)));
  float haloA = EDGE * p_bloom * 0.45 * halo(max(dRim, 0.0), 0.14) * edgeMask;
  float insideA = clamp(p_fill, 0.0, 0.6) * fill(dBox) * EDGE;

  float cov = max(rimA, max(haloA, insideA));
  vec3 underCol = mix(c0, baseRim, clamp(haloA / max(haloA + insideA, 1e-4), 0.0, 1.0));
  vec3 col = mix(underCol, drawnRim, clamp(rimA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});

export const errorCross = defineShape({
  name: 'error-cross',
  about:
    'A bold rounded-cap X mark: c0 main bars, c1 bright inner spine highlight, c2 outer rim tint. Inked on flat ' +
    'themes and haloed on soft ones.',
  params: {
    /** Half-span of the X diagonals in uv units. */
    span: 0.56,
    /** Half-thickness of each bar in uv units. */
    thick: 0.12,
    /** Outer glow strength on soft themes (0..1). */
    bloom: 1,
    /** Inner highlight spine width as a fraction of thick (0..0.7). */
    spine: 0.42,
    /** Outer bevel shade strength toward c2 (0..1). */
    bevel: 0,
  },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  float L = clamp(p_span, 0.08, 0.78);
  float th = clamp(p_thick, 0.015, 0.28);
  float d1 = sdSeg(uv, vec2(-L, -L), vec2(L, L));
  float d2 = sdSeg(uv, vec2(-L, L), vec2(L, -L));
  float dCenter = min(d1, d2);
  float d = dCenter - th;

  // Inner bright spine along both arms and an optional outer bevel shade.
  float spineA = p_spine > 0.001 ? fillw(dCenter - th * clamp(p_spine, 0.0, 0.72), 0.35) : 0.0;
  float bevelA = fillw(d + th * 0.28, 0.35);
  vec3 body = mix(mix(c0, c2, clamp(p_bevel, 0.0, 1.0)), c0, bevelA);
  body = mix(body, c1, spineA);

  float edgeMask = (1.0 - smoothstep(0.80, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.80, 0.96, abs(uv.y)));
  // fillw() softens in proportion to bar thickness so the X stays rich and solid in neon on light backgrounds too.
  float bodyA = fillw(d, 0.42);
  float haloA = EDGE * p_bloom * 0.52 * halo(max(d, 0.0), 0.16) * edgeMask;
  float cov = max(bodyA, haloA);
  vec3 col = mix(c0, inked(body, d), clamp(bodyA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});
