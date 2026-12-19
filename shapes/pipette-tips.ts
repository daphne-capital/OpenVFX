import { defineShape } from '../core/define.ts';

export const pipetteTips = defineShape({
  name: 'pipette-tips',
  about: 'A row of fluted sockets with hollow conical tips, a travelling reflection and a star at each outlet.',
  params: { layer: 0, count: 5, spacing: 0.38, length: 0.59, girth: 0.33, bore: 0.16, phase: 0, scan: 2, breadth: 1, ray: 0.22, calm: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float mid = 0.5 * (p_count - 1.0);
  float index = clamp(floor(uv.x / p_spacing + mid + 0.5), 0.0, p_count - 1.0);
  float x = uv.x - (index - mid) * p_spacing;
  float h = p_length;
  float y = uv.y / h;
  float r = min(0.16, p_spacing * p_girth);
  float seed = sin(5.3 * index + p_phase);
  float lip = max(r * p_bore, min(r * 0.31, PIXEL * 0.55));
  float z = clamp((y + 1.0) / 1.38, 0.0, 1.0);
  float radius = mix(lip, r * 0.8, z * (0.64 + 0.36 * z));
  float side = x / radius;
  float offset = (p_scan - index) / p_breadth;
  float heat = p_power * mix(1.0 - smoothstep(0.0, 1.14, abs(offset)), 0.82 + 0.15 * seed, p_calm);
  float axial = (0.07 * seed - 0.48) * (1.0 - p_calm * 0.5);
  float cone = max(abs(x) - radius, max(-1.0 - y, y - 0.42) * h);
  float socket = max(abs(x) - r * 0.92, (abs(y - 0.66) - 0.28) * h);
  float roll = max(abs(x) - r * 1.1, (abs(y - 0.94) - 0.065) * h);
  float ridge = max(abs(x) - r, (abs(y - 0.41) - 0.036) * h);
  float body = min(min(socket, cone), min(roll, ridge));
  if (p_layer < 0.5) {
    // A recessed mouth, vertical grip flutes and a narrow transparent wall below the collar.
    float a = x / r;
    float wall = smoothstep(0.46, 0.91, abs(side));
    float strip = 1.0 - smoothstep(0.06, 0.24, abs(side - axial));
    vec3 glass = mix(c1, c0, 0.22 + 0.68 * wall);
    glass = mix(glass, c2, 0.82 * strip + 0.12 * z);
    float grooves = smoothstep(-0.48, 0.42, cos(17.0 * a));
    vec3 grip = mix(c1, c0, (0.34 + 0.56 * grooves) * (1.0 - 0.6 * abs(a)));
    grip = mix(grip, c2, 0.73 * (1.0 - smoothstep(0.06, 0.17, abs(a - axial))));
    vec3 paint = mix(glass, grip, step(0.38, y));
    float band = min(roll, ridge);
    paint = mix(paint, mix(c0, c2, 0.54 - 0.38 * a), fillw(band, 0.035));
    float hole = length(vec2(a, (y - 0.968) * 16.0)) - 0.86;
    paint = mix(paint, c1, fillw(hole * r * 0.38, 0.038));
    paint = mix(paint, c2, 1.0 - smoothstep(0.012, 0.048, abs(y + 0.974)));
    return vec4(inked(paint, body * 7.0), fillw(body, 0.11));
  }
  if (p_layer < 1.5) {
    float progress = smoothstep(-1.14, 0.02, mix(offset, -0.14, p_calm));
    float center = mix(0.32, -0.96, progress);
    float d = abs(y - center - 0.12 * side) * h;
    float stripe = max(cone, d - h * 0.34 * heat);
    float edge = max(cone, max(abs(side - axial) * radius - 0.024 * heat, (y + 0.98 - heat * 1.32) * h));
    vec3 shine = mix(c0, c2, 1.0 - smoothstep(0.048, 0.16, d));
    return vec4(shine, fillw(min(stripe, edge), 0.042) * smoothstep(0.01, 0.23, heat));
  }
  // Two unequal pairs of opposing points, pinned to the small open end.
  vec2 q = vec2(x, uv.y + h * 0.98);
  float reach = p_ray * (1.0 + seed * 0.11) * heat;
  vec2 b = abs(vec2(q.x + q.y * 0.15, q.y - q.x * 0.15));
  float span = min(p_spacing * 0.47, p_ray * 0.82) * heat;
  float waist = min(reach * 0.19, span * 0.25);
  float star = min(b.x + b.y * waist / max(0.001, reach) - waist, b.y + 0.23 * b.x - 0.23 * span);
  float hot = fillw(star, 0.075) * smoothstep(0.03, 0.24, heat);
  float aura = halo(length(q), 0.003 + reach * 0.68) * EDGE * heat;
  return vec4(mix(c1, c0, hot), max(hot, aura * 0.86));
}`,
});
