import { defineShape } from '../core/index.ts';

// Two offset rows of checks follow the band rather than sliding under it.
export const gridDial = defineShape({
  name: 'race-grid-dial',
  about: 'Timing hoop with checkered shoulders and a bright inner lip.',
  params: { width: 0.1, checks: 32, span: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, abs(uv.x) + 0.0001);
    float w = p_width;
    float hoop = abs(r - 0.66) - w * 0.5;
    float shoulder = r - (0.68 + w * 0.5);
    float cells = a * p_checks / 6.2831853;
    float row = floor(shoulder / 0.095);
    float checker = mod(floor(cells) + row, 2.0);
    float panel = max(abs(shoulder - 0.095) - 0.095, (abs(a) - p_span) * r);
    vec3 band = mix(c0, c1, step(0.66 + w * 0.18, r));
    band = mix(band, c2, step(r, 0.66 - w * 0.28));
    vec3 paint = mix(band, mix(c1, c2, checker), step(panel, hoop));
    float d = min(panel, hoop);
    return vec4(paint, fillw(d, 0.11));
  }`,
});

export const startArrows = defineShape({
  name: 'race-start-arrows',
  about: 'Three tightly spaced forward chevrons in the starting lights’ place.',
  params: { width: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x + 0.74 * abs(uv.y) - 0.14;
    float i = clamp(floor(x / 0.49 + 0.5), -1.0, 1.0);
    float d = max(abs(x - i * 0.49) - p_width * 0.5, abs(uv.y) - 0.4);
    vec3 paint = mix(mix(c0, c1, step(-0.5, i)), c2, step(0.5, i));
    return vec4(inked(paint, d), fillw(d, 0.2));
  }`,
});
