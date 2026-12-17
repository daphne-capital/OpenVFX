import { defineShape } from '../core/index.ts';

export const tallyBird = defineShape({
  name: 'tally-bird',
  about: 'A songbird with a fanned tail and three flight feathers folding over its back.',
  params: { approach: 0, lift: 0, wing: 0, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.5 + vec2(p_approach, -p_lift);
    vec2 b = q - vec2(0.025, 0.33);
    b.y -= 0.21 * b.x;
    float belly = length(b * vec2(0.70, 1.0)) - 0.28;
    vec2 h = q - vec2(0.30, 0.535);
    float head = length(h) - 0.222;
    float beak = max(abs(h.y + 0.025) + 0.39 * (h.x - 0.19) - 0.092, 0.13 - h.x);
    vec2 t = q + vec2(0.25, -0.335);
    t.y += t.x * 0.31;
    float tail = max(abs(t.y) - 0.088 + 0.14 * t.x, max(t.x, -t.x - 0.46 + 0.86 * t.y));
    float feet = max(abs(abs(q.x - 0.056 + q.y * 0.21) - 0.10) - 0.031, abs(q.y - 0.068) - 0.095);
    vec2 w = q - vec2(0.10, 0.345);
    float a = 0.17 + 0.99 * p_wing;
    vec2 axis = vec2(-cos(a), sin(a));
    vec2 v = vec2(dot(w, axis) / p_reach, dot(w, vec2(axis.y, -axis.x)));
    float wing = length((v - vec2(0.18, 0.0)) * vec2(0.59, 1.0)) - 0.185;
    for (int i = 0; i < 3; i++) {
      float f = float(i) - 1.0;
      vec2 p = v - vec2(0.16, f * 0.079);
      p.y -= p.x * (f * 0.21 + 0.06);
      float len = 0.51 + f * 0.082;
      wing = min(wing, max(abs(p.y) - 0.102 + 0.114 * p.x, max(-p.x, p.x - len + 0.61 * abs(p.y))));
    }
    float body = min(min(head, belly), min(tail, feet));
    float d = min(min(body, beak), wing);
    vec3 plumage = mix(c0, c1, fillw(tail, 0.08));
    plumage = mix(plumage, c2, fillw(length((b - vec2(0.20, -0.14)) * vec2(0.78, 1.0)) - 0.19, 0.1));
    plumage = mix(plumage, c2, fillw(max(beak, -head), 0.08));
    plumage = mix(plumage, mix(c1, c0, smoothstep(-0.04, 0.20, v.y)), fillw(wing, 0.12));
    float eye = length(h - vec2(0.068, 0.035)) - 0.055;
    return vec4(inked(plumage, d * 1.3), fillw(d, 0.16) * (1.0 - fillw(eye, 0.06)));
  }`,
});

export const tallyLight = defineShape({
  name: 'tally-light',
  about: 'An oval pool of light behind the count with a bright pulse crossing it.',
  params: { radius: 0.7, sweep: 0, flat: 0, level: -0.38 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.5 - vec2(0.0, p_level);
    q.y *= 1.53;
    float d = length(q) / p_radius;
    float band = abs(q.x - p_sweep);
    float edge = abs(d - 0.89) - 0.049;
    float arc = max(edge, 0.68 - abs(q.x) / p_radius);
    float light = max(halo(d, 1.23) * (0.62 + 0.35 * halo(band, 0.45)), 0.58 * halo(max(arc, 0.0), 0.18));
    return vec4(mix(c0, c1, halo(band, 0.3)), mix(light, fillw(arc, 0.09), p_flat));
  }`,
});
