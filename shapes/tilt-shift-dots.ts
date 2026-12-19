import { defineShape } from '../core/define.ts';

/** Invert the perspective projection before finding the nearest staggered row. */
export const tiltShiftDots = defineShape({
  name: 'tilt-shift-dots',
  about: 'Foil dots with a bevel, angle-selective face and a travelling reflection.',
  params: { angle: 0, rows: 4, fillRatio: 0.4, dispersion: 0.7, grain: 0.2, bevel: 0.16, layer: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float slant = sin(p_angle);
    float front = cos(p_angle);
    float inv = max(0.18, front - uv.x * slant * 0.33);
    vec2 plane = uv * vec2(1.0, front) / inv;
    float pitch = 0.87 / (p_rows + 0.55);
    vec2 lattice = plane / pitch;
    vec2 stepSize = vec2(1.0, 1.7320508);
    vec2 grid = lattice / stepSize;
    vec2 a = floor(grid + 0.5) * stepSize;
    vec2 b = (floor(grid) + 0.5) * stepSize;
    vec2 cell = distance(lattice, a) < distance(lattice, b) ? a : b;
    if (length(cell) > p_rows + 0.14) return vec4(0.0);
    float noise = hash21(cell + vec2(11.0, 17.0) * p_grain);
    vec2 coord = cell / p_rows;
    float radius = p_fillRatio * (0.93 + 0.07 * noise);
    vec2 local = (lattice - cell) / radius;
    float r = length(local);
    float unit = pitch * radius;
    float incidence = slant + p_dispersion * (0.68 * coord.x + 0.36 * coord.y + 0.15 * (noise - 0.5));
    vec3 foil = mix(c1, c0, smoothstep(-0.58, -0.03, incidence));
    foil = mix(foil, c2, smoothstep(0.03, 0.58, incidence));
    float d = (r - 1.0) * unit;
    if (p_layer < 0.5) {
      float shade = 0.65 + 0.22 * local.y - 0.12 * local.x * slant;
      float aura = EDGE * 0.42 * halo(max(0.0, d), unit * 0.54);
      return vec4(inked(foil * shade, d / unit), max(fillw(d, unit), aura));
    }
    if (p_layer < 1.5) {
      float face = (r - 1.0 + p_bevel) * unit;
      float shine = 1.0 - smoothstep(0.0, 0.24, abs(incidence + local.x * 0.14));
      vec3 body = foil * (0.91 + 0.15 * local.y + 0.22 * shine);
      return vec4(body, fillw(face, unit));
    }
    float reflection = 1.0 - smoothstep(0.06, 0.52, abs(incidence - 0.16));
    vec2 point = (local - vec2(-0.13 + 0.31 * slant, 0.30)) * vec2(0.85, 1.35);
    float highlight = (length(point) - 0.16 - 0.29 * reflection) * unit;
    return vec4(mix(foil, c0, 0.9), fillw(highlight, unit * 0.44));
  }`,
});
