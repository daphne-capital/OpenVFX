import { defineShape } from '../core/define.ts';

// The base and both frozen lips follow the same hanging line. The ice advances
// around the outside of each twist, leaving the middle of the cord visible.
export const rimeCord = defineShape({
  name: 'rime-cord',
  about: 'A twisted cord, or the two uneven lips of rime creeping along its lay.',
  params: { sag: 0.3, width: 0.06, turns: 13, phase: 0, front: 1, crust: 0, cover: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.92;
  float y = (uv.y - p_sag * (x*x - 0.45)) / length(vec2(1.0, 2.0*p_sag*x/0.92));
  float w = max(0.0001, p_width);
  float h = y/w;
  float lay = 3.141593 * x*p_turns + p_phase + 1.65*h;
  float coil = 0.5 + 0.5*cos(lay);
  float side = abs(y) - w*(0.84 + 0.16*coil);
  float cap = abs(uv.x) - 0.92 + 0.23*abs(y);
  float d = max(max(side, cap),uv.x-p_front+0.28*abs(y));
  float lightSide = clamp(0.48 + 0.46*h, 0.0, 1.0);
  vec3 yarn = mix(c1, c0, (0.12 + 0.75*lightSide)*smoothstep(0.03,0.75,coil));
  yarn = mix(yarn, c2, smoothstep(0.76,0.96,coil)*lightSide*0.86);
  if (p_crust > 0.5) {
    float grit = abs(fract(uv.x*29.0 + 0.16*sin(lay) + p_phase) - 0.5);
    float rim = w * (1.29 + 0.33*grit + 0.13*cos(lay));
    float hollow = w*(0.57 + 0.23*sin(lay) - p_cover) - abs(y);
    float lead = uv.x - p_front + 0.28*abs(y);
    d = max(max(max(abs(y)-rim, hollow), cap), lead);
    yarn = mix(c0,c1,smoothstep(0.4,1.45,abs(h)));
    yarn = mix(yarn,c2,max(step(1.19,abs(h)),1.0-smoothstep(0.0,0.09,-lead)));
  }
  return vec4(inked(yarn,d*5.0),fillw(d,0.055)*smoothstep(0.0,0.008,p_width));
}`,
});

// Draw a group of adjacent fans in a single quad. Each signed height selects
// a side of the rope; negative and positive fans can overlap at their roots.
export const rimeFan = defineShape({
  name: 'rime-fan',
  about: 'Clusters of split prisms with slanted caps and a travelling reflection.',
  params: { count: 9, phase: 0, sag: 0.38, width: 0.067, girth: 0.19, travel: 0.92, length: 0.34, age: 0 },
  glsl: `vec4 prismFace(vec2 q, float a, float reach, float width, float gleam) {
  vec2 axis = vec2(sin(a),cos(a));
  float y = dot(q,axis)/reach;
  float x = dot(q,vec2(axis.y,-axis.x))/width;
  float ridge = x + 0.19 - 0.32*y;
  float cap = y - 0.53 - 0.13*x;
  float d = max((abs(x) - 0.71 - 0.31*y)*width, (-0.035-y)*reach);
  d = max(d,(y + abs(x)*0.32 - 1.0)*min(reach,width*2.5));
  vec3 face = mix(c0,c1,smoothstep(-0.04,0.04,ridge));
  face = mix(face,c2,0.82*step(0.0,cap));
  face = mix(face,c2,1.0-smoothstep(0.02,0.13,abs(ridge)));
  float shine = 1.0-smoothstep(0.0,0.13,abs(y-0.18*x-gleam));
  return vec4(mix(face,c2,shine*0.83),d);
}
vec4 shape(vec2 uv) {
  vec2 point = uv * vec2(0.9 + 1.16*p_length, 0.45*p_sag + 0.69*p_width + 1.16*p_length);
  float cell = floor((point.x/1.8 + 0.5)*p_count);
  float nearest = 1.0;
  vec3 color = c0;
  for (int j=0; j<7; j++) {
    float i = cell + float(j) - 3.0;
    if (i >= 0.0 && i < p_count) {
      float seed = hash21(vec2(i,p_phase));
      float face = 1.0-2.0*mod(i,2.0);
      float x = 1.8*((i+0.32+0.36*seed)/p_count-0.5);
      float y = p_sag*(x*x-0.45) + face*p_width*0.69;
      float s = 0.5+0.46*x;
      float age = p_age-0.08-p_travel*s;
      float sprout = clamp(age/(0.25+0.16*seed),0.0,1.0);
      float melt = smoothstep(0.0,0.32,1.96-0.49*s-p_age);
      float len = p_length * (0.73+0.43*hash21(vec2(i+8.0,p_phase))) * sprout*(2.0-sprout)*melt;
      vec2 delta = point-vec2(x,y);
      if (len > 0.002 && dot(delta,delta) < len*len) {
        vec2 q = vec2(delta.x,delta.y*face)/len;
        float lean = 0.68*(hash21(vec2(i+23.0,p_phase))-0.5)-face*x*p_sag;
        float fork = 0.47+0.29*seed;
        float gleam = 3.6*age-0.28;
        vec4 l = prismFace(q,lean-0.73,fork,p_girth*0.73,gleam);
        vec4 r = prismFace(q,lean+0.66,0.87*fork,p_girth*0.64,gleam);
        vec4 b = prismFace(q,3.2-lean,0.71*fork,p_girth*0.81,gleam);
        vec4 m = prismFace(q,lean,0.95,p_girth,gleam);
        float d = min(min(l.a,r.a),min(b.a,m.a))*len/1.48;
        if (d < nearest) {
          nearest = d;
          color = l.a < r.a ? l.rgb : r.rgb;
          if (b.a < 0.0) color = b.rgb;
          if (m.a < 0.0) color = m.rgb;
        }
      }
    }
  }
  return vec4(inked(color,nearest*9.0),fillw(nearest,0.032));
}`,
});
