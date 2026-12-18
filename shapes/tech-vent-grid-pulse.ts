import { defineShape } from '../core/define.ts';

/** All three passes share the same punched openings, even with the faceplate hidden. */
export const ventGrid = defineShape({
  name: 'vent-grid-pulse',
  about: 'A chamfered air grille with countersunk fasteners and a travelling bank of illuminated louvers.',
  params: { layer: 0, rows: 7, columns: 4, gap: 0.62, bevel: 0.1, wave: 0, spread: 0.32, bias: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  vec2 edge = q - vec2(0.94, 0.9);
  float plate = max(max(edge.x, edge.y), (edge.x + edge.y + 0.13) * 0.7071);
  vec2 field = vec2(0.86, 0.82) - p_bevel;
  vec2 grid = vec2(p_columns, p_rows);
  vec2 pitch = 2.0 * field / grid;
  vec2 cell = clamp(floor((uv + field) / pitch), vec2(0.0), grid - 1.0);
  vec2 centre = (cell + 0.5) * pitch - field;
  vec2 v = uv - centre;
  vec2 slot = vec2(0.435, 0.5 * p_gap) * pitch;
  float r = min(slot.x, slot.y) * 0.55;
  vec2 d = abs(v) - slot + r;
  float cut = length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
  if (p_layer < 0.5) {
    float ridge = fillw(plate + p_bevel, 0.08);
    float lip = fillw(plate + 0.028, 0.04);
    float top = clamp(0.52 + 0.42 * uv.y - 0.16 * uv.x, 0.0, 1.0);
    vec3 rim = mix(mix(c0, c1, top), c2, 0.58) * (0.38 + lip * (0.25 + top * 0.37));
    vec3 metal = mix(rim, mix(c0, c2, 0.28) * (0.59 - 0.12 * uv.y), ridge);
    float blade = fillw(cut - 0.018, 0.045) * step(0.0, v.y);
    metal = mix(metal, mix(c1, c2, 0.54) * 0.73, blade);
    vec2 bolt = q - vec2(0.813, 0.773);
    float screw = length(bolt);
    metal = mix(metal, c0 * 0.16, fillw(screw - 0.052, 0.055));
    metal = mix(metal, c2, fillw(screw - 0.034, 0.04) * smoothstep(0.004, 0.013, abs(bolt.x - bolt.y)));
    return vec4(inked(metal, plate * 1.9), fillw(plate, 0.12));
  }
  float reach = length(centre / field * vec2(0.65, 0.83)) + p_bias * centre.x;
  float delta = (p_wave - reach) / p_spread;
  float charge = 1.0 - smoothstep(0.0, 1.0, abs(delta) * (delta > 0.0 ? 0.68 : 1.0));
  float height = clamp(0.5 + 0.5 * v.y / slot.y, 0.0, 1.0);
  if (p_layer < 1.5) {
    vec3 shade = mix(c1, c0, 0.32 + 0.38 * height);
    vec3 face = mix(shade * 0.42, c0, 0.14 + 0.86 * charge);
    face *= 0.78 + 0.38 * height + 0.36 * charge;
    return vec4(face, fillw(cut, slot.y));
  }
  float crest = max(cut + 0.008, abs(v.y + slot.y * 0.23) - slot.y * 0.57 * charge);
  float shine = fillw(crest, slot.y * 0.6) * smoothstep(0.0, 0.18, charge);
  float mist = halo(max(0.0, cut), pitch.y * 0.42) * charge * EDGE * 0.66;
  return vec4(mix(c0 * 1.34, c1, shine * (0.14 + 0.42 * charge)), max(shine, mist));
}`,
});
