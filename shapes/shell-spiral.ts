import { defineShape } from '../core/index.ts';

// Local x runs from the extractor rim to the open end of the empty case.
export const spentCase = defineShape({
  name: 'spiral-spent-case',
  about: 'A flanged metal cartridge case with a recessed mouth and a rolling reflection.',
  params: { roll: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 1.24;
  float y = uv.y * 1.24;
  float bore = length(vec2((x - 0.64) * 1.52, y));
  float body = max(max(-0.72 - x, x - 0.64), abs(y) - 0.36);
  float rim = max(abs(x + 0.795) - 0.095, abs(y) - 0.41);
  float d = min(min(body, rim), bore - 0.36);
  float band = smoothstep(-0.31, 0.18, y);
  float gleam = 1.0 - smoothstep(0.035, 0.15, abs(y - 0.12 - p_roll * 0.12));
  vec3 metal = mix(c1, c0, 0.26 + 0.74 * band);
  metal = mix(metal, c2, gleam * 0.93);
  metal = mix(metal, c1 * 0.38, fillw(abs(x + 0.59) - 0.055, 0.1));
  metal = mix(metal, c2, fillw(abs(x + 0.76) - 0.047, 0.1));
  metal = mix(metal, mix(c0, c2, 0.62), fillw(bore - 0.358, 0.3));
  metal = mix(metal, c1 * (0.17 + 0.46 * smoothstep(-0.15, 0.19, y)), fillw(bore - 0.255, 0.2));
  return vec4(inked(metal, d), fillw(d, 0.45));
}`,
});
