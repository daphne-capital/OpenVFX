import { defineShape } from '../core/index.ts';

// All layers share a local frame. The sling turns about its knot, while the
// free surface lags the swing and the contact shadow stays on the floor.
const frame = `
float potLine(vec2 q, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
}
vec4 shape(vec2 uv) {
  float side = uv.x < 0.0 ? -1.0 : 1.0;
  vec2 q = (uv-vec2(side*0.50,0.0)*p_pair)/mix(1.0,0.408,p_pair);
  float t = 6.2831853*(U+PLAY+side*0.103*p_pair);
  float swing = sin(t)*p_sway;
  float slosh = sin(t-0.86)*p_sway;
  float lift = p_hang*(0.18+0.09*swing*swing);
  float arm = mix(0.88,1.74,p_pair);
  vec2 pivot = vec2(0.0,arm);
  vec2 pos = vec2(arm*swing*0.13*p_hang,lift);
  vec2 v = q-pos;
  float tilt = -swing*0.115*p_hang;
  vec2 b = mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*v;
  vec2 mouth = b-vec2(0.0,0.235);
  float rx = 0.69;
  float ry = p_opening;
  vec2 pool = mouth/vec2(rx,ry);
  float rim = length(pool);
  float edge = (rim-1.0)*ry;
`;

const params = { sway: 1, opening: 0.37, hang: 0, pair: 0, depth: 1, width: 1, rings: 3, drift: 1 };

export const potShadow = defineShape({
  name: 'pot-shadow', about: 'Flattened contact shadow that sweeps under the hanging vessel.', params,
  glsl: frame + `
  vec2 s = q-vec2(pos.x*1.24+0.045,mix(-0.598*p_depth-0.103,-1.34,p_pair));
  s.x += s.y*0.32;
  float d = length(s/vec2(0.56*p_width,0.104+0.04*p_hang))-1.0;
  return vec4(c0,fillw(d*0.14,0.55)*(1.0-0.44*EDGE));
}`,
});

export const potBelly = defineShape({
  name: 'pot-belly', about: 'Glazed round pot, paired ear handles, foot and optional suspension cords.', params,
  glsl: frame + `
  float x = abs(b.x);
  float foot = length(vec2(b.x/0.397,(b.y+0.598*p_depth)/0.108))-1.0;
  float h = (b.y+0.07*p_depth)/(0.59*p_depth);
  float belly = (length(vec2(b.x/0.687,h))-1.0)*0.63;
  float neck = max(x-0.656,abs(b.y-0.09)-0.148);
  float wall = min(belly,neck);
  float ear = abs(length((vec2(x,b.y)-vec2(0.695,0.036))/vec2(0.155,0.143))-1.0)*0.146-0.04;
  float body = min(min(wall,foot*0.12),ear);
  vec2 tie = vec2(0.771,0.142);
  vec2 knot = pivot-pos;
  knot = mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*knot;
  float cord = min(potLine(b,tie,knot),potLine(b,vec2(-tie.x,tie.y),knot))-max(0.032,1.25*PIXEL);
  cord = min(cord,length(b-knot)-0.066);
  float d = min(body,cord+2.0*(1.0-p_hang));
  float glaze = smoothstep(-0.72,-0.33,b.x)*(1.0-smoothstep(-0.25,0.61,b.x));
  float band = b.y+0.19*(1.0-b.x*b.x*1.8);
  vec3 clay = mix(c1*0.5,c0,0.18+0.72*glaze);
  clay *= 0.64+0.36*smoothstep(-0.62,-0.22,b.y);
  clay = mix(clay,c1*0.50,0.77*fillw(band+0.23*p_depth,0.08));
  float stripe = abs(band+0.106*p_depth)-0.023;
  clay = mix(clay,c2,fillw(stripe,0.055)*0.87);
  clay = mix(clay,c2,fillw(abs(band+0.177*p_depth)-0.009,0.03)*0.72);
  clay += c0*0.24*fillw(length((b-vec2(-0.46,-0.134))*vec2(2.4,1.0))-0.097,0.09);
  vec3 rgb = mix(c1*0.66,clay,fillw(wall,0.17));
  rgb = mix(rgb,mix(c1,c0,0.59),fillw(ear,0.07)*(1.0-fillw(wall,0.09)));
  rgb = mix(c2*0.72,rgb,fillw(body,0.05));
  return vec4(inked(rgb,d*1.9),fillw(d,0.21));
}`,
});

