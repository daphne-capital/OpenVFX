import { defineShape } from '../core/define.ts';

export const oilBead = defineShape({
  name: 'oil-bead',
  about: 'Viscous bead with a trailing neck, a curved oil film and a bright window reflection.',
  params: { neck: 0.5, axisX: 1, axisY: 0, sheen: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // The front is round. Pull the back into a thin neck as the bead accelerates.
  vec2 q = uv / 0.69;
  q.y /= max(0.38, 1.0 + p_neck * min(q.x, 0.0));
  float r = length(q);
  float d = (r - 1.0) * 0.69;
  vec2 n = mat2(p_axisX, p_axisY, -p_axisY, p_axisX) * q;
  float film = smoothstep(0.12, 0.9, -n.y + 0.35*n.x + 0.22*r);
  vec3 body = mix(c0 * 0.76, c1, 0.12 + 0.86*film);
  float band = abs(length(n - vec2(-0.06, 0.14)) - 0.73);
  float lip = fillw(band - 0.095, 0.14) * smoothstep(0.05, 0.56, -n.y);
  vec2 h = n - vec2(-0.26, 0.47);
  h.y += 0.72*h.x*h.x - 0.32*h.x;
  float shine = fillw(length(h * vec2(0.54, 1.0)) - 0.21*p_sheen, 0.2);
  float dotLight = fillw(length(n - vec2(0.34, 0.46)) - 0.11*p_sheen, 0.1);
  vec3 paint = mix(body, c2, lip);
  paint = mix(paint, max(c2, c1 * 1.42), max(shine, dotLight));
  paint = mix(paint, c0 * 0.28, smoothstep(0.85, 0.98, r));
  return vec4(inked(paint, d), fillw(d, 0.38));
}`,
});
