import { defineShape } from '../core/define.ts';

// A slab seen across its hinge. The two clipped faces share a long exposed edge
// as the near corner moves from one side of the silhouette to the other.
export const trailStone = defineShape({
  name: 'trail-stone-flip',
  about: 'Chipped waystone with a recessed arrow on each side and a striated cut edge.',
  params: { turn: 0, grain: 0.5, bevel: 0.14, blaze: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float face = cos(p_turn);
    float side = sin(p_turn);
    float w = 0.76 * abs(face);
    float lip = p_bevel * side;
    float h = 0.63 + 0.07 * p_grain;
    vec2 q = vec2(uv.x - lip * sign(face), uv.y - 0.08);
    vec2 v = vec2(q.x / max(w, 0.003), q.y / h);
    float rough = 0.025 * vnoise(v * 6.0 + p_grain * 13.0);
    float cut = max(abs(v.x + v.y * 0.07) - 1.0, abs(v.y - v.x * 0.045) - 1.0);
    cut = max(cut, abs(v.x + v.y) * 0.71 - 1.16 + p_grain * 0.09);
    cut = max(cut, abs(v.x - v.y) * 0.71 - 1.12);
    float front = (cut + rough) * min(w, h);
    float b = abs(uv.x) - w - lip;
    float ledge = max(b, abs(uv.y + 0.045) - h - 0.025);
    ledge = max(ledge, b * 0.74 + (abs(uv.y + 0.045) - h + 0.18) * 0.68);
    float d = min(ledge, front);
    float veins = vnoise(uv * vec2(3.0, 18.0) + 8.0 * p_grain);
    vec3 edge = mix(c1 * 0.52, c1, 0.35 + 0.65 * step(0.52, veins));
    float plane = step(0.51, vnoise(3.5 * v + p_grain * 11.0));
    vec3 rock = mix(c0, c1, 0.13 + 0.19 * plane + 0.13 * (1.0 - v.y));
    rock = mix(rock, c1 * 0.64, step(-0.18, cut));
    rock = mix(rock, mix(c0, c2, 0.54), step(-0.16, cut) * step(0.24, v.y - v.x * 0.55));
    vec2 a = vec2(v.x * sign(face), v.y) / p_blaze;
    float dart = max(abs(a.y) - (0.68 - a.x) * 0.95, -a.x - 0.03);
    float stem = max(abs(a.x + 0.25) - 0.38, abs(a.y) - 0.19);
    float arrow = min(dart, stem);
    rock = mix(rock, c1 * 0.35, fillw(arrow - 0.085, 0.23));
    rock = mix(rock, c2, fillw(arrow, 0.21));
    float cover = fillw(front, 0.4) * smoothstep(0.0, 0.075, w);
    return vec4(inked(mix(edge, rock, cover), d), fillw(d, 0.55));
  }`,
});
