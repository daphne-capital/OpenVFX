import { defineShape } from '../core/define.ts';

export const roostWings = defineShape({
  name: 'roost-wings',
  about: 'A mirror pair of folded wings opening at the wrist into a fan of flight feathers.',
  params: { spread: 1, reach: 1, rise: .7 },
  glsl: `float plume(vec2 q, vec2 a, vec2 b, float r) {
  vec2 v = b - a;
  float t = clamp(dot(q-a,v) / dot(v,v), 0.0, 1.0);
  return length(q-a-t*v) - r * (1.0 - .84*t*t);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x),uv.y);
  float f = p_spread;
  vec2 root = vec2(.10,.08);
  vec2 wrist = mix(vec2(.247,-.045),vec2(.47*p_reach,.15+.26*p_rise),f);
  float cover = plume(q,root,wrist,.155);
  float fan = 1.0;
  float bar = 1.0;
  for (int i=0; i<6; i++) {
    float s = float(i)*.2;
    vec2 end = mix(vec2(.268-.15*s,-.455+.17*s),
                   vec2(p_reach*(.90-.23*s-.31*s*s),p_rise*(1.0-s)-.23*s),f);
    vec2 base = mix(wrist,root,s*.76);
    float d = plume(q,base,end,.078+.032*s);
    fan = min(fan,d);
    bar = min(bar,plume(q,base,mix(base,end,.64),.082+.032*s));
  }
  float edge = min(fan,cover);
  vec3 col = mix(c1,c0,fillw(bar,.15));
  col = mix(col,c2,fillw(cover,.2));
  return vec4(inked(col,edge*1.55),fillw(edge,.3));
}`,
});

export const wireBird = defineShape({
  name: 'wire-bird',
  about: 'A round-breasted songbird with turned head, pointed beak, feet and forked tail.',
  params: { face: 1, lift: 0, tail: .7 },
  glsl: `float oval(vec2 p, vec2 r) {
  return (length(p/r)-1.0)*min(r.x,r.y);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x*p_face,uv.y);
  vec2 m = vec2(abs(q.x),q.y);
  float legs = min(oval(m-vec2(.085,-.44),vec2(.023,.12)),oval(m-vec2(.085,-.53),vec2(.059,.033)));
  float tail = max(m.x+.125*q.y-.068, max(-q.y-p_tail+max(.0,.16-1.4*m.x),q.y+.26));
  float breast = oval(q-vec2(0.,-.066+p_lift*.5),vec2(.213,.346+p_lift*.5));
  vec2 h = q-vec2(.064,.284+p_lift);
  float head = length(h)-.178;
  float bill = max(.124-h.x,abs(h.y+.021)-.45*(.346-h.x));
  float bird = min(min(breast,head),min(min(legs,tail),bill));
  vec3 col = mix(c1,c0,fillw(min(head,breast),.22));
  float bib = oval(q-vec2(.034,-.126+p_lift*.48),vec2(.147,.218));
  col = mix(col,c2,fillw(min(bib,bill),.16));
  vec2 eye = h-vec2(.07,.025);
  col = mix(col,c2,fillw(length(eye)-.066,.06));
  col = mix(col,c1*.14,fillw(length(eye)-.042,.04));
  return vec4(inked(col,bird*1.75),fillw(bird,.24));
}`,
});
