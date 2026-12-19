import { defineShape } from '../core/define.ts';

export const undercloth = defineShape({
  name: 'undercloth-glow',
  about: 'A gathered cloth with a double hem, transmitted light and backlit threads sharing one fold field.',
  params: { panel: 0, folds: 5, phase: 0, offset: 0, radius: 0.55, pulse: 1, transmission: 0.74, hem: 0.105, mute: 0, exposure: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // Pleats spread as they descend; a skewed second wave makes the tucked side steeper.
  float down = 0.5 - 0.5 * uv.y;
  float width = 0.61 + 0.31 * down;
  float x = (uv.x + 0.04 * sin(4.0 * uv.y + p_phase) - 0.06 * uv.y) / width;
  float a = (x + 0.046 * sin(5.0 * x + uv.y + p_phase)) * p_folds * 3.141593 + p_phase;
  float pleat = 0.5 + 0.5 * sin(a + 0.48 * sin(a + 0.8));
  float valley = smoothstep(0.62, 1.0, pleat);
  float bottom = uv.y + 0.79 - 0.113 * pleat - 0.12 * x * x + 0.044 * sin(5.0 * x);
  float top = uv.y - 0.73 + 0.18 * x * x + 0.048 * sin(6.0 * x + p_phase);
  float side = (abs(x) - 1.0) * width;
  float d = max(max(side, top), -bottom);
  float rim = abs(bottom - p_hem);
  float seam = stroke(rim, 0.025) * smoothstep(-0.35, 0.05, sin(62.0 * x));
  float cloth = fillw(d, 0.16);
  float flatStyle = 1.0 - step(0.2, EDGE);
  float shade = 0.25 + 0.68 * (1.0 - pleat) + 0.07 * sin(a * 2.0);
  float selvedge = 1.0 - smoothstep(p_hem - 0.01, p_hem + 0.01, bottom);
  vec3 tint;
  float opacity;
  if (p_panel < 0.5) {
    float value = mix(shade, floor(shade * 4.0) / 4.0, flatStyle);
    float dyeStrength = mix(0.7 + 0.23 * value, 0.22 + 0.32 * value, smoothstep(0.0, 0.9, p_mute));
    tint = mix(c0, c1, smoothstep(0.43, 0.94, value)) * dyeStrength;
    tint = mix(tint, c2 * dyeStrength, 0.78 * selvedge);
    tint *= 1.0 - 0.32 * selvedge;
    tint = mix(tint, mix(c2, c1, 0.28) * 0.88, seam);
    opacity = cloth;
  } else {
    vec2 q = (uv - vec2(p_offset, 0.035)) * vec2(1.0, 0.89);
    float r = length(q) / (p_radius * (0.74 + 0.36 * p_pulse));
    float thru = (1.0 - 0.53 * valley) * (1.0 - 0.72 * selvedge);
    float energy = p_transmission * (0.3 + 0.7 * p_pulse) * thru;
    if (p_panel < 1.5) {
      float pool = energy * exp(-1.95 * r * r);
      tint = mix(c0, c2, 0.34 + 0.55 * shade) * (0.61 + 0.44 * pool);
      opacity = cloth * mix(pool, fillw(0.13 - pool, 0.1), flatStyle);
    } else {
      // The weft curves over the ridges, crossing the warp at the light source.
      float warp = sin(124.0 * x + 1.2 * sin(a));
      float weft = sin(135.0 * (uv.y + 0.035 * pleat + 0.06 * x * x));
      float yarn = 0.5 + 0.25 * (warp + weft);
      float detail = mix(yarn, 0.5, flatStyle * 0.73);
      float lit = energy * exp(-4.3 * r * r) * (0.47 + 0.68 * detail);
      tint = mix(mix(c1, c0, shade), c2, 0.41 + 0.36 * yarn) * (1.0 - 0.21 * flatStyle);
      opacity = cloth * mix(lit, fillw(0.27 - lit, 0.09), flatStyle);
    }
    tint *= p_exposure;
  }
  float grey = 0.299 * tint.r + 0.587 * tint.g + 0.114 * tint.b;
  vec3 dye = mix(tint, vec3(grey), p_mute);
  return vec4(inked(dye, d * 2.5), opacity);
}`,
});
