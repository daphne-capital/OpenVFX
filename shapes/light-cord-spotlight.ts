import { defineShape } from '../core/index.ts';

// Positions are in the same square for the cloth, the lamp and its reflections.
const footprint = `
  vec2 q = uv - vec2(p_pan, p_level);
  float r = length(q / vec2(p_focus, p_focus * 1.23));
`;

export const cordLamp = defineShape({
  name: 'cord-lamp',
  about: 'A spotlight with a broad penumbra and a bright inner lens.' ,
  params: { pan: 0, level: 0, focus: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  ${footprint}
  float edge = r - 0.82;
  float haze = halo(max(0.0, edge), 0.60);
  vec3 col = mix(c1, c0, 1.0 - smoothstep(0.30, 1.26, r));
  col = mix(col, c2, 0.28 * (1.0 - smoothstep(0.0, 0.73, r)));
  if (EDGE < 0.2) {
    vec3 rim = mix(c0 * 0.86, c1, 0.045);
    vec3 pool = mix(rim, c0, fill(r - 0.88));
    return vec4(mix(pool, c2, 0.24 * fill(r - 0.61)), fill(r - 0.96));
  }
  return vec4(col, haze * (1.0 - smoothstep(0.2, 1.45, r)));
}`,
});

export const cordShaft = defineShape({
  name: 'cord-shaft',
  about: 'A fan of lamplight from an overhead aperture to the illuminated patch.',
  params: { pan: 0, level: 0, focus: 0.32, opening: 0.65 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (uv.y - p_level) / (0.92 - p_level);
  float x = uv.x - mix(p_pan, -0.15, h);
  float w = p_focus * mix(p_opening, 0.105, h);
  float d = max(abs(x) - w, max(-h, h - 1.0));
  float ray = x / max(w, 0.01);
  float ribs = 0.5 + 0.5 * cos(12.0 * ray + 1.7);
  vec3 col = mix(c0, c1, 0.36 * h + 0.16 * ribs);
  if (EDGE < 0.2) return vec4(col, fill(d) * step(0.06, abs(ray + 0.51)));
  return vec4(col, fillw(d, 0.28) * (0.46 + 0.54 * h) * (0.82 + 0.18 * ribs));
}`,
});

const cordParams = { count: 5, width: 0.036, bow: 0.06, phase: 0, twist: 14, pan: 0, level: 0, focus: 0.32 };
const braid = `
  float pitch = 1.42 / (p_count - 1.0);
  float bend = p_bow * (1.0 - uv.y * uv.y) * sin(3.0 * uv.y + p_phase);
  float i = clamp(floor((uv.x + 0.71 - bend) / pitch + 0.5), 0.0, p_count - 1.0);
  float seed = p_phase + 2.43 * i;
  float x = uv.x + 0.71 - i * pitch - bend - 0.024 * sin(seed + uv.y * 2.1);
  float bottom = -0.75 + 0.095 * cos(seed);
  float cuff = abs(uv.y - bottom - 0.09);
  float band = 1.0 - smoothstep(0.036, 0.042, cuff);
  float a = uv.y * p_twist * 3.14159 + seed;
  float wide = max(0.62 * PIXEL, p_width * (0.91 + 0.09 * sin(a * 2.0) + 0.43 * band));
  float dx = x / wide;
  float d = max(abs(x) - wide, max(uv.y - 0.79, bottom - uv.y));
  float fibre = 0.5 + 0.5 * sin(a * 2.0 - 2.65 * dx);
  float roll = max(0.0, 1.0 - dx * dx);
  float weave = mix(fibre, 0.5 + 0.5 * cos(cuff * 176.0), band);
`;

export const braidedCords = defineShape({
  name: 'braided-cords',
  about: 'Parallel twisted cords tied off with short windings at staggered heights.',
  params: cordParams,
  glsl: `vec4 shape(vec2 uv) {
  ${braid}
  vec3 yarn = mix(c1, c0, 0.18 + 0.67 * weave);
  yarn = mix(yarn, c2, 0.76 * band);
  return vec4(yarn * (0.42 + 0.46 * roll), fillw(d, 0.054));
}`,
});

export const cordCatch = defineShape({
  name: 'cord-catch',
  about: 'A moving patch of reflected light that picks out individual twists of the braid.',
  params: cordParams,
  glsl: `vec4 shape(vec2 uv) {
  ${braid}
  ${footprint}
  float lit = 1.0 - smoothstep(0.25, 1.09, r);
  float sheen = roll * (0.32 + 0.68 * weave);
  vec3 shine = mix(c0 * 0.57, c1, 0.14);
  shine = mix(shine, c0, sheen);
  shine = mix(shine, c2, smoothstep(0.28, 0.84, sheen * lit));
  if (EDGE < 0.2) return vec4(shine, fillw(max(d, r - 0.96), 0.06));
  return vec4(shine, lit * fillw(d, 0.06));
}`,
});
