// Shapes for a tea bowl seen in cross-section, a bamboo whisk over it and the foam on the tea. All distances are in
// uv units (the quad is 2 high), so an effect states them as units divided by the quad's half-size.
import { defineShape } from '../core/define.ts';

/**
 * The bowl's wall in cross-section: a half-ellipse shell with a rounded lip at each end of the rim and a small foot.
 * `rimY` is the height of the rim in uv, `w` and `h` the outer half-width and depth, `wall` the wall's thickness.
 * c0 is the glaze, c1 the lighter band near the rim.
 */
export const chasenBowl = defineShape({
  name: 'chasen-bowl',
  about: 'A tea bowl cut open: a curved wall with rounded lips and a foot. c0 the glaze, c1 the band under the rim.',
  params: { rimY: 0.3, w: 0.9, h: 0.65, wall: 0.07, foot: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, p_rimY);
  vec2 ro = vec2(p_w, p_h);
  vec2 ri = vec2(p_w - p_wall, p_h - p_wall);
  float dOut = (length(q / ro) - 1.0) * min(ro.x, ro.y);
  float dIn = (length(q / ri) - 1.0) * min(ri.x, ri.y);
  float body = max(max(dOut, -dIn), q.y);
  float lipX = p_w - p_wall * 0.5;
  float dLip = min(length(q - vec2(lipX, 0.0)), length(q - vec2(-lipX, 0.0))) - p_wall * 0.6;
  vec2 f = q - vec2(0.0, -p_h + p_foot * 0.35);
  float dFoot = max(abs(f.x) - p_w * 0.34, abs(f.y) - p_foot * 0.5);
  float d = min(min(body, dLip), dFoot);
  float band = smoothstep(-p_h * 0.34, -p_h * 0.2, q.y);
  vec3 col = mix(c0, c1, max(band, step(dLip, 0.0)));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * The tea inside the bowl, in cross-section: the liquid up to `lvl` (the level below the rim, in uv, negative) with a
 * flat oval on top for its surface. c0 the tea near the top, c1 deeper down, c2 the surface.
 */
export const chasenTea = defineShape({
  name: 'chasen-tea',
  about: 'Tea in a bowl cut open: liquid up to a level, a surface oval on top. c0 near the top, c1 in the depths, c2 the surface.',
  params: { rimY: 0.3, w: 0.9, h: 0.65, wall: 0.07, lvl: -0.08, sh: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, p_rimY);
  vec2 ri = vec2(p_w - p_wall, p_h - p_wall);
  float dIn = (length(q / ri) - 1.0) * min(ri.x, ri.y);
  float body = max(dIn, q.y - p_lvl);
  float wl = ri.x * sqrt(max(1.0 - (p_lvl * p_lvl) / (ri.y * ri.y), 0.0));
  vec2 e = q - vec2(0.0, p_lvl);
  float dTop = (length(e / vec2(wl, p_sh)) - 1.0) * p_sh;
  float d = min(body, dTop);
  float depth = clamp((p_lvl - q.y) / ri.y, 0.0, 1.0);
  vec3 col = mix(c0, c1, smoothstep(0.0, 0.9, depth));
  col = mix(col, c2, step(dTop, 0.0));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * A bamboo whisk hanging from its handle: `n` tines that fan out of the handle's foot. `splay` is 0 for a tight bundle
 * and 1 for the full fan of half-angle `fan` (radians); `curl` turns the tine tips toward the middle. The tines are cut
 * off where they would pass through the bowl wall (the bowl's own numbers) and are drawn without ink, being thin.
 * c0 the tines, c1 the handle, c2 the binding thread.
 */
export const chasenWhisk = defineShape({
  name: 'chasen-whisk',
  about: 'A tea whisk: a handle above a bundle of thin tines that fan open. c0 tines, c1 handle, c2 the binding thread.',
  params: {
    oy: 0.25, top: 0.95, len: 0.6, n: 12, splay: 0, fan: 0.8, curl: 1, wid: 0.045, hw: 0.075,
    rimY: 0.3, w: 0.9, h: 0.65, wall: 0.07,
  },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(p_n, 2.0);
  float s0 = 2.0 * p_hw * 0.9 / (n - 1.0);
  float pitch = max(p_splay * 2.0 * p_fan / (n - 1.0), 1e-4);
  float D = min(s0 / pitch, 8.0);
  vec2 a = uv - vec2(0.0, p_oy + D);
  float ang = atan(a.x, -a.y);
  float rr = length(a);
  float j = clamp(floor(ang / pitch + (n - 1.0) * 0.5 + 0.5), 0.0, n - 1.0);
  float aj = (j - (n - 1.0) * 0.5) * pitch;
  float da = ang - aj;
  float perp = rr * sin(da);
  float s = rr * cos(da) - D;
  float t = clamp(s / p_len, 0.0, 1.0);
  float off = p_curl * p_splay * sign(aj) * t * t * p_len * 0.3;
  float wT = p_wid * mix(1.0, 0.4, t);
  float dT = max(abs(perp + off) - wT * 0.5, max(-s, s - p_len));
  // The tines stop at the bowl wall: allowed above the rim or inside the bowl.
  vec2 q = uv - vec2(0.0, p_rimY);
  vec2 ri = vec2(p_w - p_wall, p_h - p_wall);
  float dIn = (length(q / ri) - 1.0) * min(ri.x, ri.y);
  dT = max(dT, min(dIn, -q.y));
  float dH = max(abs(uv.x) - p_hw, max(p_oy - uv.y, uv.y - p_top));
  float thread = step(abs(uv.y - (p_oy + 0.02)), 0.022);
  float aT = fillw(dT, 0.03);
  float aH = fill(dH);
  vec3 hc = mix(c1, c2, thread);
  vec3 col = aH >= aT ? inked(hc, dH) : mix(c0, c1, t * 0.35);
  return vec4(col, max(aT, aH));
}`,
});

/**
 * The foam on the tea, in cross-section: a dome of foam on the surface at `sy` that rises with `lvl` (0 to 1), with a
 * slow swell travelling across it (`crest`, its place in uv, and `wamp` its strength), a scalloped top of `k` bubbles
 * across (each `bub` high) and rings of small bubbles inside. c0 the pale top, c1 the base, c2 the bubble rings.
 */
export const chasenFoam = defineShape({
  name: 'chasen-foam',
  about: 'Foam on a bowl of tea, seen from the side: a scalloped dome with a travelling swell and small bubbles. c0 the pale top, c1 the base, c2 bubble rings.',
  params: { sy: -0.08, w: 0.78, hgt: 0.3, lvl: 0, crest: 0, wamp: 1, k: 8, bub: 0.03, dense: 9 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float edge = max(1.0 - (x * x) / (p_w * p_w), 0.0);
  float dome = pow(edge, 0.6);
  float g = (x - p_crest) / (p_w * 0.4);
  float swell = exp(-g * g);
  float body = p_lvl * p_hgt * dome * (0.55 + 0.6 * p_wamp * swell);
  float f = fract(x * p_k + PLAY);
  float scal = p_bub * p_lvl * sqrt(max(1.0 - (2.0 * f - 1.0) * (2.0 * f - 1.0), 0.0)) * smoothstep(0.0, 0.3, dome);
  float top = p_sy + body + scal;
  float d = max(max(uv.y - top, p_sy - 0.035 * p_lvl - uv.y), abs(x) - p_w);
  float k2 = p_dense / p_w;
  vec2 cuv = vec2(x, uv.y - p_sy) * k2;
  vec2 id = floor(cuv);
  vec2 fp = fract(cuv) - 0.5;
  float h1 = hash21(id + PLAY * 7.0);
  float h2 = hash21(id * 1.7 + 3.1);
  float rad = 0.16 + 0.2 * h2;
  float dB = (abs(length(fp - (vec2(h1, h2) - 0.5) * 0.4) - rad) - 0.04) / k2;
  float ring = fillw(dB, 0.02) * step(0.4, h1);
  vec3 base = mix(c1, c0, smoothstep(p_sy, p_sy + max(body + p_bub, 0.02), uv.y));
  vec3 col = mix(base, c2, ring * 0.75);
  return vec4(inked(col, d), fill(d));
}`,
});
