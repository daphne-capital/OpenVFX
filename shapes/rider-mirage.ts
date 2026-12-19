import { defineShape } from '../core/define.ts';

/** One mounted silhouette. Refraction displaces the whole outline, including the moving legs. */
export const mountedShade = defineShape({
  name: 'mounted-shade',
  about: 'A cloaked rider and a cantering horse seen through bands of hot air.',
  params: { gait: 0, air: 0, heat: 1, shade: 0.08 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b, float root, float tip) {
  vec2 v = b-a;
  float s = clamp(dot(q-a,v) / max(dot(v,v),0.0001),0.0,1.0);
  return length(q-a-s*v)-mix(root,tip,s);
}
float oval(vec2 q, vec2 center, vec2 radii) {
  return (length((q-center)/radii)-1.0)*min(radii.x,radii.y);
}
vec4 shape(vec2 uv) {
  float t = p_gait;
  float low = 1.0-smoothstep(-0.65,0.45,uv.y);
  float air = p_air + uv.x*1.5;
  float ripple = sin(uv.y*26.0-air) + 0.53*sin(uv.y*53.0-1.7*air);
  vec2 q = uv;
  q.x += p_heat*(0.009+0.026*low)*ripple;
  q.y += p_heat*0.009*sin(9.0*uv.x+air+uv.y*12.0);
  float lift = 0.032*cos(t*2.0);
  q.y -= lift;
  float d = oval(q, vec2(-0.05,-0.12), vec2(0.445,0.18));
  d = min(d,oval(q,vec2(-0.34,-0.11),vec2(0.175,0.181)));
  d = min(d,oval(q,vec2(0.27,-0.135),vec2(0.16,0.189)));
  // Neck, poll, sloping nose and two pointed ears.
  vec2 poll = vec2(0.47,0.215+0.031*sin(t));
  vec2 nose = poll+vec2(0.222,-0.16);
  d = min(d,limb(q,vec2(0.245,-0.067),poll,0.168,0.099));
  d = min(d,limb(q,poll,nose,0.106,0.063));
  d = min(d,limb(q,poll,poll+vec2(-0.035,0.179),0.041,0.005));
  d = min(d,limb(q,poll,poll+vec2(0.078,0.161),0.039,0.005));
  d = min(d,limb(q,vec2(-0.43,-0.07),vec2(-0.63,-0.16),0.064,0.077));
  d = min(d,limb(q,vec2(-0.63,-0.16),vec2(-0.86,-0.235+0.095*sin(t)),0.079,0.008));
  for (int i=0; i<4; i++) {
    float side = i<2 ? -1.0 : 1.0;
    float stride = t+float(i)*3.141593+0.86*side;
    vec2 hip = vec2(0.30*side-0.03,-0.17);
    vec2 knee = hip+vec2(0.135*sin(stride)+0.05*side,-0.267+0.068*cos(stride));
    vec2 foot = hip+vec2(0.265*sin(stride-0.54),-0.574-lift+0.17*max(0.0,cos(stride)));
    d = min(d,limb(q,hip,knee,0.088,0.038));
    d = min(d,limb(q,knee,foot,0.048,0.037));
    d = min(d,limb(q,foot,foot+vec2(0.046,-0.021),0.036,0.024));
  }
  vec2 shoulder = vec2(-0.036+0.028*sin(t),0.396+0.028*cos(t*2.0+0.8));
  vec2 head = shoulder+vec2(0.044,0.163);
  vec2 fist = vec2(0.233,0.176+0.026*sin(t));
  d = min(d,limb(q,vec2(-0.113,0.0),shoulder,0.127,0.104));
  d = min(d,limb(q,shoulder,head,0.062,0.055));
  d = min(d,oval(q,head,vec2(0.098,0.122)));
  d = min(d,oval(q,head+vec2(0.0,0.057),vec2(0.18,0.025)));
  d = min(d,limb(q,shoulder,vec2(0.063,0.194),0.061,0.046));
  d = min(d,limb(q,vec2(0.063,0.194),fist,0.045,0.036));
  d = min(d,limb(q,fist,nose,0.012,0.01));
  vec2 cape = vec2(-0.598,0.141+0.064*sin(t+0.7));
  d = min(d,limb(q,shoulder-vec2(0.061,0.079),cape,0.119,0.012));
  d = min(d,limb(q,vec2(-0.14,0.235),cape+vec2(0.083,-0.087),0.125,0.008));
  float blur = p_heat*(0.014+0.047*low)*(0.78+0.23*ripple);
  float coverage = fillw(d,0.12);
  if (EDGE>0.2) coverage = mix(coverage,1.0-smoothstep(-blur,blur+0.001,d),0.73);
  float rim = smoothstep(-0.038,0.006,d);
  vec3 body = mix(c0,c1,low*0.67)*p_shade;
  vec3 tint = mix(body,c2,rim*(0.24+0.32*low));
  return vec4(inked(tint,d*3.0),coverage);
}`,
});

export const mirageBank = defineShape({
  name: 'mirage-bank',
  about: 'A low pool of backlight with a trembling horizon and torn ends.',
  params: { air: 0, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y += 0.034*sin(11.0*q.x+p_air*0.43)+0.021*sin(21.0*q.x-p_air*0.3);
  q.x += p_heat*0.027*sin(q.y*32.0-p_air);
  float band = sin(q.y*39.0-p_air*0.8+sin(5.0*q.x))+0.55*sin(q.y*73.0-p_air);
  float d = length(q*vec2(1.06,1.14))-0.92 + (0.024+0.052*abs(q.x))*band;
  float horizon = 1.0-smoothstep(0.0,0.55,abs(q.y+0.32+0.056*band));
  vec3 sky = mix(c1,c0,smoothstep(-0.81,0.52,q.y));
  sky = mix(sky,c2,horizon*0.82);
  float a = fillw(d,0.35);
  if (EDGE>0.2) a *= 1.0-smoothstep(0.31,0.94,d+0.92);
  return vec4(inked(sky,d*2.0),a);
}`,
});
