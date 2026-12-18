import { defineShape } from '../core/index.ts';

// Local coordinates follow the wrist. Each finger tapers from its knuckle to a round tip.
export const steadyingHand = defineShape({
  name: 'steadying-hand',
  about: 'A splayed palm, its trailing exposures and a pair of wavering motion marks.',
  params: { turn: 0, shift: 0, fan: 1, pass: 0, drift: 0, strength: 1, breadth: 1 },
  glsl: `
float digitDist(vec2 p, vec2 a, vec2 b, float r) {
  vec2 v = b - a;
  float t = clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0);
  return length(p - a - v * t) - r * (1.0 - 0.19 * t);
}
float joinPalm(float a, float b, float k) {
  float f = max(0.0, k - abs(a - b));
  return min(a, b) - f * f * 0.25 / k;
}
float palmDist(vec2 p) {
  vec2 q = vec2(p.x - 0.022, p.y + 0.126);
  q.x *= 1.0 + 0.46 * max(0.0, -q.y);
  vec2 box = abs(q) - vec2(0.153, 0.158);
  float palm = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.159;
  float wrist = max(abs(p.x - 0.028) - 0.181 + 0.05 * (p.y + 0.5), -p.y - 0.716 + 0.085 * p.x);
  palm = joinPalm(palm, max(wrist, p.y + 0.34), 0.091);
  float thumb = digitDist(p, vec2(-0.157, -0.245), vec2(-0.412, -0.012), 0.119);
  thumb = joinPalm(thumb, digitDist(p, vec2(-0.412, -0.012), vec2(-0.535 - 0.048 * p_fan, 0.123), 0.091), 0.033);
  palm = joinPalm(palm, thumb, 0.061);
  float index = digitDist(p, vec2(-0.212, 0.094), vec2(-0.212 - 0.095 * p_fan, 0.606), 0.081);
  float middle = digitDist(p, vec2(-0.051, 0.111), vec2(-0.051 - 0.018 * p_fan, 0.718), 0.083);
  float ring = digitDist(p, vec2(0.104, 0.075), vec2(0.104 + 0.068 * p_fan, 0.619), 0.077);
  float little = digitDist(p, vec2(0.247, 0.034), vec2(0.247 + 0.137 * p_fan, 0.436), 0.069);
  float fingers = min(min(index, middle), min(ring, little));
  return joinPalm(palm, fingers, 0.035);
}
vec4 shape(vec2 uv) {
  float angle = p_turn + p_drift * 0.66;
  float sn = sin(angle), cs = cos(angle);
  vec2 v = uv - vec2(p_shift + p_drift, -0.49 + 0.093 * p_shift);
  vec2 p = vec2(cs * v.x - sn * v.y, sn * v.x + cs * v.y);
  p.y -= 0.49;
  p.x /= p_breadth;
  if (p_pass > 1.5) {
    float side = sign(p.x);
    float h = p.y - (side > 0.0 ? 0.183 : 0.022);
    float x = abs(p.x) - (side > 0.0 ? 0.527 : 0.719);
    x += 0.75 * h * h + 0.012 * sin(32.0 * h + 4.0 * PLAY);
    float line = max(abs(x) - 0.019 * p_strength, abs(h) - 0.201 * p_strength);
    float outer = max(abs(x - 0.084) - 0.014 * p_strength, abs(h - 0.044) - 0.115 * p_strength);
    return vec4(mix(c0, c1, step(0.044, x)), fillw(min(line, outer), 0.035));
  }
  float d = palmDist(p);
  if (p_pass > 0.5) {
    float mask = fillw(d, 0.36);
    if (EDGE < 0.2) {
      float t = abs(fract(6.0 * p.y + 0.34 * p.x) - 0.5);
      mask *= fillw((t - 0.225 * p_strength) / 6.0, 0.025);
      mask *= fillw(-d - 0.055 * p_strength, 0.026);
    } else {
      mask = (0.6 * mask + 0.4 * halo(max(d, 0.0), 0.073)) * p_strength;
    }
    return vec4(mix(c0, c1, smoothstep(-0.33, 0.61, p.y)), mask);
  }
  float rim = smoothstep(-0.060, -0.019, d);
  float shade = smoothstep(-0.12, 0.31, p.x - 0.32 * p.y);
  vec3 paint = mix(c0, c1, 0.12 + 0.62 * shade);
  float pad = 1.0 - smoothstep(-0.206, -0.083, p.x + 1.8 * (p.y + 0.23) * (p.y + 0.23));
  paint = mix(paint, c2, max(0.82 * pad, rim * (0.49 - 0.32 * shade)));
  float cuff = p.y - 0.085 * p.x + 0.54;
  paint = mix(paint, c1, fillw(cuff, 0.18));
  paint = mix(paint, c2, stroke(cuff + 0.048, 0.039));
  float life = max(abs(p.x + 0.092 + 1.85 * (p.y + 0.276) * (p.y + 0.276)) - 0.014, abs(p.y + 0.204) - 0.136);
  float heart = max(abs(p.y - 0.026 - 0.17 * p.x - 0.59 * p.x * p.x) - 0.013, abs(p.x - 0.045) - 0.169);
  paint = mix(paint, c1, 0.89 * fillw(min(life, heart), 0.037));
  return vec4(inked(paint, d), fillw(d, 0.16));
}`,
});
