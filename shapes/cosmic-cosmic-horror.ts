// Shapes for the endless staircase: a spiral stair of planks round a newel post, and the door it keeps arriving at.
// Colours come only from c0, c1 and c2 (the layer's colour roles).
import { defineShape } from '../core/define.ts';

/**
 * A spiral staircase seen from the side and a little above: planks that run out from a newel post, each a step
 * higher and turned a further twist round. `shift` is how many steps the whole stair has been climbed; every step
 * moves along the spiral, the lowest fades out and a new one fades in at the top, so a whole number of steps of shift
 * looks exactly like none and a looping layer closes. Draws 8 planks at most, so it holds `count` of them in sight.
 */
export const spiralStair = defineShape({
  name: 'spiral-stair',
  about: 'A spiral stair round a newel post: c0 plank tops, c1 the post, tips and the lit step, c2 the plank sides. shift climbs it, a whole number of steps looks unchanged.',
  params: { count: 6, shift: 0, twist: 0.75, radius: 0.75, tread: 1, post: 0.035, flash: 0, phase: 0.6 },
  glsl: `
// x: distance to the segment a to b, y: how far along it the nearest point is (0 at a, 1 at b).
vec2 stairSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}
vec4 shape(vec2 uv) {
  float n = clamp(p_count, 3.0, 8.0);
  float dPost = max(abs(uv.x) - p_post, abs(uv.y) - 0.8);
  float dBall = length(uv - vec2(0.0, 0.82)) - p_post * 2.4;
  float dPostAll = min(dPost, dBall);
  vec3 col = c1;
  float cover = fillw(dPostAll, 0.05);
  float dOut = dPostAll;
  float bestDep = cover > 0.5 ? 0.0 : -2.0;
  for (int i = 0; i < 8; i++) {
    float s = mod(float(i) - p_shift, 8.0);
    float vis = smoothstep(0.0, 0.8, s) * (1.0 - smoothstep(n - 1.0, n, s));
    float a = s * p_twist + p_phase;
    float dep = sin(a);
    float y = -0.62 + 1.24 * s / n;
    vec2 pa = vec2(0.0, y);
    vec2 pb = vec2(p_radius * cos(a), y - 0.38 * p_radius * dep);
    float th = p_tread * (0.05 + 0.025 * dep) * vis;
    vec2 top = stairSeg(uv, pa, pb);
    vec2 side = stairSeg(uv, pa - vec2(0.0, 0.05), pb - vec2(0.0, 0.05));
    // Wedges: a plank is narrow at the post and broad at its outer end.
    float dTop = top.x - th * (0.5 + 0.7 * top.y);
    float dSide = side.x - th * (0.5 + 0.7 * side.y);
    float d = min(dTop, dSide);
    float cov = fillw(d, 0.06) * vis;
    float lightness = 0.5 + 0.5 * dep;
    vec3 topCol = mix(c0 * 0.55, c0, lightness);
    vec3 sideCol = c2 * (0.6 + 0.4 * lightness);
    vec3 plank = mix(sideCol, topCol, step(dTop, dSide));
    plank = mix(plank, c1, smoothstep(0.78, 1.0, top.y) * (0.35 + 0.5 * lightness));
    plank = mix(plank, c1, p_flash * (1.0 - smoothstep(0.4, 1.8, s)) * 0.8);
    if (cov > 0.02 && dep >= bestDep) {
      bestDep = dep;
      col = plank;
      dOut = d;
    }
    cover = max(cover, cov);
  }
  return vec4(inked(col, dOut), cover);
}`,
});

/**
 * A door set in an arched frame. `open` swings its leaf back from the left and lets the light behind it out: c0 is the
 * frame, c2 the leaf, c1 the light, which also spills a halo outside the frame in soft themes.
 */
export const eerieDoor = defineShape({
  name: 'eerie-door',
  about: 'An arched door: c0 frame, c2 the leaf, c1 the light behind it. open 0 is shut, 1 is thrown open onto light.',
  params: { open: 0, frame: 0.12, bloom: 1 },
  glsl: `vec4 shape(vec2 uv0) {
  vec2 uv = uv0 * 1.45;
  float rect = max(abs(uv.x) - 0.6, max(uv.y - 0.2, -0.85 - uv.y));
  float arch = length(uv - vec2(0.0, 0.2)) - 0.6;
  float dOut = min(rect, arch);
  float dIn = dOut + p_frame;
  float inside = 1.0 - smoothstep(-0.015, 0.015, dIn);
  float leafEdge = -0.5 + 1.0 * (1.0 - clamp(p_open, 0.0, 1.0) * 0.92);
  float leaf = step(uv.x, leafEdge);
  float glowAcross = 0.45 + 0.55 * (1.0 - clamp(abs(uv.x) / 0.6, 0.0, 1.0));
  vec3 light = mix(c0, c1, glowAcross);
  vec3 door = mix(light, c2 * (0.5 + 0.25 * (uv.y + 0.85)), leaf);
  vec3 col = mix(c0, door, inside);
  float knob = 1.0 - smoothstep(0.0, 0.02, length(uv - vec2(leafEdge - 0.12, -0.1)) - 0.045);
  col = mix(col, c1, knob * leaf * inside);
  float spill = EDGE * 0.6 * p_bloom * clamp(p_open, 0.0, 1.0) * halo(max(dOut, 0.0), 0.5);
  float a = max(fill(dOut), spill);
  return vec4(mix(c1, inked(col, dOut), step(dOut, 0.0)), a);
}`,
});
