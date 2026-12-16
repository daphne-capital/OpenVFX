// Shapes for a waltz seen from above: a round ballroom floor (`waltzFloor`) and a dancing pair (`waltzPair`). Both are
// drawn from solid lines and blocks only, never see-through paint, so the flat themes draw them as the soft ones do.
import { defineShape } from '../core/define.ts';

/**
 * A round parquet floor: a broad rim, inlaid concentric rings, radial seams inside it, and a glint that runs round the rim.
 * c0 is the radial seams, c1 the inlaid rings and rim glint, c2 the rim.
 */
export const waltzFloor = defineShape({
  name: 'waltz-floor',
  about: 'A round polished parquet floor seen from above: a rim, concentric inlaid rings, radial seams and a glint that travels round the rim.',
  params: { radius: 0.86, rings: 3, seams: 12, line: 0.02, rim: 0.05, glint: 0, reach: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float th = atan(uv.y, uv.x);
  float lw = max(p_line, 0.55 * PIXEL);
  float rw = max(p_rim, 0.95 * PIXEL);
  float dRim = abs(r - p_radius) - rw;
  float n = max(p_rings, 1.0);
  float ringStep = p_radius / (n + 1.0);
  float ringR = clamp(ringStep * floor(r / ringStep + 0.5), ringStep, ringStep * n);
  float dRing = abs(r - ringR) - lw;
  float seam = abs(fract(th * p_seams / 6.2831853 + 0.5) - 0.5) * 6.2831853 / max(p_seams, 1.0) * r - lw;
  float dSeam = max(max(seam, p_reach * p_radius - r), r - (p_radius - rw));
  float ringA = fillw(dRing, 0.04);
  float seamA = fillw(dSeam, 0.04);
  float rimA = fillw(dRim, 0.06);
  // The glint: a bright stretch of the rim, centred where p_glint (radians) points.
  float da = abs(mod(th - p_glint + 3.1415927, 6.2831853) - 3.1415927);
  float g = (1.0 - smoothstep(0.12, 0.48, da)) * rimA;
  float gMix = mix(step(0.45, g), g, smoothstep(0.15, 0.4, EDGE));
  float cover = max(max(ringA, seamA), rimA);
  vec3 col = mix(c0, c1, ringA);
  col = mix(col, c2, rimA);
  col = mix(col, c1, gMix);
  return vec4(col, max(cover, gMix));
}`,
});

/**
 * A pair of dancers seen from above in a ballroom hold: leader on the left, follower on the right, linked by embracing
 * arms, each with shoulders and a head. The follower's ballgown skirt flares out by `skirt`. Turn the layer to spin.
 * c0 is the leader, c1 the follower and ballgown skirt, c2 the heads and gown highlight.
 */
export const waltzPair = defineShape({
  name: 'waltz-pair',
  about: 'Two waltzing dancers seen from above in a ballroom hold, with shoulders, heads, arms and a flaring gown skirt.',
  params: { sep: 0.24, skirt: 0.36, bloom: 1 },
  glsl: `float ell(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  float pw = 0.9 * PIXEL;
  vec2 a = vec2(-p_sep, 0.0);
  vec2 b = vec2(p_sep, 0.0);
  // Leader and follower shoulders
  float dA = ell(uv - a, vec2(max(0.15, pw), 0.34));
  float dB = ell(uv - b, vec2(max(0.14, pw), 0.30));
  // Embracing arms framing the hold
  float armW = max(0.055, pw);
  float arm1 = seg(uv, vec2(-p_sep, 0.25), vec2(p_sep, 0.22)) - armW;
  float arm2 = seg(uv, vec2(-p_sep, -0.25), vec2(p_sep, -0.22)) - armW;
  float arms = min(arm1, arm2);
  float dLeader = min(dA, arm1);
  float dFollower = min(dB, arm2);
  float body = min(dLeader, dFollower);
  // Heads
  float hA = length(uv - a) - max(0.125, 1.1 * PIXEL);
  float hB = length(uv - b) - max(0.115, 1.1 * PIXEL);
  float heads = min(hA, hB);
  // Flowing ballgown skirt flaring from the follower with gentle pleats
  vec2 qb = uv - vec2(p_sep + 0.04, 0.0);
  float rSk = length(qb);
  float thSk = atan(qb.y, qb.x);
  float pleat = 1.0 + 0.055 * sin(thSk * 6.0);
  float skOuter = p_skirt * pleat;
  float hasSk = step(0.16, p_skirt);
  float dSkFill = rSk - skOuter;
  float dSkHem = abs(rSk - skOuter) - max(0.038, pw);
  float skFillA = fillw(dSkFill, 0.14) * hasSk;
  float skHemA = fillw(dSkHem, 0.08) * hasSk;
  float silD = hasSk > 0.5 ? min(body, dSkFill) : body;
  float bodyA = fill(body);
  float cover = max(bodyA, max(skFillA, skHemA));
  // Paint skirt under the couple, leader in c0, follower in c1, hem glint and heads in c2
  vec3 col = mix(c1, mix(c1, c2, 0.35), skHemA);
  vec3 coupleCol = mix(c0, c1, step(0.0, dLeader - dFollower));
  col = mix(col, coupleCol, bodyA);
  float headA = fillw(heads, 0.18);
  col = mix(inked(col, silD), inked(c2, heads), headA);
  float bloom = EDGE * 0.32 * p_bloom * halo(max(silD, 0.0), 0.16);
  return vec4(col, max(max(cover, headA), bloom));
}`,
});
