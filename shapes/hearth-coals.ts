import { defineShape } from '../core/define.ts';

// Both passes cut the same three staggered courses. Only the heat moves;
// the facets, chipped edges and branching faults stay put across periods.
export const coalBank = defineShape({
  name: 'hearth-coal-bank',
  about: 'A shallow pile of fractured charcoal with a separately drawn incandescent crust.',
  params: { heat: 0.5, front: 0, fissures: 0.1, course: 1, hot: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(3.5, 1.52);
  float cover = 0.0;
  vec3 rgb = c0;
  for (int j = 0; j < 3; ++j) {
    float row = float(j);
    float pitch = p_course * (0.93 + 0.12 * row);
    float column = (q.x + 0.09 * sin(3.4 * q.x + row) + 0.14 * q.y) / pitch + (j == 1 ? 0.48 : 0.0);
    float cell = floor(column + 0.5);
    vec2 key = vec2(cell + p_grain, 5.0 * row + 1.0);
    float a = hash21(key);
    float b = hash21(key + 3.7);
    vec2 v = vec2((column - cell) * 2.0, (q.y - 0.52 + row * 0.49) * (1.58 + 0.44 * b));
    v.y += (a - 0.5) * 0.55 + (0.105 - row * 0.048) * q.x * q.x;
    v.y += v.x * (b - 0.5) * 0.79;
    vec2 f = abs(v);
    float cut = max(f.x * 0.87 + f.y * 0.56, f.y + f.x * 0.36);
    float d = max(max(f.x - 0.985, f.y - 0.91), cut - 1.055);
    d += 0.19 * (vnoise(4.6 * v + key) - 0.5);
    d = max(d, (abs((cell - (j == 1 ? 0.48 : 0.0)) * pitch) - 1.95 - row * 0.47) * 3.0);
    d = max(d, abs(q.x) - 3.22);
    float mask = fillw(d * 0.26, 0.13);
    float noise = vnoise(v * 5.0 + key);
    float grain = vnoise(v * 12.0 + key);
    float seam = v.x + 0.32 * v.y + (b - 0.5) * 0.82 + (noise - 0.5) * 0.58;
    float fork = v.y - 0.42 * v.x + 0.32 * (grain - 0.5) + a - 0.5;
    float line = min(abs(seam), max(abs(fork), -seam));
    float localHeat = mix(p_heat, p_front, clamp(abs(q.x) * 0.21 + 0.15 * row, 0.0, 1.0));
    float fire = clamp(localHeat * (0.78 + 0.36 * a) + 0.14 * (noise - 0.5) + 0.07 * b, 0.0, 1.15);
    float rim = -d + v.y * 0.11 + 0.085 * (grain - 0.5);
    float vein = min(line, rim) - p_fissures * (0.44 + 1.24 * fire);
    float lit = fillw(vein * 0.22, 0.075);
    float facet = smoothstep(0.02, 0.08, v.y + 0.24 * v.x + noise * 0.36 - 0.5);
    vec3 crust = mix(c0, c1, 0.16 + 0.42 * facet) * (0.14 + 0.19 * grain + 0.16 * facet + 0.16 * fire);
    vec3 lava = mix(c0, c1, smoothstep(0.06, 0.74, fire + 0.28 * noise));
    lava = mix(lava, c2, smoothstep(0.58, 1.2, fire + 0.28 * grain - vein));
    if (p_hot > 0.5) {
      rgb = mix(rgb, lava, mask);
      cover = mix(cover, lit, mask);
    } else {
      rgb = mix(rgb, inked(crust, d * 0.27), mask);
      cover = max(cover, mask);
    }
  }
  return vec4(rgb, cover);
}`,
});
