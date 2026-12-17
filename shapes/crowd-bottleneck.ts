import { defineShape } from '../core/define.ts';

export const pedestrian = defineShape({
  name: 'pedestrian',
  about: 'A walker from above, with swinging sleeves, shoes and the brim of a cap.',
  params: {
    radius: 1,
    ax: 0, ay: 0, arot: 0, astep: 0, asize: 0,
    bx: 0, by: 0, brot: 0, bstep: 0, bsize: 0,
    cx: 0, cy: 0, crot: 0, cstep: 0, csize: 0,
  },
  glsl: `vec4 walker(vec2 pt, vec2 offset, float angle, float gait, float radius, vec3 shirt) {
    if (radius < 0.003) return vec4(0.0);
    vec2 q = (pt - offset) / radius;
    vec2 uv = vec2(dot(q, vec2(cos(angle), sin(angle))), dot(q, vec2(-sin(angle), cos(angle))));
    float side = sign(uv.y);
    float swing = side * gait;
    vec2 foot = vec2(uv.x - 0.36 * swing - 0.05, abs(uv.y) - 0.24);
    float shoes = length(foot * vec2(0.62, 1.0)) - 0.16;
    vec2 arm = vec2(uv.x + 0.27 * swing, abs(uv.y) - 0.56);
    float sleeve = length(arm * vec2(0.86, 1.0)) - 0.22;
    float coat = length(uv * vec2(1.2, 0.77)) - 0.49;
    float head = length(uv - vec2(0.08, 0.0)) - 0.37;
    float brim = length((uv - vec2(0.35, 0.0)) * vec2(1.2, 1.0)) - 0.26;
    float body = min(sleeve, coat);
    vec3 rgb = mix(c1, shirt, fillw(body, 0.38));
    rgb = mix(rgb, c2, fill(brim));
    rgb = mix(rgb, 0.58 * c1, fill(head));
    rgb = mix(rgb, c2, fillw(length(uv - vec2(0.11, 0.06)) - 0.264, 0.34));
    float d = min(min(body, shoes), min(head, brim));
    return vec4(inked(rgb, d), fillw(d, 0.43));
  }
  vec4 shape(vec2 uv) {
    vec2 pt = uv * p_radius;
    vec4 a = walker(pt, vec2(p_ax, p_ay), p_arot, p_astep, p_asize, c0);
    vec4 b = walker(pt, vec2(p_bx, p_by), p_brot, p_bstep, p_bsize, c1);
    vec4 c = walker(pt, vec2(p_cx, p_cy), p_crot, p_cstep, p_csize, c0);
    vec4 pair = a.a > b.a ? a : b;
    return pair.a > c.a ? pair : c;
  }`,
});

export const laneBarrier = defineShape({
  name: 'lane-barrier',
  about: 'A striped rail with capped ends.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float d = max(abs(uv.x) - 0.61, abs(uv.y) - 0.98);
    float stripe = step(0.5, fract(3.5 * uv.y - 0.32 * uv.x));
    vec3 rgb = mix(c0, c1, stripe);
    rgb = mix(rgb, c2, step(0.82, abs(uv.y)));
    return vec4(inked(rgb, d), fillw(d, 0.24));
  }`,
});

export const routeArrow = defineShape({
  name: 'route-arrow',
  about: 'A chevron indicating the direction of foot traffic.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float d = max(abs(uv.x + 0.8 * abs(uv.y) - 0.24) - 0.3, abs(uv.y) - 0.77);
    return vec4(inked(c0, d), fillw(d, 0.31));
  }`,
});
