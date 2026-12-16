import { defineShape } from '../core/define.ts';

// The lane markings, glare and reflections share a vanishing point.
export const wetRoadReflection = defineShape({
  name: 'wet-road-reflection',
  about: 'Paired pools of lamplight broken into horizontal facets by rough wet pavement.',
  params: { pass: 0, spacing: 0.35, beam: 0.2, grain: 24, shimmer: 1, stripe: 0.04, flare: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (0.86 - uv.y) / 1.72;
  float perspective = 0.52 + 0.48 * t;
  float x = uv.x / perspective;
  float angle = U * 6.2831853;
  float phase = angle + PLAY * 6.2831853;
  if (p_pass < 0.5) {
    float dash = abs(fract(4.7 * t - 1.7 * t * t + 0.12) - 0.5);
    float line = max(abs(x) - p_stripe, (dash - 0.26) * 0.55);
    float shoulder = abs(abs(x) - 0.86) - p_stripe * 0.55;
    float d = max(min(line, shoulder), abs(uv.y) - 0.85);
    vec3 paint = mix(c0, c1, 0.28 + 0.16 * vnoise(uv * vec2(40.0, 90.0)));
    return vec4(paint, fillw(d, 0.08) * (EDGE > 0.2 ? 0.66 : 1.0));
  }
  float lane = sign(x);
  float side = abs(x) - p_spacing;
  float wave = sin(phase + lane + t * 8.0) * p_shimmer;
  float top = 0.12 + 0.027 * lane + 0.026 * wave;
  float h = t - top;
  if (p_pass > 1.5) {
    vec2 q = vec2(side, h * 2.0) / p_flare;
    float r = length(q * vec2(0.6, 1.4));
    float glint = max(abs(q.y) - 0.023, abs(q.x) - 0.24 + 0.04 * wave);
    float d = min(glint, r - 0.061);
    float a = max(fillw(d, 0.07), EDGE * halo(r, 0.18));
    return vec4(mix(c0, c1, smoothstep(0.03, 0.15, r)), a);
  }
  // Sample short, wide patches in road space, so individual glints stay on the pavement.
  vec2 st = vec2(x * 7.0 + PLAY * 13.0, (t * 1.5 - t * t * 0.5) * p_grain);
  float grit = vnoise(st * vec2(2.1, 3.7));
  float puddle = vnoise(st + vec2(0.22 * wave, 0.0));
  float facet = 0.35 * grit + 0.65 * puddle;
  float beam = p_beam * (0.84 + 0.16 * wave);
  float edge = abs(side + beam * (grit - 0.5) * 0.46) / beam;
  float light = 1.35 - edge * 0.66 - abs(h) * 0.97 - 0.46 * smoothstep(0.57, 0.91, h)
              + (facet - 0.5) * 1.47 + 0.09 * p_shimmer * sin(phase * 2.0 + grit * 8.0 + t * 24.0);
  light -= smoothstep(0.68, 0.86, abs(x));
  float across = max(0.07 - abs(x), abs(x) - 0.83);
  float d = max(max((0.42 - light) * 0.2, -h - 0.024), max(h - 0.77, across));
  vec3 body = mix(c0, c1, smoothstep(0.42, 0.88, light));
  body = mix(body, c2, smoothstep(0.94, 1.4, light));
  float shine = halo(length(vec2(side / beam, h * 1.8)), 1.65);
  float mist = EDGE * shine * 0.7 * (1.0 - smoothstep(0.72, 0.94, abs(uv.y)));
  body = mix(body, c2, 0.23 * shine * EDGE);
  return vec4(body, max(fillw(d, 0.065), mist * (1.0 - smoothstep(0.72, 0.93, abs(x)))));
}`,
});
