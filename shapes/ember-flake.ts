import { defineShape } from '../core/index.ts';

// Draw a short arc of neighbouring coals in one local frame. The y axis points outwards.
export const emberFlake = defineShape({
  name: 'ember-flake',
  about: 'A group of glowing charcoal chips with fractured faces and tumbling edges.',
  params: { chips: 4, stepAngle: 0.19, radius: 1.5, chip: 0.3, heat: 0.8, roll: 0, spread: 0, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec4 result = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      float j = float(i);
      float h = hash21(vec2(j + 1.4, p_seed));
      float f = hash21(vec2(p_seed, j + 0.7));
      float a = (j - (p_chips - 1.0) * 0.5 + (h - 0.5) * 0.43) * p_stepAngle;
      vec2 centre = vec2(sin(a), cos(a) - 1.0) * p_radius;
      centre.y += (f - 0.5) * (0.48 * p_chip + p_spread);
      float scale = p_chip * (0.75 + f * 0.45) * (EDGE > 0.2 ? 1.0 : 1.5);
      vec2 q = rot2(6.28 * h + p_roll * (2.0 * f - 1.0)) * (uv - centre) / scale;
      q.x -= q.y * (0.3 * h - 0.12);
      float d = max(abs(q.x) - 0.215 + q.y * 0.07, abs(q.y) - 0.38);
      d = max(d, abs(q.x * 0.82 + q.y * 0.57) - 0.255);
      d = max(d, abs(q.x * 0.75 - q.y * 0.66) - 0.32);
      float body = fillw(d * scale, 0.27 * scale);
      float face = smoothstep(-0.25, 0.18, q.x - q.y * 0.52);
      float seam = fillw((abs(q.x + 0.07 - abs(q.y) * 0.45) + abs(q.y) * 0.28 - 0.105 * p_heat) * scale, 0.075 * scale);
      vec3 coal = mix(mix(c0, c1, face * 0.83), c2, seam);
      float light = EDGE > 0.2 ? halo(max(d, 0.0), 0.48) * p_heat : 0.0;
      float opacity = max(body, light);
      if (j < p_chips && opacity > result.a) {
        result = vec4(mix(c0, inked(coal, d), body), opacity);
      }
    }
    return result;
  }`,
});
