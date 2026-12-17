import { defineShape } from '../core/define.ts';

export const threadLight = defineShape({
  name: 'thread-light',
  about: 'A luminous pin with a small star of diffracted light.',
  params: { flare: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 a = abs(uv);
    float star = (a.x + a.y + 5.0*a.x*a.y - p_flare)*0.46;
    float d = min(r - 0.24, star);
    vec3 col = mix(c0, c1, fillw(r - 0.29, 0.3));
    return vec4(col, max(fillw(d, 0.24), EDGE * halo(r, 0.94)));
  }`,
});

// A folded metal eyelet opens into a pair of rotor arms. The light seated in
// its centre belongs to the filament, so the housing can be removed entirely.
export const threadCarrier = defineShape({
  name: 'thread-carrier',
  about: 'A diamond clasp with folding twin rotors and a notched undercarriage.',
  params: { wings: 0, spin: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    float w = p_wings;
    float frame = (q.x + abs(q.y) - 0.57) * 0.707;
    float hull = max(q.x * 0.68 + abs(q.y + 0.02) - 0.34, q.x - 0.39);
    float d = mix(frame, hull, w);
    float slit = abs(q.y - 0.065) + q.x * 0.19 - 0.11;
    vec3 paint = mix(c1, c0, smoothstep(-0.12, 0.1, q.y));
    paint = mix(paint, c2, fillw(slit, 0.17));
    if (w > 0.01) {
      vec2 a = q - vec2(0.58, 0.31);
      float arm = max(abs(q.y - 0.49*q.x + 0.095) - 0.084, abs(q.x - 0.405) - 0.22);
      float hub = max(abs(a.x) - 0.093, abs(a.y + 0.054) - 0.15);
      float blade = max(abs(a.x) - (0.29 + 0.075*cos(p_spin + uv.x)), abs(a.y - 0.075) - 0.068);
      float legs = max(abs(q.x + 0.46*q.y - 0.14) - 0.06, abs(q.y + 0.285) - 0.14);
      float gear = min(min(arm, legs), min(hub, blade)) + (1.0-w)*0.08;
      if (gear < d) paint = mix(c0, c2, smoothstep(0.14, 0.38, q.y));
      d = min(d, gear);
    }
    return vec4(inked(paint, d), fillw(d, 0.24));
  }`,
});
