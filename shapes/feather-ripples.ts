import { defineShape } from '../core/define.ts';

// The same vane silhouette clips both the travelling light and its trailing reflection.
export const ripplePlume = defineShape({
  name: 'ripple-plume',
  about: 'A split flight feather with a bowed shaft and swept barbs that catch a passing wave.',
  params: { bend: 0.2, teeth: 17, grain: 1, band: 0, phase: 0, breadth: 0.12, delay: 0, echo: 0.44 },
  glsl: `vec4 shape(vec2 uv) {
  float h = uv.y * 0.5 + 0.5;
  float x = uv.x - p_bend * (4.0 * h * (1.0 - h) - 0.24);
  float side = step(0.0, x);
  float r = abs(x);
  float t = clamp((h - 0.125) / 0.85, 0.0, 1.0);
  float vane = pow(max(0.0, 4.0*t*(1.0-t)), 0.69) * (0.79 - 0.23*t);
  float fibre = h - r * (0.15 + 0.065*t) - 0.037*r*r;
  float row = p_teeth * fibre + 0.37 * side + p_grain;
  float barb = abs(fract(row) - 0.5);
  float cleft = abs(fract(row / 4.0 + 0.12 * side) - 0.5);
  float cut = 0.32 * (1.0 - smoothstep(0.0, 0.042, cleft)) + 0.075 * (1.0 - smoothstep(0.0, 0.22, barb));
  float edge = vane * (0.86 + 0.17 * side) * (1.0 - cut);
  float body = max((r - edge) * 0.31, max(0.125 - h, h - 0.975) * 2.0);
  float spine = max((r - (0.094 - 0.074*h)) * 0.31, 2.0 * max(0.023 - h, h - 0.955));
  float d = min(body, spine);
  float mask = fillw(d, 0.09);
  if (p_band < 0.5) {
    float grain = smoothstep(0.14, 0.48, barb);
    float shade = 0.15 + 0.34 * side + 0.17 * grain + 0.18 * t;
    vec3 silk = mix(c0, c1, shade) * (0.60 + 0.17 * grain + 0.16*t);
    silk = mix(silk, c2, 0.58 * smoothstep(0.55, 0.96, r / max(edge, 0.01)));
    silk = mix(silk, c2, fillw(spine, 0.038));
    return vec4(inked(silk, d * 4.0), mask);
  }
  float drift = 0.82 * h + 0.18 * fibre + p_delay;
  float delta = abs(fract((p_phase - drift) / 0.64 + 0.5) - 0.5) * 0.64;
  float line = delta - p_breadth * (0.48 + 0.19 * smoothstep(0.1, 0.48, barb));
  float a = max(fillw(line * 2.0, 0.10), EDGE * 0.47 * halo(max(line, 0.0), p_breadth));
  float centre = 1.0 - smoothstep(0.09, 0.44, delta / p_breadth);
  vec3 rim = mix(c0, c1, side * 0.47) * (0.51 + 0.49 * centre);
  vec3 shine = mix(rim, c2, centre);
  float after = abs(fract((p_phase - drift - 0.17) / 0.64 + 0.5) - 0.5) * 0.64;
  float trace = fillw(2.0 * after - p_breadth * p_echo, 0.055) * step(0.01, p_echo);
  return vec4(mix(c0, shine, a), mask * max(a, trace));
}`,
});
