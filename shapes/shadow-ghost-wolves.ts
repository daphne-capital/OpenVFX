import { defineShape } from '../core/define.ts';

// The paws are on y = 0. Invert the ground projection before posing the animal,
// so the shadow inherits even the bends of the hocks and the sweep of the brush.
export const ghostWolf = defineShape({
  name: 'ghost-wolf',
  about: 'A running wolf in profile, with a two-tone ruff and a sheared cast silhouette.',
  params: { phase: 0, stride: 1, cast: 0, slant: 0, mist: 0.5 },
  glsl: `float tuft(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 axis = b - a;
  float t = clamp(dot(q-a,axis)/dot(axis,axis),0.0,1.0);
  return length(q-a-axis*t)-mix(r,tip,t);
}
float paw(vec2 q, vec2 hip, float phase, float bend, float stride) {
  float swing = stride*sin(phase);
  float lift = stride*max(0.0,cos(phase));
  vec2 foot = vec2(hip.x+0.24*swing,0.038+0.17*lift);
  vec2 joint = mix(hip,foot,0.57)+vec2(-bend*(0.07+0.09*lift),0.0);
  vec2 knee = mix(hip,joint,0.50)+vec2(bend*0.072,0.0);
  float d = tuft(q,hip,knee,0.103,0.066);
  d = min(d,tuft(q,knee,joint,0.065,0.042));
  d = min(d,tuft(q,joint,foot,0.043,0.027));
  return min(d,tuft(q,foot,foot+vec2(0.068,-0.007),0.037,0.029));
}
vec4 shape(vec2 uv) {
  float h = 0.65 + uv.y*(1.0-2.0*p_cast)*0.83;
  vec2 q = vec2(uv.x*(1.21+0.65*p_slant)+(h-0.65)*p_slant,h);
  float bob = 0.043*p_stride*sin(2.0*p_phase-0.8);
  vec2 hip = vec2(-0.315,0.53+bob);
  vec2 chest = vec2(0.302,0.57+bob);
  float nearLeg = min(paw(q,hip,p_phase,1.0,p_stride),paw(q,chest,p_phase+2.60,-1.0,p_stride));
  float farLeg = min(paw(q,hip+vec2(0.053,0.0),p_phase+3.14,1.0,p_stride),paw(q,chest+vec2(0.041,0.0),p_phase+5.74,-1.0,p_stride));
  q.y -= bob;
  float wave = sin(p_phase+0.7)*0.083*p_stride;
  vec2 brush = vec2(-0.70,0.41+wave);
  float tail = tuft(q,vec2(-0.37,0.61),brush,0.069,0.105);
  tail = min(tail,tuft(q,brush,vec2(-0.995,0.39+wave*1.7),0.104,0.004));
  tail = min(tail,tuft(q,brush,vec2(-0.90,0.26+wave*1.5),0.076,0.001));
  float torso = tuft(q,vec2(-0.31,0.56),vec2(0.29,0.59),0.157,0.202);
  torso = min(torso,tuft(q,vec2(-0.31,0.54),vec2(-0.24,0.57),0.18,0.14));
  float mane = tuft(q,vec2(0.29,0.61),vec2(0.555,0.91),0.219,0.145);
  mane = min(mane,tuft(q,vec2(0.419,0.84),vec2(0.067,0.745),0.13,0.002));
  mane = min(mane,tuft(q,vec2(0.475,0.90),vec2(0.224,0.90),0.09,0.003));
  mane = min(mane,tuft(q,vec2(0.477,0.73),vec2(0.48,0.47),0.104,0.002));
  vec2 face = q-vec2(0.59,0.91+0.018*sin(p_phase));
  float head = tuft(face,vec2(-0.06,0.0),vec2(0.064,0.016),0.142,0.112);
  head = min(head,tuft(face,vec2(0.038,0.069),vec2(0.085,0.24),0.064,0.004));
  head = min(head,tuft(face,vec2(-0.067,0.081),vec2(-0.139,0.26),0.078,0.002));
  head = min(head,tuft(face,vec2(0.076,-0.018),vec2(0.288,0.033),0.083,0.043));
  head = min(head,tuft(face,vec2(0.055,-0.068),vec2(0.251,-0.05),0.046,0.019));
  float body = min(min(tail,torso),min(head,mane));
  float d = min(body,min(nearLeg,farLeg));
  float rim = 1.0-smoothstep(0.004,0.039,abs(d));
  if (p_cast > 0.5) {
    vec3 shade = mix(c0*0.34,c1,0.038+0.066*h+0.19*rim);
    return vec4(inked(shade,d*2.4),fillw(d,0.18)*(1.0-EDGE*0.09*h));
  }
  float crest = q.y-0.62-0.065*sin(6.0*q.x+p_phase);
  float mantle = smoothstep(-0.045,0.025,crest);
  vec3 coat = mix(c1,c0,0.22+0.78*mantle);
  if (farLeg < min(nearLeg,body)) coat = c1*0.66;
  float bib = tuft(face,vec2(0.026,-0.066),vec2(-0.156,-0.313),0.057,0.003);
  bib = min(bib,tuft(face,vec2(0.055,-0.064),vec2(-0.157,-0.11),0.047,0.003));
  float streak = tuft(q,vec2(0.27,0.627),vec2(-0.32,0.522),0.105,0.022);
  coat = mix(coat,c2,fillw(min(bib,streak),0.09));
  float silver = smoothstep(0.27,0.52,-q.x) + 0.58*smoothstep(0.68,0.84,q.y);
  coat = mix(coat,c2,clamp(silver,0.0,1.0)*0.82);
  coat = mix(coat,c0*(1.0+0.65*EDGE),0.89*rim);
  float eye = tuft(face,vec2(0.021,0.055),vec2(0.108,0.023),0.019,0.031);
  coat = mix(coat,c1*0.24,fillw(eye-0.018,0.09));
  coat = mix(coat,c2*1.55,fillw(eye,0.05));
  coat = mix(coat,c1*0.25,fillw(length(face-vec2(0.294,0.049))-0.039,0.08));
  float haze = EDGE*p_mist;
  float a = fillw(d,0.16)*(1.0-haze*(1.0-rim)*0.58);
  return vec4(inked(coat,d*2.3),max(a,haze*0.56*halo(max(d,0.0),0.084)));
}`,
});

export const wolfMist = defineShape({
  name: 'wolf-mist',
  about: 'A pool of wind-combed light behind a moving shadow.',
  params: { phase: 0, mist: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float ripple = sin(uv.x*8.0+p_phase)*0.053;
  float d = length(vec2(uv.x,uv.y+ripple))-0.83;
  float pool = max(0.0,1.0-length(uv));
  float wisp = abs(uv.y+0.54+ripple)-0.046*pool;
  vec3 fog = mix(mix(c1,c2,0.53),c0,pool);
  if (EDGE < 0.2) {
    float arc = abs(uv.y+0.48+ripple)-max(PIXEL*0.56,0.052*p_mist)*(1.0-uv.x*uv.x);
    return vec4(mix(c1,c0,p_mist),fillw(max(arc,d),0.08));
  }
  return vec4(fog, p_mist*(0.68*pool+0.28*fillw(max(wisp,d),0.13)));
}`,
});
