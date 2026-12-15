// A hunter drawn as a constellation: fifteen stars joined by thin lines into a figure with a bow, and the ridge of
// the hill it comes down on. The figure's stars start scattered over the sky and slide into place (`join`), the
// whole figure rides `drop` units above its ridge, and `kneel` blends its standing pose into a kneeling one.
//
// The stars and lines are written out one by one (fifteen stars, fifteen lines), so no loop runs in the shader.
import { defineShape } from '../core/define.ts';

export const hunterStars = defineShape({
  name: 'hunter-stars',
  about:
    'A constellation of a kneeling archer: stars (c2 cores, c1 halos) that slide together from a scatter, thin ' +
    'lines (c0) that join them and a bow (c1). join 0 is all scattered, 1 the figure; drop lifts it; kneel 0 stands, 1 kneels.',
  params: {
    /** 0 scattered over the sky, 1 in place as a figure. */
    join: 1,
    /** Height of the figure above its ridge. */
    drop: 0,
    /** 0 standing, 1 kneeling. */
    kneel: 0,
    /** Brightness of the stars. */
    bright: 1,
    /** Brightness of the lines. */
    lines: 1,
    /** Size of the figure in the quad. */
    fig: 0.65,
    /** How wide the stars start scattered. */
    scatter: 0.8,
    /** Thickness of lines and stars, as a multiple of the usual. */
    line: 1,
  },
  glsl: `
float hseg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
// Where star id is: from its scattered place to its place in the figure, each setting off a little after the last.
vec2 hj(vec2 stand, vec2 kneeling, float id) {
  vec2 pose = mix(stand, kneeling, p_kneel) * p_fig + vec2(0.0, -0.05 + p_drop);
  vec2 sc = vec2(hash21(vec2(id, 3.3 + PLAY * 7.0)) * 2.0 - 1.0, hash21(vec2(id + 7.1, PLAY * 5.0 + 1.7)) * 2.0 - 1.0);
  sc = sc * vec2(1.0, 0.6) * p_scatter + vec2(0.0, 0.25);
  float stagger = fract(id * 0.37);
  float e = clamp(p_join * 1.5 - stagger * 0.5, 0.0, 1.0);
  e = e * e * (3.0 - 2.0 * e);
  return mix(sc, pose, e);
}
vec4 hOver(vec4 t, vec4 u) {
  float a = t.a + u.a * (1.0 - t.a);
  return vec4((t.rgb * t.a + u.rgb * u.a * (1.0 - t.a)) / max(a, 1e-4), a);
}
vec4 shape(vec2 uv) {
  vec2 j0 = hj(vec2(0.000, 0.550), vec2(0.060, 0.340), 0.0);
  vec2 j1 = hj(vec2(0.000, 0.400), vec2(0.060, 0.190), 1.0);
  vec2 j2 = hj(vec2(-0.170, 0.360), vec2(-0.110, 0.150), 2.0);
  vec2 j3 = hj(vec2(0.170, 0.360), vec2(0.230, 0.150), 3.0);
  vec2 j4 = hj(vec2(0.000, 0.000), vec2(0.000, -0.220), 4.0);
  vec2 j5 = hj(vec2(-0.300, 0.180), vec2(-0.240, -0.030), 5.0);
  vec2 j6 = hj(vec2(-0.100, 0.300), vec2(-0.040, 0.120), 6.0);
  vec2 j7 = hj(vec2(0.360, 0.340), vec2(0.420, 0.130), 7.0);
  vec2 j8 = hj(vec2(0.580, 0.340), vec2(0.640, 0.130), 8.0);
  vec2 j9 = hj(vec2(-0.140, -0.300), vec2(-0.260, -0.500), 9.0);
  vec2 j10 = hj(vec2(-0.180, -0.580), vec2(-0.520, -0.560), 10.0);
  vec2 j11 = hj(vec2(0.140, -0.300), vec2(0.260, -0.340), 11.0);
  vec2 j12 = hj(vec2(0.160, -0.580), vec2(0.300, -0.580), 12.0);
  vec2 j13 = hj(vec2(0.500, 0.620), vec2(0.560, 0.410), 13.0);
  vec2 j14 = hj(vec2(0.500, 0.060), vec2(0.560, -0.150), 14.0);
  float lp = clamp((p_join - 0.5) / 0.4, 0.0, 1.0);
  float dL = 10.0;
  float dB = 10.0;
  float dS = 10.0;
  dL = min(dL, hseg(uv, j0, mix(j0, j1, lp)));
  dL = min(dL, hseg(uv, j1, mix(j1, j2, lp)));
  dL = min(dL, hseg(uv, j1, mix(j1, j3, lp)));
  dL = min(dL, hseg(uv, j2, mix(j2, j5, lp)));
  dL = min(dL, hseg(uv, j5, mix(j5, j6, lp)));
  dL = min(dL, hseg(uv, j3, mix(j3, j7, lp)));
  dL = min(dL, hseg(uv, j7, mix(j7, j8, lp)));
  dL = min(dL, hseg(uv, j1, mix(j1, j4, lp)));
  dL = min(dL, hseg(uv, j4, mix(j4, j9, lp)));
  dL = min(dL, hseg(uv, j9, mix(j9, j10, lp)));
  dL = min(dL, hseg(uv, j4, mix(j4, j11, lp)));
  dL = min(dL, hseg(uv, j11, mix(j11, j12, lp)));
  dB = min(dB, hseg(uv, j8, mix(j8, j14, lp)));
  dB = min(dB, hseg(uv, j13, mix(j13, j8, lp)));
  dB = min(dB, hseg(uv, j13, mix(j13, j14, lp)));
  dS = min(dS, length(uv - j0));
  dS = min(dS, length(uv - j1));
  dS = min(dS, length(uv - j2));
  dS = min(dS, length(uv - j3));
  dS = min(dS, length(uv - j4));
  dS = min(dS, length(uv - j5));
  dS = min(dS, length(uv - j6));
  dS = min(dS, length(uv - j7));
  dS = min(dS, length(uv - j8));
  dS = min(dS, length(uv - j9));
  dS = min(dS, length(uv - j10));
  dS = min(dS, length(uv - j11));
  dS = min(dS, length(uv - j12));
  dS = min(dS, length(uv - j13));
  dS = min(dS, length(uv - j14));
  // A flat style has no see-through paint: there brightness shrinks the lines and stars instead of fading them.
  float flatK = 1.0 - step(0.2, EDGE);
  float kb = mix(1.0, clamp(p_bright, 0.0, 1.0), flatK);
  float kl = mix(1.0, clamp(p_lines, 0.0, 1.0), flatK);
  float lineW = 0.035 * p_line * kl / SIZE.x;
  float starR = 0.075 * p_line * kb / SIZE.x;
  float fl = mix(0.88 + 0.12 * sin(T * 9.0 + dot(uv, vec2(7.0, 5.0))), 1.0, flatK);
  float join3 = smoothstep(0.3, 0.8, p_join);
  float aL = mix(clamp(p_lines, 0.0, 1.5), step(0.02, p_lines), flatK) * join3;
  float aS = mix(clamp(p_bright, 0.0, 1.0), step(0.02, p_bright), flatK) * fl;
  vec4 res = vec4(c1, fillw(dB - lineW, 0.03) * min(aL, 1.0));
  res = hOver(vec4(c0, fillw(dL - lineW, 0.03) * min(aL, 1.0)), res);
  float body = fillw(dS - starR, 0.03);
  float halo1 = EDGE * 0.9 * halo(max(dS - starR * 0.5, 0.0), 0.35 / SIZE.x);
  vec3 starCol = mix(c1, c2, fillw(dS - starR * 0.5, 0.03));
  res = hOver(vec4(starCol, min(max(body, halo1) * aS, 1.0)), res);
  return res;
}`,
});

export const hilltop = defineShape({
  name: 'hilltop',
  about: 'A hill ridge across the lower sky: a thin ridge line (c0) and, in soft styles, a faint slope fill (c1) under it.',
  params: {
    /** How tall the ridge's swell is. */
    ridge: 1,
    /** Thickness of the ridge line, as a multiple of the usual. */
    line: 1,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float ry = -0.47 + 0.06 * p_ridge * cos(uv.x * 2.2) + 0.015 * p_ridge * sin(uv.x * 7.0 + 1.0);
  float dR = abs(uv.y - ry) - 0.03 * p_line / SIZE.x;
  float soft = step(0.2, EDGE);
  float under = clamp((ry - uv.y) / 0.4, 0.0, 1.0);
  float fillA = soft * 0.32 * (1.0 - under) * step(uv.y, ry) * (1.0 - smoothstep(0.35, 0.95, abs(uv.x)));
  vec3 col = mix(c1, c0, fillw(dR, 0.03));
  float a = max(fillw(dR, 0.03) * (1.0 - smoothstep(0.75, 1.0, abs(uv.x))), fillA);
  return vec4(col, a);
}`,
});
