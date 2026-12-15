// Shapes for a wooden mannequin and the stepladder it is dropped from. A mannequin is drawn as one capsule per limb,
// each placed and turned by the effect, so a game can recolour, hide or restyle the head, the torso, the arms or the
// legs on their own.
import { defineShape } from '../core/define.ts';

/**
 * One piece of a mannequin: a capsule lying along the layer's x axis (turn the layer to point it), with a pale
 * stripe along it and, for limbs, a joint ball at each end. `len` is the half-length of the straight part and `r` the
 * radius, both in uv units (the quad is 2 wide); a `len` of 0 is a ball, for a head. c0 is the body, c1 the stripe
 * and joints.
 */
export const mannequinPart = defineShape({
  name: 'mannequin-part',
  about: 'A rounded wooden limb with a pale stripe and joint balls, for jointed figures. len 0 makes a ball.',
  params: { len: 0.5, r: 0.3, joint: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(max(abs(uv.x) - p_len, 0.0), uv.y);
  float d = length(q) - p_r;
  // A pale stripe along the top of the limb, and a ball over each end.
  float stripe = fill(max(abs(uv.y - p_r * 0.4) - p_r * 0.16, d + p_r * 0.2));
  float jd = length(vec2(abs(uv.x) - p_len, uv.y)) - p_r * 0.72;
  float ball = p_joint * (1.0 - smoothstep(-0.02, 0.02, jd)) * step(0.001, p_len);
  vec3 col = mix(c0, c1, max(stripe * 0.7, ball * 0.85));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * A stepladder seen from the front: two rails that spread toward the ground, rungs, and a flat platform on top.
 * `top` and `bottom` are the platform and the ground in uv units (y up), `wt` and `wb` half its width up there and
 * down here, `rails` the thickness of its sides, in uv units. c0 is the frame, c1 the rungs and the platform.
 */
export const stepLadder = defineShape({
  name: 'step-ladder',
  about: 'A front view stepladder: two splayed rails, rungs and a platform.',
  params: { top: 0.8, bottom: -0.8, wt: 0.3, wb: 0.55, rails: 0.07 },
  glsl: `float ladderSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float w = p_rails * 0.5;
  float dL = ladderSeg(uv, vec2(-p_wt, p_top), vec2(-p_wb, p_bottom)) - w;
  float dR = ladderSeg(uv, vec2(p_wt, p_top), vec2(p_wb, p_bottom)) - w;
  float d = min(dL, dR);
  // Rungs at four heights, each as wide as the ladder there.
  float dRung = 1e3;
  for (int i = 1; i <= 4; i++) {
    float f = float(i) / 5.0;
    float y = mix(p_top, p_bottom, f);
    float x = mix(p_wt, p_wb, f);
    dRung = min(dRung, ladderSeg(uv, vec2(-x, y), vec2(x, y)) - w * 0.8);
  }
  // The platform, a little wider than the top.
  float dTop = ladderSeg(uv, vec2(-p_wt - w * 1.6, p_top + w * 0.6), vec2(p_wt + w * 1.6, p_top + w * 0.6)) - w * 1.1;
  float all = min(d, min(dRung, dTop));
  vec3 col = mix(c0, c1, step(min(dRung, dTop), d));
  return vec4(col, fill(all));
}`,
});
