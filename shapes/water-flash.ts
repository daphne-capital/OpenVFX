import { defineShape } from '../core/define.ts';

export const waterFlash = defineShape({
  name: 'water-flash',
  about: 'An upright cross of light broken into short reflected streaks below the waterline.',
  params: { breadth: 0.18, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  if (uv.y < 0.0) {
    float band = floor(q.y * 11.0);
    float drift = sin(p_phase + band * 3.7 + U * 4.0);
    q.x = abs(uv.x + drift * q.y * 0.18);
    q.y *= 1.4;
    q.x *= 0.76 + drift * 0.25;
  }
  float d = (q.x + p_breadth) * (q.y + p_breadth) / p_breadth - 0.89 - p_breadth;
  d *= p_breadth / (max(q.x,q.y) + p_breadth);
  if (uv.y < -0.08) d = max(d, abs(fract(-uv.y * 11.0) - 0.5) * 0.09 - 0.03);
  vec3 hue = mix(c1, c0, smoothstep(0.06, 0.46, length(q)));
  float shine = EDGE * halo(max(d,0.0), 0.14);
  float edge = 1.0 - smoothstep(0.74, 0.98, max(abs(uv.x),abs(uv.y)));
  return vec4(mix(hue,c2,shine * 0.22), max(fillw(d,0.23),shine * 0.72) * edge);
}`,
});
