import { defineShape } from '../core/define.ts';

// A shallow bevel with a narrow reflected line on the leading lip.
export const hoverPlate = defineShape({
  name: 'hover-plate',
  about: 'A foreshortened circular plate with a polished rim and a recessed face.',
  params: { gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - 0.13) * 1.38);
  float face = length(q);
  float d = length(vec2(q.x, min(q.y + 0.39, max(q.y, 0.0)))) - 0.88;
  float edge = smoothstep(0.76, 0.83, face);
  float line = stroke(face - 0.64, 0.027);
  float sheen = smoothstep(0.66, 0.98, cos(q.x * 5.0 + q.y * 1.7 + p_gleam));
  vec3 top = mix(c0, c1, 0.19 + 0.17 * q.y + 0.18 * sheen + 0.27 * line);
  vec3 lip = mix(c1, c2, 0.15 + 0.52 * sheen);
  vec3 col = mix(top, lip, edge);
  col = mix(col, mix(c0, c1, sheen * 0.43), smoothstep(0.89, 0.96, face));
  col = mix(col, c2, 0.85 * stroke(d + 0.105, 0.045) * smoothstep(0.2, 0.6, -q.y));
  return vec4(inked(col, d), fillw(d, 0.26));
}`,
});

export const lightFringe = defineShape({
  name: 'disc-light-fringe',
  about: 'Scalloped shafts of light that meet at the lip and split into fine moving threads below it.',
  params: { wave: 0, power: 1, flutes: 8, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = 0.5 - 0.5 * uv.y;
  float x = uv.x / (0.79 - h * 0.23);
  float a = x * p_flutes * 3.141593 + p_phase;
  float crest = 0.5 + 0.5 * cos(a + 0.72 * sin(4.0 * x + p_wave) + h * 0.44);
  float flicker = 0.5 + 0.5 * cos(11.0 * x - p_wave + p_phase);
  float strand = smoothstep(0.24, 0.98, crest) * (0.54 + 0.46 * flicker);
  float arch = sqrt(max(0.0, 1.0 - x * x));
  float endY = 0.09 + arch * (0.23 + 0.58 * strand) * (0.48 + 0.52 * p_power);
  float d = max(max(abs(x) - 0.98, h - endY), 0.035 - h);
  float soft = (0.23 + 0.72 * strand) * arch * (1.0 - smoothstep(0.1, 0.97, h));
  float cover = EDGE > 0.2 ? soft * p_power * smoothstep(0.0, 0.09, h) : fillw(d, 0.08);
  vec3 col = mix(c0, c1, 0.24 + 0.62 * crest);
  col = mix(col, c2, smoothstep(0.28, 0.9, strand) * 0.82);
  float cells = max(3.0, floor(p_flutes * 0.6));
  float lane = (uv.x + 0.78) * cells / 1.56;
  float index = floor(lane);
  float offset = index * 2.4 + p_phase;
  float twinkle = 0.5 + 0.5 * cos(p_wave * 2.0 + offset);
  float glintY = 0.72 + 0.105 * sin(offset + p_wave);
  float point = abs(fract(lane) - 0.5) * (1.78 / cells) + abs(h - glintY);
  float star = fillw(point - 0.11 * twinkle * twinkle * (0.6 + 0.4 * p_power), 0.03);
  star *= step(0.0, lane) * (1.0 - step(cells, lane));
  return vec4(mix(col, c1, star), max(cover, star));
}`,
});

export const shimmerPool = defineShape({
  name: 'disc-shimmer-pool',
  about: 'An elliptical pool of light picked out by broken arcs of reflected light.',
  params: { wave: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float w = p_wave;
  float sweep = sin(uv.x * 5.0 + w) * cos(uv.y * 4.0 - w);
  float ripple = r - 0.034 * sweep;
  float outer = stroke(ripple - 0.78, 0.058 + 0.032 * p_power) * smoothstep(-0.32, 0.08, sweep);
  float inner = stroke(ripple - 0.52, 0.086) * smoothstep(-0.25, 0.15, -sweep);
  float centreFill = fillw(ripple - 0.38 * p_power, 0.15);
  float haze = halo(r, 0.59) * (0.38 + p_power * 0.44) * (1.0 - smoothstep(0.7, 0.98, r));
  float light = max(inner, outer);
  float cover = EDGE > 0.2 ? max(haze, light * 0.78) : max(centreFill, step(0.5, light));
  vec3 col = mix(c0, c1, smoothstep(0.1, 0.76, r));
  return vec4(mix(col, c2, inner * 0.85 + 0.2 * centreFill), cover);
}`,
});
