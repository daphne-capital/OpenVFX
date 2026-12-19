import { defineShape } from '../core/define.ts';

/** The lower arcs of two short cylinders give the lid its overhang and the box its foot. */
export const roundHatbox = defineShape({
  name: 'round-hatbox',
  about: 'A lacquered round box with a fitted lid, a narrow foot and a folding clasp.',
  params: { height: 0.41, lid: 0.21, gleam: -0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float h = p_height;
  float y = uv.y;
  float rim = h - p_lid;
  float body = length(vec2(x, (y - clamp(y, -h, rim)) * 3.1)) - 0.76;
  float cap = length(vec2(x, (y - clamp(y, rim, h)) * 3.1)) - 0.84;
  float top = length(vec2(x, (y - h) * 3.1)) - 0.84;
  float d = min(body, cap);
  float curve = sqrt(max(0.0, 0.76 * 0.76 - x*x)) / 3.1;
  float seam = y - rim + sqrt(max(0.0, 0.84 * 0.84 - x*x)) / 3.1;
  float foot = y + h + curve;
  float shine = 1.0 - smoothstep(0.035, 0.145, abs(x - p_gleam));
  float light = 1.0 - smoothstep(0.12, 0.95, abs(x + 0.24));
  vec3 wall = mix(c1, c0, 0.16 + 0.74 * light);
  wall = mix(wall, c2, shine * 0.34);
  wall = mix(wall, c1 * 0.46, fillw(seam * -1.0 - 0.075, 0.18));
  wall = mix(wall, c2, stroke(foot - 0.092, 0.048));
  vec3 edge = mix(c1, c2, 0.42 + 0.53 * light);
  edge = mix(edge, c1 * 0.32, stroke(seam - 0.01, 0.07));
  vec3 lacquer = mix(c0, c2, 0.26 + 0.31 * smoothstep(-0.8, 0.6, -x));
  lacquer = mix(lacquer, c1, stroke(top + 0.15, 0.05));
  lacquer = mix(lacquer, c2, stroke(top + 0.036, 0.083));
  vec3 paint = mix(wall, mix(edge, lacquer, fillw(top, 0.35)), fillw(cap, 0.28));
  vec2 latch = abs(vec2(x, seam + 0.06));
  float clasp = max(latch.x - 0.148, latch.y - 0.17);
  paint = mix(paint, c1 * 0.28, fillw(clasp - 0.037, 0.13));
  paint = mix(paint, c2, fillw(clasp, 0.13));
  paint = mix(paint, c1 * 0.44, fillw(length(latch) - 0.064, 0.09));
  return vec4(inked(paint, d), fillw(d, 0.42));
}`,
});

export const boxPool = defineShape({
  name: 'box-pool',
  about: 'A flattened light ring with a bright forward edge under a suspended box.',
  params: { band: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 1.75);
  float d = length(q) - 0.74;
  float w = p_band * 1.24;
  float a = stroke(d, w);
  vec3 paint = mix(c0, c1, smoothstep(-0.42, 0.45, uv.y));
  return vec4(paint, max(a, 0.32 * EDGE * halo(abs(d), w * 1.1)));
}`,
});

export const boxGlimmer = defineShape({
  name: 'box-glimmer',
  about: 'A small four-point reflection with a bright centre and tapered rays.',
  params: { height: 0.41, glint: 0.23 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv - vec2(-0.61, p_height + 0.16)) * vec2(1.27, 1.0) / p_glint;
  float d = q.x + q.y + 3.0 * q.x * q.y - 0.8;
  return vec4(mix(c0, c1, fillw(length(q) - 0.48, 0.4)), fillw(d, 0.36));
}`,
});
