import { defineShape } from '../core/define.ts';

// The stonework and panes share a coordinate system so even the smallest windows
// line up with the recesses when the number of storeys changes.
export const spireWindows = defineShape({
  name: 'spire-windows',
  about: 'A steep slate roof over shuttered lancets, their lamplight and the silhouette cast on the ground.',
  params: { layer: 0, breadth: 1, roof: 0.61, rows: 3, pane: 1, reach: 0.88, phase: 0, warmth: 1 },
  glsl: `float slab(vec2 q, vec2 h) {
  vec2 v = abs(q) - h;
  return max(v.x, v.y);
}
float pinnacle(float x, float y) {
  float slope = (1.12 + p_roof - y) / p_roof;
  float steeple = max(x - (0.014 + 0.26 * slope * slope), max(1.11-y,y-1.12-p_roof));
  float turret = max(abs(x-0.256) - 0.078*(1.28-y)/0.31, max(0.97-y,y-1.28));
  float shaft = max(x - 0.221, max(0.0-y, y-1.12));
  float pier = max(abs(x-0.245)-0.055, max(-y,y-0.99));
  float base = max(x - 0.36 + 0.24*y, max(-y, y-0.22));
  float gallery = slab(vec2(x,y-0.759),vec2(0.325,0.028));
  float eave = slab(vec2(x,y-1.11),vec2(0.286,0.022));
  float sill = slab(vec2(x,y-0.047),vec2(0.395,0.047));
  return min(min(min(steeple,turret), min(shaft,pier)),min(min(base,gallery),min(eave,sill)));
}
float lancet(vec2 q, float w, float h) {
  return max(abs(q.x)-w,max(-q.y-h, q.y-h+abs(q.x)*0.92));
}
vec4 shape(vec2 uv) {
  vec2 local = uv * 1.22;
  float y = local.y + 0.88;
  float sx = local.x / p_breadth;
  float x = abs(sx);
  if (p_layer < 0.5) {
    // Compress the shaft and roof onto a slanting ray at dusk.
    float t = local.x / p_reach;
    float z = abs(y + 0.056*t);
    float taper = clamp((1.0-t)*(1.12+p_roof)/p_roof,0.0,1.0);
    float d = max(z-0.058*p_breadth*taper,max(-t,t-1.0));
    float foot = length(vec2(local.x/(0.52*p_breadth), y/0.075))-1.0;
    float shade = min(d,foot*0.07);
    return vec4(mix(c0,c1,0.14*clamp(t,0.0,1.0)),fillw(shade,0.14));
  }
  float top = step(0.76,y);
  float pitch = 0.56 / p_rows;
  float row = clamp(floor((y-0.17)/pitch),0.0,p_rows-1.0);
  float column = clamp(floor(sx/0.121+0.5),-1.0,1.0);
  vec2 q = vec2(sx-column*0.121,y-mix(0.17+(row+0.5)*pitch,0.941,top));
  float w = mix(0.034,0.044,top)*p_pane;
  float h = mix(0.37*pitch,0.117,top);
  float pane = lancet(q,w,h);
  float seed = hash21(vec2(row + top*6.0,column+2.0)+p_phase*13.0);
  float cycle = 6.2831853*(U + p_phase - 0.14*row - top*0.32 + 0.24*seed);
  float lit = smoothstep(-0.72,0.48,cos(cycle)+0.33*sin(2.0*cycle+seed*6.28));
  lit = mix(lit,0.82+0.18*lit,top*(1.0-abs(column)));
  float contact = fillw(pane,0.074);
  if (p_layer < 1.5) {
    float d = pinnacle(x,y);
    float left = 1.0-smoothstep(-0.09,-0.068,sx);
    float rim = 1.0-smoothstep(0.0,0.025,abs(x-0.241));
    float course = max(1.0-smoothstep(0.01,0.016,abs(y-0.778)),1.0-smoothstep(0.008,0.016,abs(y-1.117)));
    float stone = 0.28 + 0.18*left + 0.12*rim + 0.13*step(sx,-0.27);
    vec3 wall = mix(c0,c1,0.17+0.38*left)*stone;
    float rise = clamp((1.12+p_roof-y)/p_roof,0.0,1.0);
    float facet = smoothstep(-0.005,0.004,-sx-0.075*rise*rise);
    vec3 slate = mix(c0*0.34,c1*0.78,facet);
    slate = mix(slate,c2*0.84,1.0-smoothstep(0.004,0.016,abs(sx+0.075*rise*rise)));
    vec3 rgb = mix(wall,slate,max(step(1.128,y),step(0.987,y)*step(0.216,x)));
    rgb = mix(rgb,c2*0.94,course);
    rgb = mix(rgb,c1*0.82,1.0-smoothstep(0.006,0.012,abs(y-0.081)));
    rgb = mix(rgb,c0*0.12,fillw(pane-0.012,0.06));
    return vec4(inked(rgb,d*3.8),fillw(d,0.12));
  }
  if (p_layer < 2.5) {
    float heat = clamp((0.13+0.87*lit)*p_warmth,0.0,1.0);
    float glass = smoothstep(-h,h,q.y);
    vec3 flame = mix(c0,c2,0.16+0.75*glass);
    vec3 rgb = mix(c1*0.31,flame*(1.0+0.72*(1.0-max(flame.r,max(flame.g,flame.b)))),heat);
    float bar = (1.0-smoothstep(0.004,0.009,abs(q.y-0.014)))*top;
    return vec4(rgb*(1.0-0.74*bar),contact);
  }
  float spill = halo(max(pane,0.0),0.057)*lit*(1.0-contact);
  float beam = 1.65*abs(sx)+abs(y-0.951)*5.0;
  float star = min(beam,abs(sx)*4.0+abs(y-0.951));
  float ray = 0.06 + 0.12*(0.5+0.5*sin(6.2831853*(U+p_phase)));
  float spark = fillw(star-ray,0.08);
  float a = max(spark,EDGE*0.75*spill);
  return vec4(mix(c0,c1,spark),a);
}`,
});
