import { defineShape } from '../core/define.ts';

export const longBone = defineShape({
  name: 'pile-long-bone',
  about: 'A bowed shaft flaring into a pair of uneven knobs at either end.',
  params: { bow: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 local = uv * vec2(1.24, 1.56);
    float x = abs(local.x);
    float y = (local.y - p_bow * (1.0 - 1.5*x*x)) * 0.32;
    float flare = smoothstep(0.36, 0.76, x);
    float shaft = max(x - 0.76, abs(y) - (0.078 + 0.060*flare));
    float upper = length(vec2(x - 0.77 - 0.024*uv.x, y - 0.095)) - 0.123;
    float lower = length(vec2(x - 0.78 + 0.022*uv.x, y + 0.092)) - 0.113;
    float d = min(shaft, min(upper, lower));
    float ridge = smoothstep(-0.06, 0.022, y + 0.018*uv.x);
    vec3 shell = mix(c1, c0, 0.40 + 0.60*ridge);
    float glint = min(abs(y - 0.035 - 0.042*flare) + 0.028*x, abs(upper + 0.048) + max(0.0, 0.13-y));
    shell = mix(shell, c2, 0.8*fillw(glint - 0.027, 0.05));
    shell = mix(shell, c1*0.18, smoothstep(-0.043, -0.014, d));
    return vec4(inked(shell, d*2.4), fillw(d, 0.095));
  }`,
});

export const pileSkull = defineShape({
  name: 'pile-skull',
  about: 'A cracked cranium with hollow orbits, cheekbones and a short row of teeth.',
  params: { sockets: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    float dome = length((q - vec2(0.0, 0.20))*vec2(0.92, 1.0)) - 0.66;
    float cheek = length(q - vec2(0.45, -0.245)) - 0.194;
    vec2 jaw = abs(uv - vec2(0.0, -0.435)) - vec2(0.32, 0.091);
    float d = min(min(dome, cheek), length(max(jaw, vec2(0.0))) - 0.10);
    float tooth = length((vec2(abs(q.x - 0.19), q.y) - vec2(0.095, -0.625))*vec2(1.0, 0.58)) - 0.091;
    d = min(d, tooth);
    vec2 eye = q - vec2(0.327, -0.067);
    eye.y -= 0.20*eye.x;
    float orbit = length(eye*vec2(1.0, 0.93)) - 0.196*p_sockets;
    float nose = length((q - vec2(0.047, -0.345))*vec2(1.0, 0.66)) - 0.076;
    float holes = min(orbit, nose);
    float split = max(abs(q.x-0.19)-0.012, q.y+0.56);
    split = min(split, max(q.x-0.012, q.y+0.59));
    float crackX = 0.20 + 0.43*(uv.y-0.69) + 0.10*smoothstep(0.55, 0.59, uv.y);
    float crack = max(abs(uv.x-crackX)-0.018, 0.41-uv.y);
    float shade = smoothstep(-0.64, 0.55, uv.y - 0.60*uv.x);
    vec3 bone = mix(c1, c0, 0.48 + 0.52*shade);
    bone = mix(bone, c2, 0.86*fillw(dome+0.13, 0.35)*smoothstep(0.0, 0.44, uv.y-0.55*uv.x));
    bone = mix(bone, c1, 0.65*fillw(holes-0.052, 0.10));
    bone = mix(bone, c1*0.12, fillw(min(holes, min(split, crack)), 0.095));
    bone = mix(bone, c1*0.24, smoothstep(-0.052, -0.022, d));
    return vec4(inked(bone, d), fillw(d, 0.22));
  }`,
});
