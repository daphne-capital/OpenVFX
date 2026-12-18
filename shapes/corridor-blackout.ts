import { defineShape } from '../core/index.ts';

// Each point on a wall, ceiling or floor belongs to one bay. Logarithmic
// spacing keeps the fixtures and their reflections on the same perspective grid.
export const corridorBay = defineShape({
  name: 'corridor-bay',
  about: 'Receding ceiling strips, side doors and their pools of light in a passage.',
  params: {
    layer: 0, count: 5, depth: 1.6, width: 0.48, thickness: 0.18, spread: 0.75,
    phase: 0, reverse: 0, decay: 0.35, offset: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float y = abs(uv.y);
  float x = abs(uv.x - (PLAY - 0.5) * p_offset * (1.0 - y));
  float z = max(max(x / 1.08, y), 0.001);
  float outer = 0.81;
  float inner = outer * exp(-p_depth);
  float bay = log(outer / z) * p_count / p_depth;
  float index = clamp(floor(bay), 0.0, p_count - 1.0);
  float f = bay - index;
  float crossway = min(x / (1.08 * z), 1.0);
  float wall = uv.y / z;
  float unit = z * p_depth / p_count;
  float side = x / 1.08 - y;
  float cut = max(z - outer, inner - z);
  float rank = mix(p_count - 1.0 - index, index, p_reverse);
  float power = 1.0 - smoothstep(rank, rank + p_decay, p_phase);
  float depthTone = 0.48 + 0.52 * z / outer;
  float span = abs(f - 0.46);
  float socket = max((crossway - p_width) * z, (span - p_thickness) * unit);
  float seam = min(f, 1.0 - f) * unit;
  if (p_layer < 0.5) {
    if (z < inner) {
      vec2 end = vec2(x / 1.08, uv.y) / inner;
      float split = max(end.x - 0.56, abs(end.y + 0.14) - 0.8);
      float edge = fillw((abs(split) - 0.045) * inner, 0.03);
      float doors = fillw(split * inner, 0.04);
      float gap = fillw((end.x - 0.03) * inner, 0.03);
      vec3 back = mix(c0 * 0.12, c0 * 0.26, doors * (1.0 - gap));
      return vec4(mix(back, c1 * 0.39, edge) * (0.52 + 0.48 * power), 1.0);
    }
    float joint = fillw(seam - 0.013 * z, 0.06);
    float corner = fillw(abs(side) - 0.023 * z, 0.06);
    float door = max((abs(f - 0.53) - 0.28) * unit, (abs(wall + 0.16) - 0.72) * z);
    float jamb = fillw(abs(door) - 0.016 * z, 0.04);
    float base = fillw(abs(wall + 0.77) * z - 0.027 * z, 0.05);
    float rail = fillw(abs(crossway - 0.79) * z - 0.013 * z, 0.04);
    float isWall = step(0.0, side);
    float panel = mix(0.78 + 0.14 * step(0.0, uv.y), 0.95 - 0.48 * fillw(door, 0.1), isWall);
    float trim = max(max(joint, corner), mix(rail, max(jamb, base), isWall));
    vec3 paint = mix(c0 * panel, c2, trim);
    return vec4(paint * (0.48 + 0.52 * depthTone) * (0.37 + 0.63 * power), fillw(z - outer, 0.09));
  }
  if (p_layer < 1.5) {
    float d = max(max(socket - 0.026 * z, cut), -uv.y);
    float lip = fillw(abs(socket - 0.014 * z) - 0.009 * z, 0.03);
    return vec4(mix(c0 * 0.13, c1 * 0.62, lip) * depthTone, fillw(d, 0.05));
  }
  if (power <= 0.0) return vec4(c0, 0.0);
  if (p_layer < 2.5) {
    float fixture = max((crossway - p_width * power) * z, (span - p_thickness * power) * unit);
    float hot = fillw(fixture + 0.035 * z, 0.04);
    float ribs = fillw((abs(crossway - p_width * 0.83) - 0.018) * z, 0.03);
    vec3 lamp = mix(c0, c1, hot * (1.0 - ribs));
    return vec4(lamp, fillw(max(max(fixture, -uv.y), cut), 0.06));
  }
  if (p_layer < 3.5) {
    float pool = length(vec2(crossway / p_spread, (f - 0.46) / 0.44));
    float d = (pool - power) * unit;
    float streak = max((crossway - p_width * 0.78) * z, (span - p_thickness * 0.53) * unit);
    float shine = fillw(streak, 0.04);
    vec3 wet = mix(c0, c1, (1.0 - smoothstep(0.0, 1.0, pool)) * 0.65 + 0.34 * shine);
    return vec4(wet * depthTone, fillw(max(max(d, uv.y), cut), 0.13));
  }
  float fan = abs(f - 0.45) - (0.29 + 0.12 * wall) * power;
  float d = max(max(fan * unit, (abs(wall - 0.29) - 0.71 * power) * z), -side);
  float strip = max((abs(f - 0.15) - 0.043) * unit, (abs(wall - 0.11) - 0.33) * z);
  float wash = smoothstep(-0.5, 1.0, wall);
  vec3 light = mix(c0 * 0.24, c1 * 0.8, wash * wash);
  return vec4(mix(light, c2, fillw(strip, 0.04)) * depthTone, fillw(max(min(d, strip), cut), 0.08));
}`,
});
