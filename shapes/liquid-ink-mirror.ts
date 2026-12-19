import { defineShape } from '../core/define.ts';

// The meniscus, the reflected skylight and its waves share a single moving boundary.
export const inkMirror = defineShape({
  name: 'ink-mirror',
  about: 'A convex ink bead flattens, bending the image of a skylight across a train of circular waves.',
  params: {
    layer: 0, flatness: 0, phase: 0, soak: 0, travel: 0, count: 3, width: 0.025,
    slope: 0.5, gloss: 0.2, bend: 1, tint: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float f = p_flatness;
  float pores = vnoise(uv * 6.0 + vec2(p_phase, 1.7));
  float edge = 0.89 + f * (0.013 * sin(uv.x * 9.0 + p_phase) + 0.011 * sin(uv.y * 13.0 - p_phase));
  float d = r - edge + p_soak * (0.12 + 0.46 * pores + 0.22 * vnoise(uv * 15.0));
  float wet = fill(d);
  float side = dot(uv, vec2(-0.56, 0.83));
  if (p_layer < 0.5) {
    float lip = smoothstep(-0.16, -0.025, d);
    float lightSide = smoothstep(-0.4, 0.81, side);
    float floorTone = mix(0.055, 0.72, p_tint);
    vec3 body = mix(c0, c1, 0.35 + 0.3 * uv.y) * (floorTone + 0.12 * f * lightSide);
    vec3 rim = mix(c1, c2, lightSide) * (0.65 + 0.34 * abs(side));
    body = mix(body, rim, lip);
    float arc = stroke(d + 0.083, mix(0.092, 0.035, f)) * smoothstep(0.32, 0.77, abs(side));
    return vec4(inked(mix(body, mix(c0, c2, lightSide), arc), d), fillw(d, 0.34));
  }
  // Each crest has a trailing trough. Its slope displaces the reflection, not the pool's edge.
  float spacing = 0.235;
  float index = clamp(floor((p_travel - r) / spacing + 0.5), 0.0, p_count - 1.0);
  float front = p_travel - spacing * index;
  float delta = r - front;
  float strength = smoothstep(0.0, 0.12, front) * (1.0 - smoothstep(0.49, 0.84, front));
  float slope = sin(26.74 * delta) * (1.0 - smoothstep(0.055, 0.118, abs(delta))) * strength;
  if (p_layer > 1.5) {
    float facing = abs(side) / max(0.03, r);
    float crest = stroke(delta, p_width * strength * (0.5 + 0.86 * facing));
    float echo = stroke(delta + p_width * 1.6, p_width * 0.55 * strength) * smoothstep(0.35, 0.78, facing);
    vec3 wave = mix(c0, c2, smoothstep(0.58, 0.97, facing)) * (0.34 + 0.66 * facing);
    float coverage = max(crest, echo) * strength * wet;
    if (EDGE <= 0.2) {
      float endArc = step(0.18 + 0.65 * (1.0 - facing), strength);
      coverage = max(crest, step(0.6, echo)) * endArc * wet;
    }
    return vec4(mix(wave, c1, echo), coverage);
  }
  vec2 q = uv * (1.0 + 0.17 * p_bend * slope + (1.0 - f) * r * r);
  float x = q.x - p_slope * q.y + 0.37 - f * 0.22 + 0.09 * sin(p_phase);
  float y = q.y + 0.17 * q.x;
  float span = p_gloss * (0.58 + 0.42 * f);
  float bar = abs(x) - span;
  float strip = abs(x - 1.62 * span) - 0.28 * span;
  float pane = max(min(bar, strip), abs(y - 0.18) - (0.18 + 0.58 * f));
  pane = max(pane, 0.025 - abs(y - 0.28));
  float glint = length((uv - vec2(-0.35, 0.43)) * vec2(0.82, 1.31)) - 0.176 * (1.0 - f);
  float shine = fillw(max(min(pane, glint), d + 0.095), 0.18);
  vec3 sky = mix(c0, c1, smoothstep(-0.52, 0.46, y));
  sky = mix(sky, c2, max(1.0 - f, smoothstep(0.26, 0.68, y)));
  return vec4(sky * (0.54 + 0.46 * smoothstep(-0.45, 0.32, y)), shine);
}`,
});
