import { defineShape } from '../core/define.ts';

export const settlingMoth = defineShape({
  name: 'settling-moth',
  about: 'A pair of swept forewings over scalloped fans, with a striped abdomen and comb antennae.',
  params: { spread: 1, fold: 0, ash: 1, shade: 0, spot: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float x = q.x / p_spread;
  float y = q.y + x * p_fold;
  vec2 w = vec2(x, y);
  float a = atan(y - 0.07, x + 0.001);
  float r = length(w - vec2(0.,0.07));
  float fringe = 0.012 * cos(25.0 * a);
  float hind = (length((w - vec2(0.32,-0.14)) / vec2(0.34,0.35)) - 1.0) * 0.34 + fringe;
  float top = y - 0.15 - 0.74*x + 0.51*x*x;
  float lower = -y - 0.04 - 0.42*x + 0.56*x*x;
  float tip = length((w - vec2(0.34,0.33)) * vec2(1.0,0.85)) - 0.59;
  float fore = max(max(top, lower), tip + fringe * 0.5);
  float d = min(fore,hind) * p_spread;
  float body = (length((q + vec2(0.0,0.10)) / vec2(0.094,0.41)) - 1.0) * 0.10;
  float head = length(q - vec2(0.,0.22)) - 0.105;
  float t = clamp((q.y - 0.26) / 0.34, 0.0, 1.0);
  float feeler = length(q - vec2(0.035 + t*(0.09+0.17*t),0.26+t*0.34))
    - max(0.013 + 0.024*sin(t*3.14)*(0.68+0.32*sin(t*53.0)),0.48*PIXEL);
  float insect = min(min(head,body),feeler);
  d = min(d,insect);
  if (p_shade > 0.5) {
    vec3 shadow = mix(c0,vec3(length(c0)*0.60),p_ash);
    return vec4(shadow * (1.0 + 0.68*EDGE), fillw(d,0.38));
  }
  vec3 base = mix(c0, vec3(length(c0)*0.60), p_ash);
  vec3 deep = mix(c1, vec3(length(c1)*0.29), p_ash);
  vec3 pale = mix(c2, vec3(length(c2)*0.80), p_ash);
  float wave = r + 0.022*sin(a*17.0) + 0.018*sin(a*9.);
  float band = abs(wave - (fore < 0.0 ? 0.68 : 0.50));
  vec3 wing = mix(base,deep,0.13+0.65*step(0.0,fore));
  wing = mix(wing,deep,fillw(band-0.073,0.08));
  wing = mix(wing,pale,fillw(abs(band-0.066)-0.033,0.05));
  float margin = min(-top,-tip);
  wing = mix(wing,pale,fillw(margin-0.055,0.07)*fillw(fore,0.05));
  wing = mix(wing,pale,0.36*fillw(abs(sin(a*14.0))-0.11,0.08));
  wing *= 0.88 + 0.12*hash21(floor(w*80.0));
  wing = mix(wing,deep,fillw(-fore-0.024,0.05)*fillw(fore-0.012,0.06));
  float eye = length((w - vec2(0.43,0.145))*vec2(1.0,1.14)) / p_spot;
  wing = mix(wing,deep,fillw(eye-0.119,0.10));
  wing = mix(wing,pale,fillw(eye-0.096,0.09));
  wing = mix(wing,deep,fillw(eye-0.049,0.06));
  vec3 fur = mix(deep,base,0.55*step(0.,cos(q.y*44.)));
  fur = mix(fur,pale,fillw(length((q-vec2(0.,0.095))*vec2(1.25,1.))-0.104,0.10));
  fur = mix(fur,pale,fillw(feeler,0.04));
  vec3 rgb = mix(wing,fur,fillw(insect,0.08));
  return vec4(inked(rgb,d*2.0),fillw(d,0.14));
}`,
});
