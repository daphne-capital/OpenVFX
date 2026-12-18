import { defineShape } from '../core/index.ts';

// The vortex is viewed from just above its rim. Measure distance in the
// picture plane so the near and far sides keep their volume in projection.
export const smokeRoll = defineShape({
  name: 'smoke-roll',
  about: 'A hollow rolling bank of smoke with a torn outer veil and curling ridges.',
  params: { tilt: 0.34, width: 0.09, phase: 0, roll: 0, rough: 1, layer: 0, shed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 plane = vec2(uv.x, uv.y / p_tilt);
  vec2 dir = plane / max(length(plane), 0.001);
  vec2 flow = rot2(p_phase) * dir;
  vec2 base = flow * 3.4 + vec2(7.0 * PLAY, p_roll);
  float curl = vnoise(base) - 0.5;
  float billow = vnoise(base * 2.3 + 1.8 * curl) - 0.5;
  float radius = 0.69 + p_rough * (0.09 * curl + 0.025 * billow);
  float d = (length(plane) - radius) / max(1.0, length(vec2(dir.x, dir.y / p_tilt)));
  float side = d / max(p_width, 0.001);
  float fleck = vnoise(base * 4.5 + vec2(side, 1.7 * billow)) - 0.5;
  float ridge = 0.98 + p_rough * (0.54 * curl + 0.46 * billow + 0.19 * fleck);
  float erosion = p_shed * (1.1 + 0.8 * billow - 0.8 * curl);
  float field = abs(side) - ridge + erosion;
  float light = 0.5 + 0.46 * dir.y * side + 0.35 * curl + 0.35 * billow;
  vec3 rgb = mix(c1, c0, smoothstep(0.1, 0.65, light));
  rgb = mix(rgb, c2, smoothstep(0.55, 0.95, light));
  if (p_layer < 0.5) {
    field = abs(side + 0.25 * curl) - 1.48 * ridge + erosion + 0.6 * fleck;
    rgb = mix(c1, c0, 0.38 + billow * 0.6);
  } else if (p_layer > 1.5) {
    float fold = 0.46 * sin(5.0 * curl + 3.0 * billow + p_roll * 2.0);
    field = abs(side - fold) - 0.27 + 0.65 * billow + erosion;
    rgb = mix(c0, c2, 0.68 + 0.5 * fleck);
  }
  float dist = field * p_width;
  float cover = fillw(dist, p_width * 1.7);
  if (EDGE > 0.2) {
    if (p_layer < 0.5) {
      cover = halo(max(0.0, dist + 0.5 * p_width), p_width * 1.5);
    }
    cover *= clamp(0.68 - 0.32 * field + 0.3 * fleck, 0.0, 1.0);
  }
  return vec4(inked(rgb, dist * 3.0), cover);
}`,
});
