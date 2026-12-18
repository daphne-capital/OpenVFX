import { defineShape } from '../core/define.ts';

export const jumper = defineShape({
  name: 'silk-jumper',
  about: 'A jumping spider with paired bent legs, a striped abdomen and two large forward eyes.',
  params: { reach: 1, tuck: 0 },
  glsl: `float shin(vec2 q, vec2 a, vec2 b, float r) {
  vec2 ab = b - a;
  float h = clamp(dot(q-a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(q - a - ab*h) - r*(1.0 - 0.46*h);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float legs = 3.0;
  for (int i=0; i<4; i++) {
    float f = float(i)/3.0;
    float curve = 4.0*f*(1.0-f);
    vec2 root = vec2(0.17, 0.14 - 0.34*f);
    vec2 knee = vec2((0.45 + 0.24*curve)*p_reach, 0.49 - 0.76*f);
    vec2 toe = vec2((0.64 + 0.27*curve)*p_reach, 0.23 - 0.83*f);
    knee.y += p_tuck*(0.11 - 0.08*f);
    toe.x -= p_tuck*(0.15 + 0.08*f);
    toe.y += p_tuck*(0.18*f - 0.13);
    float weight = max(0.073, PIXEL*0.62);
    legs = min(legs, min(shin(q,root,knee,weight*1.2), shin(q,knee,toe,weight)));
  }
  float back = length((q-vec2(0.0,0.205))*vec2(1.15,1.0))-0.372;
  float face = length((q-vec2(0.0,-0.105))*vec2(0.87,1.0))-0.30;
  float body = min(back, face);
  float band = abs(q.y + 0.48*q.x - 0.395) - 0.052;
  vec3 shell = mix(c1,c0,fillw(band,0.08));
  shell = mix(shell, mix(c0,c1,0.32), fillw(face,0.3));
  vec2 eye = q - vec2(0.135,-0.115);
  shell = mix(shell,c2,fillw(length(eye)-0.112,0.13));
  shell = mix(shell,c1,fillw(length(eye-vec2(0.02,-0.015))-0.061,0.06));
  shell = mix(shell,c2,fillw(length(eye-vec2(0.04,0.018))-0.024,0.035));
  vec3 col = mix(inked(c0,legs*2.5), inked(shell,body), fillw(body,0.36));
  return vec4(col, fillw(min(body,legs),0.12));
}`,
});
