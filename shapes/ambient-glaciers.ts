// The glacier calving shape (ambient.glaciers): one slab of ice, cut by a sloping fracture plane. The wall is drawn twice
// from the same quad, once keeping what lies under the fracture and once what lies over it, so the upper block can tip
// away while the lower wall stands. Everything is in effect units: the quad's half-size is SIZE, and the slab fills
// `hw` by `hh` of it.
import { defineShape } from '../core/define.ts';

/**
 * A slab of ice of half-width `hw` and half-height `hh` units, cut along a fracture that passes `cut` units above the
 * quad's centre and drops `slope` units for every unit toward +x. `side` 1 keeps what lies under the fracture (the
 * wall that stays), -1 what lies over it (the block that falls); the fracture edge is the same roughened line in both.
 * c0 is the body of the ice, c1 its bright faces (the top and the fresh fracture), c2 its deep blue shadow and cracks.
 * Soft themes shade the body in a smooth ramp; flat themes in solid bands.
 */
export const iceSlab = defineShape({
  name: 'ice-slab',
  about: 'A slab of glacier ice cut by a sloping fracture: c0 body, c1 bright faces, c2 deep shadow. side 1 keeps the part under the fracture, -1 the part over it.',
  params: { hw: 1.2, hh: 1.6, cut: 0, slope: 0.3, side: 1, grain: 5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  vec2 q = abs(w) - vec2(p_hw, p_hh);
  float dbox = max(q.x, q.y);
  // The fracture, a little rough and the same line for both halves.
  float rough = 0.06 * (vnoise(vec2(w.x * 2.6 + 3.1, 1.7)) - 0.5) + 0.03 * (vnoise(vec2(w.x * 7.0, 9.3)) - 0.5);
  float line = (w.y - (p_cut - p_slope * w.x) - rough) / sqrt(1.0 + p_slope * p_slope);
  float d = max(dbox, p_side > 0.0 ? line : -line);
  float cel = 1.0 - smoothstep(0.1, 0.4, EDGE);
  float t = clamp((w.y + p_hh) / (2.0 * p_hh), 0.0, 1.0);
  float shade = cel > 0.5 ? floor(t * 3.0) / 3.0 : t;
  vec3 col = mix(c2, c0, smoothstep(0.3, 1.0, shade + 0.1));
  // Layers of old snow in the ice: wavy bands a little paler than the body.
  float band = sin(w.y * p_grain + vnoise(vec2(w.x * 1.7, w.y * 0.8)) * 3.5);
  col = mix(col, c1, mix(0.22 * smoothstep(0.55, 1.0, band), 0.35 * step(0.82, band), cel));
  // The bright top face, and the bright fresh edge along the fracture.
  float top = step(p_hh - 0.16, w.y) * (p_side > 0.0 ? 0.0 : 1.0);
  float seam = 1.0 - smoothstep(0.0, 0.1, abs(line));
  seam = mix(seam, step(abs(line), 0.05), cel);
  col = mix(col, c1, max(top, seam * 0.9));
  return vec4(inked(col, d), fill(d));
}`,
});
