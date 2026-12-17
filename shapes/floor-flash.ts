import { defineShape } from '../core/index.ts';

// Inverse perspective keeps the joints aligned as the light withdraws.
export const flashPaving = defineShape({
  name: 'flash-paving',
  about: 'Dark flagstones with bevels facing the source of a lightning flash.',
  params: { reach: 1, depth: 0.46, tiles: 7, energy: 1, pigment: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float perspective = 1.0 - 0.46 * q.y;
    vec2 grid = vec2(q.x, q.y * 0.66) * (0.5 * p_tiles / max(perspective, 0.35)) + 0.5;
    vec2 cell = floor(grid);
    vec2 local = fract(grid) - 0.5;
    float grain = hash21(cell + PLAY * 4.0);
    float r = length(q * vec2(1.0, 1.08));
    float edge = max(abs(local.x), abs(local.y));
    float joint = (edge - 0.48) * perspective * 2.0 / p_tiles;
    float d = (r - p_reach * 0.93) * p_depth + 0.012 * (1.0 - p_reach);
    float bevel = smoothstep(0.39, 0.46, edge) * step(0.0, -dot(local, q));
    float spill = max(0.0, 1.0 - r * 1.22) * p_energy;
    float sheen = spill * (0.65 + 0.35 * grain);
    float facing = smoothstep(0.12, 0.45, edge) * step(0.0, -dot(local, q));
    vec3 body = mix(c0, c2, facing * 0.84);
    float shade = mix(0.09 + 0.08 * grain, 0.72 + 0.2 * grain, p_pigment);
    vec3 stone = mix(body * shade, c1, sheen);
    stone = mix(stone, c2, (0.08 + 0.79 * p_energy) * max(bevel, facing * 0.56) * (1.0 - min(1.0, r)));
    stone = mix(c0 * 0.035, stone, fillw(joint - 0.002, 0.02));
    return vec4(inked(stone, d * 4.0), fillw(d, 0.055));
  }`,
});

export const flashReflection = defineShape({
  name: 'flash-reflection',
  about: 'A pool of light with a jagged reflection broken into horizontal glints.',
  params: { depth: 0.46, reach: 1, energy: 1, gloss: 0.6, bend: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float row = floor(-q.y * 29.0);
    float h = hash21(vec2(row, PLAY * 7.0));
    float t = clamp(-q.y, 0.0, 1.0);
    float axis = p_bend * (0.6 * t + 0.39 * sin(t * 12.0)) + (h - 0.5) * 0.16 * t;
    float footprint = length(q * vec2(1.12, 2.9));
    float pool = (footprint - p_reach * (0.22 + 0.27 * h)) * 0.4;
    float width = (0.036 + 0.21 * h * h) * (1.0 - t) * p_gloss * p_reach;
    float stripe = max(abs(q.x - axis) - width, (abs(fract(-q.y * 29.0) - 0.5) - 0.32) * p_depth / 29.0);
    stripe = max(stripe, max(q.y, -q.y - 0.84 * p_reach) * p_depth);
    float d = min(pool, stripe);
    float beam = 1.0 - smoothstep(0.0, 0.46, footprint / max(0.01, p_reach));
    vec3 lit = mix(c0, c1, beam);
    lit = mix(lit, c2, max(beam * beam, (1.0 - step(0.0, stripe)) * (0.46 + 0.54 * h)));
    float coverage = fillw(d, 0.026);
    if (EDGE > 0.2) coverage = max(coverage * max(beam, fillw(stripe, 0.018)), halo(max(0.0, pool), 0.13) * 0.32);
    return vec4(lit, coverage * p_energy);
  }`,
});
