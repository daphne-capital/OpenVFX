import { defineShape } from '../core/define.ts';

// All three passes share the very same cut. A sloping furrow continues across the
// whole screen, but the strips on either side of it travel on separate clocks.
const cut = `vec4 shape(vec2 uv) {
  vec2 st = uv * 0.5 + 0.5;
  float hill = p_bend * (0.72 * sin(st.x * 4.6 + 0.7) + 0.28 * sin(st.x * 8.3));
  float field = st.y * p_rows - hill;
  float row = floor(field);
  float h = fract(field);
  float seed = hash21(vec2(row + 3.0, PLAY * 11.0));
  float delay = p_stagger * (0.68 * (row + 1.0) / (p_rows + 1.0) + 0.32 * seed);
  float phase = clamp((p_progress - delay) / (1.0 - p_stagger), 0.0, 1.0);
  float front = mix(-0.16, 1.16, phase * phase * (3.0 - 2.0 * phase));
  float d = (st.x + (abs(h - 0.5) - 0.25) * 0.09 - front) * p_side;
  float mask = fillw(d, 0.035);
  float along = st.x * ASPECT * p_rows;
`;

const params = { rows: 6, bend: 0.4, stagger: 0.3, progress: 1, side: 1, custom: 0, lightLevel: 1 };

export const fieldStrips = defineShape({
  name: 'harvest-field-strips',
  about: 'Overlapping hills cut into broad strips of light and dark stubble.',
  params,
  glsl: cut + `
  float alternate = mod(row, 2.0);
  vec3 shade = mix(c0 * 0.46, c1, p_custom);
  vec3 sun = mix(c0, c2, p_custom);
  float light = 0.23 + 0.31 * alternate + 0.14 * seed + 0.29 * h;
  vec3 bed = mix(shade, c0, light);
  float ridge = smoothstep(0.68, 0.98, h);
  bed = mix(bed, sun, 0.45 * ridge);
  bed *= 0.84 + 0.16 * smoothstep(0.0, 0.075, h);
  return vec4(bed * p_lightLevel, mask);
}`,
});

export const fieldWheat = defineShape({
  name: 'harvest-field-wheat',
  about: 'Leaning stems with paired pointed kernels, set in the rising ground of each row.',
  params: { ...params, planting: 2.4, height: 0.8 },
  glsl: cut + `
  float spacing = p_planting / (1.0 + 1.45 * PIXEL * p_rows * p_planting);
  float cell = along * spacing + seed * 7.0;
  float plant = hash21(vec2(floor(cell), row + 3.0 * PLAY));
  float y = (h - 0.04) / (p_height * (0.72 + 0.26 * plant));
  float x = (fract(cell) - 0.5 - 0.23 * (y - 0.5)) / p_planting;
  float stem = max(abs(x) - 0.022, abs(y - 0.39) - 0.39);
  float pairY = mod(y - 0.4, 0.16) - 0.08;
  float ear = abs(abs(x) - 0.062) + 0.64 * abs(pairY - 0.92 * (abs(x) - 0.062)) - 0.056;
  ear = max(ear, abs(y - 0.64) - 0.24);
  float tip = abs(x) + 0.46 * abs(y - 0.88) - 0.05;
  float leaf = abs(abs(x) - 0.072) * 0.42 + abs(y - 0.15 - 1.48 * abs(x)) * 0.47 - 0.04;
  float wheat = min(min(stem, leaf), min(ear, tip));
  vec3 grain = mix(c0, c1, 0.22 + 0.53 * plant);
  float tone = mix(1.18 + 0.34 * plant, 0.45 + 0.15 * plant, mod(row, 2.0));
  grain = mix(c0 * tone, grain, p_custom);
  return vec4(grain * p_lightLevel, mask * fillw(wheat, 0.055));
}`,
});

export const fieldSelvedge = defineShape({
  name: 'harvest-field-selvedge',
  about: 'A bright bevel with a fine parallel score on the moving ends of the rows.',
  params: { ...params, width: 0.04 },
  glsl: cut + `
  float stripe = min(abs(d + p_width * 0.38) - p_width * 0.38, abs(d + p_width) - p_width * 0.07);
  vec3 gleam = mix(c0, c1, smoothstep(-p_width, 0.0, d));
  return vec4(gleam, mask * fillw(stripe, 0.025));
}`,
});
