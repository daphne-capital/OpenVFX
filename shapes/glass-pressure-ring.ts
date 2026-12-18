import { defineShape } from '../core/index.ts';

// A bevel picks up two strips of reflected light on opposite sides of the glass.
export const glassPressureRing = defineShape({
  name: 'glass-pressure-ring',
  about: 'A pressure wave with a split rim and sliding specular highlights.',
  params: { radius: 0.7, width: 0.08, shine: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 n = uv / max(r, 0.001);
    float tilt = 0.58 + 0.32 * PLAY + 0.24 * U;
    float facing = dot(n, vec2(cos(tilt), sin(tilt)));
    float strip = smoothstep(0.94, 0.99, abs(facing));
    float d = r - p_radius;
    float w = max(PIXEL, p_width * (0.64 + 0.21 * strip));
    float rim = stroke(d, w);
    float gleam = stroke(d + 1.12 * w, w * 0.29) * smoothstep(0.82, 0.94, abs(facing));
    if (PIXEL > 0.0) gleam = 0.0;
    float sweep = smoothstep(0.45, 0.98, U);
    float mask = smoothstep(sweep * 1.14 - 0.09, sweep * 1.14, abs(facing) + 0.02);
    float bevel = smoothstep(-0.32, 0.22, d / w);
    vec3 body = mix(c1, c0, bevel);
    vec3 colour = mix(body, c2, max(gleam, strip * p_shine));
    float aura = halo(abs(d), w * 2.9) * 0.46 * EDGE;
    return vec4(colour, mask * max(max(rim, gleam), aura));
  }`,
});
