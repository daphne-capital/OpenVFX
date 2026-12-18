import { defineShape } from '../core/index.ts';

// Coordinates in the sunlit patch are measured from the foot of the stone.
export const arcClearing = defineShape({
  name: 'arc-clearing',
  about: 'An irregular pool of raking light broken by low shelves of grit.',
  params: { radius: 0.9, grain: 9, sun: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv + vec2(0.0, 0.255)) / vec2(p_radius, 0.625);
    float grit = vnoise(q * vec2(4.0, 12.0) + PLAY * 9.0);
    float bank = vnoise(q * vec2(3.0, 5.0) + PLAY * 5.0);
    float d = (length(q) - 0.88 + (grit - 0.5) * 0.095 + (bank - 0.5) * 0.19) * 0.68;
    float sunlit = clamp(0.62 - 0.45 * q.x * p_sun + 0.32 * q.y, 0.0, 1.0);
    float shelf = sunlit + 0.33 * (bank - 0.5) + 0.16 * (grit - 0.5);
    float bed = 0.12 + 0.77 * smoothstep(0.35, 0.62, shelf);
    vec2 cell = q * vec2(p_grain, p_grain * 1.85);
    float pick = hash21(floor(cell) + PLAY * 8.0);
    vec2 chip = fract(cell) - 0.5 + vec2(0.22, 0.20) * sin(vec2(55.0, 31.0) * pick);
    float dash = abs(chip.y + 0.24 * chip.x) + abs(chip.x) * 0.52;
    float fleck = (1.0 - smoothstep(0.08, 0.16, dash)) * step(0.76, pick);
    vec3 earth = mix(c1, c0, bed);
    float strata = smoothstep(0.52, 0.73, grit) * smoothstep(0.28, 0.76, bank);
    float light = smoothstep(0.68, 0.89, shelf);
    earth = mix(earth, c2, min(1.0, 0.81 * light + 0.31 * strata + 0.49 * fleck));
    earth *= 0.56 + 0.32 * smoothstep(0.0, 0.40, -d);
    return vec4(inked(earth, d), fillw(d, 0.76));
  }`,
});

export const arcUmbra = defineShape({
  name: 'arc-umbra',
  about: 'A foreshortened cast silhouette with a firm foot and a widening penumbra.',
  params: { angle: 0, reach: 0.7, width: 0.15, softness: 0.035 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 axis = vec2(sin(p_angle), -cos(p_angle));
    vec2 q = vec2(dot(uv, vec2(-axis.y, axis.x)), dot(uv, axis));
    float t = clamp(q.y / p_reach, 0.0, 1.0);
    float x = q.x - p_width * (0.18 * t - 0.12 * max(0.0, 3.0 * t - 2.0));
    float flank = max(x - p_width * (1.0 - 0.16 * t), -x - p_width * (0.96 - 0.30 * t));
    float crown = q.y - p_reach + 0.12 * x;
    float bevel = max(-0.72 * x + 0.64 * crown - p_width * 0.29, 0.9 * x + 0.65 * crown - p_width * 0.34);
    float heel = 0.56 * abs(x) - q.y - p_width * 0.34;
    float d = max(max(flank, crown), max(bevel, heel));
    float foot = length(uv * vec2(0.86, 2.5)) - p_width;
    d = min(d, foot);
    float blur = p_softness * (0.14 + t * t);
    float rim = smoothstep(-blur, blur, d);
    vec3 shade = mix(c1, c0, 0.16 + 0.49 * t);
    shade = mix(shade, c2, 0.35 * rim);
    float a = EDGE > 0.2 ? 1.0 - rim : fillw(d + blur * 0.15, 0.12);
    return vec4(inked(shade * (0.14 + 0.17 * t + 0.19 * rim), d), a);
  }`,
});

export const arcStone = defineShape({
  name: 'arc-stone',
  about: 'A standing stone with a chipped slanting crown and two opposing planes of light.',
  params: { breadth: 0.16, height: 0.32, sun: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(p_breadth, p_height);
    float x = q.x, y = q.y;
    float side = max(-x - 0.98 + 0.30 * y, x - 1.0 + 0.16 * y);
    float top = max(y - 0.94 + 0.11 * x, max(y - 1.18 - 0.68 * x, y - 1.21 + 0.75 * x));
    float base = max(-y - 0.095 + 0.04 * x, abs(x + 0.06) * 0.38 - y - 0.37);
    float d = max(side * p_breadth, max(top, base) * p_height);
    float ridge = x + 0.16 - 0.36 * y;
    float face = smoothstep(-0.025, 0.025, ridge);
    float light = 0.46 + (0.5 - face) * p_sun * 0.86;
    vec3 stone = mix(c1, c0, light) * (0.41 + 0.48 * light);
    if (x < -0.37 - 0.41 * y || x > 0.67 - 0.32 * y) stone *= 0.63;
    if (y > 0.68 + 0.17 * abs(ridge) - 0.15 * x) stone = mix(c2, c0, 0.20);
    float ledge = 0.13 + 0.14 * x;
    if (y < ledge) stone = mix(stone * 0.72, c1, 0.22);
    if (abs(y - ledge) < 0.032 && x > -0.36) stone = mix(stone, c2, 0.42);
    return vec4(inked(stone, d * 2.8), fillw(d, 0.14));
  }`,
});
