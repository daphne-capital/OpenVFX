import { defineShape } from '../core/define.ts';

// The arch meets the near half of an ellipse. The back half is visible through the ice.
export const iceVault = defineShape({
  name: 'ice-vault',
  about: 'A hollow cap with a bevel, a reflection and an uneven frost line along its foot.',
  params: { rim: 0.06, frost: 0.14, level: 1.1, gleam: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.1, 0.71) + vec2(0.0, 0.38);
  float r = length(vec2(q.x, min(q.y, 0.0) / 0.24 + max(q.y, 0.0)));
  float foot = sqrt(max(0.0, 1.0 - q.x*q.x)) * 0.24;
  float base = q.y + foot;
  float d = max(length(vec2(q.x, max(q.y, 0.0))) - 1.0, -base);
  float grain = vnoise(q * vec2(19.0, 6.0) + PLAY * 9.0);
  float edge = q.y + (grain - 0.5) * 0.13 + 0.065 * abs(q.x) - p_level;
  d = max(d, edge);
  float lip = 1.0 - smoothstep(p_rim * 0.45, p_rim, -d);
  float ice = 1.0 - smoothstep(0.0, 0.026, base - p_frost * (0.32 + grain));
  float back = stroke(q.y - foot, 0.014) * (1.0 - smoothstep(0.74, 1.0, abs(q.x)));
  float side = smoothstep(0.43, 1.0, r);
  float lightBand = abs(length((q - vec2(0.08, -0.02)) * vec2(0.94, 1.0)) - 0.87);
  float shine = stroke(lightBand, 0.062) * smoothstep(0.22, 0.46, q.y) * (1.0 - smoothstep(-0.42, -0.18, q.x));
  float glint = 1.0 - smoothstep(0.035, 0.12, abs(q.x + 0.48*q.y - p_gleam));
  float facet = 0.5 + 0.5 * cos(floor((q.x + 0.48 * q.y) * 6.0) * 4.0 + PLAY);
  float tint = 0.12 + 0.49 * side + 0.16 * facet + 0.15 * glint;
  vec3 body = mix(c0, c1, tint);
  body = mix(body, c2, max(ice * 0.76, back * 0.58));
  body = mix(body, c1, lip);
  body = mix(body, c2, max(shine, stroke(d + p_rim * 0.36, p_rim * 0.33)));
  float cover = EDGE > 0.2 ? min(1.0, 0.37 + 0.36 * side + 0.12 * facet + 0.18 * glint + lip + 0.5 * ice + shine) : 1.0;
  return vec4(inked(body, d * 2.6), cover * fillw(d, 0.14));
}`,
});
