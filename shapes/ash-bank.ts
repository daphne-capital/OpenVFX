import { defineShape } from '../core/define.ts';

/** A scalloped bank of powder with flakes catching light along the crumbling edge. */
export const ashBank = defineShape({
  name: 'ash-bank',
  about: 'Compressed ash with a broken crust and loose grains at the rim.',
  params: { grit: 1, crush: 0, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(PLAY * 7.0, PLAY * 3.0);
  float clod = vnoise(q * vec2(6.0, 4.0));
  float dust = vnoise(q * vec2(32.0, 21.0) * p_grit);
  float fleck = vnoise(q * vec2(78.0, 52.0) * p_grit);
  vec2 pt = vec2(uv.x, uv.y + p_crush * 0.08 * (1.0 - abs(uv.x)));
  float d = length(pt) - 0.76 + 0.25 * (clod - 0.5) + 0.19 * (dust - 0.5) + 0.085 * (fleck - 0.5);
  float crust = smoothstep(0.47, 0.79, 0.52 * clod + 0.48 * dust + uv.y * 0.14);
  float glint = smoothstep(0.72, 0.89, fleck + 0.09 * dust);
  vec3 coal = mix(c0, c1, 0.36 * crust);
  vec3 grain = mix(coal, c2, glint * 0.72);
  float grey = (grain.r + grain.g + grain.b) / 3.0;
  vec3 ash = mix(vec3(grey), grain, 0.18 + 0.82 * p_tint);
  ash *= mix(0.09 + 0.27 * crust + 0.48 * glint, 0.49 + 0.45 * crust + 0.23 * glint, p_tint);
  return vec4(inked(ash, d), fillw(d, 0.13));
}`,
});
