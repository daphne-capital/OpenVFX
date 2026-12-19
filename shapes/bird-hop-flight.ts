import { defineShape } from '../core/define.ts';

// A tapered stroke, with a rounded joint at either end.
const strokes = `
float plume(vec2 q, vec2 a, vec2 b, float root, float tip) {
  vec2 v = b-a;
  float s = clamp(dot(q-a,v)/max(dot(v,v),0.00001),0.0,1.0);
  return length(q-a-s*v)-mix(root,tip,s);
}
float oval(vec2 q, vec2 r) {
  return (length(q/r)-1.0)*min(r.x,r.y);
}`;

export const hoppingBird = defineShape({
  name: 'hopping-songbird',
  about: 'Profile of a pied songbird with a short bill, forked tail and feet that fold under the breast.',
  params: { tuck: 0, flick: 0 },
  glsl: `${strokes}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float tail = min(plume(q,vec2(-0.24,0.0),vec2(-0.82,0.17+p_flick),0.106,0.023),
                   plume(q,vec2(-0.25,-0.05),vec2(-0.76,0.02+p_flick),0.092,0.018));
  float feet = 1.0;
  for(int i=0;i<2;i++) {
    float x = float(i)*0.19-0.115;
    vec2 toe = vec2(x-0.16*p_tuck,-0.464+0.207*p_tuck);
    feet = min(feet,plume(q,vec2(x+0.04,-0.19),toe,0.026,0.019));
    feet = min(feet,plume(q,toe-vec2(0.041,0.0),toe+vec2(0.105,0.013),0.021,0.012));
  }
  float bill = plume(q,vec2(0.469,0.206),vec2(0.724,0.19),0.083,0.005);
  float breast = oval(q,vec2(0.409,0.282));
  vec2 h = q-vec2(0.29,0.209);
  float crown = length(h)-0.245;
  float join = max(0.13-abs(breast-crown),0.0);
  float body = min(breast,crown)-join*join/0.52;
  float d = min(min(tail,feet),min(body,bill));
  vec3 paint = mix(c1,c2,fillw(min(bill,feet),0.08));
  float bib = oval(q-vec2(0.192,-0.127),vec2(0.271,0.212));
  vec3 coat = mix(c0,c2,fillw(bib,0.34));
  float mask = plume(h,vec2(-0.139,-0.026),vec2(0.186,0.018),0.078,0.038);
  coat = mix(coat,c1,fillw(mask,0.12));
  vec2 eye = h-vec2(0.057,0.039);
  coat = mix(coat,c2,fillw(length(eye)-0.091,0.15));
  float eyeRim = length(eye)-0.064;
  coat = mix(coat,c1,fillw(eyeRim,0.09));
  coat = inked(coat,-1.15*abs(eyeRim));
  coat = mix(coat,c2,fillw(length(eye-vec2(0.019,0.023))-0.022,0.04));
  paint = mix(paint,coat,fillw(body,0.42));
  return vec4(inked(paint,d*1.85),fillw(d,0.32));
}`,
});

export const songbirdWing = defineShape({
  name: 'songbird-pinions',
  about: 'A folding fan of five overlapping flight feathers and a contrasting wing bar.',
  params: { angle: 0, open: 0, span: 1 },
  glsl: `${strokes}
vec4 shape(vec2 uv) {
  vec2 shoulder = uv-vec2(0.073,0.046);
  vec2 axis = vec2(-cos(p_angle),sin(p_angle));
  vec2 q = vec2(dot(shoulder,axis),dot(shoulder,vec2(axis.y,-axis.x)));
  float span = mix(0.54,0.78*p_span,p_open);
  float d = 1.0;
  for(int i=0;i<5;i++) {
    float f = 0.25*float(i);
    float width = mix(0.077,0.248,p_open);
    vec2 tip = vec2(span*(0.966-0.37*f*f),width*(0.63-1.5*f));
    d = min(d,plume(q,vec2(0.17,0.025-0.07*f),tip,0.144,0.026+0.026*p_open));
  }
  float cover = oval(q-vec2(0.134,-0.003),vec2(0.213,0.147));
  d = min(d,cover);
  float band = q.x+1.3*q.y*q.y;
  vec3 paint = mix(c0,c1,fillw(band-0.29,0.2));
  paint = mix(paint,c2,fillw(abs(band-0.323)-0.027,0.08));
  return vec4(inked(paint,d*1.9),fillw(d,0.24));
}`,
});