export const potLip = defineShape({
  name: 'pot-lip', about: 'Rolled ceramic lip with a dark inner wall and a reflected arc.', params,
  glsl: frame + `
  float d = min(edge,(length((mouth+vec2(0.0,0.063))/vec2(rx,ry))-1.0)*ry);
  vec3 glaze = mix(c0*0.58,c1,0.5-0.45*pool.x);
  vec3 rgb = mix(c0*0.42,glaze,fillw(edge,0.1));
  rgb = mix(rgb,c2,fillw(abs(edge+0.026)-0.012,0.03)*smoothstep(0.0,0.57,-pool.x+pool.y));
  rgb = mix(rgb,c0*0.36,fillw(edge+0.052,0.07));
  return vec4(inked(rgb,d*1.8),fillw(d,0.19));
}`,
});

const surface = frame + `
  float wave = 0.15*slosh*pool.x+0.032*p_sway*sin(5.5*pool.x+2.0*t+pool.y);
  vec2 w = vec2(pool.x,(pool.y+0.048-wave)/0.94);
  float shore = max(rim-0.853,length(w)-0.82);
  float water = shore*ry;
  float flow = w.y+0.09*sin(4.2*w.x+2.0*t)*p_drift;
`;

export const potWater = defineShape({
  name: 'pot-water', about: 'Tilting waterline and reflected light drifting across the bowl.', params,
  glsl: surface + `
  vec3 liquid = mix(c1*0.64,c0,0.28+0.7*smoothstep(-0.55,0.54,-flow));
  liquid = mix(liquid,c1*0.54,0.6*fillw(0.43-flow,0.1));
  float bar = w.x+0.39*w.y-0.12*slosh+0.06*sin(flow*11.0+t);
  float reflection = min(abs(bar+0.45)-0.071,abs(bar+0.29)-0.023);
  liquid = mix(liquid,c2,0.32*fillw(reflection,0.08));
  liquid = mix(liquid,c2,0.76*fillw(abs(water+0.014)-0.009,0.045)*smoothstep(0.0,0.58,-w.y));
  return vec4(liquid,fillw(water,0.09));
}`,
});

export const potRipples = defineShape({
  name: 'pot-ripples', about: 'Broken concentric wave crests and their trailing troughs.', params,
  glsl: surface + `
  vec2 r = w-vec2(0.27*slosh,0.09*cos(t)*p_drift);
  r.y += 0.023*sin(r.x*4.5+t)*p_drift;
  float radius = length(r);
  float phase = radius*p_rings-2.0*U*p_drift;
  float crest = (fract(phase+0.5)-0.5)/p_rings;
  float arc = smoothstep(0.08,0.36,abs(r.y+0.21*sin(t+radius*8.0)+0.24*r.x));
  float thickness = (0.014+0.043*arc)*p_width;
  float line = fillw(abs(crest)-max(thickness,0.43*PIXEL/ry),0.04);
  float trough = fillw(abs(crest+thickness+0.023)-0.029,0.04);
  float mask = fillw(water+0.011,0.04)*smoothstep(0.01,0.12,radius);
  vec3 rgb = mix(c1*0.46,mix(c2,c0,0.44+0.56*arc),line);
  return vec4(rgb,mask*max(line,trough*smoothstep(0.12,0.46,arc)));
}`,
});
