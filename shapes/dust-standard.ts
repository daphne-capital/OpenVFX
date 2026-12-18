import { defineShape } from '../core/define.ts';

/** One standard. In cloth coordinates the mast is at x = 0, the free edge near x = 1. */
export const dustStandard = defineShape({
  name: 'dust-standard',
  about: 'A planted spear-tipped pole with a bordered, fork-tailed flag in a crosswind.',
  params: { length: 1.52, depth: 0.255, snap: 0.1, fork: 0.2, phase: 0, beats: 4, raised: 1 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_raised < 0.015) return vec4(0.0);
  vec2 foot = vec2(-0.86, -0.93);
  vec2 local = foot + (uv - foot) / p_raised;
  float x = local.x + 0.86;
  float s = clamp(x / p_length, 0.0, 1.0);
  float t = 6.2831853 * U;
  float gust = sin(t + p_phase);
  float wave = 8.6 * s - p_beats * t + p_phase - 0.68 * gust;
  float fold = sin(wave) + 0.27 * sin(wave * 2.0 + 0.7);
  float lift = p_snap * s * (fold + 0.45 * gust);
  float halfDepth = p_depth * (1.0 - s * (0.09 + 0.1 * cos(wave)));
  float across = local.y - 0.435 - lift + s * 0.04;
  float v = abs(across) / halfDepth;
  float notch = p_fork * max(0.0, 1.0 - v);
  float edge = p_length * (0.958 - notch + 0.029 * cos(wave) + across * 0.12);
  float cloth = max(max(-x, x - edge), abs(across) - halfDepth);
  float pole = max(abs(x) - max(0.042, PIXEL * 0.62), abs(local.y + 0.066) - 0.864);
  float finial = abs(x) + 0.68 * abs(local.y - 0.835) - 0.074;
  float cuff = max(abs(x) - 0.047, abs(abs(local.y - 0.435) - p_depth * 0.83) - 0.022);
  float hardware = min(pole, min(cuff, finial));
  float d = min(hardware, cloth);
  float badge = abs(s - 0.275) * 3.65 + v;
  float piping = min(abs(v - 0.79) - 0.072, abs(badge - 0.47) - 0.115);
  vec3 dye = mix(c0, c1, 0.42 + 0.37 * cos(wave + across * 2.4));
  dye = mix(dye, c2, fillw(piping * halfDepth, 0.045));
  dye *= 0.86 + 0.14 * sin(wave + 0.6);
  vec3 staff = mix(c1 * 0.38, c2, smoothstep(-0.005, 0.031, -x));
  if (min(cuff, finial) < pole) staff = c2;
  vec3 rgb = hardware < cloth ? staff : dye;
  return vec4(inked(rgb, d * 2.6), fillw(d, 0.085));
}`,
});
