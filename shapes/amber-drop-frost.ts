import { defineShape } from '../core/define.ts';

/** Rounded foot and two sloping shoulders, with a fern of ice growing up the middle. */
export const amberDropFrost = defineShape({
  name: 'amber-drop-frost',
  about: 'A glossy drop or its climbing, faceted coat of frost.',
  params: { breadth: 1, frost: 0, front: 0, spacing: 0.24, vein: 0.03 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x / p_breadth, uv.y + 0.28);
    float r = length(q);
    float d = q.y > 0.28 ? 0.866 * abs(q.x) + 0.5 * q.y - 0.56 : r - 0.56;
    if (p_frost < 0.5) {
      float lens = smoothstep(0.12, 0.52, length(q - vec2(0.09, -0.14)));
      vec3 amber = c0 * (1.0 - 0.52 * lens);
      float edge = stroke(d + 0.105, 0.06) * smoothstep(0.04, 0.45, -q.y + q.x);
      float gleam = length(vec2(q.x + 0.33 - 0.32 * q.y, (q.y - 0.14) * 0.52));
      amber = mix(amber, c1, 0.62 * edge + 0.24 * (1.0 - lens));
      amber = mix(amber, c2, max(fillw(gleam - 0.07, 0.12),
        fillw(length(q + vec2(0.37, 0.1)) - 0.035, 0.08)));
      return vec4(inked(amber, d), fillw(d, 0.15));
    }
    float x = abs(q.x + 0.04 * sin(5.0 * q.y + PLAY * 6.28));
    float line = q.y - x * 0.78;
    float bough = abs(fract(line / p_spacing + 0.5) - 0.5) * p_spacing;
    float sprig = abs(fract((x - 0.24 * q.y) * 8.0) - 0.5) * 0.125;
    float ridge = min(x, min(bough * 0.83, max(sprig, bough - 0.073) + 0.008));
    float ice = uv.y - p_front + 0.14 * vnoise(uv * 9.0 + PLAY) - 0.25 * abs(q.x);
    float boundary = max(d, ice - 0.12 * (1.0 - smoothstep(0.0, 0.055, ridge)));
    float plane = fract(line / p_spacing) * 0.54 + 0.36 * step(0.0, q.x);
    vec3 glass = mix(c0, c1, 0.12 + plane * 0.85);
    float veins = fillw(ridge - p_vein * (1.0 - x), 0.05);
    glass = mix(glass, c2, max(veins, stroke(boundary + 0.075, 0.04)));
    glass = mix(glass, c1, fillw(ridge - 0.009, 0.02));
    return vec4(inked(glass, boundary), fillw(boundary, 0.12));
  }`,
});
