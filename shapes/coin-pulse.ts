// Counter arrival pulse shape: up to four overlapping tiny rings and a centre glint in one quad,
// so rapid staggered arrivals never multiply draw items and stay crisp in flat themes.
import { defineShape } from '../core/define.ts';

export const counterPulse = defineShape({
  name: 'counter-pulse',
  about: 'Up to four overlapping expanding pulse rings with a tiny centre glint for staggered target arrivals.',
  params: {
    r0: 0, w0: 0, a0: 0,
    r1: 0, w1: 0, a1: 0,
    r2: 0, w2: 0, a2: 0,
    r3: 0, w3: 0, a3: 0,
    flash: 0,
  },
  glsl: `vec4 pulseRing(float rad, float r, float w, float al, float px) {
  if (w <= 0.001 || al <= 0.001) return vec4(0.0);
  float hw = w * 0.5;
  float dr = rad - r;
  float d = abs(dr) - hw;
  vec3 col = mix(c1, c0, smoothstep(-hw, hw, dr));
  if (EDGE < 0.2) {
    float inkD = d * max(1.0, 0.14 / max(hw, 0.0001));
    float cov = stroke(dr, max(hw, 0.75 * PIXEL)) * step(0.75 * px, hw);
    return vec4(inked(col, inkD), cov * al);
  }
  float cov = max(fill(d), EDGE * 0.55 * halo(max(d, 0.0), w * 1.6 + 0.03));
  return vec4(inked(col, d), cov * al);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rad = length(uv);
  vec4 acc = pulseRing(rad, p_r0, p_w0, p_a0, px);
  vec4 s1 = pulseRing(rad, p_r1, p_w1, p_a1, px);
  if (s1.a > 0.001) {
    float na = max(acc.a, s1.a);
    acc.rgb = acc.a < 0.001 ? s1.rgb : mix(acc.rgb, s1.rgb, s1.a / na);
    acc.a = na;
  }
  vec4 s2 = pulseRing(rad, p_r2, p_w2, p_a2, px);
  if (s2.a > 0.001) {
    float na = max(acc.a, s2.a);
    acc.rgb = acc.a < 0.001 ? s2.rgb : mix(acc.rgb, s2.rgb, s2.a / na);
    acc.a = na;
  }
  vec4 s3 = pulseRing(rad, p_r3, p_w3, p_a3, px);
  if (s3.a > 0.001) {
    float na = max(acc.a, s3.a);
    acc.rgb = acc.a < 0.001 ? s3.rgb : mix(acc.rgb, s3.rgb, s3.a / na);
    acc.a = na;
  }
  if (p_flash > 0.005) {
    vec2 q = abs(uv);
    float e = sqrt(q.x) + sqrt(q.y);
    float sd = (e * e - p_flash) * 0.5;
    float sc = EDGE < 0.2 ? fillw(sd, 0.35) : max(fillw(sd, 0.35), EDGE * 0.5 * halo(max(sd, 0.0), 0.14));
    vec3 fc = EDGE < 0.2 ? inked(c2, sd * 2.0) : c2;
    if (sc > 0.001) {
      float na = max(acc.a, sc);
      acc.rgb = acc.a < 0.001 ? fc : mix(acc.rgb, fc, sc / na);
      acc.a = na;
    }
  }
  return acc;
}`,
});
