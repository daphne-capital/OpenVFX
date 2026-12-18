import { defineShape } from '../core/index.ts';

// The lower edge of the sun disappears behind two narrow banks of haze.
export const duskSun = defineShape({
  name: 'dusk-sun',
  about: 'A low disc cut by horizontal seams of sunset light.',
  params: { sink: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(-0.31, 0.24 - p_sink);
    float disc = length(q) - 0.39;
    float horizon = 0.035 - uv.y;
    float gap = min(abs(uv.y - 0.118) - 0.021, abs(uv.y - 0.21) - 0.012);
    float d = max(max(disc, horizon), -gap);
    float bank = length(vec2(max(abs(uv.x + 0.19) - 0.66, 0.0), uv.y + 0.008)) - 0.018;
    float glint = length(vec2(max(abs(uv.x + 0.42) - 0.31, 0.0), uv.y + 0.089)) - 0.012;
    d = min(d, min(bank, glint));
    vec3 sky = mix(c1, c0, smoothstep(0.04, 0.42, uv.y));
    sky = mix(sky, c2, 0.62 * smoothstep(0.32, 0.63, uv.y));
    return vec4(inked(sky, d), fillw(d, 0.22));
  }`,
});
