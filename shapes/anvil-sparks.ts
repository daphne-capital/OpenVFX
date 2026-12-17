import { defineShape } from '../core/define.ts';

/** Side profile, with the striking face at local y = 0.5. */
export const smithAnvil = defineShape({
  name: 'smith-anvil',
  about: 'A horned anvil with a polished face, curved waist and bevelled foot.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float face = max(abs(x - 0.1) - 0.62, abs(y - 0.38) - 0.12);
  float horn = max(max(-0.94 - x, x + 0.3), max(y - 0.42, 0.21 - 0.5 * (x + 0.52) - y));
  float waist = 0.255 + 1.98 * (y + 0.05) * (y + 0.05);
  float body = max(abs(x - 0.035) - waist, abs(y + 0.035) - 0.33);
  float foot = max(abs(x - 0.035) - 0.535, abs(y + 0.415) - 0.09);
  float d = min(min(face, horn), min(body, foot));

  float bevel = fillw(abs(y - 0.436) - 0.035, 0.06);
  float rim = fillw(abs(y + 0.37) - 0.023, 0.05);
  float facet = smoothstep(0.09, 0.11, x + y * 0.38);
  vec3 steel = mix(c0 * 0.58, c1 * 0.65, facet);
  steel = mix(steel, c1, max(rim, smoothstep(0.27, 0.31, y)) * 0.65);
  steel = mix(steel, c2, bevel * 0.9);
  float hot = max(0.0, 1.0 - length(vec2(x, 2.4 * (y - 0.5))));
  steel = mix(steel, c2, hot * hot * p_heat);
  return vec4(inked(steel, d), fillw(d, 0.12));
}`,
});
