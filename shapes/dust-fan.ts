import { defineShape } from '../core/index.ts';

// The fan lies in a shallow ellipse. Bend each blade back as it approaches the shroud.
export const dustFan = defineShape({
  name: 'dust-fan',
  about: 'A recessed axial fan with swept paddles, a raised bearing and a rolled rim.',
  params: { angle: 0, blades: 4, pitch: 0.43 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_pitch);
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001) - p_angle + 0.73 * r;
    float sector = 6.2831853 / p_blades;
    float across = (fract(a / sector + 0.5) - 0.5) * r;
    float chord = 0.053 + 0.18 * r;
    float blade = max(abs(across) - chord, r - 0.72 + 1.5 * across * across);
    float band = abs(r - 0.845) - 0.064;
    float lip = abs(length(q + vec2(0.0, 0.14)) - 0.845) - 0.064;
    float rim = min(band, max(lip, q.y));
    float hub = length(q - vec2(0.0, 0.045)) - 0.193;
    float d = min(min(blade, hub), rim);
    vec3 paint = mix(c1, c0, smoothstep(-chord, 0.04, across));
    paint = mix(paint, c2, 1.0 - smoothstep(0.0, 0.028, abs(across - 0.65 * chord)));
    if (rim < blade) paint = mix(c1, c0, smoothstep(-0.055, 0.012, -band));
    if (hub < 0.0) paint = mix(c1, c2, smoothstep(-0.15, -0.11, -length(q - vec2(0.0, 0.09))));
    return vec4(inked(paint, d), fillw(d, 0.18));
  }`,
});
