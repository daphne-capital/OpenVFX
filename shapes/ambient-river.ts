// River shapes for ambient.amazonian: a fan of silver ripples and a dugout canoe seen from above.
import { defineShape } from '../core/define.ts';

/**
 * A fan of concentric thin arcs opening toward +x from the centre, the front arc at `radius` and up to five behind it
 * (`rings`), each fainter and `gap` closer in. `spread` is the fan's half-angle in radians. The arcs fade out toward
 * the fan's two edges. c0 is the front arc, c1 the inner ones. radius and width are fractions of the quad's half-size.
 * Thin lines are not inked, so they keep their colour in themes that outline every edge.
 */
export const rippleFan = defineShape({
  name: 'ripple-fan',
  about: 'Concentric thin arcs fanning out from a point toward +x, like ripples from a paddle: the front arc c0, the ones behind it c1.',
  params: { radius: 0.8, width: 0.06, spread: 0.9, rings: 3, gap: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = abs(atan(uv.y, uv.x));
  float cover = 1.0 - smoothstep(p_spread - 0.35, p_spread, ang);
  float cov = 0.0;
  vec3 col = c0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_rings);
    float ri = p_radius * (1.0 - fi * p_gap);
    float di = abs(r - ri) - p_width * 0.5;
    float ci = fillw(di, p_width) * on * (1.0 - 0.2 * fi);
    col = mix(col, mix(c0, c1, clamp(fi / 2.0, 0.0, 1.0)), step(cov, ci) * step(0.01, ci));
    cov = max(cov, ci);
  }
  return vec4(col, cov * cover);
}`,
});

/**
 * A dugout canoe from above, bow toward +x: a long hull pointed at both ends with a lit rim, a darker hollow and a
 * paddler's hump. c0 is the hull (pushed toward the theme's ink by `dim`), c1 the rim, c2 the warm first light along
 * the bow, `light` 0..1 how much of it. The quad's half-size is the canoe's half-length / 0.9.
 */
export const dugout = defineShape({
  name: 'dugout',
  about: 'A dugout canoe seen from above, bow toward +x, with a lit rim and first light on the bow.',
  params: { dim: 0.55, light: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float t = clamp(abs(x) / 0.9, 0.0, 1.0);
  float hw = 0.2 * pow(1.0 - t * t, 0.6);
  float d = max(abs(uv.y) - hw, abs(x) - 0.9);
  vec3 hull = mix(c0, INK, p_dim);
  float hollow = fillw(d + 0.045, 0.1);
  hull = mix(hull, mix(c0, INK, 0.85), hollow * 0.6);
  float rim = fillw(abs(d + 0.03) - 0.014, 0.04);
  hull = mix(hull, c1, rim * 0.85);
  float hump = fillw(length(vec2((x + 0.12) * 0.8, uv.y)) - 0.09, 0.1);
  hull = mix(hull, mix(c0, INK, 0.2), hump * hollow);
  hull = mix(hull, c2, p_light * 0.55 * smoothstep(0.1, 0.9, x));
  return vec4(inked(hull, d), fill(d));
}`,
});
