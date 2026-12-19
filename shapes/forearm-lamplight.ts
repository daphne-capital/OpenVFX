import { defineShape } from '../core/define.ts';

// The shade, wash and reflection share a contour so the light can be played without the arm.
export const forearm = defineShape({
  name: 'forearm-lamplight',
  about: 'Relaxed outstretched hand and tapered forearm with a cuff, curved incident light and grazing reflection.',
  params: { layer: 0, side: 1, bulk: 1, pool: 0.45, center: -0.23, power: 1, front: -0.9, travel: 0, glint: 0.08, angle: 0.3 },
  glsl: `float knuckle(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 v = b - a;
  float t = clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0);
  return length(q - a - t * v) - mix(r, tip, t);
}
float joinSkin(float a, float b, float r) {
  float h = max(r - abs(a-b), 0.0) / r;
  return min(a,b) - h*h*r*0.25;
}
vec4 shape(vec2 uv) {
  float x = uv.x * p_side;
  vec2 q = vec2(x, uv.y * 0.44 / p_bulk);
  float y = q.y;
  float wrist = smoothstep(-0.62, 0.21, x);
  float axis = -0.024 + 0.055*wrist - 0.02*smoothstep(0.26, 0.51, x);
  float radius = 0.193 - 0.102*wrist + 0.012*cos(6.8*(x+0.38));
  float crossArm = (y - axis) / radius;
  float arm = max(abs(y-axis)-radius, max(-0.8-x,x-0.30));
  float palm = knuckle(q, vec2(0.25,0.03), vec2(0.49,0.004), 0.089,0.126);
  float skin = joinSkin(arm,palm,0.038);
  float thumb = knuckle(q, vec2(0.34,0.073),vec2(0.455,0.173),0.054,0.042);
  thumb = joinSkin(thumb,knuckle(q,vec2(0.455,0.173),vec2(0.577,0.20),0.042,0.032),0.015);
  skin = joinSkin(skin,thumb,0.04);
  float fingers = knuckle(q,vec2(0.52,0.089),vec2(0.86,0.111),0.039,0.027);
  fingers = min(fingers,knuckle(q,vec2(0.53,0.029),vec2(0.906,0.019),0.04,0.028));
  fingers = min(fingers,knuckle(q,vec2(0.52,-0.034),vec2(0.853,-0.075),0.038,0.027));
  fingers = min(fingers,knuckle(q,vec2(0.51,-0.092),vec2(0.759,-0.154),0.034,0.024));
  skin = joinSkin(skin,fingers,0.026);
  float hem = x + 0.61 + 0.048*pow(abs((y+0.024)/0.24),2.0);
  vec2 cuffBox = vec2(max(-0.92-x,hem),abs(y+0.024)-0.232+0.09*(x+0.73));
  float cuff = length(max(cuffBox+0.046,vec2(0.0))) + min(max(cuffBox.x,cuffBox.y)+0.046,0.0)-0.046;
  float d = min(cuff,skin);
  float top = mix(crossArm,(y-0.014)/0.152,smoothstep(0.2,0.46,x));
  float roundness = sqrt(max(0.0,1.0-min(1.0,top*top)));
  float lambert = clamp(0.76*roundness+0.60*top,0.0,1.0);
  float t = (x-p_center+0.065*top) / p_pool;
  float boundary = x-p_front + 0.045*roundness + 0.03*top;
  float flood = smoothstep(-0.095,0.1,boundary) * (1.0-smoothstep(0.19,0.43,x));
  float spot = mix(exp(-t*t*1.6),flood,p_travel);
  float light = p_power*spot*smoothstep(-0.72,-0.56,x);
  float edge = max(skin,-hem+0.004);
  float palmLine = abs(length((q-vec2(0.31,0.117))*vec2(1.0,0.77))-0.123);
  float crease = max((1.0-smoothstep(0.002,0.008,palmLine))*smoothstep(0.33,0.39,x),
    (1.0-smoothstep(0.002,0.01,abs(x-0.212+0.025*top*top)))*(1.0-smoothstep(0.4,0.82,abs(top))));
  if (p_layer < 0.5) {
    vec3 shade = mix(c0*0.42,c1,0.14+0.43*lambert);
    shade = mix(shade,c2,0.18*(1.0-lambert));
    shade *= (1.0-0.31*crease)*(0.76+0.24*smoothstep(0.0,0.038,-skin));
    float rib = 0.5+0.5*cos(135.0*(y+0.08*x));
    vec3 knit = mix(c0,c2,0.21+0.1*rib)*(0.36+0.32*lambert);
    knit = mix(knit,c1,0.66*(1.0-smoothstep(0.005,0.011,abs(hem+0.038))));
    shade = mix(shade,knit,fillw(cuff,0.09));
    return vec4(inked(shade,d*3.0),fillw(d,0.10));
  }
  if (p_layer < 1.5) {
    float wrap = light*(0.21+0.79*lambert);
    float falloff = smoothstep(0.015,0.22,wrap);
    vec3 honey = mix(c1,c0,0.43+0.55*lambert);
    honey = mix(honey,c2,0.15*wrap*wrap) + c0*0.28*wrap;
    honey *= (0.74+0.26*lambert)*(1.0-0.28*crease);
    float coverage = fillw(edge+0.006,0.085);
    if (EDGE < 0.2) return vec4(honey,coverage*step(0.31,wrap));
    return vec4(honey,coverage*falloff*min(0.95,wrap));
  }
  float stripe = abs(top-p_angle-0.065*cos(8.0*x));
  float crest = mix(spot,exp(-96.0*boundary*boundary)+0.29*flood,p_travel);
  float shine = p_power*crest*(1.0-smoothstep(0.16,0.48,x));
  float rim = abs(edge+0.014);
  float line = max(stripe*0.13-p_glint*0.34*shine,0.012-shine*0.05);
  float highlight = max(fillw(line,0.11),fillw(rim-0.008*light,0.018)*smoothstep(0.12,0.53,light));
  float outer = smoothstep(-0.024,0.024,edge);
  float haze = halo(max(edge,0.0),0.13)*outer*light;
  vec3 gleam = c0*1.12 + c1*0.46*min(shine,1.0);
  if (EDGE < 0.2) return vec4(gleam,highlight*fillw(edge,0.04));
  float reflection = fillw(line,0.11)*min(1.0,shine+0.17);
  float grazing = halo(rim,0.028)*light*0.52;
  return vec4(gleam,max(0.36*haze,max(reflection,grazing)*(1.0-outer)));
}`,
});
