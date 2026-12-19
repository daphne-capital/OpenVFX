import { defineShape } from '../core/define.ts';

export const gingerbread = defineShape({
  name: 'gingerbread-crack',
  about: 'A rounded gingerbread cutout with sugar piping and a branching fracture through the waist.',
  params: { part: 0, rise: 0, open: 0, gap: 0.04, bias: 0, piping: 0.024 },
  glsl: `float doughBand(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
float doughJoin(float a, float b) {
  float t = max(0.12 - abs(a - b), 0.0);
  return min(a,b) - t*t / 0.48;
}
float biscuitEdge(vec2 q) {
  vec2 m = vec2(abs(q.x), q.y);
  float belly = doughBand(m, vec2(0.0,-0.214), vec2(0.0,0.19)) - 0.275;
  float head = length(m - vec2(0.0,0.59)) - 0.286;
  float arm = doughBand(m, vec2(0.16,0.22), vec2(0.657,0.135)) - 0.15;
  float leg = doughBand(m, vec2(0.087,-0.237), vec2(0.391,-0.685)) - 0.176;
  return doughJoin(doughJoin(belly, head), doughJoin(arm, leg)) - p_rise * 0.127;
}
float seamHeight(float x) {
  float cut = x * 6.1 + p_bias * 3.0 + 0.13 * sin(x * 19.0 + PLAY * 5.0);
  float saw = abs(fract(cut) - 0.5) - 0.25;
  return -0.059 + 0.27 * x + saw * (0.153 + 0.045 * sin(33.0 * x)) + p_bias * 0.48;
}
vec4 shape(vec2 uv) {
  vec2 m = vec2(abs(uv.x),uv.y);
  float edge = biscuitEdge(uv);
  if (p_part < -0.5) {
    // An exposed, darker baked underside thickens as the dough rises.
    float rim = biscuitEdge(uv + vec2(-0.009,0.021 + 0.056 * p_rise)) - 0.014;
    vec3 base = mix(c0,c1,0.24) * (0.53 + 0.19 * smoothstep(-0.08,0.0,rim));
    return vec4(inked(base,rim * 1.8),fillw(rim,0.13));
  }
  if (p_part < 0.5) {
    vec2 st = uv * 24.0 + PLAY * 13.0;
    float sugar = hash21(floor(st));
    float grains = smoothstep(0.15,0.25,length(fract(st) - 0.5));
    float grain = (1.0 - grains) * (sugar - 0.5) * (1.0 - smoothstep(0.014,0.045,PIXEL));
    float crust = smoothstep(-0.14,-0.015,edge);
    float lightSide = smoothstep(-0.04,0.045,edge - biscuitEdge(uv + vec2(0.039,-0.055)));
    vec3 toast = mix(c0, c1, 0.12 + 0.52 * crust);
    toast = mix(toast, c2, (0.12 + 0.43 * crust) * lightSide);
    toast *= 0.84 + 0.49 * grain + 0.12 * lightSide - 0.32 * crust;
    return vec4(toast,fillw(edge + 0.021,0.12));
  }
  if (p_part < 1.5) {
    float eye = length(m - vec2(0.106,0.65)) - (0.027 + 0.68 * p_piping);
    float smile = abs(length(m - vec2(0.0,0.639)) - 0.182) - p_piping;
    smile = max(smile, m.y - 0.54);
    float cuff = abs(m.x - 0.50 - (m.y - 0.16) * 0.17 - 0.027 * cos(m.y * 43.0));
    float sock = abs(m.y + 0.535 - (m.x - 0.29) * 0.66 - 0.029 * sin(m.x * 42.0));
    float stripes = min(max(cuff,abs(m.y - 0.16) - 0.2),max(sock,abs(m.x - 0.29) - 0.23)) - p_piping;
    stripes = max(stripes, edge + 0.05);
    float buttons = length(vec2(m.x,abs(m.y + 0.047) - 0.198)) - 0.07;
    float detail = min(min(eye,smile),min(stripes,buttons));
    vec3 icing = mix(c0,c2,fillw(buttons,0.08));
    icing = mix(icing,c1 * 0.18,fillw(eye,0.05));
    icing = mix(icing,c1 * 0.24,smoothstep(-0.005,0.006,detail));
    return vec4(icing, fillw(detail - 0.014,0.04));
  }
  float run = p_open * 0.38;
  float split = abs(uv.y - seamHeight(uv.x)) - p_gap * p_open * (1.0 - m.x * 1.9);
  split = max(split,m.x - run);
  vec2 start = vec2(0.107,seamHeight(0.107));
  vec2 elbow = vec2(0.083,0.092 + p_bias);
  float fork = min(doughBand(uv,start,elbow),doughBand(uv,elbow,vec2(0.28,0.20)));
  fork = max(fork - p_gap * 0.46, length(uv - start) - run + 0.105);
  vec2 root = vec2(-0.071,seamHeight(-0.071));
  vec2 bend = vec2(-0.175,-0.23 + p_bias);
  float spur = min(doughBand(uv,root,bend),doughBand(uv,bend,vec2(-0.145,-0.4)));
  spur = max(spur - p_gap * 0.38, length(uv - root) - run + 0.072);
  float d = min(split,min(fork,spur));
  vec3 cut = mix(c0 * 0.19, mix(c1,c2,0.25), smoothstep(-0.009,0.008,d));
  return vec4(cut,fillw(max(edge + 0.012,d - 0.012),0.035) * smoothstep(0.0,0.1,p_open));
}`,
});
