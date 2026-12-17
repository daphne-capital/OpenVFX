import { defineShape } from '../core/define.ts';

export const meadowStem = defineShape({
  name: 'meadow-stem',
  about: 'A bowed stalk carrying two alternating lance-shaped leaves and a basal tuft.',
  params: { lean: 0, bend: 0.1, leaves: 1, length: 1 },
  glsl: `float blade(vec2 q, vec2 v, float width) {
  float t = clamp(dot(q,v)/dot(v,v), 0.0, 1.0);
  return length(q-t*v) - width * (4.0*t*(1.0-t));
}
float stemX(float y) {
  return y*p_lean + p_bend*4.0*y*(1.0-y);
}
vec4 shape(vec2 uv) {
  uv *= 1.22;
  float t = clamp(uv.y*0.55+0.5, 0.0, 1.0);
  float stem = length(uv - vec2(stemX(t),(t-0.5)/0.55)) - max(0.56*PIXEL,mix(0.073,0.049,t));
  vec2 left = uv - vec2(stemX(0.24), -0.473);
  vec2 right = uv - vec2(stemX(0.42), -0.145);
  float leaf = min(blade(left,vec2(-0.58,0.39)*p_leaves,0.14*p_leaves),
                   blade(right,vec2(0.51,0.37)*p_leaves,0.12*p_leaves));
  vec2 tuft = uv + vec2(0.0,0.9);
  tuft.x = abs(tuft.x);
  float grass = min(blade(tuft,vec2(0.28,0.45),0.086),blade(tuft,vec2(0.58,0.22),0.069));
  float d = max(min(stem,min(leaf,grass)), 1.15-2.3*p_length-uv.y);
  vec3 rgb = mix(c0,c1,0.4*t);
  if (leaf < stem && leaf < grass) rgb = mix(c1,c2,0.38+0.27*sign(left.y+left.x*0.67));
  return vec4(inked(rgb,1.9*d), fillw(d,0.13));
}`,
});

export const meadowPetals = defineShape({
  name: 'meadow-petals',
  about: 'Rounded petals with a contrasting vein and light travelling out from the centre.',
  params: { petals: 5, pulse: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float sector = 6.2831853 / p_petals;
  float a = mod(atan(uv.y,uv.x+0.00001)+0.5*sector,sector)-0.5*sector;
  vec2 q = vec2(cos(a),sin(a))*r;
  float w = sin(0.5*sector)*0.52;
  float d = (length((q-vec2(0.47,0.0))/vec2(0.39,w))-1.0)*w;
  d = min(d,r-0.24);
  float vein = (1.0-smoothstep(0.0,0.044,abs(q.y)))*(1.0-smoothstep(0.28,0.65,r));
  vec3 rgb = mix(c1,c0,smoothstep(0.23,0.69,r));
  rgb = mix(rgb,c2,0.4*vein+p_pulse*(0.55-0.42*r));
  return vec4(inked(rgb,d), fillw(d,0.35));
}`,
});

export const meadowOrb = defineShape({
  name: 'meadow-orb',
  about: 'A bead of light with a shaded rim and a crescent reflection.',
  params: { pulse: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r-0.8;
  vec3 rgb = mix(c0,c1,smoothstep(0.1,0.73,r));
  rgb = mix(rgb,c2,(0.25+0.67*p_pulse)*(1.0-smoothstep(0.12,0.69,r)));
  float glint = length((uv-vec2(-0.31,0.36))*vec2(1.0,1.32))-0.16;
  rgb = mix(rgb,c2,max(fillw(glint,0.1),smoothstep(0.62,0.76,r)*0.75));
  return vec4(inked(rgb,d),fillw(d,0.42));
}`,
});

export const meadowShine = defineShape({
  name: 'meadow-shine',
  about: 'A diffused halo with four diamond rays at the crest of the pulse.',
  params: { pulse: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 q = abs(uv);
  float ray = max(q.x,q.y)+5.0*min(q.x,q.y)-0.84;
  float soft = EDGE > 0.2 ? (1.0-smoothstep(0.0,0.94,r))*(0.24+0.61*p_pulse) : 0.0;
  float star = fillw(ray,0.1)*(1.0-smoothstep(0.66,0.86,r));
  return vec4(mix(c0,c1,star),max(star,soft));
}`,
});
