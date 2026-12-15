// A barred spiral galaxy seen face on, drawn in four modes of one shape so each can be its own named part:
// 0 the spiral arms, 1 the dust lanes that trail them, 2 the crest of young stars that slides inward along each arm,
// 3 the bar and the bright nucleus. All four read the same spiral parameters, so the layers sit on one another.
//
// The pattern turns by `spin` whole turns per layer period and the crests make `sweeps` whole trips along their arms per
// period, both read from U (never T or SEED), so a looping layer shows no seam when both are whole numbers.
import { defineShape } from '../core/define.ts';

export const galaxyDisk = defineShape({
  name: 'galaxy-disk',
  about:
    'A barred spiral galaxy face on. mode 0 arms (c0 inner to c1 outer), 1 dust lanes (c0), 2 the crest of young stars that ' +
    'slides in along each arm (c0 body, c1 white-hot), 3 the bar and nucleus (c0 bar, c1 nucleus), 4 the stars of the disc ' +
    '(c0 and c1 alternating). radius is a fraction of the ' +
    'quad half-size.',
  params: {
    mode: 0, radius: 0.85, arms: 2, pitch: 0.32, spin: 1, phase: 0, bar: 0.22, width: 1, sweeps: 1, tail: 0.4, inner: 0.3, lag: 0.55, lane: 1, stars: 0.25,
  },
  thin: 'width',
  glsl: `const float GTAU = 6.2831853;
float gBand(float dist, float w) {
  return mix(fill(dist - w), exp(-dist * dist / (w * w)), clamp(EDGE * 1.2, 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float r = length(uv) / p_radius;
  float ang = atan(uv.y, uv.x);
  float N = max(1.0, floor(p_arms + 0.5));
  float sp = GTAU / N;
  float rot = GTAU * (p_spin * U + p_phase);
  float lr = log(max(r, 0.04)) - log(max(p_bar, 0.05));
  float a = ang - rot - lr / max(p_pitch, 0.05);
  float q = a / sp;
  float k = floor(q + 0.5);
  float dth = (q - k) * sp;
  float armIn = EDGE < 0.2 ? step(p_bar * 1.05, r) : smoothstep(p_bar * 0.85, p_bar * 1.2, r);
  float env = EDGE < 0.2 ? step(r, 0.9) : 1.0 - smoothstep(0.7, 1.0, r);
  float flatK = EDGE < 0.2 ? 1.9 : 1.0;
  float aw = p_width * (0.04 + 0.06 * r) * flatK;
  float dist = abs(dth) * r * p_radius;
  int mode = int(p_mode + 0.5);

  // Where this arm's crest has got to: from the far edge in towards the bar, quick at first and slowing in the dense inner ring.
  float f = fract(U * floor(p_sweeps + 0.5) + k / N);
  float rc = mix(0.95, p_inner, 1.0 - pow(1.0 - f, 3.0));
  float seen = smoothstep(0.0, 0.1, f) * (1.0 - smoothstep(0.85, 1.0, f));

  if (mode == 4) {
    vec2 P = rot2(-rot) * uv * 11.0;
    vec2 cell = floor(P);
    vec2 h = vec2(hash21(cell + 1.7), hash21(cell + 9.3));
    float lit = step(hash21(cell + 4.1), p_stars);
    float tw = 0.5 + 0.5 * sin(GTAU * (2.0 * U + h.x));
    float size = (EDGE < 0.2 ? 0.032 : 0.016) * (0.7 + 0.6 * h.y) * (EDGE < 0.2 ? 0.55 + 0.45 * tw : 0.6 + 0.6 * tw);
    float d = (length(fract(P) - (0.22 + 0.56 * h)) / 11.0) - size;
    float cov = fill(d) * lit * (EDGE < 0.2 ? step(r, 0.9) : 1.0 - smoothstep(0.85, 1.0, r)) * step(0.1, r);
    cov = max(cov, EDGE * 0.5 * lit * halo(max(d, 0.0), 0.03) * step(0.1, r) * (1.0 - smoothstep(0.85, 1.0, r)));
    vec3 col = h.y > 0.5 ? c1 : c0;
    return vec4(col, cov);
  }

  if (mode == 3) {
    vec2 b = rot2(-rot) * uv;
    vec2 e = vec2(p_bar * p_radius, p_bar * p_radius * 0.3 * flatK);
    float dBar = (length(b / e) - 1.0) * e.y;
    float dNuc = length(uv) - p_radius * p_bar * 0.55;
    float glowN = EDGE * 0.6 * halo(max(dNuc, 0.0), 0.3);
    float cov = max(fill(dBar), max(fill(dNuc), glowN));
    vec3 col = fill(dNuc) > 0.5 ? c1 : mix(c0, c1, EDGE * 0.4 * (1.0 - clamp(length(b / e), 0.0, 1.0)));
    return vec4(inked(col, min(dBar, dNuc) * max(1.0, 0.07 / e.y)), cov);
  }

  if (mode == 1) {
    float dl = abs(dth + p_lag * sp * 0.25) * r * p_radius;
    float trail = smoothstep(rc - 0.02, rc + 0.3, r) * (1.0 - smoothstep(0.85, 1.0, f));
    float lanes = 0.3 + 0.7 * trail;
    float widthK = EDGE < 0.2 ? p_lane : 1.0;
    float cov = gBand(dl, aw * 0.55 * widthK) * armIn * env * (EDGE < 0.2 ? step(0.3, lanes) : lanes);
    float tex = mix(1.0, 0.65 + 0.7 * fbm(uv * 6.0 + PLAY * 10.0), EDGE);
    return vec4(inked(c0 * tex, (dl - aw * 0.55) * max(1.0, 0.07 / aw)), clamp(cov * mix(1.0, 0.9, EDGE), 0.0, 1.0));
  }

  if (mode == 2) {
    float dr = (r - rc) / max(p_tail * 0.3, 0.03);
    float head = exp(-dr * dr);
    float behind = r > rc ? exp(-(r - rc) / max(p_tail, 0.05)) * 0.55 : 0.0;
    float amt = max(head, behind) * seen * armIn * env;
    float cov = gBand(dist, aw * (0.75 + 0.35 * head)) * (EDGE < 0.2 ? 1.0 : clamp(amt, 0.0, 1.0));
    float speck = mix(1.0, 0.7 + 0.6 * vnoise(uv * 38.0 + PLAY * 7.0), EDGE);
    vec3 col = mix(c0, c1, smoothstep(0.35, 0.95, head));
    float flatCut = EDGE < 0.2 ? step(0.3, amt) : 1.0;
    return vec4(inked(col * speck, (dist - aw * 0.8) * max(1.0, 0.07 / aw)), clamp(cov * flatCut, 0.0, 1.0));
  }

  float cov = gBand(dist, aw) * armIn * env;
  float tex = mix(1.0, 0.7 + 0.6 * fbm(uv * 5.0 + 3.0), EDGE);
  vec3 col = mix(c0, c1, smoothstep(0.25, 1.0, r)) * tex;
  return vec4(inked(col, (dist - aw) * max(1.0, 0.07 / aw)), clamp(cov * mix(1.0, 0.85, EDGE), 0.0, 1.0));
}`,
});
