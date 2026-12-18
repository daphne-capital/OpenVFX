import { defineShape } from '../core/define.ts';

export const fallingSpectacles = defineShape({
  name: 'falling-spectacles',
  about: 'Rounded spectacle rims with a raised nose bridge, folded temples and a pair of coated lenses.',
  params: { layer: 0, depth: 0.27, rim: 0.052, sweep: 0, band: 0.07, fold: 0.36 },
  glsl: `float wire(vec2 v, vec2 a, vec2 b) {
  vec2 line = b - a;
  return length(v - a - line * clamp(dot(v-a,line) / dot(line,line), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  uv.y /= ASPECT;
  vec2 v = vec2(abs(uv.x), uv.y);
  vec2 q = v - vec2(0.444, 0.0);
  q.x += (0.06 - q.y) * 0.093;
  float corner = p_depth * (0.68 - 0.17 * clamp(q.y / p_depth, -1.0, 1.0));
  vec2 box = abs(q) - vec2(0.346, p_depth) + corner;
  float lens = length(max(box, vec2(0.0))) + min(max(box.x,box.y),0.0) - corner;
  if (p_layer < 0.5) {
    vec2 elbow = vec2(0.49, p_fold);
    float arm = min(wire(v,vec2(0.824,p_depth*0.62),elbow) - p_rim*0.38,
      wire(v,elbow,vec2(0.26,p_fold-0.062)) - p_rim*0.52);
    return vec4(inked(mix(c0,c1,0.25),arm*3.0),fillw(arm,0.06));
  }
  if (p_layer < 1.5) {
    float tint = clamp(0.48 - 0.42*q.y/p_depth + q.x*0.32,0.0,1.0);
    vec3 glass = mix(c0, c1, tint);
    float edge = fillw(abs(lens+0.049)-0.011,0.028) * smoothstep(0.03,0.22,-q.y);
    return vec4(mix(glass,c2,edge*0.72),fillw(lens,0.32) * (EDGE > 0.2 ? 0.68 : 1.0));
  }
  if (p_layer < 2.5) {
    float bridge = abs(length(vec2(v.x,v.y+0.055))-0.172)-p_rim*0.46;
    bridge = max(bridge,0.055-v.y);
    float lug = wire(v,vec2(0.775,p_depth*0.62),vec2(0.852,p_depth*0.62))-p_rim*0.78;
    float d = min(min(abs(lens)-p_rim*0.5,bridge),lug);
    float upper = smoothstep(-0.08,0.2,v.y);
    float rivet = fillw(length(v-vec2(0.842,p_depth*0.62))-0.016,0.025);
    vec3 metal = mix(mix(c0,c1,upper),c2,rivet);
    return vec4(inked(metal,d*3.6),fillw(d,0.065));
  }
  float pane = uv.x - uv.y*0.43 - p_sweep;
  float stripe = min(abs(pane)-p_band,abs(pane+p_band*1.94)-p_band*0.33);
  float d = max(stripe, lens+p_rim*0.53);
  return vec4(mix(c0,c1,smoothstep(-p_band,p_band,pane)),fillw(d,0.09));
}`,
});

export const spectacleGlint = defineShape({
  name: 'spectacle-glint',
  about: 'Four tapered points of reflected light, a small hot centre and a soft optical halo.',
  params: { waist: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = abs(uv);
  float radius = length(v);
  float ray = max(v.x,v.y);
  float d = min(v.x,v.y) - p_waist*pow(max(0.0,1.0-ray/0.96),2.0) - max(0.018, PIXEL*0.39)*(1.0-ray);
  d = max(d,radius-0.93);
  float shine = max(fillw(d,0.16), EDGE * 0.88 * halo(radius,0.68));
  vec3 spark = mix(c0,c1,smoothstep(0.1,0.56,radius));
  return vec4(inked(spark,d*1.75),shine);
}`,
});
