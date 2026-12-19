import { defineShape } from '../core/index.ts';

// One exposure of a side-on runner. The hip is the pivot; the track is at y = -0.69.
export const stumblePose = defineShape({
  name: 'stumble-pose',
  about: 'A sprinter pitching onto an outstretched hand as the front toe catches.',
  params: { phase: 0, pitch: 1, reach: 1, weight: 1, fade: 0 },
  glsl: `
float limb(vec2 v, vec2 a, vec2 b, float r0, float r1) {
  vec2 e = b - a;
  float s = clamp(dot(v-a,e) / max(0.0001,dot(e,e)),0.0,1.0);
  return length(v-a-s*e) - mix(r0,r1,s)*p_weight;
}
vec2 joint(vec2 stride, vec2 plant, vec2 trip, vec2 brace, vec3 f) {
  return mix(mix(mix(stride,plant,f.x),trip,f.y),brace,f.z);
}
vec4 shape(vec2 uv) {
  float t = p_phase;
  float plant = smoothstep(0.0,0.31,t);
  float trip = smoothstep(0.31,0.62,t);
  float brace = smoothstep(0.62,1.0,t);
  vec3 f = vec3(plant,trip,brace);
  float a = 0.22 - 0.09*f.x + p_pitch*(0.64*f.y + 0.47*f.z);
  vec2 spine = vec2(sin(a),cos(a));
  vec2 front = vec2(spine.y,-spine.x);
  vec2 hip = vec2(0.0,0.01-0.08*f.x-0.065*f.y-0.16*f.z);
  vec2 shoulder = hip + 0.369*spine;
  vec2 head = shoulder + 0.211*spine + 0.046*front;
  vec2 knee = hip + joint(vec2(0.336,-0.105),vec2(0.239,-0.245),vec2(0.099,-0.31),vec2(0.276,-0.245),f);
  vec2 foot = joint(vec2(0.229,-0.426),vec2(0.306,-0.61),vec2(-0.146,-0.586),vec2(-0.074,-0.609),f);
  vec2 toe = foot + vec2(0.129,-0.035-0.046*f.y+0.05*f.z);
  vec2 backKnee = hip + joint(vec2(-0.248,-0.261),vec2(-0.251,-0.194),vec2(-0.321,-0.074),vec2(-0.35,0.069),f);
  vec2 heel = backKnee + joint(vec2(-0.326,-0.122),vec2(-0.206,0.26),vec2(-0.12,0.313),vec2(-0.24,0.237),f);
  vec2 elbow = shoulder + p_reach * joint(vec2(-0.206,-0.137),vec2(-0.135,-0.211),vec2(0.139,-0.199),vec2(0.225,-0.119),f);
  vec2 palm = elbow + p_reach * joint(vec2(0.178,-0.155),vec2(0.224,-0.023),vec2(0.232,0.077),vec2(0.174,-0.194),f);
  vec2 farElbow = shoulder + joint(vec2(0.175,-0.176),vec2(0.212,-0.113),vec2(-0.17,0.181),vec2(-0.237,0.084),f);
  vec2 fist = farElbow + p_reach * joint(vec2(0.167,0.175),vec2(0.095,0.219),vec2(-0.19,0.145),vec2(-0.201,0.151),f);

  float farSide = min(limb(uv,hip,backKnee,0.093,0.057),limb(uv,backKnee,heel,0.062,0.033));
  farSide = min(farSide,limb(uv,heel,heel+vec2(0.045,-0.119),0.045,0.035));
  farSide = min(farSide,min(limb(uv,shoulder,farElbow,0.061,0.041),limb(uv,farElbow,fist,0.045,0.031)));
  farSide = min(farSide,length(uv-fist)-0.049*p_weight);
  float body = min(limb(uv,hip,shoulder,0.094,0.123),limb(uv,shoulder,head,0.05,0.053));
  body = min(body,limb(uv,head+0.025*spine,head-0.064*spine+0.022*front,0.109,0.075));
  body = min(body,limb(uv,head,head+0.115*front-0.016*spine,0.049,0.018));
  float leg = min(limb(uv,hip,knee,0.106,0.064),limb(uv,knee,foot,0.067,0.035));
  float shoe = limb(uv,foot,toe,0.047,0.037);
  float arm = min(limb(uv,shoulder,elbow,0.074,0.048),limb(uv,elbow,palm,0.052,0.033));
  arm = min(arm,limb(uv,palm,palm+vec2(0.046,-0.037),0.048,0.029));
  float d = min(min(body,farSide),min(leg,min(shoe,arm)));
  vec3 paint = c1;
  if (body < 0.0) paint = c0;
  if (leg < 0.0) paint = mix(c1,c0,0.44);
  if (shoe < 0.0 || arm < 0.0 || (body < 0.0 && abs(dot(uv-head,spine)-0.028)<0.023)) paint = c2;
  float row = floor(uv.y * 16.0);
  float sweep = 0.5 + 0.34*uv.x + 0.27*(hash21(vec2(row,PLAY))-0.5);
  float cut = step(p_fade,sweep);
  return vec4(inked(paint,d*2.4),fillw(d,0.095)*cut);
}`,
});
