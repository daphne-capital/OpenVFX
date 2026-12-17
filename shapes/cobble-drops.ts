import { defineShape } from '../core/index.ts';

// A staggered bond gives each hit a local stone coordinate and a place in the shower.
// All four passes use the same boundaries, even when the paving itself is hidden.
const pavement = `
vec4 shape(vec2 uv) {
  vec2 grid = uv * vec2(1.62, 2.04);
  float row = floor(grid.y + 0.5);
  float x = grid.x + 0.5 * abs(row);
  float col = floor(x + 0.5);
  vec2 cell = vec2(col - 0.5 * abs(row), row);
  vec2 q = grid - cell;
  float order = abs(row) < 0.5 ? (col < 0.0 ? 4.0 : col * 2.0)
    : (row > 0.0 ? 1.0 + 4.0 * col : 6.0 - 3.0 * col);
  vec2 key = cell + vec2(p_seed, 3.7);
  float grain = hash21(key);
  float cut = hash21(key + 1.8);
  vec2 stone = q + 0.018 * vec2(sin(6.0*q.y + cut*8.0), sin(5.0*q.x + grain*9.0));
  float corner = 0.12 + 0.12 * cut;
  vec2 box = abs(stone) - vec2(0.47 - p_gap, 0.46 - p_gap) + corner;
  float d = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - corner;
  if (abs(cell.x) > 1.1 || abs(row) > 1.1) return vec4(0.0);
`;

export const cobbleBed = defineShape({
  name: 'cobble-bed', about: 'Seven worn paving stones with chipped bevels and speckled faces.',
  params: { seed: 1, gap: 0.01, tint: 0.36 },
  glsl: pavement + `
  float fleck = vnoise((q + key) * 14.0);
  float grit = vnoise((q + key) * 5.0);
  float edge = d + 0.037 * (fleck - 0.5);
  float top = smoothstep(-0.47, 0.47, stone.y - stone.x * 0.36);
  float face = 1.0 - smoothstep(-0.115, -0.075, edge + 0.034 * (grit - 0.5));
  vec3 mineral = order < 2.0 ? c0 : (order < 4.0 ? c1 : c2);
  vec3 tint = mix(mineral, (c0 + c1 + c2) / 3.0, 0.19 + 0.39 * grain);
  vec3 rock = mix(vec3(dot(tint, vec3(0.3333))), tint, p_tint);
  float value = 0.59 + 0.23 * top + 0.22 * (grit - 0.5) + 0.19 * (fleck - 0.5);
  vec3 rgb = mix(rock * (0.29 + 0.56 * top), rock * value, face);
  rgb = mix(rgb, c2, 0.39 * top * (1.0 - face) * smoothstep(0.26, 0.67, fleck));
  return vec4(inked(rgb, edge * 0.57), fillw(edge * 0.57, 0.16));
}`,
});

const rain = pavement + `
  float age = T - 0.18 - order * p_interval;
  if (order >= p_count || age < 0.0) return vec4(0.0);
  vec2 point = (q - vec2(grain - 0.5, cut - 0.5) * 0.22) * vec2(1.0, 0.92);
  float r = length(point);
  float impact = min(age / 0.31, 1.0);
  float weight = 1.09 - 0.32 * grain;
`;
const hits = { seed: 1, gap: 0.01, count: 6, interval: 0.13 };

export const cobbleStain = defineShape({
  name: 'cobble-stain', about: 'A porous wet front that stops at the edge of each stone.',
  params: { ...hits, spread: 0.4, soak: 0.65, tint: 0.25 },
  glsl: rain + `
  float wet = 1.0 - exp(-3.1 * age / p_soak);
  float pool = p_spread * weight * (0.13 + 0.87 * wet);
  float pores = vnoise(point * 12.0 + key);
  float rim = r - pool * (0.83 + 0.31 * pores + 0.09 * sin(point.y * 17.0));
  float stain = max(rim, d + 0.023);
  vec3 damp = mix(c0, c1, 0.38 + 0.44 * pores);
  float value = 0.23 + 0.14 * pores + 0.14 * smoothstep(-0.07, 0.0, rim);
  vec3 rgb = mix(vec3(dot(damp, vec3(0.3333))), damp, p_tint) * value;
  rgb += 0.12 * c1 * smoothstep(0.71, 0.91, pores) * wet;
  return vec4(rgb, fillw(stain * 0.54, 0.22));
}`,
});

export const cobbleCrown = defineShape({
  name: 'cobble-crown', about: 'The broken raised lip and scattered pinpricks of an impact.',
  params: { ...hits, radius: 0.33 },
  glsl: rain + `
  float left = 1.0 - impact;
  float radius = p_radius * weight * (1.0 - left * left * left);
  vec2 n = point / max(r, 0.001);
  float lobes = sin(n.x * 11.0 + grain * 7.0) * cos(n.y * 9.0);
  float line = abs(r - radius) - left * 0.041 * (1.0 + lobes);
  float spray = length(vec2(r - radius * 1.24, 0.11 * (lobes - 0.81))) - 0.044 * left;
  float edge = max(min(line, spray), d);
  return vec4(mix(c0, c1, 0.5 + 0.5 * n.y), fillw(edge * 0.54, 0.07) * step(0.01, left));
}`,
});

export const cobblePearl = defineShape({
  name: 'cobble-pearl', about: 'A trembling water lens with a reflected sky, caustic foot and twin glints.',
  params: { ...hits, bead: 0.15, quiver: 0.06, linger: 1, motion: 1 },
  glsl: rain + `
  float phase = age * 31.0 + cut * 6.28;
  float shake = 0.76 * p_quiver * sin(phase) + 0.13 * sin(40.0 * age) * exp(-9.0 * age) * p_motion;
  float hold = 1.0 - smoothstep(0.36 * p_linger, p_linger, age);
  float size = p_bead * weight * hold * (0.84 + 0.36 * exp(-7.0 * age));
  if (size < 0.004) return vec4(0.0);
  vec2 b = point / size;
  b.x += 0.6 * shake * b.y - p_quiver * cos(phase) * 0.54;
  b *= vec2(1.0 + shake, 1.0 - 0.85 * shake);
  float lens = length(b);
  float edge = (lens - 1.0) * size;
  float gleam = 1.0 - smoothstep(0.17, 0.31, length(b - vec2(-0.33, 0.42)));
  gleam += 1.0 - smoothstep(0.065, 0.15, length(b - vec2(0.08, 0.55)));
  float foot = smoothstep(0.46, 0.8, -b.y + 0.25 * b.x);
  vec3 rgb = mix(mix(c1, c0, 0.59) * 0.38, c0, smoothstep(-0.42, 0.93, b.y + 0.17 * b.x));
  rgb = mix(rgb, c2, foot * 0.67 + gleam);
  rgb = mix(rgb, c0 * 0.26, smoothstep(0.84, 1.0, lens));
  return vec4(rgb, fillw(edge * 0.54, 0.066));
}`,
});
