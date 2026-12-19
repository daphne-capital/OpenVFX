import { defineShape } from '../core/define.ts';

// A front elevation, mirrored about the gimbal. The two blades coast to a stop
// on their pylons as the last light drains out of the nacelles.
export const twinRotor = defineShape({
  name: 'stun-twin-rotor',
  about: 'A twin-rotor scout with landing skids, a recessed camera and lit motor caps.',
  params: { power: 1, coast: 0, blade: 0.28 },
  glsl: `float panel(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
float strut(vec2 p, vec2 a, vec2 b, float r) {
  vec2 v = b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0))-r;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x),uv.y);
  float skid = min(strut(q,vec2(0.18,-0.13),vec2(0.31,-0.35),0.029),
                   strut(q,vec2(0.26,-0.35),vec2(0.40,-0.35),0.026));
  float arm = strut(q,vec2(0.24,-0.04),vec2(0.63,0.10),0.061);
  float hub = panel(q-vec2(0.63,0.122),vec2(0.095,0.101),0.038);
  float shaft = panel(q-vec2(0.63,0.226),vec2(0.032,0.064),0.017);
  vec2 fan = q-vec2(0.63,0.281);
  float reach = p_blade*(0.78+0.22*cos(p_coast));
  float rotor = panel(vec2(fan.x,fan.y-fan.x*0.17*sin(p_coast)),vec2(reach,0.024),0.021);
  float shell = panel(vec2(q.x+max(0.0,-q.y)*0.44,q.y-0.012),vec2(0.355,0.212),0.116);
  float lens = length(q-vec2(0.0,-0.064));
  float body = min(shell,lens-0.202);
  float d = min(min(skid,arm),min(min(hub,shaft),min(rotor,body)));
  float power = 0.36+0.64*p_power;
  vec3 paint = mix(c0,c1,0.26+0.55*smoothstep(-0.08,0.21,q.y));
  paint = mix(paint,c0,fillw(skid,0.06));
  paint = mix(paint,c1,fillw(rotor,0.05));
  float band = max(fillw(hub,0.09)*fillw(abs(q.y-0.15)-0.029,0.04),
                   fillw(arm,0.07)*fillw(abs(q.x-0.46)-0.035,0.04));
  paint = mix(paint,c2,band*p_power);
  vec3 casing = mix(c0,c1,smoothstep(-0.18,0.14,q.y));
  casing = mix(casing,c2,p_power*fillw(abs(q.y-0.153)-0.024,0.05));
  paint = mix(paint,casing,fillw(body,0.3));
  paint = mix(paint,c0,fillw(lens-0.176,0.17));
  paint = mix(paint,c1,stroke(lens-0.148,0.023));
  return vec4(inked(paint*power,2.7*d),fillw(d,0.12));
}`,
});

export const orbitBadge = defineShape({
  name: 'stun-orbit-badge',
  about: 'A five-point star with a bevel along its upper edges.',
  params: { valley: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  float a = abs(mod(atan(uv.x,uv.y+0.00001)+0.628319,1.256637)-0.628319);
  vec2 q = length(uv)*vec2(sin(a),cos(a));
  vec2 tip = vec2(0.0,0.68);
  vec2 v = p_valley*vec2(0.587785,0.809017)-tip;
  vec2 h = q-tip;
  float d = length(h-v*clamp(dot(h,v)/dot(v,v),0.0,1.0))*sign(v.x*h.y-v.y*h.x);
  vec3 facet = mix(c0,c1,smoothstep(-0.25,0.4,uv.y));
  facet = mix(facet,c2,0.68*fillw(d+0.17,0.14));
  return vec4(inked(facet,d),max(fillw(d,0.33),0.39*EDGE*halo(max(d,0.0),0.17)));
}`,
});
