import { defineShape } from '../core/define.ts';

/** A closed envelope, seen from the flap side. The free edge bows in flight. */
export const skimMail = defineShape({
  name: 'skim-mail',
  about: 'Creased paper with an overlapping triangular flap and a pressed wax seal.',
  params: { bend: 0, seal: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y -= p_bend * (0.81 - q.x*q.x);
  vec2 b = abs(q) - vec2(0.86, 0.50);
  float paper = length(max(b, vec2(0.0))) + min(max(b.x,b.y),0.0) - 0.04;
  float flap = q.y + 0.16 - 0.77 * abs(q.x);
  float fold = q.y - 0.15 + 0.76 * abs(q.x);
  vec3 face = mix(c0, c1, 0.36 + 0.17*q.x);
  face = mix(face, mix(c0,c1,0.19), fillw(fold,0.16));
  face = mix(face, c2, stroke(fold,0.042));
  face = mix(face, c2, fillw(-flap-0.065,0.18));
  face = mix(face, c0, fillw(-flap,0.18));
  vec2 wax = q + vec2(0.0,0.14);
  float d = length(wax) - p_seal;
  face = mix(face, c2, fillw(d-0.032,0.15));
  face = mix(face, c1, fillw(d,0.1));
  face = mix(face, c0, fillw(abs(wax.x)+abs(wax.y)-p_seal*0.55,0.08));
  return vec4(inked(face,paper),fillw(paper,0.25));
}`,
});
