import { defineShape } from '../core/define.ts';

// All three profiles use the same side elevation, with the carrying run at y = -0.65.
export const clayBeam = defineShape({
  name: 'clay-belt-beam',
  about: 'A soft rectangular extrusion with a yielding neck, torn pores and rolled edges.',
  params: { feed: 0.8, bend: 0.7, reach: 1, high: 0.95, thick: 0.32, grain: 1, phase: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(2.3, 1.65);
  float tip = -1.67 + 2.75*p_feed + 0.74*p_reach;
  float span = 0.41 + p_grain*0.54;
  float t = clamp((q.x + span)/(span+0.95), 0.0, 1.0);
  float f = t*t*(3.0-2.0*t);
  float drop = (p_high+0.65-p_thick)*p_bend;
  float slope = drop*6.0*t*(1.0-t)/(span+0.95);
  float neck = sin(3.141593*t);
  float press = smoothstep(0.84,1.0,p_bend)*f*f;
  float center = p_high - drop*f - press*p_thick*0.22;
  float along = q.x - tip + p_phase;
  float skin = (vnoise(vec2(along*6.0,p_phase))-0.5)*0.047;
  float h = p_thick*(1.0-0.21*neck*p_bend+0.09*f*p_bend) + skin;
  float y = (q.y-center)*inversesqrt(1.0+slope*slope);
  float corner = 0.7*p_thick;
  float bulge = press*0.12*smoothstep(-0.35,0.45,-y/h);
  vec2 box = vec2(max(-1.9-q.x,q.x-tip-bulge),abs(y)-h) + corner;
  float d = min(max(box.x,box.y),0.0)+length(max(box,vec2(0.0)))-corner;
  d = max(d,-0.665-q.y);
  float v = y/h;
  vec2 clay = vec2(along*3.5,v*3.0);
  float fleck = vnoise(clay*3.6);
  float grain = vnoise(clay+vec2(0.0,0.45*fleck));
  float fold = sin(19.0*along+2.4*v+1.8*grain)*neck*p_bend;
  float level = 0.62+0.32*v + 0.24*(grain-0.5) + 0.09*fold;
  vec3 col = mix(c1,c0,smoothstep(0.04,0.88,level));
  float lip = smoothstep(0.48,0.62,v+0.17*grain);
  col = mix(col,c2,lip*(0.38+0.23*grain));
  float pleat = sin(23.0*q.x-1.8*v+0.8*grain);
  float crease = smoothstep(0.67,0.95,pleat)*smoothstep(0.02,0.72,v);
  col = mix(col,c1,0.48*crease*press*(1.0-smoothstep(0.82,1.24,q.x)));
  col = mix(col,c1,0.62*smoothstep(0.73,0.86,fleck));
  col = mix(col,c1,0.48*smoothstep(tip-0.17,tip-0.11,q.x));
  return vec4(inked(col,d*1.5),fillw(d*0.58,0.14));
}`,
});

export const clayConveyor = defineShape({
  name: 'clay-conveyor',
  about: 'An endless tread with opposed runs and a row of turning roller hubs.',
  params: { travel: 0, count: 5, radius: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(2.3, 1.65);
  float r = p_radius;
  q.y += 0.65+r;
  float span = 1.78;
  float belt = length(vec2(max(abs(q.x)-span,0.0),q.y))-r;
  float stepX = 2.0*span/(p_count-1.0);
  float axle = clamp(floor((q.x+span)/stepX+0.5),0.0,p_count-1.0);
  vec2 local = vec2(q.x+span-axle*stepX,q.y)/r;
  float wheel = length(local);
  float run = q.x-sign(q.y)*p_travel;
  float tread = smoothstep(0.24,0.32,abs(fract(run*3.8)-0.5));
  vec3 col = c1*0.46;
  col = mix(col,mix(c0,c2,tread*0.8),smoothstep(-0.35,-0.27,belt/r));
  vec2 spoke = rot2(p_travel/r)*local;
  float slot = smoothstep(0.07,0.13,min(abs(spoke.x),abs(spoke.y)));
  vec3 hub = mix(c2,c0,slot*0.87);
  hub = mix(c1,hub,smoothstep(0.19,0.25,wheel));
  float pin = length(spoke-vec2(0.4,0.0));
  hub = mix(hub,c1,1.0-smoothstep(0.14,0.2,pin));
  hub = mix(hub,c1,0.76*smoothstep(0.51,0.62,wheel));
  col = mix(col,hub,1.0-smoothstep(0.63,0.69,wheel));
  return vec4(inked(col,belt*1.5),fillw(belt*0.58,0.13));
}`,
});

export const clayDie = defineShape({
  name: 'clay-extruder-die',
  about: 'A flanged die holding the fixed end of the clay bar.',
  params: { high: 0.95, thick: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv*vec2(2.3,1.65)-vec2(-1.85,p_high);
  float rim = smoothstep(-0.05,-0.02,q.x);
  vec2 b = abs(q)-vec2(0.29,p_thick+0.07+0.085*rim)+0.045;
  float d = min(max(b.x,b.y),0.0)+length(max(b,vec2(0.0)))-0.045;
  vec3 col = mix(c1,c0,0.24+0.72*rim);
  col = mix(col,c2,0.65*smoothstep(0.22,0.26,q.y/p_thick));
  col = mix(col,c1,smoothstep(0.16,0.19,q.x));
  return vec4(inked(col,d*1.3),fillw(d*0.55,0.12));
}`,
});
