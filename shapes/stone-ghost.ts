import { defineShape } from '../core/define.ts';

// Six sectors meet at the same fault. Pull them apart about their own centres
// so the last pieces keep their original cut faces as they wear away.
export const brokenCairn = defineShape({
  name: 'broken-cairn',
  about: 'Faceted capstone with six opening faults and a chipped outer bevel.',
  params: { split: 0, wear: 0, heat: 0, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float d = 2.0;
  vec3 col = c0;
  for (int i = 0; i < 6; ++i) {
    float a = float(i) * 1.04719755 + p_turn;
    vec2 n = vec2(cos(a), sin(a));
    float keep = max(0.001, 1.0 - p_wear * (1.0 + 0.24 * cos(a*4.0)));
    vec2 centre = n * 0.36;
    vec2 offset = vec2(n.x * 0.25, n.y * 0.10 - 0.14) * p_split;
    vec2 q = (uv - offset - centre) / keep + centre;
    vec2 v = q + vec2(0.06, -0.05);
    v.x += 0.037 * sin(16.0*q.y) + 0.02 * sin(34.0*q.y);
    v.y += 0.036 * sin(16.0*q.x + 1.2);
    float cut = abs(dot(v, vec2(-n.y, n.x))) * 0.8660254 - dot(v, n)*0.5;
    float edge = max(max(abs(q.x + 0.14*q.y) - 0.67, abs(q.y - 0.07*q.x) - 0.68),
      max(abs(q.x*0.82 + q.y*0.62) - 0.72, abs(q.x*0.65 - q.y*0.78) - 0.69));
    float dist = max(edge, cut - 0.033 + 0.026*p_split) * keep;
    if (dist < d) {
      d = dist;
      float plane = 0.27 + 0.13*n.y - 0.11*n.x + 0.10*step(0.21, q.y - 0.27*q.x);
      float bevel = smoothstep(-0.12, -0.09, edge) * (0.13 + 0.19*q.y - 0.09*q.x);
      col = mix(c0, c1, clamp(plane + bevel, 0.0, 0.92)) * (0.52 + 0.23*q.y - 0.09*q.x);
      float seam = fillw(-cut - (0.012 + 0.06*p_heat), 0.10);
      col = mix(col, c2, p_heat * seam);
    }
  }
  return vec4(inked(col, d*2.5), fillw(d, 0.3));
}`,
});

export const cairnSpirit = defineShape({
  name: 'cairn-spirit',
  about: 'A hollow-eyed spirit with uplifted sleeves and a floating, scalloped shroud.',
  params: { wave: 0, reach: 0, curl: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float skirt = 1.0 - smoothstep(-0.73, 0.17, q.y);
  q.x -= p_curl * skirt * sin(q.y * 6.0 + p_wave);
  float hem = -0.58 + 0.12 * cos(17.0*q.x + p_wave) + 0.054*sin(9.0*q.x - p_wave);
  float dome = length(vec2(q.x, max(0.0, q.y - 0.27))) - 0.463;
  float cloak = max(dome + skirt*0.048, (hem - q.y)*0.61);
  vec2 arm = vec2(abs(q.x), q.y) - vec2(0.34, 0.03);
  vec2 hand = vec2(0.39, p_reach + 0.065*sin(p_wave + 1.5*q.x));
  float s = clamp(dot(arm,hand)/dot(hand,hand),0.0,1.0);
  float sleeve = length(arm - hand*s) - (0.185 - 0.088*s);
  float d = min(sleeve, cloak) - 0.04*max(0.0,1.0-abs(sleeve-cloak)*6.25);
  vec2 eye = vec2(abs(q.x)-0.174, (q.y-0.326)*0.62);
  float face = min(length(eye)-0.087, length(vec2(q.x, (q.y-0.094)*0.66))-0.071);
  float fold = 0.5 + 0.5*sin(q.x*16.0 + q.y*3.0 + p_wave);
  vec3 silk = mix(c0, c1, clamp(0.27 - 0.59*q.y + 0.22*skirt*fold, 0.0, 1.0));
  silk = mix(silk, c2, 0.64*smoothstep(-0.14,-0.02,d) + 0.27*smoothstep(0.3,0.71,q.y));
  silk = mix(silk, c1*0.12, fillw(face,0.16));
  float aura = 0.36 * EDGE * halo(max(0.0,d),0.15);
  return vec4(inked(silk,d*1.35), max(fillw(d,0.36),aura));
}`,
});
