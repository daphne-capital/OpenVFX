import { defineShape } from '../core/define.ts';

// Local x runs from the wrist to the fingertips. The far hand presents its palm.
export const scrubHand = defineShape({
  name: 'scrub-hand',
  about: 'A cupped hand with a tapered wrist, separated fingertips and a bent thumb.',
  params: { side: 1, reach: 1, curl: 0 },
  glsl: `float scrubLine(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 v = b - a;
  float t = clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0);
  return length(q - a - t*v) - mix(r, tip, t);
}
float scrubJoin(float a, float b, float k) {
  float h = max(k - abs(a-b), 0.0);
  return min(a,b) - h*h*0.25/k;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x*p_side, uv.y);
  float wrist = max(scrubLine(q, vec2(-0.84,-0.025), vec2(-0.22,0.0), 0.244,0.195), -0.87-q.x+0.28*q.y*q.y);
  float palm = scrubLine(q, vec2(-0.24,0.0), vec2(0.135,0.0), 0.272,0.311);
  float d = scrubJoin(wrist, palm, 0.085);
  float nails = 1.0;
  float seam = 1.0;
  for (int i = 0; i < 4; i++) {
    float j = float(i);
    float y = 0.238 - j*0.158;
    float x = (0.775 - 0.062*(j-1.0)*(j-1.0))*p_reach;
    vec2 endPt = vec2(x, y*1.075 - p_curl*(x-0.32));
    float finger = scrubLine(q, vec2(0.185,y), endPt, 0.083, 0.071-0.003*j);
    d = scrubJoin(d, finger, 0.038);
    vec2 n = q - endPt + vec2(0.028,0.0);
    nails = min(nails, length(n*vec2(0.74,1.0))-0.042);
    if (i < 3) {
      seam = min(seam, scrubLine(q, vec2(0.228,y-0.078), endPt-vec2(0.015,0.085), 0.006,0.011));
    }
  }
  float thumb = scrubLine(q, vec2(-0.255,0.16), vec2(-0.024,0.405), 0.137,0.103);
  thumb = scrubJoin(thumb, scrubLine(q, vec2(-0.038,0.404), vec2(0.177,0.49-p_curl), 0.104,0.083), 0.032);
  d = scrubJoin(d,thumb,0.045);
  float crease = scrubLine(q,vec2(-0.385,-0.10),vec2(-0.405,0.122),0.004,0.010);
  crease = min(crease,scrubLine(q,vec2(-0.198,0.128),vec2(0.01,0.306),0.003,0.012));
  float shadow = 0.24 + 0.46*smoothstep(-0.12,0.0,d) + 0.26*smoothstep(0.1,0.31,-q.y);
  vec3 col = mix(c0,c1,clamp(shadow,0.0,1.0));
  col = mix(col,c1*0.46,fillw(min(seam,crease),0.045));
  if (p_side < 0.0) col = mix(col,mix(c0,c2,0.64),fillw(nails,0.07));
  return vec4(inked(col,1.84*d),fillw(d,0.135));
}`,
});

export const soapPearls = defineShape({
  name: 'scrub-soap-pearls',
  about: 'Interlocking froth with a scalloped edge, pearly lower rims and curved reflections.',
  params: { swell: 0, froth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float d = 2.0;
  float rim = 2.0;
  float shine = 2.0;
  for (int i = 0; i < 7; i++) {
    float j = float(i);
    float angle = j*2.4 + 0.45*PLAY;
    vec2 pt = vec2(cos(angle),sin(angle))*sqrt(j)*vec2(0.245,0.153);
    vec2 v = uv - pt - 0.038*vec2(sin(angle+p_swell),cos(2.0*angle+p_swell));
    float r = (0.31-0.018*j+0.037*sin(p_swell+j*3.0))*p_froth;
    float b = length(v)-r;
    d = min(d,b);
    rim = min(rim, max(abs(b+0.028)-0.016,-v.x*0.42+v.y+0.063));
    shine = min(shine, length(v+vec2(0.23,-0.31)*r)-0.51*r);
    shine = min(shine, max(abs(b+0.048)-0.029, v.x*0.46-v.y+0.09));
  }
  vec3 col = mix(c1,c0,0.12+0.46*smoothstep(-0.12,0.0,d)+0.18*fillw(rim,0.04));
  col = mix(col,c2,0.78*fillw(shine,0.045));
  col = mix(col,c0*0.48,0.83*smoothstep(-0.032,-0.008,d));
  return vec4(inked(col,2.0*d),fillw(d,0.115));
}`,
});
