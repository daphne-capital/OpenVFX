import { defineShape } from '../core/define.ts';

// Work in half-heights so that the bevel and the cut corners keep their proportions on wide labels.
export const floatingGlass = defineShape({
  name: 'floating-glass',
  about: 'A translucent pane with clipped corners and a pair of travelling window reflections.',
  params: { ratio: 3, tint: 0.4, cut: 0.28, shine: 0, rim: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_ratio, 1.0);
  vec2 edge = abs(q) - vec2(p_ratio - 0.08, 0.90);
  float d = max(max(edge.x, edge.y), (edge.x + edge.y + p_cut) * 0.7071);
  if (p_rim > 0.0) {
    float corner = smoothstep(p_ratio - 1.22, p_ratio - 0.86, abs(q.x));
    float width = p_rim * (1.0 + 1.25 * corner);
    float band = abs(d + 0.5 * width) - 0.5 * width;
    vec3 border = mix(c0, c1, (1.0 - corner) * smoothstep(-0.85, 0.95, uv.y - uv.x * 0.35));
    return vec4(inked(border, band * 3.5), fillw(band, 0.13));
  }
  float x = q.x - q.y * 0.46 - p_shine * (p_ratio + 1.4);
  float gleam = fillw(abs(x) - 0.28, 0.34) + fillw(abs(x + 0.48) - 0.06, 0.13);
  float lip = smoothstep(0.48, 0.96, uv.y) + 0.45 * smoothstep(0.65, 0.93, -uv.y);
  float wash = clamp(0.24 + uv.x * 0.2 + uv.y * 0.18 + lip * 0.25, 0.0, 1.0);
  vec3 body = mix(c0, c1, wash);
  float opacity = p_tint + 0.14 * lip + 0.16 * gleam;
  if (EDGE < 0.2) {
    body = mix(c0, c1, clamp(wash + p_tint - 0.4, 0.0, 1.0));
    opacity = 1.0;
  }
  return vec4(inked(mix(body, c2, gleam * 0.24), d), fillw(d, 0.18) * opacity);
}`,
});
