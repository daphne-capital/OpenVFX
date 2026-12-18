import { defineShape } from '../core/index.ts';

// Project the midrib separately from the blade: the curled tip and stalk
// travel sideways even when the blade is almost edge-on.
export const turningRuneLeaf = defineShape({
  name: 'turning-rune-leaf',
  about: 'A folded, toothed leaf and three carved signs in the same turning coordinates.',
  params: { face: 1, breadth: 0.48, curl: 0.1, signs: 0, strokeSize: 0.025, charge: 0.5 },
  glsl: `float leafLine(vec2 q, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(q - a - ab * clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float y = uv.y;
  float face = p_face;
  float front = abs(face);
  float side = sqrt(max(0.0, 1.0 - face * face));
  float bend = p_curl * (1.6 * y * y - 0.17) + side * (0.115 - 0.28 * y * y);
  float x = uv.x - bend;
  float span = 0.075 + 0.925 * front;
  float t = clamp((y + 0.64) / 1.51, 0.0, 1.0);
  float profile = pow(max(0.0, sin(3.141593 * t)), 0.78) * (1.18 - 0.49 * t);
  float teeth = fract(t * 10.0 + step(0.0, x) * 0.37);
  float w = p_breadth * span * profile * (0.94 + 0.06 * teeth);
  float d = max(abs(x) - w, max(-0.64 - y, y - 0.87));
  float stalk = max(abs(x) - 0.018 - 0.013 * (1.0 - t), max(-0.91 - y, y + 0.45));
  float edge = min(d, stalk);
  if (p_signs < 0.5) {
    float rib = abs(x) - (0.018 - 0.014 * t);
    float lateral = abs(x) / max(0.015, w);
    float veins = abs(fract(4.6 * t - 0.48 * lateral - 0.17 * lateral * lateral + 0.08 * sign(x)) - 0.5);
    float vein = (1.0 - smoothstep(0.025, 0.085, veins)) * smoothstep(0.12, 0.51, lateral) * front;
    float fold = smoothstep(-0.015, 0.015, x * face);
    float sheen = 0.5 + 0.5 * cos(5.0 * lateral - 2.2 * y + 2.0 * face);
    vec3 blade = mix(c1, c0, 0.1 + 0.44 * fold + 0.19 * sheen + 0.16 * t);
    blade *= 0.57 + 0.23 * front + 0.15 * lateral;
    float lip = smoothstep(-0.052, -0.017, d);
    blade = mix(blade, c2, max(0.56 * vein, 0.9 * lip));
    blade = mix(blade, c2, 0.78 * fillw(rib, 0.025));
    return vec4(inked(blade, edge), fillw(edge, 0.28));
  }
  // Reflect the lateral stroke on the reverse. Each sign has a separate
  // silhouette: split arrow, pierced lozenge, then an open hooked fork.
  vec2 q = vec2(x / (span * p_breadth / 0.48) * sign(face), y);
  vec2 m = vec2(abs(q.x), q.y);
  float rune = leafLine(m, vec2(0.0, -0.19), vec2(0.176, 0.04));
  rune = min(rune, leafLine(m, vec2(0.176, 0.04), vec2(0.0, 0.24)));
  rune = min(rune, leafLine(m, vec2(0.0, -0.045), vec2(0.0, 0.115)));
  rune = min(rune, leafLine(m, vec2(0.176, 0.04), vec2(0.245, 0.135)));
  rune = min(rune, leafLine(m, vec2(0.0, 0.31), vec2(0.0, 0.595)));
  rune = min(rune, leafLine(m, vec2(0.0, 0.51), vec2(0.106, 0.38)));
  rune = min(rune, leafLine(q, vec2(-0.107, -0.264), vec2(0.0, -0.37)));
  rune = min(rune, leafLine(q, vec2(0.0, -0.37), vec2(0.125, -0.247)));
  rune = min(rune, leafLine(q, vec2(-0.107, -0.264), vec2(-0.107, -0.42)));
  rune = min(rune, leafLine(q, vec2(0.0, -0.37), vec2(0.0, -0.494)));
  float energy = 0.5 + 0.5 * cos(5.1 * y - p_charge);
  float r = p_strokeSize * (0.86 + 0.32 * energy);
  float seam = max(abs(x) - 0.012, abs(y - 0.05) - 0.53);
  rune = mix(seam + r, rune, smoothstep(0.12, 0.41, front));
  float line = fillw(rune - r, r);
  float aura = EDGE > 0.2 ? halo(max(0.0, rune - r), 0.105) : fillw(rune - r * 1.36, r);
  vec3 light = mix(c1 * (EDGE > 0.2 ? 1.0 : 0.54), c0, line * (0.81 + 0.19 * energy));
  return vec4(light, max(line, aura * (0.65 + 0.35 * energy)) * fillw(d, 0.04));
}`,
});
