// Shapes for a mangrove flat at low tide: a lattice of arched stilt roots standing in water, and the water itself.
import { defineShape } from '../core/define.ts';

/**
 * A web of arched stilt roots standing on the mud (y = 0) and rising out of water at height `level`. Each arch is a
 * half ellipse whose width, height and thickness come from a hash of its place, in two rows so the web is dense. What
 * is under the water is not drawn as root: the water shows each root as a mirrored image, dimmer and shorter the
 * lower the water, `kr` (0..1) being how much of the root it throws back. Sizes are in units from the middle of the quad
 * (its half-size is `SIZE`); `cy` is how far the mud line lies below the middle.
 */
export const mangroveRoots = defineShape({
  name: 'mangrove-roots',
  about: 'Arched stilt roots standing out of water, with a mirrored reflection: c0 root, c1 its lit top, c2 the reflection.',
  params: { cy: 1.1, level: 0.5, kr: 1, arch: 1, spacing: 0.8, thick: 1, wid: 2.4, shrink: 1 },
  thin: 'shrink',
  glsl: `float arch(vec2 p, float xc, float a, float b, float th, float floorY) {
  vec2 q = vec2((p.x - xc) / a, p.y / b);
  float e = (length(q) - 1.0) * min(a, b);
  return max(abs(e) - th, floorY - p.y);
}
// The web at a point: two rows of arches, three cells of each in reach.
float web(vec2 p, float floorY) {
  float d = 10.0;
  for (int row = 0; row < 2; row++) {
    float fr = float(row);
    float cw = p_spacing * (1.0 + 0.25 * fr);
    float base = floor(p.x / cw + 0.5 * fr);
    for (int j = -1; j <= 1; j++) {
      float cell = base + float(j);
      float id = cell + 31.0 * fr;
      float xc = (cell + 0.5 - 0.5 * fr) * cw + (hash21(vec2(id, 1.7)) - 0.5) * 0.45 * cw;
      float a = cw * (0.62 + 0.5 * hash21(vec2(id, 4.3)));
      float b = p_shrink * p_arch * 1.5 * (0.75 + 0.5 * hash21(vec2(id, 8.9))) * (1.0 - 0.28 * fr);
      float th = p_shrink * 0.07 * p_thick * (0.8 + 0.4 * hash21(vec2(id, 2.1))) * (1.0 - 0.2 * fr);
      float da = arch(p, xc, a, b, th, floorY);
      d = min(d, da + step(p_wid, abs(xc) + a) * 10.0);
    }
  }
  return d;
}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  p.y += p_cy;
  float k = SIZE.y;
  float droot = max(web(p, 0.0), p_level - p.y);
  // The reflection: the part of each root above the water, turned over and squeezed by how deep the water is.
  float kr = max(p_kr, 0.1);
  vec2 m = vec2(p.x + 0.035 * sin(6.2831853 * (p.y * 1.3 + T)), p_level + (p_level - p.y) / kr);
  float drefl = max(web(m, 0.0), p_level - m.y) * kr + max(0.0, p.y - p_level) * 10.0;
  vec3 rgb = mix(c1, c0, smoothstep(0.0, 1.6, p.y));
  float a = fillw(droot / k, 0.1);
  // A flat style cannot paint a see-through reflection, so there it grows thinner, not fainter.
  float flatStyle = 1.0 - step(0.2, EDGE);
  drefl += (1.0 - kr) * 0.06 * flatStyle;
  float ar = fillw(drefl / k, 0.1) * mix(0.2 + 0.8 * kr, 1.0, flatStyle);
  float on = step(0.001, a);
  rgb = mix(c2, rgb, on);
  return vec4(inked(rgb, mix(-1.0, droot / 0.6, on)), max(a, ar));
}`,
});

/**
 * The water the roots stand in and the mud under it: a band from the mud line up to a wavy surface at `level`. `murk`
 * is how thick the water is (a see-through fill; 0 draws the surface and the mud only, which is all a flat style can
 * paint), c0 the water and c1 the mud.
 */
export const mangroveWater = defineShape({
  name: 'mangrove-water',
  about: 'A band of tidal water over mud, with a wavy top at a given level: c0 the water, c1 the mud, c2 the surface line.',
  params: { cy: 1.1, level: 0.5, murk: 0.4, wid: 2.4, shrink: 1 },
  thin: 'shrink',
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  p.y += p_cy;
  float k = SIZE.y;
  float wave = 0.025 * sin(6.2831853 * (p.x * 0.9 + T)) + 0.015 * sin(6.2831853 * (p.x * 2.3 - 2.0 * T));
  float top = p_shrink * (p_level + wave);
  float dx = abs(p.x) - p_wid - 0.3;
  float dmud = max(abs(p.y + 0.06 * p_shrink) - 0.07 * p_shrink, dx);
  float dwater = max(max(p.y - top, -p.y), dx);
  float fw = fillw(dwater / k, 0.3) * p_murk;
  float fm = fill(dmud / k);
  // The surface itself: a bright line along the top of the water.
  float dline = max(abs(p.y - top) - 0.035 * p_shrink, dx);
  float fl = fillw(dline / k, 0.08);
  vec3 rgb = mix(c0, c1, step(0.001, fm));
  rgb = mix(rgb, c2, step(0.001, fl));
  float ink = step(0.001, fm) * (1.0 - step(0.001, fl));
  return vec4(inked(rgb, mix(-1.0, dmud / 0.6, ink)), max(max(fw, fm), fl));
}`,
});
