import { defineShape } from '../core/define.ts';

// Find the nearest lantern in the unprojected circle so each material needs only one quad.
const layout = { radius: 0.7, depth: 0.82, count: 8, turn: 0, lamp: 0.18 };
const local = `vec2 lampPoint(vec2 point) {
  vec2 ground = point / vec2(1.0, p_depth);
  float stepAngle = 6.28318530718 / p_count;
  float bearing = atan(ground.y, ground.x + 0.00001);
  float angle = p_turn + stepAngle * floor((bearing - p_turn) / stepAngle + 0.5);
  vec2 centre = p_radius * vec2(cos(angle), p_depth * sin(angle));
  return (point - centre) / max(0.0001, p_lamp);
}`;

export const snowLanternFrame = defineShape({
  name: 'snow-lantern-frame',
  about: 'A tapered lantern with an open pane, a wire handle and a scalloped cap of snow.',
  params: { ...layout, cap: 0.22, pane: 0.32 },
  glsl: `${local}
vec4 shape(vec2 point) {
  vec2 uv = lampPoint(point);
  float x = abs(uv.x);
  float y = uv.y;
  float handle = abs(length(uv - vec2(0.0, 0.61)) - 0.245) - 0.048;
  float wall = max(x - p_pane - 0.095 - 0.045 * y, abs(y + 0.09) - 0.49);
  float hole = max(x - p_pane - 0.045 * y, abs(y + 0.09) - 0.345);
  float foot = max(x - p_pane - 0.17, abs(y + 0.61) - 0.083);
  float roof = max(x - p_pane - 0.19, max(0.305 - y, y - 0.63 + 0.45 * x));
  float top = 0.49 + p_cap - 0.32 * x + 0.02 * cos(12.0 * uv.x);
  float lip = 0.42 - 0.075 * cos(11.0 * uv.x + 0.7) - 0.09 * x;
  float snow = max(x - p_pane - 0.21, max(lip - y, y - top)) - 0.028;
  float frame = min(min(handle, foot), min(roof, max(wall, -hole)));
  float d = min(snow, frame);
  float bevel = max(fillw(abs(y + 0.555) - 0.033, 0.06), fillw(abs(y - 0.283) - 0.033, 0.06));
  vec3 enamel = mix(c0, c1, max(bevel, 0.32 * step(0.0, -uv.x)));
  vec3 frost = mix(c1, c2, smoothstep(lip, lip + 0.10, y));
  return vec4(inked(mix(enamel, frost, fillw(snow, 0.18)), d * 1.9), fillw(d, 0.2));
}`,
});

export const snowLanternLight = defineShape({
  name: 'snow-lantern-light',
  about: 'A steady luminous window with a bright almond centre and a diffuse surround.',
  params: { ...layout, pane: 0.32, spill: 0.7 },
  glsl: `${local}
vec4 shape(vec2 point) {
  vec2 q = lampPoint(point) + vec2(0.0, 0.09);
  float pane = max(abs(q.x) - p_pane - 0.045 * (q.y - 0.09), abs(q.y) - 0.363);
  float wick = length(vec2(q.x * 1.62, q.y + 0.04)) + 0.35 * q.y - 0.216;
  float aura = halo(length(q), p_spill);
  float a = EDGE > 0.2 ? 0.73 * aura : fillw(length(q) - p_spill * 0.82, 0.2);
  vec3 glass = mix(c0, c1, fillw(pane, 0.24));
  return vec4(mix(glass, c2, fillw(wick, 0.16)), max(a, fillw(pane, 0.18)));
}`,
});

export const snowLanternBank = defineShape({
  name: 'snow-lantern-bank',
  about: 'A shallow snow drift with two shelves of reflected light under the lamp.',
  params: { ...layout, phase: 0, spill: 0.82 },
  glsl: `${local}
vec4 shape(vec2 point) {
  vec2 uv = lampPoint(point);
  vec2 bank = vec2(uv.x / (0.84 + 0.68 * p_spill), (uv.y + 0.64) / 0.37);
  float d = length(bank) - 0.74 + 0.085 * sin(9.0 * bank.x + p_phase) * bank.y + 0.035 * cos(14.0 * bank.x);
  float r = length(bank + vec2(0.0, -0.11));
  float light = EDGE > 0.2 ? halo(r, 0.53) : fillw(r - 0.44, 0.15);
  vec3 snow = mix(c0, c1, fillw(d + 0.23, 0.18));
  float coverage = EDGE > 0.2 ? fillw(d, 0.5) * (1.0 - smoothstep(0.2, 0.89, r)) : fillw(d, 0.33);
  return vec4(inked(mix(snow, c2, light), d * 1.7), coverage);
}`,
});
