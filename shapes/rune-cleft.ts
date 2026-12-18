import { defineShape } from '../core/index.ts';

// Both halves use the same cut in stone coordinates, including while sliding apart.
export const runeCleft = defineShape({
  name: 'rune-cleft',
  about: 'One half of a bevelled rune stone, or just the light along its broken edge.',
  params: { side: 1, gap: 0, shrink: 1, tip: 1, jag: 1, groove: 0.04, fire: 0, heat: 1, vein: 0.04 },
  glsl: `
float chisel(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
float runeCut(vec2 q) {
  vec2 h = abs(q);
  float eye = abs(h.x * 0.82 + h.y * 0.57 - 0.222);
  float spine = max(h.x, h.y - 0.56);
  float barb = chisel(h, vec2(0.0, 0.53), vec2(0.14, 0.42));
  float hook = chisel(h, vec2(0.30, 0.30), vec2(0.46, 0.14));
  float fork = chisel(h, vec2(0.46, 0.14), vec2(0.46, 0.34));
  float shaft = chisel(h, vec2(0.46, 0.14), vec2(0.46, 0.0));
  return min(min(eye, min(spine, barb)), min(hook, min(fork, shaft)));
}
float fault(float y) {
  float t = (y + 0.84) * 5.3 + 0.24 * sin(y * 8.0 + PLAY * 4.0);
  float off = 0.065 * (PLAY - 0.5);
  float turn = 1.0 - 2.0 * abs(mod(t, 2.0) - 1.0);
  return p_jag * (off + turn * 0.077 + 0.057 * sin(4.0 * y + PLAY * 5.0) + 0.024 * abs(y));
}
vec4 shape(vec2 uv) {
  vec2 pivot = vec2(p_side * 0.34, 0.0);
  vec2 q = (uv * 1.65 - pivot - p_side * vec2(p_gap, -0.21 * p_gap)) / max(p_shrink, 0.001) + pivot;
  vec2 h = abs(q);
  float edge = max(max(h.x, h.y), (h.x + h.y) * 0.71) - 0.78;
  float across = (q.x - fault(q.y)) * p_side;
  float lip = max(edge, -across);
  float burn = smoothstep(p_tip - 0.06, p_tip + 0.04, q.y);
  if (p_fire > 0.5) {
    vec2 f = vec2(q.x * p_side, q.y * p_side);
    float twig = min(chisel(f, vec2(-0.07, 0.12), vec2(0.21, 0.24)),
                     chisel(f, vec2(0.21, 0.24), vec2(0.39, 0.18)));
    float d = min(across - p_vein * (1.0 + 0.36 * sin(21.0 * q.y)), twig - p_vein * 0.55);
    float inner = -across - 0.035 * (1.0 - smoothstep(0.0, 0.04, p_gap));
    d = max(max(max(edge, inner), d), p_tip - q.y);
    vec3 fire = mix(c1, c0, smoothstep(-0.008, 0.015, -d + 0.008));
    return vec4(fire, fillw(d, 0.045));
  }
  float bevel = abs(edge + 0.109) - 0.021;
  float cut = runeCut(q) - p_groove;
  float glint = runeCut(q + vec2(0.017, 0.024)) - p_groove - 0.009;
  float facet = 0.5 + 0.5 * sin(floor((atan(q.y, q.x) + 0.393) * 1.273) * 0.785);
  float grain = vnoise(q * 15.0 + PLAY) * 0.11;
  vec3 stone = mix(c1, c0, 0.13 + grain + 0.10 * q.y);
  stone = mix(stone, mix(c1, c0, 0.23 + 0.73 * facet), smoothstep(-0.09, -0.075, edge));
  stone = mix(stone, c0, fillw(bevel, 0.04));
  stone = mix(stone, c0, fillw(glint, 0.06));
  stone = mix(stone, c1 * 0.38, fillw(cut, 0.05));
  stone = mix(stone, c2, fillw(cut + 0.016, 0.045) * (0.75 + 0.25 * burn));
  stone = mix(stone, c0, p_heat * burn * (1.0 - smoothstep(0.012, 0.14, across)));
  float join = max(edge, -across - (1.0 - burn) * 0.045);
  return vec4(inked(stone, mix(edge, lip, burn) / 1.65), fillw(join, 0.075));
}`,
});
