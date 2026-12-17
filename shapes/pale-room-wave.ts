import { defineShape } from '../core/define.ts';

/** The back wall meets the floor at y = 0.19. Both side walls flare out towards the viewer. */
export const dimChamber = defineShape({
  name: 'dim-chamber',
  about: 'A vaulted chamber with perspective floor tiles and mouldings lit by a passing wave.',
  params: { opening: 1, front: 0.5, tiles: 5, depth: 0.46, rise: 1, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float back = y - 0.19;
  float side = x - 0.51 + 0.82 * back;
  float seam = max(back, side * 0.64);
  float rim = length(vec2(x, (y - 0.22) * 1.24));
  float edge = max(rim - 0.93 * p_opening, max(y - 0.90, -y - 0.49));
  float door = length(vec2(x - 0.76, max(0.0, (y - 0.48) * 0.8))) - 0.119;
  float upright = abs(x - 0.51);
  float arch = length(vec2(x, max(0.0, y - 0.42))) - 0.32;
  float ribs = stroke(upright, 0.024) + stroke(arch, 0.018) + stroke(door, 0.019);
  float walls = 0.075 + 0.065 * step(x, 0.51) + 0.29 * min(1.0, ribs)
    - 0.055 * step(arch, 0.0);
  float depth = max(0.3, 1.0 - y * 0.94);
  vec2 tile = abs(fract(uv * vec2(1.0, 2.1) * p_tiles / depth + 0.5) - 0.5);
  float paving = 0.16 - 0.108 * fillw(min(tile.x, tile.y) - 0.047, 0.075);
  float h = max(0.0, y - min(0.19, 0.19 + (0.51 - x) / 0.82)) * p_rise;
  float light = halo(abs(length(vec2(x, (y - h) / p_depth)) + h - p_front), 0.28);
  float value = mix(paving, walls, step(0.0, seam)) + 0.19 * stroke(seam, 0.019);
  vec3 base = mix(c1, mix(c0, c2, step(0.51, x)), step(0.0, seam));
  vec3 shade = mix(base, c2, 0.4 * light) * (value + p_tint * 0.51) * (1.0 + 1.1 * light);
  return vec4(inked(shade, edge * 3.0), fillw(edge, 0.5));
}`,
});

export const chamberRipple = defineShape({
  name: 'chamber-ripple',
  about: 'An expanding luminous front that folds upward as it reaches the baseboards.',
  params: { front: 0.5, breadth: 0.06, rise: 1, depth: 0.46, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float floorY = min(0.19, 0.19 + (0.51 - x) / 0.82);
  float h = max(0.0, y - floorY) * p_rise;
  float d = length(vec2(x, (y - h) / p_depth)) + h - p_front;
  float w = p_breadth * p_weight;
  float dist = abs(d) - w;
  float edge = max(length(vec2(x, (y - 0.22) * 1.24)) - 0.91, -y - 0.465);
  float hot = halo(abs(d - w * 0.12), w * 0.86 + 0.001);
  vec3 col = mix(mix(c2, c0, smoothstep(-w, w, d)), c1, 0.8 * hot) * (1.0 + hot * 0.47);
  float a = max(fillw(dist, 0.15), 0.56 * EDGE * halo(max(dist, 0.0), w * 2.4 + 0.001));
  return vec4(col, a * fillw(edge, 0.22) * smoothstep(0.0, 0.36, p_weight));
}`,
});
