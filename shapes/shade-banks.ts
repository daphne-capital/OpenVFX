import { defineShape } from '../core/define.ts';

// A smooth union keeps two shadows from painting a dark seam as they meet.
export const shadeBanks = defineShape({
  name: 'shade-banks',
  about: 'Low banks of cloud shade with a shared feathered edge and wind-torn lobes.',
  params: {
    bank: 0, count: 3, radius: 0.25, spread: 0.46, feather: 0.09, curl: 0.05,
    surge: 0, cross: 0, drift: 0, tint: 0.4, chroma: 1, density: 1, open: 1,
  },
  glsl: `float joinBanks(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - k * h * h * 0.25;
}
vec4 shape(vec2 uv) {
  // Compress only the outer reaches of a long sweep so the fringe never hits the quad.
  vec2 margin = max(abs(uv) - 0.72, vec2(0.0));
  vec2 q = uv + sign(uv) * margin * margin * 5.5 - vec2(p_drift, 0.045 * p_cross);
  vec2 flow = vec2(p_surge, p_cross);
  vec2 sampleAt = 5.0 * q + 17.0 * PLAY + flow * 0.48;
  q += p_curl * (vec2(vnoise(sampleAt), vnoise(sampleAt + 4.1)) - 0.5) * 2.0;
  q.y -= 0.19 * q.x;
  float d = 3.0;
  for (int i = 0; i < 4; i++) {
    float n = float(i);
    float enabled = step(n + 0.5, p_count);
    float side = i == 0 ? -1.0 : 1.0;
    vec2 centre = vec2(side * p_spread, side * (0.08 + 0.14 * p_cross));
    if (p_count < 1.5) centre = vec2(0.0, 0.0);
    if (i == 2) centre = vec2(-0.055 * p_cross, -0.08 - 0.98 * p_spread);
    if (i == 3) centre = vec2(-0.16 * p_cross, 0.14 + 0.72 * p_spread);
    float r = p_radius * (1.0 - 0.115 * n) * p_open;
    vec2 v = q - centre;
    v.y += (0.22 * cos(n * 3.0 + PLAY * 4.0) + 0.12 * p_cross) * v.x;
    float body = length(v * vec2(1.0, 1.26)) - r;
    float lobe = length(v - vec2(0.64 * side, 0.34) * r) - 0.53 * r;
    float wisp = length(v + vec2(0.62, 0.44 * side) * r) - 0.43 * r;
    float patchD = joinBanks(joinBanks(body, lobe, 0.24 * r + 0.001), wisp, 0.18 * r + 0.001);
    d = mix(d, joinBanks(d, patchD, 0.38 * r + 0.001), enabled);
  }
  float edge = d + (p_bank - 1.0) * p_feather * p_open;
  float soft = max(0.001, p_feather * p_open);
  float coverage = EDGE > 0.2 ? (1.0 - smoothstep(-soft, soft, edge)) * p_density : fillw(edge, 0.25);
  vec3 pigment = mix(c0, c1, smoothstep(-0.55, 0.5, q.x - q.y * 0.45));
  pigment = mix(pigment, c2, smoothstep(-0.1, 0.38, q.y - 0.12 * q.x) * 0.8);
  vec3 neutral = vec3(pigment.r * 0.30 + pigment.g * 0.45 + pigment.b * 0.25);
  return vec4(mix(neutral, pigment, p_chroma) * p_tint, coverage);
}`,
});
