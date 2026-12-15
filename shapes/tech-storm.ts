// Shapes for a storm cloud with a flat anvil top. The cloud and the seam that lights it are two shapes, so a game can
// recolour, retime or hide either; both read the same anvil height and flash from the effect.
import { defineShape } from '../core/define.ts';

/**
 * A thunderhead seen from the side: a wide dark base, a billowing tower and a flat anvil slab at the top that overhangs
 * on both sides. c0 is the body, c1 the light on its upward faces, c2 the charge that tints the underside and, in a
 * flash, floods the whole mass. `phase` is the position in the cycle in whole cycles: the billows swell round once per
 * cycle, so a loop joins. `build` (0 to 1) charges the underside before a flash; `flash` (0 to 1) lights the mass.
 * `ay` is the height of the anvil's centre in uv units.
 */
export const stormCloud = defineShape({
  name: 'storm-cloud',
  about: 'A thunderhead with a flat anvil top that swells, charges under the anvil and floods with light in a flash.',
  params: { ay: 0.4, turb: 1, lit: 1, charge: 1, flash: 0, build: 0, phase: 0 },
  glsl: `float stormSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float stormBody(vec2 p, float a) {
  float ay = p_ay;
  vec2 w = 0.2 * vec2(cos(a), sin(a));
  float n = fbm(p * 1.9 + w + vec2(PLAY * 17.0, 0.0));
  // The anvil: flat on top, bellied underneath, thin at the tips.
  float ry = mix(0.2, 0.11, step(0.0, p.y - ay));
  vec2 q = (p - vec2(0.0, ay)) / vec2(0.95, ry);
  float dSlab = (length(q) - 1.0) * ry;
  // The tower, widening upward.
  float top = ay - 0.04;
  float cy = (top - 0.55) * 0.5;
  float hy = (top + 0.55) * 0.5;
  float r = mix(0.4, 0.5, clamp((p.y + 0.55) / (ay + 0.55), 0.0, 1.0));
  vec2 bq = vec2(abs(p.x) - r + 0.1, abs(p.y - cy) - hy + 0.1);
  float dCol = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - 0.1;
  // The wide base.
  vec2 bs = (p - vec2(0.0, -0.64)) / vec2(0.7, 0.16);
  float dBase = (length(bs) - 1.0) * 0.17;
  // Billows on the tower's sides.
  float h0 = ay + 0.55;
  float dLobe = 1e3;
  dLobe = min(dLobe, length(p - vec2(-0.44, -0.55 + 0.28 * h0)) - 0.2);
  dLobe = min(dLobe, length(p - vec2(0.46, -0.55 + 0.45 * h0)) - 0.22);
  dLobe = min(dLobe, length(p - vec2(-0.5, -0.55 + 0.66 * h0)) - 0.2);
  dLobe = min(dLobe, length(p - vec2(0.42, -0.55 + 0.84 * h0)) - 0.17);
  float d = stormSmin(stormSmin(dSlab, dCol, 0.12), stormSmin(dBase, dLobe, 0.1), 0.14);
  return d + (n - 0.5) * 0.2 * p_turb;
}
vec4 shape(vec2 uv) {
  float a = 6.2831853 * p_phase;
  float d = stormBody(uv, a);
  float e = 0.035;
  vec2 L = normalize(vec2(-0.4, 0.9));
  float toLight = (stormBody(uv + L * e, a) - d) / e;
  float toFloor = (stormBody(uv - vec2(0.0, e), a) - d) / e;
  float inside = clamp(-d / 0.28, 0.0, 1.0);
  float wisp = fbm(uv * 5.5 + vec2(cos(a), sin(a)) * 0.3 + PLAY * 9.0);

  float flatLook = 1.0 - smoothstep(0.05, 0.4, EDGE);
  float rim = 1.0 - inside;
  float lt = smoothstep(-0.15, 0.9, toLight) * rim * rim + (wisp - 0.5) * 0.5 * (0.4 + 0.6 * inside);
  lt = clamp(lt * p_lit, 0.0, 1.0);
  lt = mix(lt, floor(lt * 3.0 + 0.5) / 3.0, flatLook);
  vec3 col = mix(c0, c1, lt);

  // Charge gathers on the underside of the anvil and the tower's belly, then the whole mass lights.
  float under = smoothstep(0.1, 0.8, toFloor) * rim;
  float ch = under * (0.18 + 0.5 * p_build + 0.7 * p_flash) * p_charge * (0.6 + 0.8 * wisp);
  ch = mix(ch, step(0.35, ch) * 0.85, flatLook);
  col = mix(col, c2, clamp(ch, 0.0, 1.0));
  float fl = p_flash * (0.3 + 0.7 * wisp) * (0.45 + 0.55 * inside);
  fl = mix(fl, step(0.3, fl) * min(1.0, p_flash * 1.4), flatLook);
  col = mix(col, c2, clamp(fl, 0.0, 1.0));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * The seam: a jagged bright line along the underside of the anvil, with one fork running down, drawn only while
 * `flash` is above zero and as thick as the flash is strong. `pick` chooses its path (a new one for each flash).
 * c0 is its hot centre, c1 its edge. `y` is its height in uv units, `cx` the middle of its run.
 */
export const stormSeam = defineShape({
  name: 'storm-seam',
  about: 'A jagged lightning seam across the underside of a cloud, with a fork, that exists only during a flash.',
  params: { y: 0.3, cx: 0, width: 0.07, flash: 0, pick: 0 },
  glsl: `float stormSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
float stormY(float x, float s) {
  return p_y + 0.12 * (vnoise(vec2(x * 4.0 + s, s)) - 0.5) + 0.04 * (vnoise(vec2(x * 13.0 - s, s * 1.3)) - 0.5);
}
vec4 shape(vec2 uv) {
  float s = p_pick * 13.7 + PLAY * 31.0;
  float x = uv.x - p_cx;
  float taper = 1.0 - smoothstep(0.35, 0.78, abs(x));
  float w = p_width * 0.5 * p_flash * taper;
  float dMain = abs(uv.y - stormY(uv.x, s)) * 0.8 - w;
  // One fork, leaving the seam at a point of its run and running down in three kinks.
  float bx = p_cx + (hash21(vec2(s, 3.0)) - 0.5) * 0.7;
  float sg = hash21(vec2(s, 5.0)) > 0.5 ? 1.0 : -1.0;
  vec2 b0 = vec2(bx, stormY(bx, s));
  vec2 b1 = b0 + vec2(sg * 0.07, -0.13);
  vec2 b2 = b1 + vec2(-sg * 0.04, -0.12);
  vec2 b3 = b2 + vec2(sg * 0.08, -0.14);
  float dFork = min(stormSeg(uv, b0, b1), min(stormSeg(uv, b1, b2), stormSeg(uv, b2, b3))) - w * 0.7;
  float d = min(dMain, dFork);
  float t = clamp(max(d, 0.0) / max(w, 0.002) + 0.2 * smoothstep(0.0, w, abs(uv.y - stormY(uv.x, s))), 0.0, 1.0);
  float bloom = EDGE * 0.6 * halo(max(d, 0.0), w * 3.0 + 0.03) * step(0.02, p_flash) * taper;
  float on = step(0.02, p_flash);
  return vec4(mix(c0, c1, t), max(fill(d), bloom) * on);
}`,
});
