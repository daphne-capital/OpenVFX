import { defineShape } from '../core/define.ts';

// One local coordinate system keeps the fins on the bending spine. The water
// plane is projected back into this space so the nose breaks through first.
export const surfFish = defineShape({
  name: 'surf-fish',
  about: 'A backlit fish with swept fins, a forked tail and a luminous lateral line.',
  params: { bend: 0, fin: 1, depth: 0, slope: 0, rise: 1, aura: 0.5 },
  glsl: `float sail(vec2 p, vec2 a, vec2 b, float base, float bow) {
  vec2 axis = b - a;
  float len = length(axis);
  vec2 e = axis / len;
  vec2 q = p - a;
  float along = dot(q,e);
  float t = clamp(along / len, 0.0, 1.0);
  float side = dot(q,vec2(-e.y,e.x)) - bow * t * (1.0 - t);
  return max(abs(side) - base * (1.0-t*t), max(-along,along-len));
}
vec4 shape(vec2 uv) {
  vec2 local = uv * 1.4;
  float water = p_depth + local.x * p_slope + local.y * p_rise;
  float x = local.x;
  float flex = max(0.0,0.26-x);
  float y = local.y + 0.12*x*x - p_bend * flex * flex;
  vec2 q = vec2(x,y);
  float t = clamp((x + 0.55)/1.38,0.0,1.0);
  float halfBody = 0.116 + 0.178 * smoothstep(0.0,0.74,t);
  float body = (length(vec2((x-0.14)/0.69,y/halfBody))-1.0)*halfBody;
  float tail = min(sail(q,vec2(-0.44,0.0),vec2(-0.90,0.38*p_fin),0.086,0.16),
                   sail(q,vec2(-0.44,0.0),vec2(-0.87,-0.34*p_fin),0.080,-0.14));
  float back = sail(q,vec2(0.09,0.147),vec2(-0.29,0.48*p_fin),0.155,0.22);
  float fin = sail(q,vec2(0.27,-0.08),vec2(-0.14,-0.43*p_fin),0.106,-0.11);
  float d = min(min(body,tail),min(back,fin));
  vec3 pigment = mix(c1,c0,smoothstep(-0.06,0.16,y));
  pigment = mix(pigment,c2,0.77*smoothstep(0.05,0.18,-y));
  float stripe = abs(y-0.032+0.056*x*x)-0.023;
  pigment = mix(pigment,c2,fillw(max(stripe,x-0.40),0.07));
  float gill = abs(length((q-vec2(0.58,0.04))*vec2(0.9,1.0))-0.204)-0.012;
  pigment = mix(pigment,c2,fillw(max(gill,x-0.451),0.05));
  float ray = min(min(tail,back),fin);
  pigment = mix(pigment,mix(c0,c2,smoothstep(0.06,0.43,abs(y))),fillw(ray,0.09));
  pigment = mix(pigment,c2,0.68*smoothstep(-0.045,0.0,d));
  float eye = length(q-vec2(0.586,0.068));
  pigment = mix(pigment,c2,fillw(eye-0.070,0.08));
  pigment = mix(pigment,c1,fillw(eye-0.038,0.05));
  float skin = fillw(d,0.19);
  float mist = p_aura * halo(max(0.0,d),0.125);
  vec3 rgb = mix(c0,inked(pigment,d),skin);
  return vec4(rgb,max(skin,mist)*fillw(-water,0.09));
}`,
});
