import { defineShape } from '../core/index.ts';

export const solarLimb = defineShape({
  name: 'solar-limb',
  about: 'A scalloped photosphere edged with wind-swept tongues of plasma and an open center.',
  params: { radius: 0.6, width: 0.08, haze: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - p_radius;
    float a = atan(uv.y, uv.x + 0.00001) + PLAY * 6.283185;
    float b = a + 0.55 * d + 0.025 * sin(6.0 * a + 8.0 * U);
    float wave = 0.5 + 0.5 * sin(15.0 * b + 5.0 * U + 1.5 * sin(7.0 * b - 9.0 * U));
    float teeth = 0.5 + 0.5 * sin(39.0 * b - 11.0 * U + sin(12.0 * b + 6.0 * U));
    float fringe = 0.62 + wave * wave * (0.65 + 0.8 * teeth) + 0.38 * teeth;
    float edge = max(-d - 0.42 * p_width, d - fringe * p_width);
    float body = fillw(edge, 0.1);
    float heat = 1.0 - smoothstep(0.0, 0.55 * p_width + 0.0001, abs(d));
    vec3 plasma = mix(c0, c1, heat * (0.23 + 0.63 * wave));
    float mist = halo(max(edge, 0.0), max(p_width * 1.8, 0.001));
    return vec4(plasma, max(body, mist * p_haze));
  }`,
});
