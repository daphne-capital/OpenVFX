import { defineShape } from '../core/define.ts';

// The lip hides the back half of the shell. Use the same projection for the glaze and the molten seams.
const profile = `
float wall(vec2 q) {
  float shell = (length((q - vec2(0.0, 0.35)) / vec2(0.91, 0.89)) - 1.0) * 0.89;
  float lip = 0.35 - 0.2 * sqrt(max(0.0, 1.0 - q.x * q.x / 0.8464));
  return max(shell, q.y - lip);
}
`;

export const kilnBowl = defineShape({
  name: 'kiln-bowl',
  about: 'A thrown ceramic bowl with a rolled lip, a hollow inside and a short ring foot.',
  params: { heat: 1, glaze: 1 },
  glsl: `${profile}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, 0.35);
  float lip = (length(q / vec2(0.93, 0.22)) - 1.0) * 0.22;
  float inner = (length(q / vec2(0.86, 0.162)) - 1.0) * 0.162;
  float foot = max(abs(uv.x) - 0.34, abs(uv.y + 0.53 + 0.045 * (1.0 - pow(abs(uv.x) / 0.34, 2.0))) - 0.065);
  float body = wall(uv);
  float d = min(min(body, foot), lip);
  float side = uv.x + 0.46 + 0.48 * uv.y;
  float shine = halo(abs(side), 0.18) + 0.55 * halo(abs(side + 0.21), 0.055);
  float thrown = uv.y - 0.19 * uv.x * uv.x;
  float band = stroke(thrown + 0.31, 0.024) + stroke(thrown + 0.375, 0.012);
  float grain = vnoise(uv * 23.0 + PLAY * 5.0);
  vec3 clay = mix(c0, c1, smoothstep(-0.16, 0.72, uv.x));
  float lit = 0.27 + 0.14 * grain + 0.17 * uv.y + 0.29 * shine * p_glaze;
  vec3 rgb = clay * lit;
  rgb = mix(rgb, c2 * (0.62 + 0.24 * shine), 0.85 * band);
  rgb += c2 * 0.14 * halo(abs(body), 0.085);
  if (foot < 0.0 && body > 0.0) {
    rgb = clay * (0.23 + 0.23 * shine) + c2 * 0.18 * stroke(foot + 0.025, 0.016);
  }
  if (lip < 0.0) {
    rgb = mix(clay, c2, 0.8) * (0.73 + 0.32 * shine + 0.23 * p_heat);
    vec3 inside = clay * (0.12 + 0.18 * smoothstep(-0.14, 0.15, q.y));
    inside += c2 * p_heat * (0.16 + 0.56 * halo(length(q * vec2(0.44, 1.0) + vec2(0.0, 0.14)), 0.24));
    rgb = mix(rgb, inside, fillw(inner, 0.08));
  }
  return vec4(inked(rgb, d * 1.6), fillw(d, 0.16));
}`,
});

export const kilnFracture = defineShape({
  name: 'kiln-fracture',
  about: 'Distorted ceramic cells split along their shared edges as heat travels down the bowl.',
  params: { opening: 1, heat: 1, thickness: 0.022, cells: 3, roughness: 0.04 },
  glsl: `${profile}
vec4 shape(vec2 uv) {
  float d = wall(uv);
  vec2 surface = vec2(uv.x * (1.0 + 0.34 * uv.x * uv.x), uv.y - 0.18 * uv.x * uv.x);
  vec2 bend = vec2(vnoise(surface * 19.0), vnoise(surface * 14.0 + 7.0)) - 0.5;
  vec2 p = (surface + bend * p_roughness) * p_cells + vec2(3.0, 7.0) * PLAY;
  vec2 cell = floor(p);
  vec2 local = fract(p);
  float first = 8.0;
  float second = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 index = vec2(float(i), float(j));
      vec2 seed = cell + index;
      vec2 center = 0.12 + 0.76 * vec2(hash21(seed), hash21(seed + 14.9));
      vec2 delta = local - index - center;
      float dist = dot(delta, delta);
      second = min(second, max(first, dist));
      first = min(first, dist);
    }
  }
  float gap = (sqrt(second) - sqrt(first)) * 0.55 / p_cells;
  float route = length((uv - vec2(-0.16, 0.18)) * vec2(0.72, 1.0)) + 0.08 * bend.x;
  float front = smoothstep(route, route + 0.14, p_opening);
  float width = p_thickness * (0.5 + 0.85 * vnoise(surface * 6.5 + PLAY)) * p_heat * front;
  float seam = fillw(gap - max(width, PIXEL * 0.47), 0.018);
  float pool = fillw(gap - width * 0.32, 0.01);
  float radiance = halo(gap, 0.012 + 4.8 * width) * p_heat;
  vec3 hot = mix(c1, c0, 0.16 + 0.47 * seam);
  hot = mix(hot, c2, pool * p_heat * 0.56);
  float coverage = max(seam, radiance * (0.32 + 0.58 * EDGE));
  vec2 rim = (uv - vec2(0.0, 0.35)) / vec2(0.84, 0.157);
  float reflection = fillw((length(rim) - 1.0) * 0.157, 0.05) * p_heat * front;
  reflection *= smoothstep(-0.06, 0.15, 0.35 - uv.y + 0.04 * bend.x);
  if (EDGE < 0.2) {
    reflection = step(0.48, reflection);
    coverage = seam;
    front = step(0.5, front);
  }
  vec3 reflected = mix(c1, c0, 0.4 + 0.35 * halo(gap, 0.07));
  return vec4(mix(hot, reflected, step(0.001, reflection)), max(coverage * fillw(d, 0.04) * front, reflection));
}`,
});
