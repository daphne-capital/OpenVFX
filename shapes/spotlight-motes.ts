import { defineShape } from '../core/index.ts';

// The aperture and the footprint are horizontal slices through the same cone.
export const moteShaft = defineShape({
  name: 'mote-shaft',
  about: 'A slanting shaft of dusty light with a few brighter lanes near the aperture.',
  params: { radius: 0.56, lean: 0.32, haze: 0.5, iris: 1, zone: -1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = (0.84 - uv.y) / 1.6;
    float w = p_radius * (0.15 + 0.85 * clamp(t, 0.0, 1.0)) * p_iris;
    float x = uv.x + (0.65 - t) * p_lean;
    float q = x / max(0.001, w);
    float side = abs(q);
    float endD = max(-t, t - 1.0) * 1.6;
    float lane = 0.5 + 0.5 * cos(13.0 * q + 0.7 * sin(6.2831853 * U));
    float beam = 1.0 - smoothstep(0.0, 1.15, side);
    float light = clamp(0.62 * beam + 0.22 * lane + 0.16 * (1.0 - t), 0.0, 1.0);
    vec3 col = mix(c1, c0, smoothstep(0.0, 0.7, light));
    col = mix(col, c2, smoothstep(0.46, 1.0, light));
    if (p_zone >= 0.0) {
      float cut = 0.74 + 0.18 * p_haze;
      float dist = abs(x + w * 0.08);
      float inner = 0.22 * w;
      float outer = 0.54 * w;
      float d = abs(x) - w * cut;
      if (p_zone > 1.5) d = dist - inner;
      else if (p_zone > 0.5) d = dist - outer;
      float streak = step(0.84, lane) * (1.0 - step(0.62, side));
      vec3 paint = mix(c0, c1, 0.15);
      return vec4(paint * (0.28 + 0.37 * p_haze + 0.09 * streak), fillw(max(endD, d), 0.1));
    }
    float feather = 1.0 - smoothstep(0.64, 1.22, side);
    float fade = (1.0 - 0.58 * t) * smoothstep(-0.01, 0.055, t);
    float density = (0.32 + 0.58 * light) * p_haze * feather * fade;
    return vec4(col, fill(endD) * density);
  }`,
});

export const moteFootprint = defineShape({
  name: 'mote-footprint',
  about: 'An elliptical splash of light with a narrow penumbra and a bright centre.',
  params: { radius: 0.56, lean: 0.32, depth: 0.2, iris: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 local = uv - vec2(0.35 * p_lean, -0.76);
    float width = max(0.001, p_radius * p_iris);
    float r = length(local / vec2(width, width * p_depth));
    float d = (r - 1.0) * width * p_depth;
    if (EDGE < 0.2) {
      vec3 paint = mix(c2, c0, step(0.52, r));
      return vec4(mix(paint, c1, step(0.88, r)), fillw(d, 0.15));
    }
    vec3 col = mix(c2, c0, smoothstep(0.0, 0.7, r));
    col = mix(col, c1, smoothstep(0.6, 1.12, r));
    return vec4(col, (1.0 - smoothstep(0.1, 1.21, r)) * 0.83);
  }`,
});
