import { defineShape } from '../core/define.ts';

export const raceSilk = defineShape({
  name: 'race-silk',
  about: 'Bias stripes, a checked fly hem and travelling folds on a rectangular starter flag.',
  params: { angle: 1.5, span: 1.3, hoist: 1, phase: 0, ripple: 0.08, bands: 3, lag: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 staff = vec2(cos(p_angle), sin(p_angle));
    vec2 fly = vec2(staff.y, -staff.x);
    float x = dot(uv, fly) / p_span + 0.5;
    float billow = sin(8.4*x - p_phase);
    float fold = cos(8.4*x - p_phase);
    float y = (dot(uv, staff) - x * (p_ripple*billow + p_lag*x)) / p_hoist + 0.5;
    float end = 1.0 - 0.034*sin(4.6*y + p_phase) - 0.035*(y-0.5);
    float d = max(max(-x,x-end)*p_span, (abs(y-0.5)-0.5)*p_hoist);
    float weave = x + 0.21*(y-0.5) + 0.026*x*billow;
    float stripe = abs(fract(weave*p_bands + 0.25)-0.5) - 0.245;
    float aa = max(0.012,PIXEL*0.18);
    vec3 cloth = mix(c0, 0.53*c1, smoothstep(-aa,aa,stripe));
    float trim = (end-x)*p_span / p_hoist;
    float check = mod(floor(trim*9.0)+floor(y*9.0),2.0);
    if (trim < 0.2222) cloth = mix(c2,0.34*c1,check);
    if (abs(trim-0.2222)<0.017 || abs(y-0.5)>0.46 || x<0.054) cloth = c2;
    float light = 0.78 + 0.2*fold + 0.09*y;
    cloth = mix(cloth*light, c2, 0.16*smoothstep(0.82,1.0,fold));
    return vec4(inked(cloth,d*1.8),fillw(d,0.12));
  }`,
});

export const raceSprinter = defineShape({
  name: 'race-sprinter',
  about: 'Side-on track athlete leaning out of the blocks into alternate strides.',
  params: { stride: 0, push: 0 },
  glsl: `float limb(vec2 p, vec2 a, vec2 b, float r) {
    vec2 v = b-a;
    return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0))-r;
  }
  vec4 shape(vec2 uv) {
    float run = p_push;
    vec2 hip = vec2(-0.09,-0.17+0.12*run);
    vec2 neck = hip + vec2(0.42-0.21*run,0.18+0.23*run);
    float shirt = limb(uv,hip,neck,0.126);
    float head = length(uv-neck-vec2(0.104,0.169))-0.141;
    float d = min(head,shirt);
    vec3 paint = mix(c0,c2,step(head,shirt));
    for (int i=0;i<2;i++) {
      float side = float(i)*2.0-1.0;
      float s = side*mix(0.78,sin(p_stride),run);
      float lift = run*max(0.0,side*cos(p_stride));
      vec2 knee = hip+vec2(0.09+0.335*s,-0.32+0.16*s+0.13*lift);
      vec2 foot = knee+vec2(-0.23+0.25*s,-0.27-0.125*s+0.24*lift);
      vec2 elbow = neck+vec2(-0.115-0.265*s,-0.23+0.06*s);
      vec2 hand = elbow+vec2(0.19-0.08*s,-0.03-0.24*s);
      float leg = min(limb(uv,hip,knee,0.084),limb(uv,knee,foot,0.062));
      float arm = min(limb(uv,neck,elbow,0.062),limb(uv,elbow,hand,0.052));
      float limbs = min(arm,leg);
      if (limbs < d) paint = mix(c1,c0,float(i)*0.7);
      d = min(d,limbs);
      float shoe = limb(uv,foot,foot+vec2(0.14,0.01),0.055);
      if (shoe < d) paint = c2;
      d = min(d,shoe);
    }
    return vec4(inked(paint,2.5*d),fillw(d,0.1));
  }`,
});
