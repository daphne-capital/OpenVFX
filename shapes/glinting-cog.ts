import { defineShape } from '../core/define.ts';

// Fold into the nearest tooth and spoke. The lighting stays in world space.
export const cogWheel = defineShape({
  name: 'cog-wheel',
  about: 'A spur gear with chamfered teeth, six spokes and a polished bearing.',
  params: { turn: 0, count: 12, root: 0.72, spoke: 0.07, bore: 0.13, pass: 0, shine: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_pass < 0.5) uv -= vec2(0.025, -0.063);
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float local = a - p_turn;
  float pitch = 6.2831853 / p_count;
  float t = mod(local + 0.5 * pitch, pitch) - 0.5 * pitch;
  vec2 tooth = r * vec2(cos(t), abs(sin(t)));
  float side = tooth.y - pitch * (0.22 - (tooth.x - p_root) * 0.32);
  float tip = tooth.x - 0.91;
  float edge = min(r - p_root, max(max(side, tip), (side + tip + 0.021) * 0.707));
  float bar = r * abs(sin(mod(local + 0.523599, 1.047198) - 0.523599)) - p_spoke;
  float inner = p_root - 0.168 - r;
  float opening = max(max(-inner, -bar), 0.25 - r);
  float d = max(max(edge, p_bore - r), -opening);
  if (p_pass > 1.5) d = max(r - 0.292, p_bore - r);

  float lightDir = cos(a - 2.18);
  float gloss = abs(cos(a - 2.22 + 0.19 * sin(6.0 * p_turn)));
  float band = smoothstep(0.7, 0.98, gloss);
  float bright = smoothstep(0.96, 0.998, gloss);
  vec3 metal = mix(c1, c0, 0.32 + 0.58 * band + 0.1 * lightDir);
  metal = mix(metal, c2, p_shine * bright);
  float bevel = smoothstep(-0.047, -0.034, d);
  float lit = smoothstep(-0.18, 0.3, lightDir * sign(r - 0.45));
  metal = mix(metal, mix(c1 * 0.54, c2, lit), bevel * 0.88);
  float groove = abs(r - (p_pass > 1.5 ? 0.228 : p_root - 0.097));
  metal *= 1.0 - 0.56 * (1.0 - smoothstep(0.005, 0.014, groove));
  if (p_pass < 0.5) metal = mix(c0, c1, 0.4 + 0.3 * lightDir) * 0.46;
  return vec4(inked(metal, d * 2.6), fillw(d, 0.12));
}`,
});

export const cogFlare = defineShape({
  name: 'cog-flare',
  about: 'A turning four-point reflection, with a tight centre and long tapered rays.',
  params: { turn: 0, reach: 0.18, offset: 0.63, roll: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - p_offset * vec2(cos(p_turn), sin(p_turn));
  vec2 v = abs(rot2(p_roll) * q);
  float arm = max(v.x, v.y);
  float width = min(v.x, v.y);
  float taper = max(0.0, 1.0 - arm / p_reach);
  float ray = max(arm - p_reach, width - p_reach * 0.43 * taper * taper);
  float d = min(ray, length(q) - p_reach * 0.32);
  float border = max(0.008, p_reach * 0.077);
  float h = halo(length(q), p_reach * 0.55);
  return vec4(mix(c1 * 0.42, c0, fillw(d, 0.08)), max(fillw(d - border, 0.08), EDGE * h));
}`,
});
