import { defineShape } from '../core/define.ts';

export const millGlass = defineShape({
  name: 'mill-glass',
  about: 'A thin blown globe with a dim pool of colour opposite the window.',
  params: { rim: 0.026, tint: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, 0.125);
  float r = length(q);
  float d = r - 0.708;
  float edge = stroke(d, p_rim);
  float lip = stroke(d + 0.049, p_rim * 0.42) * smoothstep(0.32,0.55, -q.y + 0.3*q.x);
  float gleam = smoothstep(-0.6, 0.65, q.y - q.x);
  vec3 glass = mix(c1, c0, 0.2 + 0.8 * gleam);
  float wash = p_tint * (0.24 + 0.76 * pow(min(r / 0.71,1.0),3.0));
  float light = halo(length(q - vec2(0.18,-0.33)),0.38);
  vec3 pool = mix(c1,c2,0.68*light);
  float body = fillw(d,0.25) * (wash + 0.64*p_tint*light);
  if (EDGE < 0.2) {
    body = fillw(d,0.22) * fillw(0.705 - p_tint*0.29 - r - 0.045*q.x + 0.05*q.y,0.22);
    pool = mix(c1,c2,0.24 + 0.6*light);
  }
  float lines = max(edge,lip);
  return vec4(mix(pool,glass,lines), max(body,lines));
}`,
});

export const millStand = defineShape({
  name: 'mill-stand',
  about: 'A tapered needle seated on a fluted metal foot with a raised collar.',
  params: { foot: 0.24 },
  glsl: `float millBox(vec2 q, vec2 b, float bevel) {
  vec2 k = abs(q) - b + bevel;
  return length(max(k,0.0)) + min(max(k.x,k.y),0.0) - bevel;
}
vec4 shape(vec2 uv) {
  float h = clamp((-uv.y-0.51)/0.35,0.0,1.0);
  float x = abs(uv.x);
  float pin = millBox(uv - vec2(0.0,-0.20),vec2(max(0.021,0.64*PIXEL)+0.036*h,0.365),0.01);
  float neck = millBox(uv + vec2(0.0,0.665),vec2(p_foot*(0.78-0.17*h),0.128),0.029);
  float top = millBox(uv + vec2(0.0,0.565),vec2(p_foot*0.94,0.042),0.027);
  float base = millBox(uv + vec2(0.0,0.812),vec2(p_foot,0.065),0.044);
  float d = min(min(neck,top),min(pin,base));
  float metal = 0.35 + 0.32*cos(uv.x*5.0/p_foot+0.9);
  float grooves = 0.17 * cos(uv.x*34.0/p_foot) * step(neck,0.0);
  vec3 col = mix(c1,c0,clamp(metal+grooves,0.0,1.0));
  col = mix(col,c2,0.82*max(stroke(uv.y+0.552,0.02),stroke(uv.y+0.787,0.022)));
  col = mix(col,c2,0.7*step(-0.52,uv.y));
  return vec4(inked(col,d*4.0),fillw(d,0.15));
}`,
});

export const millWheel = defineShape({
  name: 'mill-wheel',
  about: 'Radial foil paddles seen from above, with their nearer faces hiding the farther ones.',
  params: { phase: 0, count: 4, reach: 0.53, height: 0.14, tilt: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0,0.125);
  float hub = length(q) - 0.056;
  float mask = fillw(hub,0.1);
  vec3 col = mix(c0,c2,0.45+0.5*smoothstep(-0.032,0.01,q.y-q.x));
  float front = mix(-2.0,0.0,step(0.5,mask));
  for (int i=0; i<6; ++i) {
    if (float(i) < p_count) {
      float a = p_phase + 6.2831853*float(i)/p_count;
      vec2 arm = vec2(cos(a),-sin(a)*p_tilt)*p_reach;
      float s = clamp(dot(q,arm)/dot(arm,arm),0.0,0.39);
      float wire = length(q-arm*s) - max(0.015,0.54*PIXEL);
      float z = sin(a)*s;
      float rod = fillw(wire,0.09);
      if (z >= front && rod > 0.001) {
        col = mix(col,mix(c0,c2,0.6),rod);
        mask = max(mask,rod);
        front = z;
      }
      // Parallel edges converge to a narrow strip as the foil passes the needle.
      float projected = abs(arm.x)*0.307;
      float halfW = max(projected, max(0.014,0.62*PIXEL));
      float x = q.x - 0.693*arm.x;
      float slope = 0.307*arm.x/halfW;
      float along = clamp(x/halfW,-1.0,1.0)*slope;
      float y = q.y - arm.y*(0.693 + 0.307*along);
      float endDepth = abs(arm.y)*0.307*(1.0-abs(slope));
      vec2 sides = vec2(abs(x)-halfW, abs(y)-p_height-endDepth);
      float d = max(max(sides.x,sides.y), (sides.x+sides.y+0.024)*0.7071);
      float cover = fillw(d,0.16);
      float depth = sin(a)*(0.693+0.307*along);
      if (depth >= front && cover > 0.001) {
        float face = smoothstep(-0.08,0.08,cos(a));
        float shine = smoothstep(-0.95,0.9,y/p_height-0.5*along);
        vec3 foil = mix(c1*(0.32+0.38*shine),mix(c0,c2,0.16+0.48*shine),face);
        float bevel = stroke(d+0.015,0.014);
        foil = mix(foil,mix(c0,c2,step(0.0,y)),0.75*bevel);
        foil = mix(foil,c1*0.27,0.85*stroke(d+0.003,0.009));
        col = mix(col,inked(foil, d*5.0),cover);
        mask = max(mask,cover);
        front = depth;
      }
    }
  }
  return vec4(col,mask);
}`,
});

export const millWindow = defineShape({
  name: 'mill-window',
  about: 'Split curved window reflection and a short return glint on the far side of the glass.',
  params: { width: 0.048, offset: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0,0.125);
  float r = length(q);
  float h = q.y + p_offset;
  float side = max(-q.x,0.0);
  float span = max(abs(h-0.345)-0.198,0.019-abs(h-0.43));
  float left = max(max(abs(r-0.603)-p_width*0.5,span),0.18-side);
  float right = max(max(abs(r-0.627)-p_width*0.27,abs(h+0.26)-0.13),0.21-q.x);
  float fleck = length(q-vec2(-0.252,0.555-p_offset)) - p_width*0.63;
  float d = min(min(left,right),fleck);
  return vec4(mix(c1,c0,smoothstep(-0.5,0.3,h)),fillw(d,0.1));
}`,
});
