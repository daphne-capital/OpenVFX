import { defineShape } from '../core/define.ts';

export const poleProjection = defineShape({
  name: 'parallel-pole-sway',
  about: 'A row of planted sockets with shared, pivoting cast shadows and optional refracted light.',
  params: { layer: 0, count: 5, span: 0.94, reach: 1.13, thickness: 0.039, angle: 0,
    softness: 0.55, grain: 1, current: 0, motion: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 clock = vec2(cos(p_phase), sin(p_phase)) * p_motion;
  float water = p_current;
  float grit = vnoise(uv * 13.0 + p_grain);
  float sand = vnoise(uv * 3.6 - p_grain);
  vec2 corner = abs(uv) - vec2(0.78, 0.59);
  float edge = length(max(corner, vec2(0.0))) + min(max(corner.x, corner.y), 0.0) - 0.16;
  edge += (grit - 0.5) * 0.028 + (sand - 0.5) * 0.055;
  float waves = sin(15.0 * uv.y + 3.1 * clock.x + 2.3 * sin(uv.x * 6.0 + clock.y));
  float ripple = sin(12.0 * uv.x - clock.y * 2.5 + 2.2 * sin(uv.y * 9.0 + clock.x));
  float caustic = pow(max(0.0, 1.0 - abs(waves + ripple * 0.8)), 5.0) * water;
  if (p_layer < 0.5) {
    float course = (uv.y + 0.08) * 3.3;
    float across = uv.x * 1.64 + floor(course) * 0.5;
    vec2 jointDist = abs(fract(vec2(across, course) + 0.5) - 0.5) / vec2(1.64, 3.3);
    float joint = (1.0 - smoothstep(0.0015, 0.009, min(jointDist.x, jointDist.y))) * (1.0 - water);
    float spec = smoothstep(0.76, 0.85, grit) * 0.19;
    float slab = hash21(floor(vec2(across, course)) + p_grain);
    float light = 0.24 + uv.y * 0.18 + sand * 0.28 + spec + 0.38 * caustic + 0.14 * slab * (1.0 - water);
    vec3 bed = mix(c0, c2, clamp(light, 0.0, 1.0));
    float shade = 0.21 + 0.24 * (1.0 - smoothstep(-0.65, 0.30, uv.y + 0.15 * sand));
    bed = mix(bed, c1, shade + 0.26 * joint + 0.16 * smoothstep(-0.16, -0.02, edge));
    bed *= 1.0 - water * (0.22 + 0.2 * ripple + 0.11 * waves);
    bed = mix(bed, c2 * 1.36, caustic * 0.82);
    return vec4(inked(bed, 3.0 * edge), fillw(edge, 0.35));
  }
  // Undo the shear first: on every scan line the nearest upright then owns the sample.
  float spacing = p_span / (p_count - 1.0);
  float width = min(p_thickness, spacing * 0.32);
  float y = uv.y + 0.55;
  float slope = sin(p_angle) / cos(p_angle);
  float limit = (0.865 - 0.5 * p_span) / p_reach;
  float dx = slope / sqrt(1.0 + slope * slope / (limit * limit));
  float refraction = water * (0.022 * waves + 0.012 * ripple) * smoothstep(0.0, 0.4, y);
  float x = uv.x - (p_layer < 2.5 ? dx * y + refraction : 0.0);
  float index = clamp(floor((x + p_span * 0.5) / spacing + 0.5), 0.0, p_count - 1.0);
  float local = x + p_span * 0.5 - spacing * index;
  float reach = p_reach * (0.93 + 0.07 * sin(index * 3.9 + p_grain)) * cos(p_angle);
  float h = clamp(y / reach, 0.0, 1.0);
  vec3 umbra = mix(c1, c0, 0.12 * h + 0.08 * caustic) * (0.30 + 0.23 * h);
  umbra = mix(umbra, mix(c0, c2, sand), h * h * (0.17 + 0.21 * grit) + 0.13 * caustic);
  if (p_layer > 2.5) {
    float r = min(width * 2.12, spacing * 0.43);
    vec2 base = vec2(local, y * 1.35);
    float d = length(base) - r;
    float top = length(base - vec2(0.0, -0.28 * r));
    vec3 rim = mix(c1 * 0.36, c0, smoothstep(-0.3, 0.6, -base.y / r));
    vec3 socket = mix(rim, c2, 1.0 - smoothstep(0.48, 0.58, top / r));
    socket = mix(socket, umbra, 1.0 - smoothstep(0.78, 0.94, length(base) / r)) * 0.38 + socket * 0.62;
    return vec4(inked(socket, d * 3.0), fillw(d, 0.05));
  }
  float d = length(vec2(local, 2.0 * (y - clamp(y, 0.0, reach)))) - width;
  float blur = p_softness * min(width * (0.45 + 1.1 * h), spacing * 0.46 - width);
  if (p_layer < 1.5) {
    vec3 shade = mix(umbra, c0, 0.28 + 0.27 * h);
    return vec4(shade, fillw(d - blur, 0.07 + blur));
  }
  return vec4(umbra, fillw(d, 0.025 + blur));
}`,
});
