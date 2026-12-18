import { defineShape } from '../core/define.ts';

const joinery = `
float plankBox(vec2 q, vec2 b) {
  vec2 d = abs(q) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float benchBar(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0));
}`;

export const benchFrame = defineShape({
  name: 'hoist-trestle', about: 'A thick workbench apron, cross rail and bolted square legs.', params: {},
  glsl: `${joinery}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float leg = plankBox(q - vec2(0.735,-0.68), vec2(0.087,0.21));
  float rail = plankBox(uv + vec2(0.0,0.72), vec2(0.72,0.045));
  float body = min(leg,rail);
  vec3 rgb = c1 * 0.53;
  rgb = mix(rgb, mix(c1,c0,0.35), fillw(leg,0.07) * step(q.x,0.78));
  float lip = plankBox(uv + vec2(0.0,0.524),vec2(0.938,0.063)) - 0.008;
  rgb = mix(rgb,mix(c1,c0,0.18),fillw(lip,0.1));
  rgb = mix(rgb,c2,fillw(length(q - vec2(0.729,-0.535))-0.024,0.03));
  float d = min(body,lip);
  return vec4(inked(rgb, d*2.5),fillw(d,0.15));
}`,
});

export const benchBoards = defineShape({
  name: 'hoist-timber', about: 'Foreshortened planks with end pins, grain and a band of raking light.',
  params: { boards: 4, grain: 1, wound: 0 },
  glsl: `${joinery}
vec4 shape(vec2 uv) {
  float z = (uv.y+0.47)/0.55;
  float w = 0.94 - 0.16*z;
  float d = max(abs(uv.x)-w,abs(uv.y+0.195)-0.275);
  float row = floor(z*p_boards);
  float r = fract(z*p_boards);
  float grain = sin(27.0*r + sin(6.0*uv.x + row*p_grain) * 1.6 + row);
  float window = smoothstep(-0.65,0.25,uv.x + uv.y*0.69 + 0.47*p_wound);
  vec3 wood = mix(c0,c2,0.13+0.47*window+0.09*mod(row,2.0));
  wood *= 0.78 + 0.17*r + 0.05*grain;
  float seam = min(r,1.0-r)*0.55/p_boards;
  wood = mix(wood,c1*0.49,fillw(seam-0.006,0.02));
  float stud = length(vec2(abs(uv.x)-w+0.068,(r-0.5)*0.55/p_boards));
  wood = mix(wood,c1*0.55,fillw(stud-0.015,0.02));
  return vec4(inked(wood,d*3.5),fillw(d,0.21));
}`,
});

export const benchWinch = defineShape({
  name: 'hoist-crank', about: 'Braced upright with a turning spoked reel, hand grip and guide pulley.',
  params: { wheel: 0.18, turn: 0 },
  glsl: `${joinery}
vec4 shape(vec2 uv) {
  float post = plankBox(uv-vec2(-0.62,0.305),vec2(0.068,0.395));
  float foot = plankBox(uv-vec2(-0.62,-0.082),vec2(0.145,0.038));
  float boom = plankBox(uv-vec2(-0.47,0.666),vec2(0.22,0.046));
  float brace = benchBar(uv,vec2(-0.61,0.41),vec2(-0.38,0.65))-0.03;
  float frame = min(min(post,foot),min(boom,brace));
  vec3 rgb = mix(c1,c0,0.38*step(-0.62,uv.x));
  rgb = mix(rgb,c2,fillw(foot,0.06));
  float guide = length(uv-vec2(-0.235,0.66));
  rgb = mix(rgb,mix(c2,c1,step(0.03,guide)),fillw(guide-0.079,0.08));
  frame = min(frame,guide-0.079);
  vec2 q = uv-vec2(-0.62,0.35);
  vec2 axis = vec2(cos(p_turn),sin(p_turn));
  vec2 local = vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)));
  float rim = abs(length(q)-p_wheel)-0.027;
  float spoke = max(min(abs(local.x),abs(local.y))-0.017,length(q)-p_wheel);
  float hub = length(q)-0.052;
  float drum = min(rim,min(hub,spoke));
  rgb = mix(rgb,mix(c0,c2,0.3+0.55*step(0.0,q.y)),fillw(drum,0.055));
  float knob = length(local-vec2(p_wheel,0.0))-0.055;
  rgb = mix(rgb,c2,fillw(knob,0.06));
  rgb = mix(rgb,c1*0.4,fillw(min(knob+0.02,hub+0.024),0.03));
  float d = min(frame,min(drum,knob));
  return vec4(inked(rgb,d*4.8),fillw(d,0.08));
}`,
});

export const hoistLinks = defineShape({
  name: 'hoist-links', about: 'Interleaved oval links winding into a guide, with a curved open hook at the free end.',
  params: { cast: 0, wound: 0, length: 1, thickness: 1, links: 6, sway: 0, shade: 1 },
  glsl: `${joinery}
vec4 shape(vec2 uv) {
  float angle = mix(-1.5708+p_sway,-0.19+p_sway*0.26,p_cast);
  vec2 dir = vec2(cos(angle),sin(angle));
  vec2 q = uv - mix(vec2(-0.235,0.65),vec2(-0.235,-0.102),p_cast);
  vec2 p = vec2(dot(q,dir),dot(q,vec2(-dir.y,dir.x)));
  float span = mix(0.45,p_length-0.26,p_cast);
  float end = span * (1.0 - 0.82*p_wound);
  float pitch = span / p_links;
  float gauge = p_thickness * mix(0.018,0.021,p_cast);
  float d = 1.0;
  float glint = 0.0;
  for (int i=0; i<8; i++) {
    float x = end - (float(i)+0.5)*pitch;
    float side = mod(float(i),2.0);
    float diameter = mix(0.034,0.052,p_cast) * p_thickness;
    float radius = min(pitch*0.46,diameter)*mix(1.0,0.39,side);
    vec2 v = p-vec2(x,0.0);
    v.x = max(abs(v.x) - (pitch*0.57-radius),0.0);
    float link = abs(length(v)-radius)-gauge;
    if (link < d) { glint = 0.24 + side*0.53; }
    d = min(d,link);
  }
  d = max(d,-p.x);
  vec2 h = p-vec2(end,0.0);
  float bend = mix(0.062,0.081,p_cast);
  float arc = abs(length(h-vec2(bend,bend))-bend);
  arc = max(arc,min(1.02*bend-h.x,1.94*bend-h.y));
  float shank = benchBar(h,vec2(-0.01,0.0),vec2(bend,0.0));
  float hook = min(shank,arc)-gauge*1.46;
  float collar = plankBox(h,vec2(0.024,0.043)*p_thickness);
  d = min(d,min(hook,collar));
  vec3 metal = mix(c0,c1,glint);
  metal = mix(metal,c1,fillw(hook,0.035));
  metal = mix(metal,c2,fillw(min(collar, d+gauge*0.76),0.014));
  vec3 shade = mix(c1,c0,p_shade) * 0.55;
  if (p_cast > 0.5) {
    float mast = benchBar(uv,vec2(-0.62,-0.102),vec2(-0.43,-0.172))-0.036;
    float arm = benchBar(uv,vec2(-0.43,-0.172),vec2(-0.235,-0.102))-0.027;
    d = min(d,min(mast,arm));
    float haze = EDGE*0.45*halo(max(d,0.0),0.029);
    return vec4(shade, max(fillw(d,0.036),haze)*(0.71+0.29*p_shade));
  }
  return vec4(inked(metal,d*5.0),fillw(d,0.036));
}`,
});
