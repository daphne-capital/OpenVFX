import { defineShape } from '../core/index.ts';

// The folded sheet and the aperture share the same projected pleats. Each
// alternating hinge lifts the paper, giving the moving ends a zigzag edge.
export const bookmarkFold = defineShape({
  name: 'bookmark-fold',
  about: 'Concertina leaves unfolding from a central spine, then parting at the spine.',
  params: { tone: 1, spread: 0, opening: 0, folds: 4, depth: 0.16, trim: 0.03, edgeOnly: 0, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float w = max(0.001, p_spread * 1.12);
  float pitch = w / p_folds;
  float leaf = x / pitch;
  float ridge = abs(fract(leaf * 0.5) * 2.0 - 1.0);
  float lift = p_depth * (1.0 - p_spread * 0.82);
  float top = p_spread * 1.21 + 0.42 - lift * ridge;
  float side = x - w + lift * abs(uv.y) * 0.48;
  float outer = max(side, abs(uv.y) - top);
  float inner = p_opening * 1.62 - 0.24 - x - abs(uv.y) * 0.19;
  float d = max(outer, inner);
  float valid = smoothstep(0.001, 0.025, p_spread);
  if (p_edgeOnly > 0.5) {
    if (d < -4.0 * p_trim || d > 0.03) return vec4(0.0);
    float rail = abs(d + p_trim) - 0.42 * p_trim;
    float inset = abs(d + 2.4 * p_trim) - 0.15 * p_trim;
    float notch = abs(fract(uv.y * 2.5 + 0.5) - 0.5) * 0.4;
    float clasp = abs(d + 2.4 * p_trim) + notch - 0.95 * p_trim;
    float line = min(rail, min(inset, clasp));
    float shine = smoothstep(0.0, 1.0, 1.0 - abs(uv.y - p_drift));
    return vec4(p_tone * mix(c0, c1, shine), fillw(line, p_trim) * valid);
  }
  if (d > 0.05) return vec4(0.0);
  float slope = step(fract(leaf * 0.5), 0.5);
  float shade = 0.08 + 0.45 * slope + 0.39 * ridge;
  vec3 paper = mix(c1, c0, shade) * (0.52 + 0.48 * ridge);
  float ruling = abs(fract(leaf + 0.5) - 0.5) * pitch;
  paper = mix(paper, c2, 0.54 * fillw(ruling - p_trim * 0.18, p_trim));
  // Engraved compass arc across both leaves, broken by the lifting creases.
  vec2 q = vec2(x * ASPECT, abs(uv.y) + lift * ridge);
  float r = length(q);
  float dial = abs(abs(r - 0.61) - 0.048) - p_trim * 0.37;
  float bearing = q.y / max(0.001, q.x + q.y);
  float rays = abs(fract(bearing * 12.0 + PLAY) - 0.5);
  float tooth = rays * 0.12 + abs(r - 0.61) * 0.38 - 0.024;
  float star = abs(q.x + q.y - 0.69) - p_trim * 0.43;
  float foil = min(star, min(dial, tooth));
  paper = mix(paper, c2, fillw(foil, p_trim) * smoothstep(0.28, 0.82, p_spread));
  return vec4(p_tone * inked(paper, d), fillw(d, 0.12) * valid);
}`,
});

export const bookmarkRibbon = defineShape({
  name: 'bookmark-ribbon',
  about: 'A swallowtail bookmark with a stitched border and a pierced compass rose.',
  params: { tone: 1, width: 0.17, tip: 0, notch: 0.2, trim: 0.03, jewel: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float width = p_width * min(1.0, 1.0 / ASPECT);
  float x = abs(uv.x);
  float y = uv.y - p_tip;
  if (x > width + 0.05 || y < -0.05) return vec4(0.0);
  float cut = p_notch * (1.0 - x / width) - y;
  float d = max(x - width, cut * 0.7);
  float hem = abs(d + p_trim * 0.82) - p_trim * 0.27;
  vec3 silk = mix(c0, c1, 0.15 + 0.35 * x / width);
  silk = mix(silk, c2, fillw(hem, p_trim));
  vec2 q = vec2(uv.x * ASPECT, y - p_notch - p_width * 1.4) / (p_width * p_jewel);
  float lozenge = abs(q.x) + abs(q.y) * 0.75;
  float rose = sqrt(abs(q.x)) + sqrt(abs(q.y) * 0.75);
  float foil = min(abs(lozenge - 1.0) - 0.07, rose - 0.85);
  silk = mix(silk, c2, fillw(foil * p_width, 0.06));
  return vec4(p_tone * inked(silk, d), fillw(d, 0.1));
}`,
});
