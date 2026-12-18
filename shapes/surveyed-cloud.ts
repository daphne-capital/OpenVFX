import { defineShape } from '../core/index.ts';

// The summit is at (0, 0.4). Keep it fixed as the shoulders billow so
// the survey line always grazes the very top, even on a different seed.
export const surveyedCloud = defineShape({
  name: 'surveyed-cloud',
  about: 'A bank of cumulus with a sunlit cap and wind-sheared base.',
  params: { lean: 0, lit: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.x += p_lean * (0.4 - q.y);
    float crest = length(q - vec2(0.0, 0.04)) - 0.36;
    float left = length(q - vec2(-0.37, -0.08)) - 0.25;
    float right = length(q - vec2(0.34, -0.11)) - 0.29;
    float shoulder = min(length(q - vec2(-0.61, -0.19)) - 0.15,
                         length(q - vec2(0.62, -0.2)) - 0.13);
    float bank = min(min(crest, left), min(right, shoulder));
    float base = length(vec2(max(abs(q.x) - 0.66, 0.0), q.y + 0.24)) - 0.09;
    float d = max(min(bank, base), -q.y - 0.32);
    float shade = min(length(q - vec2(0.22, -0.37)) - 0.28,
                      length(q - vec2(-0.13, -0.44)) - 0.26);
    float under = min(shade, q.y + 0.21);
    vec3 paint = mix(c0, c1, fillw(under, 0.18));
    float cap = min(min(crest, left), right);
    float rim = max(-cap - 0.07 - 0.04 * p_lit, -q.y - 0.015);
    paint = mix(paint, c2, fillw(rim, 0.09) * (0.45 + 0.55 * p_lit));
    return vec4(inked(paint, d), fillw(d, 0.48));
  }`,
});
