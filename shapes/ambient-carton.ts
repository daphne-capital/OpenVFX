// Shapes for the packing-tape effect: a cardboard carton seen from above with two flaps that fold shut, and a
// hand tape dispenser. Both are plain distance fields coloured only by c0, c1 and c2.
import { defineShape } from '../core/define.ts';

/**
 * A carton seen from above: two flaps hinged on the top and bottom edges of an open mouth. `fold` runs from 0
 * (flaps splayed out flat) through 0.4 (standing upright, only a line) to 1 (flaps shut, meeting at a thin seam).
 */
export const carton = defineShape({
  name: 'carton',
  about: 'A carton from above with two flaps. c0 the flaps, c1 the inside of the mouth and the creases. fold 0 open, 1 shut.',
  params: { w: 0.72, h: 0.56, fold: 0, seam: 0.03 },
  glsl: `float sdBoxC(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  float w = p_w;
  float h = p_h;
  // Cosine of the flap's angle: -0.5 splayed out, 0 upright, 1 shut. The free edge sits that far from the hinge.
  float cs = mix(-0.5, 1.0, clamp(p_fold, 0.0, 1.0));
  float len = h - p_seam;
  float yf = h - len * cs;
  vec2 pp = vec2(uv.x, abs(uv.y));
  // Seen at a slant, a raised flap looks a little narrower at its free edge.
  float lean = 1.0 - 0.1 * (1.0 - clamp(p_fold, 0.0, 1.0));
  float thick = max(0.5 * abs(h - yf), 0.03);
  float dF = sdBoxC(pp - vec2(0.0, 0.5 * (yf + h)), vec2(w * lean, thick));
  float dB = sdBoxC(uv, vec2(w, h));
  float d = min(dB, dF);
  // Inside the mouth is the deeper shade; the flaps are the board's own colour.
  float onFlap = 1.0 - smoothstep(-0.012, 0.012, dF);
  vec3 mouth = c1 * 0.55;
  // A crease along the hinge and a faint line of flute on each flap.
  float hinge = abs(pp.y - h) - 0.012;
  float flute = abs(fract(uv.x * 5.0 + 0.5) - 0.5) * 2.0;
  vec3 flap = c0 * (1.0 - 0.07 * step(0.82, flute));
  // The board shades toward the deeper colour at the hinge, and a shipping label sits on the upper flap.
  flap = mix(flap, c1, 0.55 * (1.0 - smoothstep(0.0, 0.5 * h, abs(pp.y - h))));
  flap = mix(flap, c1 * 0.8, (1.0 - smoothstep(0.0, 0.02, hinge)) * onFlap);
  float dLab = sdBoxC(uv - vec2(-0.5 * w, 0.5 * (yf + h)), vec2(0.22 * w, max(0.55 * thick, 0.02)));
  flap = mix(flap, c2, (1.0 - smoothstep(-0.008, 0.008, dLab)) * step(0.0, uv.y) * 0.9);
  vec3 col = mix(mouth, flap, onFlap);
  // A line where the flap meets the open mouth.
  float edgeLine = 1.0 - smoothstep(0.0, 0.02, abs(dF) - 0.006);
  col = mix(col, c1 * 0.6, edgeLine * 0.7 * step(0.0, dB * -1.0));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * A hand tape dispenser seen at a slant: a reel in a frame, a handle and a roller. The roller's foot is at
 * (0, -0.7), where the tape goes down. c0 the frame, c1 the reel of tape, c2 its hub.
 */
export const tapeGun = defineShape({
  name: 'tape-gun',
  about: 'A tape dispenser: frame c0, reel c1, hub c2. The roller foot is at uv (0, -0.7).',
  params: { lean: 0 },
  glsl: `float sdSegC(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * t);
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  vec2 foot = vec2(0.0, -0.7);
  vec2 hub = vec2(-0.05, 0.05);
  float dFoot = length(q - foot) - 0.1;
  float dArm = sdSegC(q, foot, hub + vec2(0.04, -0.2)) - 0.07;
  float dHandle = sdSegC(q, hub + vec2(0.12, 0.1), vec2(0.55, 0.78 + p_lean)) - 0.11;
  float rr = length(q - hub);
  float dReel = abs(rr - 0.3) - 0.14;
  float dFrame = min(min(dFoot, dArm), dHandle);
  float dAll = min(dFrame, dReel);
  float onReel = 1.0 - smoothstep(-0.012, 0.012, dReel);
  float onHub = 1.0 - smoothstep(0.07, 0.1, rr);
  vec3 col = mix(c0, c1, onReel);
  col = mix(col, c2, onHub * (1.0 - onReel) * 0.0 + onHub);
  float dFinal = min(dAll, rr - 0.1);
  return vec4(inked(col, dFinal), fill(dFinal));
}`,
});
