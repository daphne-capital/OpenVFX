import { defineShape } from '../core/define.ts';

export const pullTile = defineShape({
  name: 'pull-tile',
  about: 'Rounded puzzle tile with a deep lower lip, a polished bevel and a recessed diamond inlay.',
  params: { inset: 0.43 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) - vec2(0.61, 0.66);
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.21;
    vec2 p = uv - vec2(0.0, 0.075);
    vec2 v = abs(p) - vec2(0.595);
    float face = length(max(v, 0.0)) + min(max(v.x, v.y), 0.0) - 0.19;
    float bevel = fillw(face + 0.105, 0.15);
    float shine = smoothstep(-0.62, 0.64, p.y - 0.36 * p.x);
    vec3 rim = mix(c1, c2, shine);
    vec3 enamel = mix(c0, c2, shine * 0.25);
    vec3 col = mix(c1, mix(rim, enamel, bevel), fillw(face, 0.15));
    float gem = (abs(p.x) + abs(p.y) - p_inset) * 0.7071;
    col = mix(col, c1, fillw(gem - 0.048, 0.12));
    col = mix(col, mix(c2, c0, 0.44 * step(p.y, p.x)), fillw(gem + 0.04, 0.12));
    return vec4(inked(col, edge), fillw(edge, 0.25));
  }`,
});
