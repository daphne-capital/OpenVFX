import { defineShape } from '../core/index.ts';

// A bank of smoke lit only where it crosses the breathing circle.
export const eclipseMist = defineShape({
  name: 'eclipse-mist',
  about: 'Folded banks of shadow with a coloured inner rim of backlit smoke.',
  params: { phase: 0, drift: 1, pulse: 0.5, reach: 0.43, texture: 4, density: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 flow = vec2(cos(p_phase), sin(p_phase)) * p_drift;
    vec2 x = uv * vec2(0.94, 1.13);
    vec2 q = x * p_texture + PLAY * 13.0;
    float billow = fbm(q + 0.66 * flow);
    float fold = fbm(q * 1.73 + vec2(2.8 * billow, -1.9 * billow) - 0.51 * flow);
    float smoke = 0.6 * billow + 0.4 * fold;
    float r = length(uv);
    float d = length(x) - 0.65 - (smoke - 0.5) * 0.71 - 0.09 * (p_density - 1.0);
    d = max(d, r - 0.96);
    float rim = abs(r - p_reach) - 0.08 * (fold - 0.45);
    float lit = halo(max(0.0, rim), 0.19 + 0.12 * p_pulse);
    vec3 shadow = c0 * (0.19 + 0.18 * smoke);
    vec3 tint = mix(c1, c2, smoothstep(0.35, 0.73, fold));
    float strength = (0.12 + 0.88 * lit) * (0.28 + 0.72 * smoke) * (0.42 + 0.52 * p_pulse);
    if (EDGE < 0.2) {
      float band = step(0.53, smoke + 0.16 * lit) + step(0.68, smoke + 0.22 * lit);
      vec3 cloud = mix(shadow, tint, (0.16 + 0.22 * lit) * band);
      return vec4(inked(cloud, d), fill(d));
    }
    float coverage = halo(max(d + 0.16, 0.0), 0.23) * (0.45 + 0.54 * smoke) * p_density;
    return vec4(mix(shadow, tint, strength), min(1.0, coverage) * (1.0 - smoothstep(0.84, 0.99, r)));
  }`,
});

export const eclipseBand = defineShape({
  name: 'eclipse-band',
  about: 'A luminous filament, its coloured penumbra and two tapering wave crests.',
  params: { phase: 0, pulse: 0.5, width: 0.07, bloom: 0.2, layer: 0, curl: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 n = uv / max(r, 0.001);
    vec2 axis = vec2(cos(p_phase), sin(p_phase));
    float a = dot(n, axis);
    float b = dot(n, vec2(-axis.y, axis.x));
    float wave = 2.0 * a * b;
    float w = p_width * (0.74 + 0.32 * p_pulse + 0.22 * wave);
    float d = r - 0.60;
    if (p_layer < 0.5) {
      float k = abs(d - p_curl * wave * 0.55);
      vec3 hue = mix(c0, c1, 0.5 + 0.48 * a);
      if (EDGE < 0.2) return vec4(hue, stroke(k, w + p_bloom * (0.25 + 0.16 * p_pulse)));
      return vec4(hue, halo(k, p_bloom) * (0.45 + 0.53 * p_pulse) * (1.0 - smoothstep(0.86, 0.99, r)));
    }
    if (p_layer < 1.5) {
      vec3 hue = mix(c0, c1, smoothstep(-w * 0.55, 0.28 * w, d));
      hue = mix(hue, c2, (0.38 + 0.54 * p_pulse) * (0.5 + 0.5 * wave));
      return vec4(hue, stroke(d, w));
    }
    float trail = d - (0.09 + p_curl * (1.0 + wave)) * b;
    float crest = smoothstep(0.15, 0.88, abs(b));
    float edge = abs(trail) - max(w * 0.42, PIXEL * 0.72) * crest;
    return vec4(mix(c0, c1, 0.5 + 0.5 * b), fillw(max(edge, 0.13 - abs(b)), 0.045));
  }`,
});
