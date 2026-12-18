import { defineShape } from '../core/index.ts';

// A shared coordinate system keeps the frost and the cut tips registered to the hand.
export const fingerIce = defineShape({
  name: 'finger-ice',
  about: 'An open palm, a split frost front or five clusters of cut ice on the same finger axes.',
  params: { layer: 0, front: 0, fan: 1, reach: 1, facets: 4, crown: 1, stagger: 0.2 },
  glsl: `
float palmBox(vec2 q, vec2 halfSize, float r) {
  vec2 d = abs(q) - halfSize + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
float iceCut(vec2 q, float h, float w) {
  return max(abs(q.x) - w * min(1.0 + 1.8 * q.y / h, (1.0 - q.y / h) * 1.45), -q.y - h * 0.37);
}
vec4 shape(vec2 coords) {
  vec2 uv = coords * 1.1;
  vec2 palm = uv - vec2(0.015, -0.235);
  palm.x *= 1.0 + 0.35 * max(0.0, -palm.y);
  float body = palmBox(palm, vec2(0.369, 0.357), 0.176);
  body = min(body, palmBox(uv - vec2(0.026, -0.586), vec2(0.216, 0.19), 0.065));
  float front = p_front - (uv.y + 0.55) * 0.74;
  float stem = uv.x + 0.035 * sin(uv.y * 17.0 + PLAY * 3.0);
  float fork = uv.y - 0.67 * abs(stem);
  float cut = abs(fract(fork * 6.8 + 0.21 * sign(stem) + PLAY) - 0.5);
  float side = stem + 0.16 * sign(stem) * (cut - 0.25);
  float vein = min(abs(stem), abs(abs(stem) - 0.16 - 0.06 * sin(17.0 * fork)));
  float spire = 2.0;
  float plane = 0.0;
  float joint = 2.0;
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec2 base = vec2(-0.268 + 0.19 * (f - 1.0), 0.015);
    vec2 tip = vec2(-0.385, 0.56);
    float radius = 0.084;
    if (i == 0) { base = vec2(-0.22, -0.366); tip = vec2(-0.666, 0.043); radius = 0.107; }
    if (i == 2) { tip = vec2(-0.098, 0.69); radius = 0.089; }
    if (i == 3) { tip = vec2(0.181, 0.602); }
    if (i == 4) { base.y = -0.01; tip = vec2(0.443, 0.402); radius = 0.073; }
    tip.x += (tip.x - base.x) * (p_fan - 1.0);
    tip.y = base.y + (tip.y - base.y) * p_reach;
    vec2 axis = normalize(tip - base);
    vec2 across = vec2(axis.y, -axis.x);
    vec2 q = vec2(dot(uv - base, across), dot(uv - base, axis));
    float len = length(tip - base);
    float along = clamp(q.y / len, 0.0, 1.0);
    float d = length(vec2(q.x, q.y - len * along)) - radius * (1.12 - 0.21 * along);
    float delay = abs(f - 2.0) * p_stagger + f * 0.018;
    if (d < body) {
      float track = q.y / len;
      float jag = 0.02 * sin(f * 9.0 + PLAY * 5.0 + track * 12.0);
      side = q.x - jag;
      cut = abs(fract((track - abs(side) * 1.7) * p_facets + PLAY + 0.33 * f) - 0.5);
      vein = abs(side);
      front = p_front - 0.37 - 0.58 * track - delay + 0.09 * (1.0 - abs(side) / radius);
      joint = min(abs(track - 0.35), abs(track - 0.71)) + abs(q.x) * 0.32;
    }
    body = min(body, d);
    if (p_layer > 1.5) {
      float growth = smoothstep(0.80 + delay, 1.13 + delay, p_front);
      vec2 v = q - vec2(0.0, len - 0.035);
      for (int j = 0; j < 3; j++) {
        float k = float(j) - 1.0;
        vec2 a = normalize(vec2(k * 0.72 + 0.1 * sin(f * 3.0 + PLAY * 6.0), 1.0));
        vec2 b = vec2(dot(v, vec2(a.y, -a.x)), dot(v, a));
        float h = (0.236 - 0.044 * abs(k)) * p_crown * growth;
        float w = (0.074 - 0.033 * abs(k)) * growth;
        float shard = iceCut(b, max(0.001, h), w);
        if (growth > 0.01 && shard < spire) {
          spire = shard;
          plane = b.x < -0.24 * w ? 0.0 : (b.x < 0.13 * w ? 1.0 : 0.5);
          if (b.y > h * 0.52 - 0.87 * b.x) plane = 1.0 - plane * 0.5;
        }
      }
    }
  }
  if (p_layer < 0.5) {
    float ridge = min(abs(length((uv - vec2(-0.47, -0.44)) * vec2(1.0, 0.87)) - 0.414), abs(uv.y + 0.624));
    vec3 skin = mix(c0, c1, 0.22 + 0.19 * uv.y - 0.15 * uv.x);
    skin *= 0.57 + 0.24 * smoothstep(-0.12, -0.015, body);
    skin = mix(skin, c2, 0.63 * stroke(body + 0.016, 0.012));
    skin *= 1.0 - 0.39 * max(stroke(ridge, 0.012), stroke(joint, 0.052));
    return vec4(inked(skin, body * 2.7), fillw(body, 0.1));
  }
  if (p_layer < 1.5) {
    float frost = max(body + 0.008, -front + 0.15 * cut + 0.036 * sin(uv.x * 43.0));
    float dendrite = max(stroke(vein, 0.018), stroke(cut * 0.13, 0.012));
    float facet = step(0.0, side) * 0.55 + 0.25 * step(0.25, cut);
    vec3 ice = mix(c0, c1, 0.12 + facet) * (0.67 + 0.33 * facet);
    ice = mix(ice, c2, max(dendrite, 1.0 - smoothstep(0.0, 0.034, -frost)));
    return vec4(ice, fillw(frost, 0.065));
  }
  vec3 faces = plane < 0.25 ? c0 : (plane < 0.75 ? c1 : c2);
  return vec4(inked(faces, spire * 6.0), fillw(spire, 0.054));
}`,
});
