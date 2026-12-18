import { defineShape } from '../core/index.ts';

// Fold the angle into one of six sectors. The two small side shoots on each
// spoke leave open space between the branches even in the larger crystals.
export const scrapedRime = defineShape({
  name: 'scraped-rime',
  about: 'Feathery rime interrupted by a straight, advancing slot, or the shavings banked along its edges.',
  params: { front: -1, gap: 0.1, bank: 0.05, depth: 0.46, grain: 6, cover: 1, lip: 0, chips: 24 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(PLAY * 8.0, PLAY * 4.0);
    float dust = vnoise(q * 56.0);
    float mass = vnoise(q * 7.0);
    float fleck = vnoise(q * 22.0);
    float rough = (mass - 0.5) * 0.22 + (fleck - 0.5) * 0.13 + (dust - 0.5) * 0.065;
    vec2 box = vec2(uv.x / 0.865, uv.y / p_depth);
    float fringe = 1.0 - smoothstep(0.78, 0.95, abs(uv.x));
    float edge = (length(box * box) - 1.0) * 0.23 + rough * fringe + (1.0 - p_cover) * 0.44;
    float into = max(-0.79 - uv.x, uv.x - p_front);
    float slot = max(into, abs(uv.y) - p_gap);
    float lip = abs(uv.y) - p_gap;
    float chip = (dust - 0.5) * 0.012;
    if (p_lip > 1.5) {
      float cells = p_chips / 3.16;
      float row = (uv.x + 0.79) * cells;
      float pick = hash21(vec2(floor(row) + PLAY, sign(uv.y)));
      float x = (floor(row) + 0.5) / cells - 0.79;
      float pushed = smoothstep(-0.04, 0.18, p_front - x);
      vec2 delta = vec2(uv.x - x, lip - p_bank * (0.55 + pick + pushed));
      float radius = (0.018 + 0.023 * pick) * pushed;
      float shard = abs(delta.x) + abs(delta.y) * (0.55 + pick) - radius;
      float d = max(max(edge, into), max(shard, -lip));
      vec3 face = mix(c0, c1, step(0.0, delta.x + delta.y * 0.5));
      return vec4(face, fillw(d, 0.03) * smoothstep(0.0, 0.2, pushed));
    }
    if (p_lip > 0.5) {
      float height = p_bank * (0.45 + fleck + 0.65 * dust);
      float ridge = max(into, max(-lip + chip, lip - height));
      float pile = max(max(p_front - uv.x, uv.x - p_front - height * 1.4), lip - height);
      float d = max(edge, min(ridge, pile));
      vec3 col = mix(c1, c0, step(0.38, dust));
      col = mix(col, c2, 1.0 - smoothstep(0.0, height * 0.6, abs(slot)));
      return vec4(col, fillw(d, 0.055));
    }
    vec2 grid = q * p_grain;
    grid.x += 0.5 * mod(floor(grid.y), 2.0);
    float h = hash21(floor(grid));
    vec2 f = fract(grid) - 0.5;
    float angle = atan(f.y, f.x + 0.00001) + h * 3.0;
    float a = abs(mod(angle + 0.523599, 1.047198) - 0.523599);
    vec2 arm = length(f) * vec2(cos(a), sin(a)) / (0.62 + 0.38 * h);
    float twig = abs(arm.y - abs(arm.x - 0.215) * 1.5);
    float branch = max(twig - 0.026, max(0.215 - arm.x, arm.x - 0.305));
    float crystal = min(max(arm.y - 0.025, arm.x - 0.45), branch);
    float fern = fillw(crystal / p_grain, 0.025);
    float d = max(edge, -slot + chip);
    vec3 ice = mix(c1, c0, smoothstep(0.19, 0.78, mass * 0.55 + fleck * 0.45));
    ice = mix(ice, c2, max(fern * 0.9, smoothstep(0.57, 0.88, dust) * 0.72));
    return vec4(inked(ice, d * 2.8), fillw(d, 0.1));
  }`,
});
