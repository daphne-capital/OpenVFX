// Shapes for nature.savanna: a flat-topped acacia tree drawn as a silhouette, the warm light that wraps its edge, and
// the haze round a low sun. The tree is one signed distance (a flat canopy of two tiers, a thin leaning trunk, two
// branches and a mound of grass) shared by the silhouette and the rim light, so the light always hugs the shape.
import { defineShape } from '../core/define.ts';

/**
 * The tree's signed distance in uv units (negative inside). w and h are the canopy's half-width and half-thickness, cy
 * its height, lean the trunk's lean, rag the scallop of the canopy's edge and ph a per-play phase for those scallops.
 * The ground is at uv y = -0.8 and the trunk stands on it.
 */
const TREE = `float aSeg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * t) - mix(ra, rb, t);
}
float aSmin(float a, float b, float k) {
  float m = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, m) - k * m * (1.0 - m);
}
float acacia(vec2 uv, float w, float h, float cy, float lean, float rag, float ph) {
  vec2 q = uv - vec2(lean * 0.5, cy);
  float top = aSeg(q, vec2(-(w - h), 0.0), vec2(w - h, 0.0), h, h);
  float lo1 = aSeg(q, vec2(-w * 0.66, -h * 1.5), vec2(-w * 0.18, -h * 1.3), h * 0.62, h * 0.62);
  float lo2 = aSeg(q, vec2(w * 0.2, -h * 1.25), vec2(w * 0.72, -h * 1.55), h * 0.58, h * 0.58);
  float d = aSmin(aSmin(top, lo1, 0.04), lo2, 0.04);
  vec2 base = vec2(0.0, -0.8);
  vec2 tip = vec2(lean * 0.5, cy - h * 0.6);
  float trunk = aSeg(uv, base, tip, 0.055, 0.03);
  vec2 fork = mix(base, tip, 0.5);
  float b1 = aSeg(uv, fork, vec2(-w * 0.5, cy - h * 0.8), 0.024, 0.012);
  float b2 = aSeg(uv, fork, vec2(w * 0.55, cy - h * 0.7), 0.024, 0.012);
  float mound = aSeg(vec2(uv.x, (uv.y + 0.83) * 2.4), vec2(-0.4, 0.0), vec2(0.4, 0.0), 0.12, 0.12) / 2.4;
  float limbs = aSmin(aSmin(trunk, b1, 0.03), b2, 0.03);
  d = aSmin(d, limbs, 0.05);
  d = aSmin(d, mound, 0.05);
  // Scallops: tufts of leaves along the edge of the canopy, steady across the play.
  d += rag * 0.045 * (0.5 * sin(q.x * 23.0 + ph) + 0.3 * sin(q.x * 41.0 + ph * 2.3) + 0.2 * sin(q.y * 37.0 + ph * 3.1));
  return d;
}
// How much the edge at uv faces the sun: 1 where its outward direction points at it, near 0 on the far side, and
// stronger the nearer the sun is. A backlit tree glows most round the part of it nearest the sun.
float sunward(vec2 uv, float d, vec2 sun, float w, float h, float cy, float lean, float rag, float ph) {
  float e = 0.012;
  vec2 n = normalize(vec2(acacia(uv + vec2(e, 0.0), w, h, cy, lean, rag, ph) - d, acacia(uv + vec2(0.0, e), w, h, cy, lean, rag, ph) - d) + 1e-5);
  vec2 s = sun - uv;
  float facing = clamp(dot(n, s / max(length(s), 1e-3)), 0.0, 1.0);
  return mix(0.3, 1.0, facing) * (0.55 + 0.45 * exp(-length(s) * 1.6));
}`;

/**
 * The tree as a black shape: c0 darkened by `dim` is its body, and along the edge that faces the sun a thin line of c1
 * (`lit`, `edge` wide) shows. With lit at 0 the edge is a plain crisp cut-out.
 */
