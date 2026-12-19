import { defineShape } from '../core/define.ts';

export const dizzyPinion = defineShape({
  name: 'dizzy-pinion',
  about: 'A bored pinion with a raised bearing and a bevel on each squared tooth.',
  params: { teeth: 8, bore: 0.25, turn: 0 },
  glsl: `float pinionEdge(vec2 v) {
  float r = length(v);
  float pitch = 6.2831853 / p_teeth;
  float a = mod(atan(v.y, v.x + 0.00001) - p_turn + 0.5 * pitch, pitch) - 0.5 * pitch;
  vec2 tooth = vec2(cos(a), abs(sin(a))) * r;
  float flank = tooth.y - pitch * 0.193 + 0.12 * (tooth.x - 0.71);
  float tip = max(tooth.x - 0.90, flank);
  return max(p_bore - r, min(r - 0.655, tip));
}
vec4 shape(vec2 uv) {
  vec2 face = uv - vec2(-0.018, 0.043);
  float top = pinionEdge(face);
  float side = pinionEdge(uv + vec2(-0.018, 0.043));
  float d = min(top, side);
  float r = length(face);
  float light = clamp(0.52 + 0.58 * (face.y - face.x), 0.0, 1.0);
  vec3 plate = mix(c0, c2, 0.28 * light);
  plate = mix(plate, c1, fillw(abs(r - 0.51) - 0.057, 0.10));
  plate = mix(plate, c2, fillw(r - p_bore - 0.135, 0.19));
  plate = mix(plate, c2, light * smoothstep(-0.11, -0.04, top));
  vec3 metal = mix(c1, plate, fillw(top, 0.21));
  return vec4(inked(metal, d), fillw(d, 0.32));
}`,
});
