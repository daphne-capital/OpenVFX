import { defineShape } from '../core/define.ts';

/** A whole string shares one narrow quad; the film is measured in bubble radii. */
export const bubbleString = defineShape({
  name: 'parallel-bubble-string',
  about: 'A straight string of clear air pockets with curved reflections and coloured lower lips.',
  params: { lip: 0.23, count: 6, radius: 0.27, rise: 3.8, acceleration: 0.24, lag: 0, salt: 0, beads: 0, calm: 0, growth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 point = uv * SIZE;
  float pitch = p_rise / p_count;
  vec4 result = vec4(0.0);
  for (int j = 0; j < 8; j++) {
    float index = float(j);
    if (index < p_count) {
      float seed = hash21(vec2(index + 1.0, p_salt));
      float phase = (index + p_lag + 0.1 * (seed - 0.5)) / p_count;
      float angle = 6.2831853 * (U + seed);
      float rest = (index + 0.5 + 0.3 * (p_lag - 0.5) + 0.09 * sin(angle)) / p_count;
      float t = mix(fract(U + phase), rest, p_calm);
      float y = p_rise * (t * (1.0 - p_acceleration * (1.0 - t)) - 0.5);
      float rank = mod(index + floor(3.0 * p_salt), 3.0);
      float scale = (rank < 0.5 ? 1.0 : (rank < 1.5 ? 0.66 : 0.82)) * (0.91 + 0.15 * seed);
      float room = pitch * 0.49 * (1.0 + p_acceleration * (2.0 * t - 1.0));
      float inflate = smoothstep(0.0, 0.09, t) * (0.8 + 0.26 * t) * (1.0 - smoothstep(0.91, 1.0, t));
      float radius = min(room, p_radius * scale) * p_growth * mix(inflate, 0.93 + 0.05 * sin(angle), p_calm);
      float bead = abs(rank - 1.0) < 0.5 ? 1.0 : 0.0;
      if (bead == p_beads && radius > 0.001 && abs(point.y - y) < radius * 1.15) {
        float squash = 1.0 + mix(0.055, 0.01, p_calm) * sin(angle + 12.5663706 * U);
        vec2 q = (point - vec2(0.0, y)) * vec2(1.0 / squash, squash) / radius;
        float r = length(q);
        float facing = dot(q, vec2(-0.56, 0.83));
        float band = max(p_lip * (1.12 - 0.34 * facing), PIXEL * SIZE.y / radius);
        float rim = max(r - 0.86, 0.86 - band - r);
        float arc = max(abs(r - 0.56) - 0.13, 0.40 - facing);
        float pin = length(q - vec2(0.22, 0.51)) - 0.11;
        float glint = min(arc, pin);
        float caustic = max(abs(r - 0.56) - 0.092, 0.42 + facing);
        vec3 film = mix(c1, c0, smoothstep(-0.64, 0.35, facing));
        film = mix(film, c0, 0.62 * smoothstep(0.72, 0.84, r));
        vec3 rgb = mix(inked(film, rim * 0.78), c0, fillw(caustic, 0.12));
        rgb = mix(rgb, c2, fillw(glint, 0.16));
        float d = min(rim, min(glint, caustic));
        float a = max(fillw(d, 0.32), EDGE * 0.24 * halo(max(d, 0.0), 0.13));
        if (a > result.a) result = vec4(rgb, a);
      }
    }
  }
  return result;
}`,
});
