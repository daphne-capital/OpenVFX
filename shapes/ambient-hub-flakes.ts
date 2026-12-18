import { defineShape } from '../core/define.ts';

export const curledFlake = defineShape({
  name: 'hub-curled-flake',
  about: 'A clipped scrap with a bent corner and a sharp crease across the face.',
  params: { bend: 0.3, fold: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.y -= p_bend * (q.x * q.x - 0.24);
    float d = max(abs(q.x) - 0.81, abs(q.y + 0.12 * q.x) - 0.64);
    d = max(d, dot(q, vec2(0.68, 0.73)) - 0.65);
    d = max(d, dot(q, vec2(-0.86, -0.51)) - 0.68);
    d = max(d, dot(q, vec2(-0.44, 0.9)) - 0.72);
    float ridge = q.y - 0.22 * q.x + 0.10;
    vec3 body = mix(c1, c0, smoothstep(-0.07, 0.03, ridge));
    body = mix(body, c2, smoothstep(p_fold - 0.07, p_fold, q.x - q.y * 0.73));
    return vec4(inked(body, d), fill(d));
  }`,
});

export const axleHub = defineShape({
  name: 'flake-axle-hub',
  about: 'An open axle socket with a bevel and six recessed fasteners.',
  params: { bore: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = mod(atan(uv.y, uv.x + 0.00001) + 0.523599, 1.047198) - 0.523599;
    vec2 sector = r * vec2(cos(a), sin(a));
    float d = max(max(r - 0.91, sector.x - 0.84), p_bore - r);
    float bolt = length(sector - vec2(0.676, 0.0));
    float rim = max(0.78 - sector.x, r - 0.88);
    vec3 face = mix(c0, c1, step(r, p_bore + 0.13));
    face = mix(face, c2, max(step(rim, 0.0), step(abs(r - p_bore - 0.15), 0.035)));
    face = mix(face, c1, step(bolt, 0.125));
    face = mix(face, c2, step(length(sector - vec2(0.65, 0.022)), 0.064));
    return vec4(inked(face, d), fill(d));
  }`,
});