export const acaciaCrown = defineShape({
  name: 'acacia-crown',
  about: 'A flat-topped acacia tree as a silhouette: c0 darkened by dim, a thin line of c1 on the edge facing the sun (sx, sy).',
  params: { w: 0.68, h: 0.13, cy: 0.3, lean: 0, rag: 0.5, sx: 0.5, sy: 0.6, lit: 0, edge: 0.03, dim: 0.08 },
  glsl: `${TREE}
vec4 shape(vec2 uv) {
  float ph = PLAY * 6.2831853;
  float d = acacia(uv, p_w, p_h, p_cy, p_lean, p_rag, ph);
  float edge = max(p_edge, PIXEL * 1.5);
  float inner = EDGE > 0.2 ? smoothstep(-edge, 0.0, d) : step(-edge, d);
  float lit = p_lit * inner * sunward(uv, d, vec2(p_sx, p_sy), p_w, p_h, p_cy, p_lean, p_rag, ph);
  vec3 body = c0 * p_dim;
  return vec4(inked(mix(body, c1, clamp(lit, 0.0, 1.0)), d), fillw(d, 0.2));
}`,
});

/**
 * The glow that wraps the tree, drawn behind it: a band hugging the edge, hot (c0) at the edge, c1 further out and c2
 * at its outer fringe, widest on the side nearest the sun. In soft themes a halo spreads beyond the band; in flat ones
 * the band is a clean opaque outline of the tree.
 */
export const acaciaRim = defineShape({
  name: 'acacia-rim',
  about: 'The light round an acacia silhouette, drawn behind it: c0 at the edge, c1 then c2 outward, widest toward the sun (sx, sy).',
  params: { w: 0.68, h: 0.13, cy: 0.3, lean: 0, rag: 0.5, sx: 0.5, sy: 0.6, rim: 0.05, heat: 0, bloom: 1 },
  glsl: `${TREE}
vec4 shape(vec2 uv) {
  float ph = PLAY * 6.2831853;
  float d = acacia(uv, p_w, p_h, p_cy, p_lean, p_rag, ph);
  float near = sunward(uv, d, vec2(p_sx, p_sy), p_w, p_h, p_cy, p_lean, p_rag, ph);
  float wd = max(p_rim * near, PIXEL * 1.5);
  float x = clamp(d / max(wd, 0.001), 0.0, 1.0);
  float hot = clamp(x * 1.6 + p_heat * 0.45, 0.0, 1.0);
  vec3 col = mix(mix(c0, c1, smoothstep(0.0, 0.7, hot)), c2, smoothstep(0.55, 1.0, hot));
  float band = fillw(d - wd, 0.3);
  float glowA = EDGE * p_bloom * 0.8 * halo(max(d, 0.0), wd * 3.2 + 0.03) * near;
  return vec4(col, max(band, glowA));
}`,
});

/**
 * Haze round the low sun at (sx, sy): a smooth warm glow in soft themes (c0 inside, c1 outside), and in flat themes two
 * clean rings round the sun, which need no see-through paint.
 */
export const sunHaze = defineShape({
  name: 'sun-haze',
  about: 'Warm haze round the low sun at (sx, sy): c0 near the sun, c1 farther out; two clean rings in flat themes.',
  params: { sx: 0.5, sy: 0.4, radius: 0.8, squash: 0.6, ring: 0.035 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(p_sx, p_sy)) * vec2(1.0, 1.0 / p_squash);
  float r = length(q) / max(p_radius, 0.01);
  vec3 col = mix(c0, c1, smoothstep(0.1, 0.95, r));
  float soft = pow(clamp(1.0 - r, 0.0, 1.0), 2.0) * 0.9;
  float w = max(p_ring, PIXEL * 1.5);
  float rings = max(stroke(r - 0.62, w / p_radius), stroke(r - 0.9, w / p_radius));
  return vec4(col, EDGE > 0.2 ? soft : rings);
}`,
});
