import { defineShape } from '../core/define.ts';

export const fogVeil = defineShape({
  name: 'fog-veil',
  about: 'A tapered wake with rolling strands that fray into holes from the tail forward.',
  params: { sweep: 0, curl: 1, erosion: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - p_sweep;
  float k = x * 4.8 + p_phase + PLAY * 6.28;
  float y = uv.y - p_curl * (0.19 * sin(k + U) + 0.08 * sin(k * 2.2 - U * 2.0));
  vec2 q = vec2(x * 4.6 + SEED * 9.0, y * 2.2);
  float roll = vnoise(q + vec2(0.0, U * 1.9));
  float grain = fbm(q * vec2(1.3, 2.1) + vec2(roll * 1.6, U - roll));
  float cloud = 0.58 * grain + 0.42 * roll;
  float envelope = length(vec2(x * 1.12, y * (1.48 + x * 0.44)));
  float d = envelope - 0.9 + (0.48 - cloud) * 1.16 + p_erosion * (1.05 - 0.45 * x);
  float rim = max(abs(uv.x), abs(uv.y));
  d += 0.8 * smoothstep(0.69, 1.0, rim);
  vec3 tint = mix(c0, c1, smoothstep(0.27, 0.69, cloud - y * 0.16));
  tint = mix(tint, c2, smoothstep(0.55, 0.88, grain + y * 0.28));
  float coverage = mix(fill(d), 1.0 - smoothstep(-0.56, 0.24, d), EDGE);
  return vec4(inked(tint, d * 2.2), coverage * (1.0 - smoothstep(mix(0.93, 0.64, EDGE), 1.0, rim)));
}`,
});

export const fogLattice = defineShape({
  name: 'fog-lattice',
  about: 'Rows of droplets vanish in a travelling wave as the mist takes their place.',
  params: { rows: 2, radius: 0.24, melt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * vec2(7.5, 3.5);
  vec2 cell = floor(p + 0.5);
  float edge = abs(cell.y) - p_rows;
  float wave = p_melt * 2.0 - 0.065 * cell.x + 0.19 * hash21(cell + PLAY);
  float r = p_radius * (1.0 - smoothstep(0.55, 1.35, wave)) * (1.0 - smoothstep(0.0, 1.0, edge));
  float d = length(p - cell) - r;
  return vec4(mix(c0, c1, 0.5 + cell.y * 0.15), fillw(d, 0.3) * smoothstep(0.0, 0.06, r));
}`,
});
