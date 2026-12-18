import { defineShape } from '../core/define.ts';

// Coordinates on the leather are measured from the bottom of the heel.
export const cottageBoot = defineShape({
  name: 'cottage-boot',
  about: 'A laced boot whose instep fills out and whose heel panel becomes an arched door.',
  params: { swell: 0, width: 0.29, door: 0, toe: 0.78 },
  glsl: `float leatherBox(vec2 q, vec2 b, float r) {
  vec2 v = abs(q) - b + r;
  return length(max(v, 0.0)) + min(max(v.x, v.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float y = uv.y + 0.86;
  float x = uv.x + 0.26;
  float w = p_width;
  float waist = (1.0 - p_swell) * 0.057 * sin(clamp((y-0.26)*3.6, 0.0, 3.14159));
  float shaft = leatherBox(vec2(x, y-0.66), vec2(w-waist, 0.55), 0.055);
  float cuff = leatherBox(vec2(x, y-1.17), vec2(w+0.057, 0.102), 0.036);
  float endX = p_toe + 0.26;
  float left = -w;
  float mid = (endX+left)*0.5;
  float span = (endX-left)*0.5;
  float top = 0.485 + 0.085*p_swell + 0.16*(1.0-smoothstep(w-0.05, w+0.31, x));
  float vamp = leatherBox(vec2(x-mid, y-0.5*(top+0.08)), vec2(span, 0.5*(top-0.08)), 0.19);
  float bottom = 0.045 + 0.082*(1.0-smoothstep(0.04, 0.19, abs(x-w+0.015)));
  float sole = leatherBox(vec2(x-mid, y-0.11), vec2(span+0.036, 0.094), 0.048);
  float d = min(min(shaft, vamp), min(cuff, sole));
  d = max(d, bottom-y);
  float edge = smoothstep(-w, w, x);
  vec3 col = mix(c1*0.63, c0, 0.14+0.86*edge);
  float seam = x-endX+0.233+0.94*(y-0.203)*(y-0.203);
  float toeCap = 1.0-smoothstep(0.49,0.59,y);
  col = mix(col,c1,0.63*smoothstep(-0.008,0.008,seam)*toeCap);
  col = mix(col,c2,fillw(abs(seam-0.043)-0.011,0.03)*step(0.032,mod(y,0.071))*toeCap);
  float heel = leatherBox(vec2(x+w, y-0.16),vec2(0.23,0.215),0.09);
  col = mix(col,c1*0.64,fillw(heel,0.2));
  float band = min(cuff,sole);
  col = mix(col, c1*0.46, fillw(band,0.13));
  col = mix(col, c2, fillw(min(abs(y-1.19)-0.041,abs(y-0.181)-0.019),0.07));
  // Three stitched crosses are drawn on the same panel that opens into the door.
  float laceX = x - w + 0.105 + waist;
  float row = mod(y-0.565,0.156)-0.078;
  float tied = 1.0-smoothstep(0.15,0.78,p_swell);
  float tongue = leatherBox(vec2(laceX, y-0.8),vec2(0.127,0.276),0.06);
  col = mix(col,c1*0.36,fillw(tongue,0.16)*tied);
  float lace = max(abs(abs(row)-abs(laceX)*0.54)-0.029, abs(laceX)-0.105);
  lace = max(lace,abs(y-0.799)-0.231);
  col = mix(col,c2,fillw(lace,0.07)*tied);
  float door = length(vec2(x,min(0.0,0.199+0.281*p_door-y)))-0.169*p_door;
  door = max(door,0.199-y);
  vec3 wood = mix(c1*0.26,c1*0.68,smoothstep(-0.17,0.17,x));
  wood = mix(wood,c2,fillw(length(vec2(x-0.081,y-0.36))-0.026,0.05));
  col = mix(col,mix(wood,c2,smoothstep(-0.035,-0.025,door)),fillw(door,0.15)*p_door);
  return vec4(inked(col,d*1.65),fillw(d,0.29));
}`,
});

export const cottageGable = defineShape({
  name: 'cottage-gable',
  about: 'A pitched roof with projecting eaves, a capped chimney and a round attic vent.',
  params: { slope: 0.12 },
  glsl: `float roofBox(vec2 q, vec2 b) {
  vec2 v = abs(q)-b;
  return length(max(v,0.0))+min(max(v.x,v.y),0.0);
}
vec4 shape(vec2 uv) {
  float y = uv.y+0.8;
  float x = uv.x - p_slope*y;
  float ridge = (y + 1.65*abs(x) - 1.54)*0.53;
  float gable = max(-y, ridge);
  float stack = min(roofBox(vec2(uv.x+0.49,y-0.84),vec2(0.112,0.49)),
                    roofBox(vec2(uv.x+0.49,y-1.31),vec2(0.159,0.079)));
  float d = min(gable,stack);
  vec3 wall = mix(c0,c1,0.28*smoothstep(-0.6,0.6,x));
  float vent = length(vec2(x*1.75,y-0.55));
  wall = mix(wall,c1*0.42,fillw(vent-0.225,0.19));
  wall = mix(wall,c2,fillw(vent-0.144,0.15));
  float fascia = min(-ridge-0.153,y-0.092);
  wall = mix(wall,c1*0.51,fillw(fascia,0.15));
  wall = mix(wall,c2,fillw(abs(ridge+0.052)-0.03,0.07));
  vec3 chimney = mix(c1*0.59,c0,step(1.24,y));
  return vec4(inked(mix(chimney,wall,fillw(gable,0.25)),d),fillw(d,0.25));
}`,
});

export const cottagePane = defineShape({
  name: 'cottage-pane',
  about: 'An arched casement with a crossbar and light spreading from the sill.',
  params: { lit: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float d = max(length(vec2(uv.x,min(0.0,0.11-uv.y)*1.42))-0.56,-uv.y-0.58);
  float sill = max(abs(uv.x)-0.68,abs(uv.y+0.58)-0.069);
  float pane = max(d+0.108, max(0.054-abs(uv.x),0.044-abs(uv.y+0.023)));
  float light = smoothstep(0.0,0.42,p_lit*1.8-uv.y-0.64);
  vec3 litGlass = mix(c0,c2,0.40-0.32*uv.y);
  vec3 glass = mix(c1*0.36,litGlass*1.54,light);
  vec3 col = mix(c1*0.43,glass,fillw(pane,0.19));
  float a = fillw(min(d,sill),0.38);
  float pool = halo(max(0.0,d),0.24)*p_lit*EDGE;
  return vec4(mix(c0,col,a)+c0*pool*0.18,max(a,pool*0.57));
}`,
});
