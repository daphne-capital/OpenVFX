import { defineShape } from '../core/index.ts';

// The wrist ends below the light. In the paired pose each thumb points inwards.
const pose = `
vec2 palmSpace(vec2 uv, float pair) {
  if (pair < 0.5) return uv;
  vec2 q = vec2(abs(uv.x) - 0.466, uv.y) / 0.71;
  return vec2(0.986*q.x - 0.166*q.y, 0.166*q.x + 0.986*q.y);
}`;

export const openPalm = defineShape({
  name: 'warm-open-palm',
  about: 'A hollowed palm with splayed fingertips, thumb pad and curved creases catching reflected light.',
  params: { pair: 0, spread: 1, warmth: 1, radius: 0.34, sweep: 0 },
  glsl: `${pose}
float finger(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 v = b - a;
  float t = clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0);
  return length(q - a - t*v) - mix(r, tip, t);
}
float joinPad(float a, float b, float k) {
  float h = max(k - abs(a-b), 0.0) / k;
  return min(a,b) - h*h*k*0.25;
}
vec4 shape(vec2 uv) {
  vec2 q = palmSpace(uv,p_pair);
  float s = p_spread;
  float d = length((q - vec2(0.012,-0.044))*vec2(1.0,0.78)) - 0.318;
  float wrist = finger(q,vec2(0.023,-0.25),vec2(0.07,-0.64),0.19,0.153);
  wrist = max(wrist,-q.y - 0.65 + 0.095*q.x);
  d = joinPad(d,wrist,0.112);
  float a = finger(q,vec2(-0.214,0.146),vec2(-0.218-0.115*s,0.65),0.091,0.065);
  float b = finger(q,vec2(-0.059,0.195),vec2(-0.063-0.035*s,0.786),0.093,0.068);
  float c = finger(q,vec2(0.102,0.186),vec2(0.112+0.06*s,0.696),0.087,0.064);
  float e = finger(q,vec2(0.242,0.101),vec2(0.244+0.137*s,0.502),0.075,0.055);
  float digits = min(min(a,b),min(c,e));
  d = joinPad(d,digits,0.048);
  float thumb = finger(q,vec2(-0.19,-0.202),vec2(-0.39,-0.022),0.135,0.094);
  thumb = joinPad(thumb,finger(q,vec2(-0.39,-0.022),vec2(-0.44-0.104*s,0.182),0.094,0.071),0.045);
  d = joinPad(d,thumb,0.085);
  float basin = length((q - vec2(p_sweep,0.014))*vec2(1.0,0.82));
  float bounce = 1.0 - smoothstep(0.02,p_radius*1.86,basin);
  float rim = 1.0-smoothstep(0.005,0.045,-d);
  float ridge = smoothstep(0.0,0.06,-digits)*(1.0-smoothstep(0.25,0.85,q.y));
  float fold = abs(q.y - 0.092 + 0.75*q.x*q.x + 0.185*q.x);
  float crease = min(fold,abs(length(q-vec2(-0.34,-0.21))-0.283));
  float lines = (1.0-smoothstep(0.004,0.014,crease))*(1.0-smoothstep(0.21,0.29,length(q)));
  float fromWrist = smoothstep(-0.35,0.42,q.y);
  vec3 shade = mix(c0,c2,fromWrist)*(0.46 + 0.19*ridge + 0.13*rim);
  vec3 skin = mix(shade,c1,0.12 + 0.08*rim);
  skin = mix(skin,c1,(0.18+0.8*p_warmth)*bounce);
  skin *= 1.0 - 0.36*lines;
  return vec4(inked(skin,d*1.7),fillw(d,0.10));
}`,
});

export const palmRadiance = defineShape({
  name: 'palm-radiance',
  about: 'Light spilling from the cup of a hand, with a small four-point glint over the brightest spot.',
  params: { pair: 0, radius: 0.34, sweep: 0, glint: 0, shine: 1 },
  glsl: `${pose}
vec4 shape(vec2 uv) {
  vec2 q = palmSpace(uv,p_pair) - vec2(p_sweep,0.014);
  float r = length(q*vec2(1.0,0.9));
  float w = p_radius;
  if (p_glint > 0.5) {
    vec2 v = abs(q)*vec2(1.28,0.91);
    float star = sqrt(v.x)+sqrt(v.y);
    float d = star*star - w*0.53*p_shine;
    return vec4(mix(c0,c1,0.68)*1.85,fillw(d,0.13));
  }
  float f = r / w;
  float strength = exp(-3.6*f*f)*(1.0-smoothstep(1.0,1.5,f));
  if (EDGE <= 0.2) strength = 1.0-smoothstep(0.52,0.54,f);
  vec3 col = mix(c0,c1,1.0-smoothstep(0.02,0.52,f));
  col = mix(col,c2,0.23*smoothstep(0.23,0.78,f));
  return vec4(col,strength);
}`,
});
