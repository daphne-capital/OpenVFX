import { defineShape } from '../core/index.ts';

// Fold the outline into one sector per dot. All three passes share the same
// centre and pulse, so a change of count never splits a highlight from its dot.
export const dotOutline = defineShape({
  name: 'six-dot-outline',
  about: 'A circular row of round marks with a slow pulse passed from one to the next.',
  params: { count: 6, radius: 0.65, dot: 0.1, turn: 0, pulse: 0.2, weight: 1, offset: 0, softness: 0 },
  glsl: `vec4 shape(vec2 uv) {
    const float tau = 6.28318530718;
    float stepAngle = tau / p_count;
    float bearing = atan(uv.y, uv.x + 0.000001);
    float angle = p_turn + stepAngle * floor((bearing - p_turn) / stepAngle + 0.5);
    vec2 axis = vec2(cos(angle), sin(angle));
    float wave = 0.5 + 0.5 * cos(tau * (U + PLAY) - angle);
    float size = p_dot * (1.0 + p_pulse * (wave * wave - 0.5));
    vec2 local = uv - axis * p_radius - vec2(-0.65, 0.76) * (size * p_offset);
    if (size < max(0.0001, PIXEL * 0.8)) return vec4(0.0);
    float r = size * p_weight;
    float d = length(local) - r;
    float cover = fillw(d, r);
    float aura = halo(max(d, 0.0), r * 0.55);
    return vec4(c0, mix(cover, aura, p_softness));
  }`,
});
