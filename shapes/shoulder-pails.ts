import { defineShape } from '../core/define.ts';

export const porter = defineShape({
  name: 'pail-porter',
  about: 'Side-on walker with bent knees, a belted tunic, a broad hat and one hand bracing the pole.',
  params: { stride: 0.3, stepLift: 0.16, gait: 0, bob: 0, brace: 0 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b) {
  vec2 ab = b-a;
  return length(q-a-ab*clamp(dot(q-a,ab)/dot(ab,ab),0.0,1.0));
}
float leg(vec2 q, float phase, float reach, float rise) {
  float lift = max(0.0,cos(phase));
  vec2 hip = vec2(-0.055,-0.18+p_bob);
  vec2 ankle = vec2(reach*sin(phase)-0.04,-0.82+rise*lift);
  vec2 knee = mix(hip,ankle,0.51)+vec2(0.06+0.15*lift,0.01);
  float thigh = limb(q,hip,knee)-0.078;
  float shin = limb(q,knee,ankle)-0.052;
  float shoe = limb(q,ankle-vec2(0.015,0.02),ankle+vec2(0.113,-0.038))-0.049;
  return min(shoe,min(thigh,shin));
}
vec4 shape(vec2 uv) {
  float back = leg(uv,p_gait+3.14159265,p_stride,p_stepLift);
  float front = leg(uv,p_gait,p_stride,p_stepLift);
  vec3 col = mix(c1,c0,fillw(front,0.09));
  float d = min(back,front);
  vec2 q = uv-vec2(0.0,p_bob);
  float waist = q.x-0.14*q.y;
  float coat = max(abs(waist+0.04)-0.135-0.2*abs(q.y-0.07),abs(q.y-0.06)-0.26);
  float neck = limb(q,vec2(0.055,0.29),vec2(0.10,0.55))-0.072;
  float face = length((q-vec2(0.112,0.58))*vec2(1.0,0.92))-0.143;
  float nose = length(q-vec2(0.244,0.562))-0.037;
  float hair = max(face,q.x+0.4*(q.y-0.6)-0.065);
  float head = min(neck,min(face,nose));
  col = mix(col,mix(c2,c1,fillw(hair,0.14)),fillw(head,0.14));
  col = mix(col,c1,fillw(length(q-vec2(0.196,0.59))-0.021,0.04));
  float brim = abs(q.y-0.703+0.07*q.x);
  float hat = max(abs(q.x-0.075)*0.55+q.y-0.885,0.675-q.y-0.07*q.x);
  float band = max(brim-0.03,abs(q.x-0.075)-0.355);
  col = mix(col,mix(c2,c1,fillw(band,0.05)),fillw(min(hat,band),0.2));
  d = min(d,min(head,min(hat,band)));
  float belt = abs(q.y+0.038+0.09*q.x)-0.038;
  col = mix(col,mix(c0,c2,fillw(belt,0.05)),fillw(coat,0.2));
  d = min(d,coat);
  vec2 hand = vec2(0.348,0.378+p_brace);
  vec2 elbow = vec2(0.194,0.14);
  float sleeve = limb(q,vec2(0.0,0.287),elbow)-0.083;
  float arm = limb(q,elbow,hand)-0.047;
  float cuff = length(q-hand)-0.067;
  col = mix(col,c1,fillw(min(sleeve,arm),0.09));
  col = mix(col,c2,fillw(cuff,0.08));
  d = min(d,min(cuff,min(sleeve,arm)));
  return vec4(inked(col,d*2.8),fillw(d,0.12));
}`,
});

export const stavePail = defineShape({
  name: 'stave-pail',
  about: 'Tapered stave bucket with hoop bands, an elliptical lip and a shifting reflection.',
  params: { slosh: 0, bands: 2 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y+0.1*x*x;
  float side = abs(x)-0.68-0.125*y;
  float body = max(side,max(y-0.57,-0.72-y));
  float rim = length(vec2(x, (uv.y-0.52)*3.65))-0.835;
  float d = min(body,rim/3.65);
  float stave = abs(fract((x/(0.68+0.125*y)+1.0)*2.5)-0.5);
  vec3 col = mix(c1,c0,0.30+0.7*fillw(x+0.1,0.15));
  col = mix(col,c1,fillw(0.43-stave,0.08)*0.63);
  float hoop = abs(fract((y+0.605)*(p_bands-1.0)/0.86+0.5)-0.5)*0.86/(p_bands-1.0);
  col = mix(col,c2,fillw(hoop-0.06,0.09));
  col = mix(col,c1,fillw(rim/3.65,0.16));
  float pool = length(vec2(x,(uv.y-0.517-p_slosh*x)*5.8))-0.695;
  col = mix(col,c2,fillw(pool/5.8,0.12));
  float gleam = length(vec2(x+0.23+p_slosh,8.0*(uv.y-0.55-p_slosh*x)))-0.245;
  col = mix(col,c0,fillw(gleam/8.0,0.04));
  return vec4(inked(col,d*1.4),fillw(d,0.35));
}`,
});
