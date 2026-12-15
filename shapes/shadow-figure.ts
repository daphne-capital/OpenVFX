// Shapes for a shadow that comes loose from its owner: a standing figure that can lie flat, stretch and walk, the lit
// doorway it left, and the wedge of light that spills from the doorway across the floor.
import { defineShape } from '../core/define.ts';

/**
 * A figure in silhouette, drawn from joint angles so the effect can stand it up, stretch it and walk it.
 * Angles are in radians measured from straight down, positive toward +x (the way it walks): 0 hangs, 1.57 points
 * forward, 3.14 points up. `lie` (0 upright, 1 flat on the floor with its head toward +x) lays the whole figure down,
 * its body sinking to the floor line. `lean` bows the upper body forward. `melt` (0..1) crumbles the figure into ragged
 * flecks from its edge inward, solid in every theme. The standing figure is about 1.56 tall in uv, feet at -0.8.
 * c0 is the body, c1 the rim light along its edge; c2 is unused.
 */
export const shadowFigure = defineShape({
  name: 'shadow-figure',
  about: 'A silhouette figure from joint angles: legs, arms, lean, lying down and crumbling away. c0 body, c1 rim light.',
  params: {
    lie: 0, lean: 0, armA: 0.12, armB: -0.12, legA: 0.1, legB: -0.1, bendA: 0, bendB: 0,
    melt: 0, girth: 1, rim: 0.05, halo: 1,
  },
  glsl: `vec2 figDir(float a) { return vec2(sin(a), -cos(a)); }
// Rotate v by a, clockwise seen with y up: (0, 1) leans toward +x.
vec2 figLean(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c + v.y * s, -v.x * s + v.y * c); }
// A tapered capsule from a to b, radius ra at a and rb at b: negative inside.
float figSeg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float figLeg(vec2 p, vec2 hip, float a, float bend, float g) {
  vec2 knee = hip + figDir(a) * 0.34;
  vec2 ankle = knee + figDir(a - bend) * 0.34;
  float d = figSeg(p, hip, knee, 0.085 * g, 0.062 * g);
  d = min(d, figSeg(p, knee, ankle, 0.062 * g, 0.042 * g));
  return min(d, figSeg(p, ankle, ankle + vec2(0.1, -0.004), 0.04 * g, 0.032 * g));
}
float figArm(vec2 p, vec2 sh, float a, float g) {
  vec2 elbow = sh + figDir(a) * 0.27;
  vec2 hand = elbow + figDir(a + 0.22) * 0.25;
  float d = figSeg(p, sh, elbow, 0.052 * g, 0.042 * g);
  d = min(d, figSeg(p, elbow, hand, 0.042 * g, 0.034 * g));
  return min(d, length(p - hand) - 0.05 * g);
}
vec4 shape(vec2 uv) {
  // Lay the figure down: rotate it about the middle of its body and sink that to the floor line.
  // The quad is 1.35 times the figure's own space, so the rim glow and a figure half way up are never cut off.
  uv = uv * 1.35 + vec2(0.0, -0.1);
  float ang = -p_lie * 1.5707963;
  vec2 q = uv - vec2(0.0, -0.74 * p_lie);
  float c = cos(ang), s = sin(ang);
  q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
  float g = p_girth * 1.45;
  vec2 hip = vec2(0.0, -0.12);
  vec2 sh = hip + figLean(vec2(0.0, 0.52), p_lean);
  vec2 neck = hip + figLean(vec2(0.0, 0.6), p_lean);
  vec2 head = hip + figLean(vec2(0.012, 0.76), p_lean);
  float d = figSeg(q, hip, sh, 0.092 * g, 0.105 * g);
  d = min(d, figSeg(q, sh, neck, 0.04 * g, 0.03 * g));
  d = min(d, length(q - head) - 0.14 * g);
  d = min(d, figLeg(q, hip, p_legA, p_bendA, g));
  d = min(d, figLeg(q, hip, p_legB, p_bendB, g));
  d = min(d, figArm(q, sh + vec2(0.0, -0.02), p_armA, g));
  d = min(d, figArm(q, sh + vec2(0.0, -0.02), p_armB, g));
  // Crumbling: the edge is eaten away by a noise that grows with melt, thin parts first, until nothing is left.
  float n = vnoise(uv * 7.0 + vec2(PLAY * 31.0, 3.7));
  d += p_melt * (0.15 * g + 0.2 * n);
  float body = fill(d);
  // The rim light hugs the inside of the edge; in soft styles it also glows a little past it, so a dark body still
  // reads over a dark background.
  float rimMix = smoothstep(-p_rim, 0.0, d);
  float spill = EDGE * 0.7 * p_halo * halo(max(d, 0.0), 0.11);
  float a = max(body, spill * (1.0 - p_melt));
  vec3 rgb = mix(c0, c1, rimMix);
  return vec4(inked(rgb, d), a);
}`,
});

/**
 * A lit doorway seen from the front: a rounded panel of light, c1 hot in the middle and c0 toward its edges, in a
 * frame of c2. `open` (0..1) is how wide the opening is, so it can swing shut; `w` and `h` are its half-size as
 * fractions of the quad. In soft styles a glow leaks past the frame.
 */
export const doorLight = defineShape({
  name: 'shadow-shadow-play-door-light',
  about: 'A lit doorway: a panel of light in a frame, c1 hot in the middle, c0 at the edge, c2 the frame. open closes it.',
  params: { w: 0.62, h: 0.84, open: 1, frame: 0.06, glow: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float hw = max(p_w * p_open, 0.0);
  vec2 q = abs(uv - vec2(0.0, 0.0)) - vec2(hw, p_h) + 0.1;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.1;
  float lit = fill(d + p_frame);
  float frame = fill(d) * (1.0 - lit);
  float mid = 1.0 - smoothstep(0.0, max(hw, 0.05), abs(uv.x));
  float up = smoothstep(-p_h, p_h, uv.y);
  vec3 panel = mix(c0, c1, clamp(mid * (0.55 + 0.45 * up), 0.0, 1.0));
  vec3 rgb = mix(c2, panel, lit);
  float leak = EDGE * 0.6 * p_glow * halo(max(d, 0.0), 0.24);
  float a = max(fill(d), leak * step(0.02, p_open));
  return vec4(inked(rgb, d), a * step(0.02, p_open));
}`,
});

/**
 * Light spilled from a doorway across the floor: a wedge opening away from the quad's left edge, along +x. c0 is the
 * bright end near the door, c1 the far end. In soft styles it fades along its length; flat styles draw it solid.
 * `reach` is its length as a share of the quad, `spread` how much wider it gets, `open` 0..1 shuts it.
 */
export const lightSpill = defineShape({
  name: 'light-spill',
  about: 'A wedge of light on the floor opening away from the left edge, c0 bright at the door and c1 at the far end.',
  params: { reach: 0.9, spread: 0.55, open: 1, half: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float x = (uv.x + 1.0) / max(p_reach, 0.05) * 0.5;
  float hh = (p_half + p_spread * clamp(x, 0.0, 1.0)) * p_open;
  float dy = abs(uv.y) - hh;
  float dx = max(-x, x - 1.0) * p_reach;
  float d = max(dy, dx);
  float along = clamp(x, 0.0, 1.0);
  float fade = mix(1.0, 1.0 - 0.85 * along * along, step(0.2, EDGE));
  vec3 rgb = mix(c0, c1, along);
  return vec4(rgb, fill(d) * fade * step(0.02, p_open));
}`,
});
