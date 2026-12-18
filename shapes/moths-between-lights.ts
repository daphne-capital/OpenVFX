import { defineShape } from '../core/define.ts';

export const shuttleMoth = defineShape({
  name: 'shuttle-moth',
  about: 'Paired swept forewings, scalloped hindwings and a fork of feelers.',
  params: { spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 w = vec2(q.x / p_spread, q.y);
  float fore = (length(vec2((w.x - 0.46) * 0.76, w.y - 0.10 - 0.40 * w.x)) - 0.35) * p_spread;
  float hind = (length(vec2(w.x - 0.34, (w.y + 0.20 + 0.24 * w.x) * 0.84)) - 0.285) * p_spread;
  float body = (length(q * vec2(1.0, 0.25)) - 0.132);
  vec2 feeler = q - vec2(0.035, 0.40);
  vec2 v = vec2(0.245, 0.34);
  float tip = length(feeler - v * clamp(dot(feeler,v) / dot(v,v), 0.0, 1.0)) - 0.038;
  float d = min(min(fore, hind), min(body, tip));
  vec3 wing = mix(c1, c0, smoothstep(-0.055, 0.04, hind - fore));
  float band = abs(w.x - 0.67 + 0.19 * w.y) - 0.059;
  float spot = length(w - vec2(0.42, 0.32)) - 0.108;
  wing = mix(wing, c2, fillw(min(band, spot), 0.13));
  vec3 paint = mix(wing, c1, fillw(min(body, tip), 0.19));
  return vec4(inked(paint, d * 1.5), fillw(d, 0.3));
}`,
});

export const shuttleBulb = defineShape({
  name: 'shuttle-bulb',
  about: 'A pear-shaped pendant with a ribbed socket and bright bent filament.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float glass = length(q + vec2(0.0, 0.13)) - 0.635;
  float neck = max(q.x + 0.53 * q.y - 0.70, abs(q.y - 0.37) - 0.25);
  float socket = max(q.x - 0.333, abs(q.y - 0.714) - 0.176);
  float d = min(min(glass, neck), socket);
  float coil = max(abs(q.y + 0.26 - q.x * 0.88) - 0.055, q.x - 0.31);
  vec3 shell = mix(c1, c0, 0.22 + 0.78 * p_power);
  shell = mix(shell, c2, p_power * (0.44 * fillw(glass + 0.13, 0.28) + 0.56 * fillw(coil, 0.15)));
  vec3 cap = mix(c1, c0, 0.68 * fillw(abs(q.y - 0.715) - 0.044, 0.1));
  return vec4(inked(mix(shell, cap, fillw(socket, 0.2)), d), fillw(d, 0.45));
}`,
});

export const shuttleRadiance = defineShape({
  name: 'shuttle-radiance',
  about: 'A pool of light surrounded by broken spokes in flat styles.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float beam = abs(sin(7.0 * a)) * r;
  float outer = (0.71 + 0.12 * cos(6.0 * a)) * (0.63 + 0.37 * p_power);
  float ray = max(beam - 0.112, max(r - outer, 0.41 - r));
  float glow = halo(max(0.0, r - 0.12), 0.49) * (1.0 - smoothstep(0.77, 0.98, r));
  float alpha = EDGE > 0.2 ? p_power * (0.66 * glow + 0.22 * fillw(ray, 0.08)) : fillw(ray, 0.1);
  return vec4(mix(c0, c1, smoothstep(0.32, 0.83, r)), alpha);
}`,
});
