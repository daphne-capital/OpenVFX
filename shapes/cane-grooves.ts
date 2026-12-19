import { defineShape } from '../core/define.ts';

/** Unroll a walking stick into length along the carving and signed distance across it. */
export const caneInlay = defineShape({
  name: 'cane-inlay',
  about: 'A tapered crook with recessed leaf cuts, ferrules and light running through the cuts.',
  params: {
    pass: 0, radius: 0.09, bend: 0.24, leaves: 6, cut: 0.15, phase: 0, wave: 0.75,
    power: 1, grain: 0, calm: 0, spread: 1, tinted: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float neck = 0.8 - p_bend;
  vec2 q = uv - vec2(0.085 - p_bend, neck);
  // Continue both ends of the semicircle vertically, keeping the same outside edge.
  float side = q.x > 0.0 ? 1.0 : -1.0;
  float turn = atan(max(q.y, 0.00001), q.x);
  float across = length(vec2(q.x, max(q.y, 0.0))) - p_bend;
  float shaft = neck + 0.81;
  float arc = 3.14159265 * p_bend;
  float along = shaft + turn * p_bend + min(q.y, 0.0) * side;
  float end = shaft + arc + 0.085;
  float t = clamp(along / end, 0.0, 1.0);
  float r = p_radius * (0.69 + 0.36 * smoothstep(0.0, 0.82, t));
  float x = across / r;
  float cap = max(-along, along - end);
  float edge = length(vec2(across, max(cap, 0.0))) - r;
  float cuff = min(abs(along - 0.105), abs(along - shaft + 0.095));
  float metal = min(cuff, abs(along - end + 0.055));
  float bevel = min(abs(metal - 0.031) - 0.009, metal - 0.012);
  float sleeve = max(abs(across) - 1.16 * r, bevel);
  float d = min(edge, sleeve);
  // Land a complete leaf on either side of the collar, even on a wide hook.
  float joint = shaft - 0.095;
  float lower = floor(p_leaves * (joint - 0.16) / (end - 0.27) + 0.5);
  float cell = along < joint ? lower * (along - 0.158) / (joint - 0.213)
    : lower + (p_leaves - lower) * (along - joint - 0.055) / (end - joint - 0.165);
  float leaf = sin(3.14159265 * cell);
  float axis = x - 0.07 * sin(cell * 3.14159265 + p_grain);
  float line = abs(abs(axis) - 0.48 * abs(leaf));
  float jewel = abs(axis) + 0.95 * abs(leaf) - 0.33;
  float cut = min(line - p_cut, jewel);
  float ends = max(max(0.158 - along, along - end + 0.11), 0.055 - metal);
  float channel = max(cut * r, ends);
  float wave = 0.5 + 0.5 * cos(6.2831853 * (p_phase - t * p_wave));
  float heat = mix(wave * wave, 0.46 + 0.12 * wave, p_calm);
  float power = min(1.4, p_power * heat);
  if (p_pass < 0.5) {
    float grain = sin(17.0 * x + 1.5 * sin(11.0 * along + p_grain) + p_grain);
    float polish = pow(max(0.0, 1.0 - abs(x - 0.36)), 5.0);
    vec3 timber = mix(c1, c0, p_tinted);
    vec3 trim = mix(c1, c2, p_tinted);
    vec3 wood = timber * (0.34 + 0.25 * polish + 0.045 * grain + 0.14 * p_tinted);
    wood = mix(wood, trim, 0.48 * smoothstep(0.68, 0.97, x));
    float metalFace = max(fillw(sleeve, 0.025), 1.0 - smoothstep(0.036, 0.044, metal));
    vec3 brass = mix(c1 * 0.45, trim, 0.42 + 0.54 * polish) * (0.65 + 0.35 * step(0.0, -bevel));
    wood = mix(wood, brass, metalFace);
    float carve = fillw(channel - r * 0.105, 0.035);
    wood *= 1.0 - 0.82 * carve;
    return vec4(inked(wood, d * 3.8), fillw(d, 0.12));
  }
  if (p_pass < 1.5) {
    float rim = smoothstep(0.0, p_cut + 0.05, line);
    vec3 light = mix(c0, c1, p_tinted * 0.18 * rim);
    light = mix(light, c2, p_tinted * heat * (0.9 - 0.54 * rim));
    float w = max(0.0, PIXEL * 0.43 - r * p_cut);
    return vec4(light * (0.46 + 1.65 * power), fillw(channel - w - 0.055 * r * heat, 0.024));
  }
  // Only the intersections catch a pointed glint. Soft styles also spill light onto the grain.
  float flare = pow(heat, 2.5) * p_spread;
  float point = abs(axis) + 1.6 * abs(leaf) - (0.09 + 0.96 * flare);
  float star = fillw(max(point * r, ends), 0.026);
  float aura = halo(max(0.0, channel), r * (0.34 + 1.18 * p_spread));
  float a = max(star, EDGE * aura * 0.63 * power);
  return vec4(mix(c1, c0, p_tinted * (0.62 + 0.38 * star)) * (1.0 + 0.86 * star), a);
}`,
});
