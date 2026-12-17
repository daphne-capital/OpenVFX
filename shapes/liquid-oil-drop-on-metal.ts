import { defineShape } from '../core/define.ts';

export const brushedPlate = defineShape({
  name: 'oil-brushed-plate',
  about: 'A chamfered plate with a brushed grain, raised lip and four recessed screw heads.',
  params: { grain: 1, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float d = max(max(q.x, q.y) - 0.93, (q.x + q.y - 1.72) * 0.707);
  float x = uv.x + uv.y * 0.32;
  float band = sin(5.5 * x + 1.1) * 0.16 + 0.68;
  band += 0.27 * (1.0 - smoothstep(0.04, 0.24, abs(x + 0.52)));
  float lines = vnoise(vec2(uv.x * 2.7, uv.y * 85.0 + PLAY * 8.0));
  float grain = (lines - 0.5) * p_grain;
  float tone = band + grain * 0.32;
  vec3 steel = mix(c0, c1, smoothstep(-0.6, 0.6, x));
  vec3 metal = mix(vec3(dot(steel, vec3(0.3333))), steel, 0.19 + 0.81 * p_tint);
  vec3 col = metal * tone;
  float bevel = fillw(-d - 0.053, 0.1);
  float light = clamp(0.57 + 0.51 * (uv.y - uv.x), 0.16, 1.1);
  col = mix(col, mix(metal, c2, 0.48) * light, bevel);
  col *= 1.0 - 0.54 * stroke(d + 0.073, 0.014);
  vec2 screw = q - 0.756;
  float r = length(screw);
  float slot = abs(screw.x + 0.63 * screw.y);
  float head = clamp(0.6 + 4.8 * (screw.y * sign(uv.y) - screw.x * sign(uv.x)), 0.2, 1.0);
  head *= 1.0 - 0.8 * fillw(max(slot - 0.014, r - 0.049), 0.05);
  col = mix(col, metal * 0.2, fillw(r - 0.085, 0.12));
  col = mix(col, mix(metal, c2, 0.38) * head, fillw(r - 0.067, 0.09));
  return vec4(inked(col, d), fillw(d, 0.2));
}`,
});

export const oilLens = defineShape({
  name: 'oil-lens',
  about: 'A glossy drop with a pinned contact line, a coloured film and a curved overhead reflection.',
  params: { spread: 0, ripples: 0.1, film: 0.18, reflection: 0.15, tint: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001);
  float phase = p_phase + PLAY * 6.28;
  float waves = 0.52 * sin(3.0*a + phase) + 0.3 * sin(5.0*a - phase) + 0.18 * cos(8.0*a + phase);
  float boundary = 0.8 + p_spread * p_ripples * waves * 0.73;
  vec2 q = uv / boundary;
  float r = length(q);
  float d = length(uv) - boundary;
  float facing = 0.78 * q.y - 0.62 * q.x;
  float arc = r + 0.046 * sin(4.0 * q.x + 2.0 * q.y + 3.0 * p_spread);
  float shimmer = 0.5 + 0.5 * cos(26.0 * arc - 4.0 * p_spread + 4.0 * q.x);
  vec3 iridescence = mix(c1, c2, shimmer);
  float rim = smoothstep(1.0 - p_film, 0.98, arc) * (1.0 - smoothstep(0.94, 1.0, r));
  vec3 oil = c0 * mix(0.072, 0.69, p_tint) * (0.9 - 0.28 * facing);
  oil = mix(oil, iridescence, rim * (0.37 - 0.24 * facing));
  float bend = facing + 0.67 * dot(q, q) - 0.99 + p_spread * 0.22;
  float stripe = max(abs(bend) - p_reflection, r - 0.82);
  float glint = max(abs(bend - 0.22) - 0.032, r - 0.87);
  vec3 gleam = max(c2, c1);
  gleam /= max(0.3, max(gleam.x, max(gleam.y, gleam.z)));
  float window = 1.0 - smoothstep(0.14, 0.59, abs(q.x + 0.4));
  oil = mix(oil, mix(c1, gleam, 0.72), (0.35 + 0.62 * window) * fillw(stripe, 0.16));
  oil = mix(oil, gleam, fillw(glint, 0.07));
  oil *= 1.0 - 0.8 * smoothstep(0.94, 1.0, r);
  return vec4(inked(oil, d), fillw(d, 0.12));
}`,
});
