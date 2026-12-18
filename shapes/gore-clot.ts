import { defineShape } from '../core/index.ts';

// A split, lobed clot with short rivulets, curled folds and a wet upper lip.
export const goreClot = defineShape({
  name: 'gore-clot',
  about: 'Torn tissue with a scalloped edge and glossy folds around a dark split.',
  params: { tear: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.y += 0.08 * sin(5.0 * q.x + PLAY * 4.0);
    float a = atan(q.y, q.x + 0.00001);
    float r = length(q);
    float scallop = sin(5.0*a + 6.0*PLAY) * 0.065 + sin(9.0*a + 2.0) * 0.055;
    float cuts = pow(max(0.0, cos(7.0*a + 0.7*sin(3.0*a) + PLAY*4.0)), 2.0);
    float rim = 0.51 + scallop + p_tear * 0.23 * cuts;
    float d = r - rim;
    float fold = sin(18.0*r + 1.8*sin(3.0*a + 0.8) + 0.9*sin(6.0*a));
    float split = abs(q.y + 0.065*sin(q.x*11.0) - 0.06*q.x) + 0.24*abs(q.x);
    float shade = smoothstep(0.03, 0.19, split) * (0.72 + 0.28*fold);
    vec3 tissue = mix(c1 * 0.33, c0, shade);
    float lip = smoothstep(0.64, 0.98, fold) * smoothstep(0.04,0.18,split);
    float shine = lip * smoothstep(-0.15,0.38,q.y - q.x*0.5);
    vec3 col = mix(tissue, c2, 0.42 * shine);
    return vec4(inked(col, d), fillw(d, 0.28));
  }`,
});
