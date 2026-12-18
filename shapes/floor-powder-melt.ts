import { defineShape } from '../core/define.ts';

export const floorJoints = defineShape({
  name: 'powder-floor-joints',
  about: 'Bevelled tile joints seen in a small patch of floor.',
  params: { reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 tile = vec2(uv.x + uv.y * 0.32, uv.y) * vec2(1.55, 1.48) + vec2(0.48, 0.43);
  vec2 edge = fract(tile + 0.5) - 0.5;
  float seam = abs(edge.x) < abs(edge.y) ? edge.x : edge.y;
  float d = max(abs(seam) - max(0.025, PIXEL * 0.82), length(uv * vec2(1.0, 1.12)) - p_reach);
  vec3 rgb = mix(c0, c1, smoothstep(-0.008, 0.012, seam));
  return vec4(rgb, fillw(d, 0.035));
}`,
});

// Both surfaces follow the same seeded coastline. Small pockets thaw ahead of the edge.
const shoreline = `
  vec2 q = uv + vec2(p_seed, p_seed * 0.47);
  float ridge = vnoise(q * 4.8) - 0.5;
  float bay = vnoise(q * 9.1) - 0.5;
  float coast = length(uv + vec2(0.08 * sin(uv.y * 6.0), 0.06 * sin(uv.x * 7.0)))
              + p_rough * (0.25 * ridge + 0.13 * bay);
`;

export const thawCrust = defineShape({
  name: 'powder-thaw-crust',
  about: 'A bank of sugar-fine crystals perforated by widening patches of thaw.',
  params: { seed: 1, rough: 1, thaw: 0, grit: 44 },
  glsl: `vec4 shape(vec2 uv) {${shoreline}
  float grain = hash21(floor(q * p_grit));
  float clump = vnoise(q * 18.0);
  float front = coast + (0.5 - clump) * 0.13 + (0.5 - grain) * 0.068 - 0.66 + p_thaw * p_thaw * 0.79;
  float pores = 0.56 * ridge + 0.34 * bay + 0.13 * clump + 0.62 - p_thaw;
  float d = max(front, -pores * 0.45);
  float frost = 0.96 + 0.18 * uv.y + 0.28 * ridge + 0.32 * (grain - 0.5);
  vec3 rgb = mix(c1, c0, clamp(frost, 0.0, 1.0));
  rgb = mix(c2, rgb, smoothstep(0.0, 0.065, -d));
  return vec4(inked(rgb, d * 3.5), fillw(d, 0.055));
}`,
});

export const meltFilm = defineShape({
  name: 'powder-melt-film',
  about: 'A spreading shallow puddle with a raised meniscus and broken reflections.',
  params: { seed: 1, rough: 1, reach: 0.7, drain: 0 },
  glsl: `vec4 shape(vec2 uv) {${shoreline}
  float d = coast - p_reach + p_drain * (0.93 + 0.46 * bay);
  float slope = smoothstep(-0.5, 0.6, uv.y + ridge * 0.45);
  vec3 water = mix(c1, c0, 0.22 + 0.56 * slope);
  float lip = 1.0 - smoothstep(0.006, 0.022, abs(d + 0.043));
  float line = abs(uv.y + 0.085 * uv.x + 0.044 * bay - 0.12 + 0.05 * U);
  float shine = (1.0 - smoothstep(0.012, 0.028, line)) * smoothstep(-0.18, 0.12, ridge);
  float reflection = smoothstep(-0.16, 0.21, uv.y - 0.12 * uv.x + 0.16 * bay);
  water = mix(water, c2, max(0.55 * reflection, max(shine, lip * smoothstep(-0.3, 0.28, bay - uv.y))));
  return vec4(inked(water, d * 1.8), fillw(d, 0.09));
}`,
});

export const loosePowder = defineShape({
  name: 'powder-loose-grains',
  about: 'A sparse apron of grains that bead up and dissolve in place.',
  params: { seed: 1, cells: 16, thaw: 0, grain: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = uv * p_cells + p_seed;
  vec2 id = floor(grid);
  float a = hash21(id);
  float b = hash21(id.yx + vec2(2.7, 6.3));
  vec2 jitter = vec2(a, b) * 0.52 + 0.24;
  float r = length((id + jitter - p_seed) / p_cells);
  float scatter = hash21(id + 8.7);
  float alive = 1.0 - smoothstep(0.05, 0.51, p_thaw + 0.46 * r - 0.38 * scatter);
  float rad = p_grain * (0.4 + 0.65 * b) * alive;
  float d = (length(fract(grid) - jitter) - rad) / p_cells;
  float show = step(r, 0.55 + scatter * 0.39) * step(0.03, alive);
  vec3 rgb = mix(c1, c0, a);
  return vec4(rgb, show * fillw(d, 0.015));
}`,
});
