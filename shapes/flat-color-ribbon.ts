import { defineShape } from '../core/index.ts';

// A flat paint fill, with no separate ink pass along either lip of the strip.
export const flatColorRibbon = defineShape({
  name: 'flat-color-ribbon',
  about: 'A three-color wave cut to two tapered tips, with an optional offset from the main wave.',
  params: { left: -0.95, right: 0.95, width: 0.13, bend: 0.2, waves: 1, phase: 0, offset: 0, taper: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    float t = clamp((uv.x - p_left) / max(0.001, p_right - p_left), 0.0, 1.0);
    float a = 3.26726 * p_waves * uv.x + p_phase;
    float arc = max(0.0, cos(1.63363 * uv.x));
    float y = p_bend * sin(a) + p_offset * arc * cos(0.75 * a);
    float radius = p_width * pow(max(0.0, sin(3.14159265 * t)), p_taper);
    float d = max(abs(uv.y - y) - radius, max(p_left - uv.x, uv.x - p_right));
    vec3 pigment = mix(c0, c1, smoothstep(0.05, 0.51, t));
    pigment = mix(pigment, c2, smoothstep(0.49, 0.95, t));
    return vec4(pigment, fillw(d, max(0.001, p_width)));
  }`,
});
