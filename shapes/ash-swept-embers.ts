import { defineShape } from '../core/define.ts';

// Both surfaces use the same bed and the same windward edge, even when a game hides one.
const bed = `
  vec2 q = uv + vec2(p_grain, 0.37 * p_grain);
  float ripple = vnoise(q * vec2(5.0, 7.0)) - 0.5;
  float grit = vnoise(q * 24.0) - 0.5;
  float rim = length(uv + vec2(0.035 * sin(uv.y * 7.0), 0.0)) - 0.79 + 0.24 * ripple + 0.085 * grit;
  float cut = uv.x - p_front + 0.16 * uv.y * uv.y + 0.27 * ripple + 0.11 * grit;
`;

export const uncoveredCoals = defineShape({
  name: 'uncovered-coals',
  about: 'Lumpy charcoal with incandescent fractured edges exposed behind a travelling gust.',
  params: { grain: 1, front: 0, chunks: 5, heat: 1, spent: 0 },
  glsl: `vec4 shape(vec2 uv) {${bed}
  vec2 cell = (q + vec2(0.17 * ripple, 0.14 * (vnoise(q * 4.0) - 0.5) + 0.05 * grit)) * vec2(p_chunks, p_chunks * 0.68);
  cell.x += hash21(vec2(floor(cell.y), 2.1));
  float h = hash21(floor(cell));
  vec2 f = fract(cell) - 0.5;
  f.x += (h - 0.5) * f.y * 0.74;
  vec2 a = abs(f);
  float rock = max(max(a.x, a.y), (a.x + a.y) * 0.72) + grit * 0.14;
  float seam = 1.0 - smoothstep(0.32 + 0.11 * h, 0.50, rock);
  float lip = smoothstep(-0.07, 0.26, f.x * (h - 0.54) * 1.8 - f.y + ripple * 0.34);
  float crack = abs(f.x + f.y * (h - 0.6) + ripple * 0.68 + 0.06 * grit);
  float split = (1.0 - smoothstep(0.014, 0.055, crack)) * smoothstep(-0.23, 0.16, f.y + 0.3 * h);
  float breath = 0.88 + 0.12 * sin(10.0 * U + 13.0 * h);
  float hot = seam * max(lip, split) * (0.36 + 0.95 * h) * breath * p_heat;
  vec3 charred = c1 * (0.11 + 0.24 * h + 0.17 * step(0.0, f.x - f.y));
  vec3 flame = mix(c1, c0, smoothstep(0.1, 0.65, hot));
  flame = mix(flame, c2, smoothstep(0.64, 1.0, hot));
  vec3 coal = mix(charred, flame, smoothstep(0.02, 0.35, hot));
  float d = max(rim + p_spent * (1.23 + 0.36 * ripple - 0.18 * h), cut);
  return vec4(inked(coal, d), fillw(d, 0.24));
}`,
});

export const sweepingAsh = defineShape({
  name: 'sweeping-ash',
  about: 'Powdered ash with a crumbling lip that bunches up as it slides off the bed.',
  params: { grain: 1, front: 0, mound: 0.1, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {${bed}
  float ridge = 1.0 - smoothstep(0.0, 0.24, abs(cut - 0.06));
  vec2 drift = q - vec2(0.13 * ridge * (1.0 + p_front), 0.0);
  float dust = vnoise(drift * vec2(11.0, 16.0));
  float grain = vnoise(drift * vec2(43.0, 62.0));
  float speck = smoothstep(0.69, 0.78, grain);
  float shade = clamp(0.24 + 0.51 * ripple + 0.44 * dust + 0.31 * grit + 0.22 * ridge - 0.29 * speck + 0.16 * uv.y, 0.0, 1.0);
  if (EDGE < 0.2) shade = floor(shade * 5.0) * 0.2;
  vec3 powder = mix(c1 * 0.28, c0, shade);
  powder = mix(vec3((powder.r + powder.g + powder.b) / 3.0), powder, p_tint);
  powder = mix(powder, c2, 0.44 * ridge * smoothstep(0.56, 0.86, grain));
  float edge = rim - 0.033 - p_mound * ridge - 0.021 * grain;
  float d = max(max(edge, length(uv) - 0.975 + 0.05 * grit), -cut - 0.015);
  return vec4(inked(powder, d), fillw(d, 0.22));
}`,
});
