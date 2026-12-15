// A log cottage and the bird legs it walks on: the shapes of tech.slavic-myth.
import { defineShape } from '../core/define.ts';

/**
 * The cottage: log walls, a steep roof, a door, a window and a porch plank. turn (0 side-on, 1 facing the viewer) slides
 * the door from the left edge to the middle of the wall and widens it; door (0 shut, 1 flung open) swings its leaf
 * back and shows the light inside; logs is how many courses of log the wall has. The wall is painted c0, the roof and
 * the door leaf c1 and the door, window and porch c2 (the light inside and in the window is c2 pulled toward white).
 */
export const hutBody = defineShape({
  name: 'hut-body',
  about: 'A log cottage seen from the front or the side: walls with log courses, a roof, a door that opens, a lit window and a porch.',
  params: { turn: 1, door: 0, logs: 6 },
  glsl: `float box(vec2 p, vec2 c, vec2 h) {
  vec2 q = abs(p - c) - h;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 p = uv;
  float te = smoothstep(0.0, 1.0, p_turn);
  float dB = box(p, vec2(0.0, 0.0), vec2(0.62, 0.32));
  float dR = max(0.30 - p.y, (p.y - 0.80 + 0.66 * abs(p.x)) * 0.835);
  float dx = mix(-0.5, 0.0, te);
  float dw = mix(0.06, 0.17, te);
  float dP = box(p, vec2(dx, -0.35), vec2(dw + 0.14, 0.04));
  float d = min(min(dB, dR), dP);
  // Walls: courses of log, each with a darker seam under it.
  float course = fract((p.y + 0.32) * p_logs / 0.64);
  vec3 col = mix(c0, c1, 0.3 * smoothstep(0.82, 0.9, course));
  // Roof.
  float roofed = step(dR, dB - 0.0) * step(0.28, p.y);
  col = mix(col, c1, roofed);
  float shingle = fract((p.y - 0.3) * 6.0 + abs(p.x) * 2.0);
  col = mix(col, mix(c1, c0, 0.25), roofed * 0.5 * step(0.8, shingle));
  // Porch plank.
  col = mix(col, c2, step(dP, 0.0) * step(0.0, dB));
  // The door: shut it is a darker plank, open its leaf folds to the hinge and the light of the room shows.
  float dD = box(p, vec2(dx, -0.1), vec2(dw, 0.22));
  float leafW = max(0.025, dw * 2.0 * (1.0 - 0.85 * p_door));
  float dL = box(p, vec2(dx - dw + 0.5 * leafW, -0.1), vec2(0.5 * leafW, 0.22));
  vec3 lit = mix(c2, vec3(1.0), 0.65);
  vec3 doorCol = mix(mix(c2, c1, 0.45), lit, smoothstep(0.0, 0.35, p_door));
  col = mix(col, doorCol, step(dD, 0.0));
  col = mix(col, mix(c2, c1, 0.5), step(dL, 0.0) * step(dD, 0.0) * step(0.001, p_door));
  // The window beside the door.
  float dWin = box(p, vec2(mix(0.5, 0.4, te), 0.08), vec2(mix(0.03, 0.09, te), 0.09));
  col = mix(col, lit, step(dWin, 0.0));
  return vec4(inked(col, d), fill(d));
}`,
  thin: '',
});

/**
 * Two bird legs from the hips down: thigh, a knee that bends backward, shin, and a foot of toes. liftA and liftB (0
 * planted, 1 raised) lift the left and the right foot, which also swings forward as it rises. width is the shin's
 * thickness as a share of the quad's half-size. All of it is c0.
 */
export const hutLegs = defineShape({
  name: 'hut-legs',
  about: 'A pair of scaly bird legs with backward knees and clawed feet, each foot liftable.',
  params: { liftA: 0, liftB: 0, width: 0.06 },
  glsl: `float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
float leg(vec2 p, float s, float lift, float w) {
  vec2 hip = vec2(s * 0.3, 0.72);
  vec2 ank = vec2(s * 0.34 + 0.12 * lift, -0.6 + 0.4 * lift);
  vec2 knee = mix(hip, ank, 0.5) + vec2(-0.2 - 0.1 * lift, 0.0);
  float d = seg(p, hip, knee) - w * 1.5;
  d = min(d, seg(p, knee, ank) - w);
  d = min(d, seg(p, ank, ank + vec2(0.3, -0.16)) - w * 0.7);
  d = min(d, seg(p, ank, ank + vec2(0.17, -0.2)) - w * 0.7);
  d = min(d, seg(p, ank, ank + vec2(-0.05, -0.2)) - w * 0.7);
  d = min(d, seg(p, ank, ank + vec2(-0.24, -0.1)) - w * 0.7);
  return d;
}
vec4 shape(vec2 uv) {
  float w = max(p_width, PIXEL * 1.2);
  float d = min(leg(uv, -1.0, p_liftA, w), leg(uv, 1.0, p_liftB, w));
  return vec4(inked(c0, d), fill(d));
}`,
  thin: '',
});
