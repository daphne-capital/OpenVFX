import { defineShape } from '../core/define.ts';

// All three cuts use the same irregular ground outline and advancing seam.
const cuts = { phase: 0, bend: 0.14, span: 0.25, front: 0, roll: 0.1 };
const ground = `
vec4 terrain(vec2 uv) {
  float y = uv.y;
  float lane = uv.x - p_bend * sin(3.9*y + p_phase);
  float grit = vnoise(uv*24.0 + p_phase*6.0) - 0.5;
  float edge = vnoise(uv*8.0 + p_phase) - 0.5;
  float depth = 1.0 - 0.34*y;
  float bank = max(abs(uv.x - 0.35*p_bend*sin(3.9*y + p_phase)) - 0.69*depth,
                   abs(y) - 0.85 + 0.16*uv.x*uv.x) + 0.092*edge + 0.043*grit;
  float advance = smoothstep(0.0, 0.56, p_front-y + 0.07*edge);
  float halfTrail = advance * (p_span*depth + 0.035*edge + 0.019*grit);
  return vec4(bank, abs(lane)-halfTrail, advance, lane);
}
`;

export const duff = defineShape({
  name: 'forest-duff', about: 'A ragged carpet of overlapping pointed leaves above the soil.',
  params: cuts,
  glsl: ground + `vec4 shape(vec2 uv) {
  vec4 t = terrain(uv);
  float d = max(t.x, -t.y-0.018);
  float moss = vnoise(uv*10.0 + p_phase);
  vec3 col = mix(c0*0.48, c1*0.62, moss);
  for (int i=0; i<2; i++) {
    vec2 st = uv*(4.4+float(i)*1.6) + vec2(0.53,0.32)*float(i) + p_phase;
    vec2 cell = floor(st);
    float h = hash21(cell + float(i)*11.0);
    vec2 q = rot2(6.28*h)*(fract(st) - 0.5);
    float blade = abs(q.y+0.055*sin(q.x*7.0)) + 0.26*pow(abs(q.x)/0.48,1.5) - 0.24;
    vec3 leaf = mix(c1,c2,0.52*step(0.76,h));
    leaf *= 0.55 + 0.28*step(0.0,q.y+0.055*sin(q.x*7.0)) + 0.13*h;
    col = mix(col,leaf,0.72*fillw(blade*0.17,0.08));
  }
  col *= 1.0 - 0.46*t.z*(1.0-smoothstep(0.0,0.16,t.y));
  return vec4(inked(col,t.x*2.8), fillw(d,0.18));
}`,
});

export const footway = defineShape({
  name: 'forest-footway', about: 'Packed earth marked with small flat stones between the peeled banks.',
  params: cuts,
  glsl: ground + `vec4 shape(vec2 uv) {
  vec4 t = terrain(uv);
  float d = max(t.x, max(t.y, 0.015-t.z));
  float grain = vnoise(uv*26.0 + p_phase);
  vec3 col = mix(c0,c2,0.18+grain*0.22)*0.81;
  float depth = 1.0-0.34*uv.y;
  vec2 st = vec2(t.w/(p_span*depth), (uv.y+0.16*uv.y*uv.y)*5.7+p_phase);
  float h = hash21(vec2(floor(st.y),p_phase));
  vec2 p = vec2(st.x-0.33*sin(floor(st.y)*2.7),fract(st.y)-0.5);
  p.y += p.x*(h-0.5)*0.38 + 0.08*(h-0.5);
  p.x *= 0.93+0.55*h;
  float stone = max(abs(p.y)-0.27-0.08*h,max(abs(p.x)-0.54,abs(p.x)*0.55+abs(p.y)-0.43)) + 0.14*(grain-0.5);
  vec3 slab = mix(c0,c1,0.23+0.28*h);
  slab *= 0.59+0.41*smoothstep(-0.26,-0.19,p.y);
  col = mix(col,slab,fillw(stone*0.16,0.05));
  col *= 0.54 + 0.46*smoothstep(0.0,0.095,-t.y);
  return vec4(inked(col,d*3.0),fillw(d,0.09));
}`,
});

export const turfRoll = defineShape({
  name: 'forest-turf-roll', about: 'Twin curls of lifted turf with shaded undersides and a bright turning lip.',
  params: cuts,
  glsl: ground + `vec4 shape(vec2 uv) {
  vec4 t = terrain(uv);
  float crest = 4.0*t.z*(1.0-t.z);
  float r = p_roll*(0.27*t.z + 0.91*crest)*(1.0-uv.y*0.23);
  float d = max(t.x,max(abs(t.y-r*0.57)-r,0.03-t.z));
  float f = clamp((t.y+0.43*r)/max(0.001,2.0*r),0.0,1.0);
  float veins = vnoise(vec2(f*2.0,uv.y*41.0+p_phase));
  vec3 curl = mix(c0*0.42,c1,smoothstep(0.03,0.56,f));
  curl = mix(curl,c2,smoothstep(0.44,0.72,f));
  curl *= (0.72+0.28*veins)*(1.0-0.62*smoothstep(0.74,1.0,f));
  return vec4(inked(curl,d*5.0),fillw(d,0.05));
}`,
});

export const turningLeaf = defineShape({
  name: 'forest-turning-leaf', about: 'A cupped blade with a bent midrib and short stalk.',
  params: { turn: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = (uv.y-0.15*x*x)/p_turn;
  float a = (x-0.08)/0.84;
  float blade = abs(y) - 0.43*(1.0-pow(abs(a),1.55));
  float stalk = max(abs(y)-0.042,abs(x+0.6)-0.36);
  float d = min(blade,stalk);
  vec3 leaf = mix(c0,c1,smoothstep(-0.02,0.02,y));
  leaf = mix(leaf,c2,fillw(abs(y)-0.032*(1.0-x),0.07));
  return vec4(inked(leaf,d),fillw(d,0.36));
}`,
});
