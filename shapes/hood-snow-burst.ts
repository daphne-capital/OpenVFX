import { defineShape } from '../core/index.ts';

// The crown sits at the play origin. The opening narrows at the chin and the
// shoulder line flares back out under it, with a fold crossing the collar.
export const winterHood = defineShape({
  name: 'winter-hood',
  about: 'A lined winter hood with a folded collar and a button at the throat.',
  params: { tuck: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, -uv.y);
    q.y = (q.y - p_tuck) / (1.0 - p_tuck);
    float x = abs(q.x);
    float arch = length(vec2(q.x, (q.y - 0.39) * 0.96)) - 0.38;
    float hem = 0.88 - 0.12 * x + 0.05 * cos(8.0 * q.x);
    float shoulder = max(max(x - 0.38 - 0.97 * (q.y - 0.58), q.y - hem), 0.4 - q.y);
    float d = min(arch, shoulder);
    float opening = length(vec2(q.x * (1.25 + 0.32 * q.y), (q.y - 0.45) * 1.03)) - 0.35;
    float fold = q.y - 0.73 + 0.46 * x;
    vec3 cloth = c0 * (0.66 + 0.34 * smoothstep(-0.21, 0.3, -q.x - 0.14 * q.y));
    cloth *= 1.0 - 0.28 * smoothstep(0.0, 0.055, fold);
    cloth = mix(cloth, c0, fillw(abs(fold - 0.07) - 0.033, 0.14));
    cloth = mix(cloth, c1, 0.36 * fillw(abs(arch + 0.055) - 0.014, 0.08) * (1.0 - smoothstep(0.23, 0.48, q.y)));
    cloth = mix(cloth, c0 * 0.42, fillw(opening - 0.05, 0.22));
    cloth = mix(cloth, mix(c0, c1, 0.62), fillw(opening - 0.027, 0.2));
    vec3 lining = c2 * (0.28 + 0.49 * smoothstep(0.22, 0.82, q.y));
    cloth = mix(cloth, lining, fillw(opening + 0.034, 0.22));
    float clasp = length(q - vec2(0.0, 0.782)) - 0.057;
    cloth = mix(cloth, c0 * 0.29, fillw(clasp - 0.022, 0.09));
    cloth = mix(cloth, c1, fillw(clasp, 0.09));
    return vec4(inked(cloth, d), fillw(d, 0.32));
  }`,
});

export const hoodSnow = defineShape({
  name: 'hood-snow',
  about: 'A scalloped wedge of packed snow draped over a curved crown.',
  params: { tuck: 0, depth: 0.09, melt: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y + p_tuck + 1.44 * x * x;
    float w = p_depth * p_melt;
    float lip = y + w * (0.51 + 0.22 * cos(42.0 * x + 1.0) + 0.13 * sin(75.0 * x));
    float ridge = y - w * (0.74 + 0.24 * cos(29.0 * x - 1.0));
    float d = max(max(-lip, ridge), abs(x) - 0.32 * p_melt + 1.8 * y * y);
    vec3 snow = mix(c1, c0, smoothstep(0.0, 0.046, lip));
    return vec4(inked(snow, 2.4 * d), fillw(d, 0.1));
  }`,
});
