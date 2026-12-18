import { defineShape } from '../core/define.ts';

/** A pointed escutcheon with a rolled lip and a ripple of reflected light. */
export const dewShield = defineShape({
  name: 'dew-shield',
  about: 'A curved shield rim framing a recessed liquid face.',
  params: { rim: 0.13, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float bend = max(0.0, 0.12 - y);
  float wall = x - 0.69 + 0.61 * bend * bend;
  float crown = y - 0.81 + 0.33 * x;
  float point = (-y - 0.86 + x * (0.59 + 0.55 * x)) * 0.75;
  float d = max(crown, max(wall, point));
  float w = p_rim;
  float lip = fillw(abs(d + w * 0.5) - w * 0.5, 0.22);
  float seam = fillw(abs(d + w * 0.68) - w * 0.11, 0.08);
  float shine = 1.0 - smoothstep(0.0, 0.22, abs(uv.x + y * 0.49 - p_sweep));
  vec3 edge = mix(c0, c1, 0.85 * smoothstep(-0.26, 0.55, -y + uv.x * 0.65));
  edge = mix(edge, c2, max(0.65 * shine, seam * 0.88));
  vec3 face = mix(c1, c0, 0.26 + 0.48 * smoothstep(-0.6, 0.5, y) + 0.16 * step(0.0, uv.x));
  float film = EDGE > 0.2 ? 0.32 + 0.18 * shine : 0.0;
  float a = max(lip, fill(d) * film);
  return vec4(inked(mix(face, edge, lip), d * 1.6), a);
}`,
});

/** A round bead drawn out to a cusp, with a caustic at its foot. */
export const dewHeart = defineShape({
  name: 'dew-heart',
  about: 'A raised drop of liquid with a curved foot and a small reflected glint.',
  params: { pinch: 0.54 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.23);
  float slope = p_pinch;
  float side = sqrt(1.0 - slope * slope);
  float d = dot(vec2(abs(q.x), q.y), vec2(-slope, side)) > 0.0
    ? abs(q.x) * side + q.y * slope - 0.53 : length(q) - 0.53;
  float pool = smoothstep(-0.54, 0.2, q.y + 0.35 * q.x);
  vec3 body = mix(c1, c0, 0.24 + 0.76 * pool);
  float gleam = fillw(length((q - vec2(-0.21, 0.13)) * vec2(1.3, 0.71)) - 0.12, 0.15);
  float foot = fillw(abs(length(q) - 0.39) - 0.046, 0.1) * smoothstep(0.13, 0.35, -q.y + q.x * 0.4);
  return vec4(inked(mix(body, c2, max(gleam, foot * 0.86)), d), fill(d));
}`,
});
