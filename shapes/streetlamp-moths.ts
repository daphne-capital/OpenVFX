import { defineShape } from '../core/define.ts';

export const streetLantern = defineShape({
  name: 'street-lantern',
  about: 'A tapered four-pane gas lantern with a peaked bonnet and turned post.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float pole = max(q.x - 0.051, abs(q.y + 0.58) - 0.268);
  float foot = max(q.x - 0.092, abs(q.y + 0.79) - 0.076);
  float brass = max(q.x - 0.138, abs(q.y + 0.86) - 0.025);
  float stem = max(q.x - 0.095, abs(q.y + 0.474) - 0.034);
  float seat = max(q.x - 0.25, abs(q.y + 0.36) - 0.036);
  float glass = max(q.x - (0.25 + q.y * 0.215), abs(q.y) - 0.315);
  float cage = max(q.x - (0.288 + q.y * 0.215), abs(q.y) - 0.34);
  float roof = max(q.x * 0.52 + q.y - 0.574, 0.337 - q.y);
  float lip = max(q.x - 0.436, abs(q.y - 0.342) - 0.034);
  float knob = length(uv - vec2(0.0, 0.595)) - 0.062;
  float d = min(min(min(pole, foot), min(brass, stem)), min(min(seat, cage), min(roof, min(lip, knob))));
  float shine = 1.0 - smoothstep(0.006, 0.028, abs(uv.x + 0.025));
  float trim = min(min(seat, lip), min(brass, stem));
  vec3 metal = mix(c0, c1, max(shine * 0.83, 0.9 * fill(trim * 3.0)));
  float lit = clamp((0.95 - length(uv) * 1.6) * p_power, 0.0, 1.0);
  vec3 pane = mix(c1, c2, lit);
  pane = mix(c0, pane, 0.21 + p_power * 0.79);
  float mullion = abs(q.x - (0.133 + 0.1 * q.y)) - 0.014;
  vec3 col = mix(metal, pane, fill(max(glass, -mullion) * 4.0));
  return vec4(inked(col, d * 3.2), fill(d * 3.0));
}`,
});

export const lampMoth = defineShape({
  name: 'lamp-moth',
  about: 'A moth seen from above with a pair of folding forewings and scalloped hindwings.',
  params: { spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x) / p_spread, uv.y);
  vec2 a = q - vec2(0.449, 0.19);
  vec2 b = vec2(a.x + a.y * 0.42, a.y - a.x * 0.42);
  float fore = length(b * vec2(0.57, 1.0)) - 0.289;
  float hind = length((q - vec2(0.32, -0.22)) * vec2(0.96, 1.1)) - 0.284;
  float wing = min(fore, hind) * p_spread;
  float body = length(uv * vec2(1.0, 0.32)) - 0.155;
  vec3 tint = mix(c0, c1, smoothstep(0.34, 0.86, q.x));
  float d = min(body, wing);
  return vec4(inked(mix(tint, c2, fill(body * 2.1)), d * 1.6), fill(d * 1.8));
}`,
});
