import { defineShape } from '../core/define.ts';

export const sunlitBank = defineShape({
  name: 'sunlit-bank',
  about: 'A low shelf of vapour with rounded turrets, a silver lining and a shaded underside.',
  params: { billow: 0.5, phase: 0, seed: 0 },
  glsl: `float joinBank(float a, float b) {
  float h = max(0.0, 0.09 - abs(a-b));
  return min(a,b) - h*h / 0.36;
}
float bankLobe(vec2 q, vec2 centre, vec2 radius) {
  return (length((q-centre)/radius)-1.0) * min(radius.x,radius.y);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.55);
  float tilt = p_seed - 0.5;
  float turn = 6.2831853 * p_phase;
  vec2 roll = vec2(cos(turn), sin(turn));
  vec2 grain = q*6.0 + vec2(p_seed*18.0, 4.0) + roll*0.36;
  float mist = vnoise(grain) * 0.66 + vnoise(grain*2.3) * 0.34;
  q.y += (mist-0.5) * 0.095;
  float d = bankLobe(q,vec2(0.0,-0.134),vec2(0.82,0.118));
  d = joinBank(d,bankLobe(q,vec2(-0.49,-0.063),vec2(0.22,0.137+0.07*p_seed)));
  d = joinBank(d,bankLobe(q,vec2(0.45,-0.045),vec2(0.219,0.19-tilt*0.09)));
  d = joinBank(d,bankLobe(q,vec2(-0.24,0.012),vec2(0.24,0.218-tilt*0.15)));
  float crown = bankLobe(q,vec2(0.088+tilt*0.27,0.061),vec2(0.30,0.175+0.18*p_billow+0.018*roll.x));
  d = joinBank(d,crown);
  float light = smoothstep(-0.24,0.16,q.y + 0.16*(mist-0.5));
  float lip = smoothstep(-0.115,-0.012,d) * smoothstep(-0.13,0.125,q.y);
  float bounce = smoothstep(-0.21,0.11,q.y - 0.08 - 0.12*cos(11.0*q.x+tilt));
  if (EDGE < 0.2) {
    light = 0.22 + 0.78*step(0.38,light);
    lip = step(0.54,lip);
    bounce = step(0.51,bounce);
  }
  vec3 col = mix(c1,c0,light);
  col = mix(col,c2,clamp(lip*0.88 + bounce*0.48,0.0,1.0));
  float a = fillw(d,0.72);
  if (EDGE > 0.2) a = mix(a,halo(max(d+0.045,0.0),0.105),0.44) * (0.84+0.16*mist);
  return vec4(inked(col,d),a);
}`,
});

export const cloudSunbeams = defineShape({
  name: 'cloud-sunbeams',
  about: 'A fan of spreading light shafts broken by narrow gaps in the cloud cover.',
  params: { lean: 0.35, spread: 0.4, count: 5, phase: 0, reach: 0.65 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (0.82-uv.y)/1.7;
  float t = clamp(h,0.0,1.0);
  float sway = sin(6.2831853*p_phase);
  float x = uv.x - (0.45-t)*p_lean - 0.043*sway;
  float fan = 0.28 + 0.72*t;
  float a = 0.0;
  for (int i=0; i<8; ++i) {
    float enabled = 1.0-step(p_count,float(i));
    float f = float(i)/(p_count-1.0);
    float s = hash21(vec2(float(i),PLAY+1.0));
    float axis = (2.0*f-1.0)*p_spread*fan;
    float radius = (0.63+0.67*s)*p_spread*fan/p_count;
    float endAt = p_reach - 0.073 + 0.096*s + 0.014*sin(p_phase*6.2831853+float(i));
    float gap = abs(x-axis);
    if (EDGE > 0.2) {
      float shaft = halo(gap,radius*1.65) * (1.0-smoothstep(0.28,endAt,t));
      a += enabled * shaft * (0.36+0.42*s);
    } else {
      float tip = smoothstep(0.05,0.20,t)*(1.0-smoothstep(endAt-0.16,endAt+0.05,t));
      float cut = t - endAt + 0.32*(x-axis);
      a = max(a,enabled*fillw(max(gap-radius*tip*0.65,max(cut,0.09-t)),0.18));
    }
  }
  if (EDGE > 0.2) a *= smoothstep(0.0,0.22,h);
  vec3 col = mix(c0,c1,smoothstep(0.12,0.86,t));
  return vec4(col,clamp(a,0.0,1.0));
}`,
});
