import { defineShape } from '../core/define.ts';

// Fold into a single tooth and a single spoke independently. The lighting stays
// in world space as the teeth turn through the front of the travelling glint.
export const flashCog = defineShape({
  name: 'flash-cog',
  about: 'A bevelled spoked gear with a hollow axle and a passing stripe of light.',
  params: { teeth: 12, turn: 0, spokes: 5, rim: 0.18, stripe: -2 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) - p_turn;
  float pitch = 6.2831853 / p_teeth;
  float t = mod(a + pitch * 0.5, pitch) - pitch * 0.5;
  vec2 q = r * vec2(cos(t), abs(sin(t)));
  float side = q.y - pitch * (0.18 - 0.28 * (q.x - 0.82));
  float tooth = max(side, q.x - 0.925);
  float face = min(r - 0.73, tooth);
  float sector = 6.2831853 / p_spokes;
  float spoke = abs(sin(mod(a + sector * 0.5, sector) - sector * 0.5)) * r - 0.077;
  float cut = min(0.73 - p_rim - r, min(spoke, r - 0.286));
  float d = max(max(face, cut), 0.119 - r);
  float bevel = fillw(abs(d + 0.047) - 0.019, 0.05);
  float rim = fillw(abs(r - (0.735 - p_rim * 0.54)) - p_rim * 0.24, 0.1);
  float sheen = clamp(0.45 + 0.46 * uv.y - 0.31 * uv.x, 0.0, 1.0);
  vec3 metal = mix(c0, c1, 0.12 + 0.69 * sheen);
  metal = mix(metal, c2, max(rim, bevel) * (0.38 + 0.58 * sheen));
  float band = abs(uv.x - 0.32 * uv.y - p_stripe);
  metal = mix(metal, c2, 0.94 * fillw(band - 0.158, 0.18));
  return vec4(inked(metal, d * 1.7), fillw(d, 0.18));
}`,
});

export const toothGlint = defineShape({
  name: 'tooth-glint',
  about: 'A hot cross of reflected light with short diagonal rays and a soft corona.',
  params: { width: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = abs(uv);
  float r = length(v);
  float arms = min(max(v.x, v.y * 1.43), max(v.x * 1.43, v.y));
  float d = min(v.x, v.y) + p_width * (arms / 0.94 - 1.0);
  float diag = abs(v.x - v.y) * 0.7071 + p_width * (r * 1.44 - 0.56);
  d = min(d, diag);
  float corona = halo(r, 0.94) * EDGE;
  float ray = fillw(d, 0.14);
  vec3 hot = mix(c0, c1, 0.36 + 0.35 * fillw(d + 0.08, 0.08));
  hot = mix(hot, c2, fillw(r - 0.13, 0.14));
  return vec4(hot, max(ray, corona));
}`,
});
