import { defineShape } from '../core/define.ts';

// A common cutting line keeps the glow registered to the grind, even without the steel.
export const bladeBevel = defineShape({
  name: 'blade-bevel',
  about: 'Single-edged blade with a swept point, a hollow grind and a travelling edge light.',
  params: { layer: 0, bevel: 0.16, sweep: 0.24, bloom: 0.25, phase: 0, count: 3, power: 1, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float reach = max(0.0001, p_reach);
  float s = (uv.x / 1.76 + 0.5) / reach;
  float t = clamp(s, 0.0, 1.0);
  float span = reach * 1.76 * SIZE.x / SIZE.y;
  float shrink = smoothstep(0.0, 0.65, p_reach);
  float tip = max(0.0, (t - 1.0 + p_sweep) / p_sweep);
  float spine = 0.36 - 0.07 * t - 0.13 * tip;
  float edge = -0.35 - 0.09 * sin(3.141593 * t) + 0.51 * tip * tip;
  float y = uv.y / max(0.0001, shrink) - edge;
  float depth = spine - edge;
  float width = min(p_bevel * smoothstep(0.025, 0.11, t), depth * 0.69);
  float side = max(-s, s - 1.0) * span;
  float cut = max(side, max(-y, y - depth));
  float wave = fract(t - p_phase + 0.015 * uv.y + 0.5) - 0.5;
  float gleam = exp(-wave * wave * 48.0);
  float polish = fract((t - p_phase - 0.031 * uv.y) * p_count);
  float stripe = smoothstep(0.69, 0.75, polish) * (1.0 - smoothstep(0.77, 0.98, polish));
  if (p_layer < 0.5) {
    float plane = y / max(0.001, depth);
    vec3 steel = mix(c0, c1, 0.14 + 0.32 * stripe) * (0.32 + 0.23 * plane);
    if (plane > 0.77) steel = mix(c0, c2, 0.28 + 0.25 * stripe);
    if (plane > 0.93) steel = mix(c1, c2, 0.62);
    float channel = abs(y - depth * 0.67) - 0.022;
    float groove = max(channel, max(0.08 - s, s - (0.98 - p_sweep)) * 6.0);
    steel *= 1.0 - 0.65 * fillw(groove, 0.04);
    return vec4(inked(steel, cut), fillw(cut, 0.27));
  }
  float ends = max(0.035 - s, s - 0.999) * span;
  float band = max(ends, abs(y - width * 0.5) - 0.5 * width);
  if (p_layer < 1.5) {
    float d = length(vec2(max(ends, 0.0), max(0.0, abs(y - width * 0.45) - width * 0.28)));
    float endFade = 0.23 + 0.77 * smoothstep(0.0, 0.12, min(t, 1.0 - t));
    float spread = p_bloom * (0.73 + 0.27 * gleam) * p_power * endFade;
    float a = EDGE > 0.2 ? halo(d, spread) : fillw(d - spread * 0.52, 0.15);
    return vec4(mix(c0, c1, 0.19 * gleam), a);
  }
  if (p_layer < 2.5) {
    float f = clamp(y / max(width, 0.001), 0.0, 1.0);
    vec3 shade = mix(c0, c1, 0.12 + 0.34 * gleam + 0.15 * stripe);
    shade = mix(shade, c2, 0.35 * smoothstep(0.5, 1.0, f));
    return vec4(shade, fillw(band, 0.09));
  }
  float filament = max(PIXEL * 0.54, width * (0.076 + 0.10 * gleam + 0.065 * stripe));
  float d = max(ends, abs(y - width * 0.27) - filament);
  return vec4(mix(c0, c1, 0.22 + 0.73 * gleam), fillw(d, 0.035));
}`,
});
