import { defineShape } from '../core/define.ts';

export const lookingGlass = defineShape({
  name: 'mirror-lift-glass',
  about: 'Polished oval with paired oblique window reflections and a silvered inner lip.',
  params: { sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - 0.786;
    float pane = uv.x - 0.48 * uv.y - p_sweep;
    float stripe = max(fillw(abs(pane) - 0.102, 0.15), fillw(abs(pane - 0.198) - 0.034, 0.08));
    float pool = clamp(0.58 + uv.y * 0.45 - uv.x * 0.28 - r*r * 0.25, 0.0, 1.0);
    vec3 glass = mix(c1, c0, pool);
    glass = mix(glass, c2, stripe * (0.54 + 0.28 * uv.y));
    glass = mix(glass, c2, fillw(abs(r - 0.741) - 0.014, 0.08));
    return vec4(inked(glass, d), fillw(d, 0.25));
  }`,
});

export const mirrorBezel = defineShape({
  name: 'mirror-lift-bezel',
  about: 'Turned rim with alternating bevels and four pointed jewel settings.',
  params: { rim: 0.115 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float band = r - 0.77;
    float d = abs(band - p_rim * 0.5) - p_rim * 0.5;
    vec2 a = abs(uv);
    vec2 stud = vec2(min(a.x, a.y), max(a.x, a.y) - (0.77 + p_rim * 0.46));
    float jewel = (stud.x + abs(stud.y) * 0.78) - 0.102;
    float edge = min(d, jewel);
    float bevel = clamp(band / p_rim, 0.0, 1.0);
    float shine = smoothstep(-0.55, 0.67, (uv.y - uv.x) * sign(bevel - 0.5));
    vec3 metal = mix(c1, c0, 0.18 + 0.82 * shine);
    metal = mix(metal, c2, fillw(abs(bevel - 0.5) * p_rim - 0.012, 0.07));
    metal = mix(metal, mix(c0, c2, step(0.0, stud.y)), fillw(jewel + 0.026, 0.12));
    return vec4(inked(metal, edge * 2.6), fillw(edge, 0.15));
  }`,
});

export const peelingShade = defineShape({
  name: 'mirror-lift-shade',
  about: 'A hooded shadow stretching into forked, curling tails as it peels free.',
  params: { curl: 0.3, phase: 0, stretch: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = clamp((0.42 - uv.y) * 0.77, 0.0, 1.0);
    float x = uv.x - p_curl * t * sin(6.5 * t + p_phase);
    vec2 head = vec2(x, (uv.y - 0.42) * p_stretch);
    float hood = length(head) - 0.47;
    float side = abs(x + 0.042 * sin(12.0*t + p_phase));
    float mantle = side - (0.42 + 0.22 * sin(4.8*t)) * (1.0 - t);
    mantle = max(mantle, max(uv.y - 0.39, -0.855 - uv.y));
    float streamer = abs(side - 0.53 * (1.0 - 0.54*t)) - (0.185 - 0.22*t);
    streamer = max(streamer, max(uv.y - 0.17, -0.66 - uv.y));
    float d = min(hood, min(mantle, streamer));
    vec2 eye = vec2(abs(head.x) - 0.188, head.y + 0.034 - abs(head.x) * 0.28);
    float slit = length(eye * vec2(0.61, 1.0)) - 0.086;
    float trim = fillw(-d - 0.116, 0.1);
    vec3 shade = mix(c0, c1, trim * (0.54 + 0.39 * smoothstep(-0.4, 0.4, x)));
    shade = mix(shade, c2, fillw(slit, 0.09));
    return vec4(inked(shade, d * 3.0), fillw(d, 0.18));
  }`,
});
