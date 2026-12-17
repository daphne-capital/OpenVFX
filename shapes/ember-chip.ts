import { defineShape } from '../core/define.ts';

/** A tumbling fleck of charcoal, with the hot face exposed along a chipped edge. */
export const emberChip = defineShape({
  name: 'ember-chip',
  about: 'A chipped coal with a glowing facet and a forked fissure.',
  params: { heat: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float d = max(abs(q.y + 0.14*q.x) - 0.51, abs(q.x - 0.18*q.y) - 0.78);
  d = max(d, abs(dot(q,vec2(0.72,0.69)) - 0.08) - 0.68);
  d = max(d, abs(dot(q,vec2(0.58,-0.81)) + 0.07) - 0.62);
  float face = dot(q,vec2(0.42,0.91)) + 0.16*abs(q.x);
  float seam = abs(q.y - 0.42*abs(q.x+0.12) + 0.12);
  float branch = max(abs(q.x - 0.48*q.y + 0.1), q.y + 0.06);
  float hot = fillw(min(seam,branch) - 0.085*p_heat,0.08);
  vec3 coal = mix(c0,c1,smoothstep(-0.27,0.21,face + 0.22*p_heat));
  return vec4(inked(mix(coal,c2,hot),d),fillw(d,0.38));
}`,
});
