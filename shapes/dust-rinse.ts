import { defineShape } from '../core/define.ts';

// The two passes share a seed and a centreline so that a transparent cut
// in the grit stays exactly underneath the corresponding water bead.
export const dustRinse = defineShape({
  name: 'dust-rinse',
  about: 'Powdery film with transparent channels, or the beads and wet edges cutting those channels.',
  params: { count: 5, bead: 1, bend: 1, grit: 1, down: 1, wind: 0, run: 1, water: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, p_down);
  float spacing = min(0.55, 1.52 / p_count);
  float lane = clamp(floor(q.x / spacing + 0.5*p_count), 0.0, p_count - 1.0);
  float seed = hash21(vec2(lane, PLAY));
  float phase = seed * 13.0;
  float start = 0.45 + 0.27 * fract(seed * 8.13);
  float age = max(0.0, U - 0.07 - 0.14 * seed);
  float travel = min(1.0, age * (1.28 + 0.94 * fract(phase)) * p_run);
  float head = start - (start + 0.52 + 0.24 * seed) * travel * (0.45 + 0.55 * travel);
  float y = clamp(q.y, head, start);
  float swing = sin(10.0 * y + phase) + 0.35 * sin(23.0 * y - phase);
  float axis = (lane + 0.5 - 0.5*p_count) * spacing;
  axis += min(spacing, 0.35) * (0.27 * (seed - 0.5) + 0.09 * p_bend * swing + 0.07 * p_wind * (start - y));
  axis = clamp(axis, (lane - 0.5*p_count + 0.32) * spacing, (lane - 0.5*p_count + 0.68) * spacing);
  float radius = min(0.092, spacing * 0.29) * p_bead * (0.66 + 0.37 * fract(phase + 0.32));
  radius *= smoothstep(0.0, 0.085, age);
  float channel = length(vec2(q.x-axis, q.y-y)) - radius * (0.76 + 0.13 * swing);
  float cut = fillw(channel, 0.05) * smoothstep(0.001, 0.01, radius);
  if (p_water < 0.5) {
    float cloud = vnoise(q*4.1 + PLAY*14.0);
    float grain = hash21(floor(q * (88.0 / p_grit)) + PLAY);
    float edge = length(q * vec2(1.0, 1.07)) - 0.58 - 0.36*cloud + 0.27*(grain - 0.5);
    float coat = fillw(edge, 0.45) * (1.0 - cut * smoothstep(0.0, 0.04, p_run));
    vec3 tone = mix(c0, c1, smoothstep(0.38, 1.11, 0.45*cloud + 0.72*grain));
    tone = mix(tone, c2, 0.38*smoothstep(0.72, 0.96, grain));
    return vec4(tone, coat * (EDGE > 0.2 ? 0.28 + 0.4*cloud : 1.0));
  }
  vec2 bead = vec2(q.x-axis, (q.y-head)*0.83);
  bead.x *= 1.0 + 0.3 * smoothstep(0.0, 0.1, bead.y);
  float d = length(bead) - radius;
  float body = fillw(d, 0.07);
  float light = fillw(length(bead - vec2(-0.33,0.4)*radius) - 0.26*radius, 0.02);
  float lip = smoothstep(0.15, 0.88, -bead.y / max(radius, 0.001));
  vec3 wet = mix(c0, c1, 0.83*smoothstep(-0.05, 0.06, bead.y));
  wet = mix(wet, c2, max(light, lip));
  float rim = stroke(channel, 0.012) * smoothstep(0.001, 0.02, radius);
  rim *= step(axis, q.x) * smoothstep(-0.35, 0.3, swing) * smoothstep(0.0, 0.16, y-head);
  rim *= 1.0-smoothstep(0.012, 0.042, PIXEL);
  return vec4(mix(c0, inked(wet, d * 4.0), body), max(rim, body) * smoothstep(0.001, 0.01, radius));
}`,
});
