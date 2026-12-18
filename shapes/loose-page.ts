import { defineShape } from '../core/define.ts';

export const loosePage = defineShape({
  name: 'loose-page',
  about: 'A bowed sheet with a turned corner, a heading and three short lines of type.',
  params: { curl: 0, tilt: 0, fold: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  // Pull the side edges in opposite directions as the sheet catches the wind.
  vec2 q = uv;
  q.x -= p_tilt * uv.y;
  q.y -= p_curl * (1.6 * q.x * q.x - 0.36);
  vec2 margin = vec2(0.70, 0.77) - q;
  float cut = p_fold - margin.x - margin.y;
  float d = max(max(abs(q.x) - 0.70, abs(q.y) - 0.77), 0.707 * cut);
  float roll = smoothstep(-0.62, 0.65, q.x * p_curl * 4.0 + q.y * 0.18);
  vec3 paper = mix(c0, c1, 0.08 + 0.47 * roll);
  float typeLine = max(abs(q.x + 0.15) - 0.36, abs(q.y - 0.44) - 0.064);
  typeLine = min(typeLine, max(abs(q.x) - 0.51, abs(q.y - 0.14) - 0.037));
  typeLine = min(typeLine, max(abs(q.x + 0.045) - 0.465, abs(q.y + 0.07) - 0.037));
  typeLine = min(typeLine, max(abs(q.x + 0.22) - 0.29, abs(q.y + 0.28) - 0.037));
  vec3 printColor = c2 * 0.48;
  paper = mix(paper, printColor, fillw(typeLine - 0.016, 0.1));
  float flap = max(margin.x, margin.y) - p_fold;
  paper = mix(paper, printColor, 0.85 * fillw(flap - 0.058, 0.18));
  paper = mix(paper, c1, fillw(flap, 0.2));
  return vec4(inked(paper, d), fillw(d, 0.42));
}`,
});
