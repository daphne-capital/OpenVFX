import { defineShape } from '../core/define.ts';

// The near edge of the cup moves forward as the petals fold over the pollen bed.
export const snapCorolla = defineShape({
  name: 'snap-corolla',
  about: 'A foreshortened flower with fluted overlapping petals and a cupped throat.',
  params: { fold: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x + 0.12, uv.y);
  float best = 3.0;
  vec3 paint = c0;
  for (int i = 0; i < 7; i++) {
    float a = p_phase + float(i) * 0.897598;
    vec2 axis = vec2(cos(a), sin(a));
    vec2 tip = vec2(0.63 * axis.x + p_fold * 0.43, axis.y * (1.0 - 0.44 * p_fold));
    float len = max(length(tip), 0.18);
    vec2 e = tip / len;
    vec2 v = vec2(dot(q,e), dot(q,vec2(-e.y,e.x)));
    float along = v.x / len;
    float span = 0.20 + 0.095 * clamp(along, 0.0, 1.0);
    vec2 local = vec2((along - 0.49) / 0.42, v.y / span);
    float d = (length(local) - 1.0) * span;
    d += 0.048 * smoothstep(0.72,0.93,along) * (1.0 - smoothstep(0.0,0.35,abs(local.y)));
    if (d < best) {
      best = d;
      float rib = (1.0 - smoothstep(0.02,0.11,abs(local.y))) * (1.0 - smoothstep(0.48,0.82,along));
      paint = mix(c1,c0,smoothstep(0.19,0.87,along));
      paint = mix(paint,c2,0.45 * rib + 0.25 * smoothstep(0.65,0.92,along));
    }
  }
  return vec4(inked(paint,best),fillw(best,0.46));
}`,
});

export const pollenBundle = defineShape({
  name: 'pollen-bundle',
  about: 'A tight packet of round grains with a scalloped rim and a bright centre.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv - vec2(0.24,0.03)) - 0.61;
  d = min(d, length(uv + vec2(0.32,0.25)) - 0.49);
  d = min(d, length(uv + vec2(0.31,-0.35)) - 0.43);
  vec3 body = mix(c1, c0, smoothstep(0.0,0.23,-d));
  body = mix(body,c2,fillw(length(uv - vec2(0.27,0.14)) - 0.26,0.32));
  return vec4(inked(body,d), fillw(d,0.55));
}`,
});
