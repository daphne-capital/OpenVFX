import { defineShape } from '../core/define.ts';

// The cabinet stays square to the viewer. On each leaf x runs from the hinge to the pull;
// the free end projects both farther down and a little closer than the hinge.
export const mirrorDoor = defineShape({
  name: 'mirror-door',
  about: 'Bevelled mirror on a side hinge, its illuminated recess and the fan of reflected light.',
  params: { layer: 0, angle: 0, other: 0, span: 0.4, paired: 0, bevel: 0.04, gleam: 0.1, fan: 0.14, tilt: 0, shine: 1, shutter: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float w = p_span;
  float twin = p_paired;
  float a = twin > 0.5 && uv.x > 0.0 && p_layer > 0.5 ? p_other : p_angle;
  float hinge = w - 0.022;
  float run = hinge * (2.0 - twin);
  float depth = sin(a);
  float span = run * cos(a);
  float x = twin > 0.5 ? -abs(uv.x) : uv.x;
  float t = (x + hinge) / span;
  float z = depth * t * run;
  float y = (uv.y + 0.13*z) / max(0.55, 1.0 + 0.32*z);
  float rim = max(abs(uv.x)-w, abs(uv.y)-0.614);
  if (p_layer < 0.5) {
    float well = rim + 0.052;
    float ledge = abs(abs(uv.y+0.028)-0.187) - 0.016;
    float lit = (0.24 + 0.76*depth) * (0.42 + 0.5*uv.y + 0.26*uv.x/w);
    vec3 back = mix(c0*0.35, c1, clamp(lit, 0.0, 1.0));
    back = mix(back, c0*0.28, fillw(ledge-0.026, 0.12));
    back = mix(back, mix(c0,c2,0.55), fillw(ledge, 0.1));
    back = mix(back, c2, fillw(abs(uv.y-0.516)-0.023,0.08)*depth);
    vec3 lip = mix(c0*0.55, c1, fillw(abs(rim+0.026)-0.012,0.08));
    return vec4(inked(mix(lip,back,fillw(well,0.1)),rim*2.0),fillw(rim,0.11));
  }
  float edge = max(abs(t-0.5)-0.495,(abs(y)-0.594)/run);
  float face = max((abs(t-0.5)-0.495)*run,abs(y)-0.594);
  float inside = face + p_bevel;
  float stripe = (t-0.19-0.6*depth) - y*0.63 + p_tilt;
  if (p_layer < 1.5) {
    float band = fillw(abs(stripe)-p_gleam,0.12);
    float echo = fillw(abs(stripe-p_gleam-0.094)-p_gleam*0.24,0.07);
    float shade = clamp(0.47 + y*0.52 - t*0.22 + 0.26*depth,0.0,1.0);
    vec3 glass = mix(c0*0.62,c1,shade);
    glass = mix(glass, c2, (band*0.78+echo*0.55)*p_shine);
    vec3 trim = mix(c0*0.46,c1,fillw(abs(face+p_bevel*0.45)-p_bevel*0.26,0.07));
    trim = mix(trim,c2,fillw(abs(inside)-0.007,0.045)*0.64);
    vec3 paint = mix(trim,glass,fillw(inside,0.09));
    float pin = max(abs(t-0.04)*run-0.021,abs(abs(y)-0.404)-0.066);
    paint = mix(paint,c2,fillw(pin,0.05));
    float pull = length(vec2((t-0.82)*run,y+0.055))-min(0.045,run*0.085);
    paint = mix(paint,c0*0.28,fillw(pull-0.013,0.08));
    paint = mix(paint,mix(c1,c2,0.8),fillw(pull,0.07));
    return vec4(inked(paint,face*2.4),fillw(edge*min(run,span),0.08));
  }
  // The hotspot remains on the broad diagonal reflection as the glass turns.
  float spot = 0.27 + 0.55*depth - p_tilt;
  float sy = (spot-0.19-0.6*depth)/0.63;
  float dz = depth * spot * run;
  vec2 v = vec2(x + hinge - spot*span, uv.y - sy*(1.0+0.32*dz) + 0.13*dz);
  if (p_shutter < 0.005) return vec4(0.0);
  v /= max(0.005,p_shutter);
  if (twin > 0.5) v.x = -v.x;
  if (p_layer < 2.5) {
    float reach = twin > 0.5 ? 0.94 - hinge + spot*span : 0.94 + hinge - spot*span;
    float f = clamp(v.x/reach,0.0,1.0);
    float crossRay = abs(v.y-v.x*(0.55-0.99*depth));
    float d = max(max(-v.x,v.x-reach),crossRay - (0.012+p_fan*f)*(1.0-0.36*f));
    float body = fillw(d,0.15);
    float hot = 1.0-smoothstep(0.0,0.02+p_fan*f,crossRay);
    vec3 ray = mix(mix(c0,c1,hot),c2,0.6*f);
    float fade = 1.0-smoothstep(0.36,1.0,f);
    if (EDGE < 0.2) {
      float tip = smoothstep(0.47,1.0,f)*(p_fan*0.68+0.015);
      return vec4(ray,fillw(d + tip,0.09));
    }
    return vec4(ray,fade*(body*(0.24+0.48*hot)+0.22*halo(max(0.0,d),0.075)));
  }
  vec2 q = abs(v) / vec2(0.115,0.168);
  float glint = (sqrt(q.x)+sqrt(q.y)-1.0)*0.1;
  float star = fillw(glint,0.075);
  return vec4(mix(c0,c1,star),max(star,EDGE*0.88*halo(length(v),0.18)));
}`,
});
