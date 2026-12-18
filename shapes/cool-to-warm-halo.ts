import { defineShape } from '../core/index.ts';

export const thawWash = defineShape({
  name: 'thaw-wash',
  about: 'A cool veil recedes from the focus as a broad warm pool spreads beneath it.',
  params: { warmth: 0, radius: 0.5, softness: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
    float d = length(q);
    float outside = smoothstep(p_radius - p_softness, p_radius + p_softness, d);
    float shade = smoothstep(0.0, 1.45, d);
    vec3 frost = mix(c0, c1, 0.42 + 0.48 * shade);
    float heat = smoothstep(0.0, 0.76, p_warmth) * (1.0 - outside);
    heat += (1.0 - heat) * smoothstep(0.45, 1.0, p_warmth);
    return vec4(mix(frost, c2, heat), 0.72 + 0.28 * shade);
  }`,
});

export const thawHalo = defineShape({
  name: 'thaw-halo',
  about: 'A soft annulus with a brighter sunward arc and a fine luminous inner lip.',
  params: { radius: 0.5, width: 0.12, warmth: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
    float r = length(q);
    float d = r - p_radius;
    float angle = 0.5 + 2.15 * PLAY;
    float beam = dot(q, vec2(cos(angle), sin(angle))) / max(0.001, r);
    float sun = 0.5 + 0.5 * beam;
    float plume = halo(abs(d), p_width * (0.85 + 0.65 * sun));
    float lip = halo(abs(d + p_width * 0.22), max(p_width * 0.16, PIXEL * 1.3));
    vec3 tint = mix(c0, c1, p_warmth);
    return vec4(mix(tint, c2, 0.58 * lip + 0.22 * sun),
      (0.58 * plume + 0.42 * lip) * (0.45 + 0.55 * sun));
  }`,
});

export const thawHeart = defineShape({
  name: 'thaw-heart',
  about: 'A diffused pool of light within the halo.',
  params: { radius: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float d = length((uv - ANCHOR) * vec2(ASPECT, 1.0));
    float lightPool = halo(d, p_radius);
    return vec4(mix(c0, c1, lightPool * 0.6), lightPool);
  }`,
});
