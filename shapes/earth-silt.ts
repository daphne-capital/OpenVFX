// Shapes for earth.rock-cycle: banded sediment on a valley floor, and the thin rings where grains of silt land on it.
import { defineShape } from '../core/define.ts';

/**
 * A bed of sediment in bands. The bed fills the middle 92% of the quad's width and stops 10% above its bottom edge; `top` is where its surface sits (in
 * the quad's -1..1 up-down coordinate) when full: `h` 1 is the full bed, less is a thinner one whose bands are thinner
 * too, so animating `h` up thickens every band. The surface rolls in a slow wave (`wave`, in the same up-down
 * coordinates, turned by `phase` in radians: a whole number of turns repeats seamlessly). The bands cycle through
 * c0, c1 and c2, each a little lighter or deeper than the last, with a dark seam between them.
 */
export const siltBed = defineShape({
  name: 'silt-bed',
  about: 'Banded sediment: bands cycling c0, c1, c2 under a rolling surface; h animates how thick the bed is (1 full), phase turns the surface wave.',
  params: { h: 1, top: 0.7, bands: 5, wave: 0.05, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float surf = -0.9 + (p_top + 0.9) * p_h;
  float roll = p_wave * (sin(uv.x * 4.7 - p_phase) + 0.5 * sin(uv.x * 9.1 + p_phase)) / 1.5;
  float s = surf + roll * min(1.0, p_h * 3.0);
  float d = uv.y - s;
  float v = clamp((s - uv.y) / max(s + 0.9, 0.001), 0.0, 1.0);
  // The bands wander a little, so they read as laid down by water and not ruled.
  float vb = v * p_bands;
  float idx = floor(vb + 0.5 * sin(uv.x * 3.1 + floor(vb) * 1.7));
  float f = fract(vb + 0.5 * sin(uv.x * 3.1 + floor(vb) * 1.7));
  float m = mod(max(idx, 0.0), 3.0);
  vec3 col = m < 0.5 ? c0 : (m < 1.5 ? c1 : c2);
  float shade = hash21(vec2(idx, 3.7));
  col = mix(col, INK, 0.28 * (shade - 0.3));
  float seam = (1.0 - smoothstep(0.0, 0.1, f)) * smoothstep(0.02, 0.12, v);
  col = mix(col, INK, 0.3 * seam);
  float crest = 1.0 - smoothstep(0.0, 0.05, v);
  col = mix(col, vec3(1.0), 0.3 * crest);
  // The bed fills 92% of the quad's width and stops at 90% of the way down, so the quad never cuts it.
  float dBox = max(d, max(abs(uv.x) - 0.92, -0.9 - uv.y));
  float cov = fill(dBox);
  col = inked(col, dBox);
  return vec4(col, cov * step(0.0005, p_h));
}`,
});

/**
 * Rings spreading on a surface where silt lands: up to six flattened ellipses, each growing and thinning from c0 (to c2 as
 * it widens) over one cycle, offset from one another, `turns` whole cycles to the layer's period. `reach` is how far a
 * ring spreads and `width` how thick it starts, in units; `y0` is the surface's place in the quad's up-down coordinate.
 */
export const siltRipples = defineShape({
  name: 'silt-ripples',
  about: 'Thin flattened rings spreading along a surface at y0: n of them (up to 6), turns cycles per period, each thinning as it widens (reach in units).',
  params: { n: 4, turns: 2, reach: 0.7, width: 0.05, y0: -0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 S = SIZE;
  vec2 q = uv * S;
  float yw = p_y0 * S.y;
  float cov = 0.0;
  float ph = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_n);
    float x = (hash21(vec2(fi, 2.3)) * 2.0 - 1.0) * 0.85 * S.x;
    float t = fract(U * p_turns + hash21(vec2(fi, 8.1)));
    float R = 0.12 + p_reach * t;
    vec2 e = vec2(q.x - x, q.y - yw);
    float r = length(vec2(e.x, e.y / 0.3));
    float d = (r - R) * 0.3 / S.y;
    float w = p_width * (1.0 - t) / S.y * 0.5;
    float above = step(-0.03, e.y);
    float a = stroke(d, max(w, 0.0)) * above * on * mix(1.0, 1.0 - t, smoothstep(0.1, 0.4, EDGE));
    a *= step(0.012, w * S.y);
    if (a > cov) { cov = a; ph = t; }
  }
  vec3 col = mix(c0, c2, ph);
  return vec4(col, cov);
}`,
});
