import { defineShape } from '../core/index.ts';

// Fold the polar coordinate into a single cell. Distance to a short circular
// arc gives the same round ends at every angle, including across twelve o'clock.
export const lights = defineShape({
  name: 'marching-light-ring',
  about: 'Round-ended light bars with a travelling crest and individual ignition times.',
  params: { count: 16, width: 0.05, length: 0.5, phase: 0, crest: 0.2, charge: 0, layer: 0, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float pitch = 6.2831853 / p_count;
    float start = p_charge > 0.0 ? 0.0 : PLAY * p_count;
    float slot = atan(uv.x, uv.y + 0.00001) / pitch - p_phase - start;
    float nearest = floor(slot + 0.5);
    float index = mod(nearest, p_count);
    float along = (slot - nearest) * pitch;
    float radius = 0.74;
    float r = length(uv);
    float w = min(p_width, pitch * radius * 0.245);
    float halfArc = (0.425 * pitch - 1.36 * w / radius) * p_length;
    float excess = max(abs(along) - halfArc, 0.0);
    vec2 delta = vec2(r * cos(excess) - radius, r * sin(excess));
    float d = length(delta);
    float lag = index / p_count;
    float wave = pow(max(0.0, 1.0 - lag / p_crest), 1.4);
    float lit = 1.0;
    if (p_charge > 0.0) {
      float front = T / p_charge * p_count - index;
      lit = smoothstep(0.0, 1.0, front);
      wave = 1.0 - smoothstep(1.0, 1.0 + p_crest * p_count, front);
    }
    float pulse = 1.0 + wave * mix(0.2, 0.06, p_calm);
    float tint = EDGE > 0.2 ? wave : step(0.36, wave);
    if (p_layer < 0.5) {
      float rim = d - w * mix(0.82, pulse + 0.52, lit);
      float bloom = EDGE > 0.2 ? halo(max(rim, 0.0), w * 1.65) * lit * 0.53 : 0.0;
      return vec4(mix(c0, c1, wave * lit * 0.42), max(fillw(rim, w), bloom));
    }
    if (lit <= 0.0) return vec4(0.0);
    if (p_layer < 1.5) {
      float face = d - w * pulse * lit;
      return vec4(mix(c0, c1, tint), fillw(face, w));
    }
    float stripe = length(delta + vec2(w * 0.2, 0.0)) - w * (0.27 + wave * 0.17) * lit;
    return vec4(mix(c0, c1, wave), fillw(stripe, w * 0.4));
  }`,
});
