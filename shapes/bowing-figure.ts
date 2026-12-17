import { defineShape } from '../core/define.ts';

export const bowingFigure = defineShape({
  name: 'bowing-figure',
  about: 'A performer in profile, or the same pose projected onto the floor from the ankles.',
  params: { cast: 0, angle: 0, reach: 1, build: 1, vanish: 0, tilt: 0 },
  glsl: `
float limb(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 line = b - a;
  float t = clamp(dot(q-a,line)/dot(line,line),0.0,1.0);
  return length(q-a-line*t)-mix(r,tip,t);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE + vec2(0.49,1.33);
  if (p_cast > 0.5) {
    q = uv * SIZE + vec2(1.24,-0.64);
    q.y /= -0.46;
    q.x = q.x / mix(1.0,p_reach,smoothstep(0.0,1.0,q.y)) - q.y * p_tilt;
  }
  float bend = sin(p_angle);
  vec2 hip = vec2(-0.18*bend,1.28-0.045*bend);
  vec2 axis = vec2(bend,cos(p_angle));
  vec2 front = vec2(axis.y,-axis.x);
  vec2 shoulder = hip + 0.78 * axis;
  vec2 local = vec2(dot(q-hip,front), dot(q-hip,axis));
  float w = p_build;
  float farLeg = limb(q,hip,vec2(-0.155,0.12),0.15*w,0.078*w);
  farLeg = min(farLeg,limb(q,vec2(-0.18,0.08),vec2(-0.005,0.07),0.078,0.064));
  float nearLeg = limb(q,hip,vec2(0.09,0.12),0.15*w,0.08*w);
  nearLeg = min(nearLeg,limb(q,vec2(0.07,0.08),vec2(0.27,0.07),0.08,0.065));
  float jacket = limb(q,hip,shoulder,0.16*w,0.21*w);
  float tail = limb(q,hip-0.11*w*front,hip-vec2(0.26+0.2*bend,0.43),0.128*w,0.014);
  float neck = limb(q,shoulder,shoulder+0.31*axis,0.11,0.09);
  vec2 skull = local-vec2(0.058+0.06*bend,1.18);
  float head = length(skull*vec2(1.07,0.91))-0.215;
  head = min(head,limb(skull,vec2(0.14,0.05),vec2(0.226,-0.045),0.055,0.022));
  head = min(head,limb(skull,vec2(0.05,-0.08),vec2(0.13,-0.185),0.125,0.062));
  float hair = length((skull-vec2(-0.049,0.085))*vec2(0.89,1.08))-0.207;
  vec2 elbow = shoulder-0.37*axis-0.21*front;
  vec2 wrist = hip+0.33*axis+0.21*front;
  float sleeve = min(limb(q,shoulder,elbow,0.129*w,0.095*w),limb(q,elbow,wrist,0.096*w,0.072*w));
  float hand = limb(q,wrist,wrist+0.12*axis+0.014*front,0.069,0.052);
  float body = min(min(nearLeg,farLeg),min(min(jacket,tail),neck));
  float d = min(body,min(min(hair,head),min(sleeve,hand)));
  vec3 col = mix(c1,c0,step(nearLeg,farLeg)*step(nearLeg,0.0));
  if (jacket < 0.0 || neck < 0.0) col = local.x > 0.07*w ? c2 : c0;
  if (head < 0.0) col = c2;
  if (hair < 0.0) col = c1;
  if (sleeve < 0.0) col = c1;
  if (hand < 0.0) col = c2;
  if (p_cast > 0.5) col = mix(c0,c1,0.045*q.y);
  float erosion = 0.48*p_vanish*p_vanish;
  d += erosion*(0.64+0.5*vnoise(q*12.0+PLAY*12.0));
  float edge = d * (p_cast > 0.5 ? 0.5 : 0.76);
  return vec4(inked(col,edge*3.4),fillw(edge,0.092));
}`,
});
