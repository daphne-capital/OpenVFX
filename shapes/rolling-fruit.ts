import { defineShape } from '../core/define.ts';

// Rotate the dimple and the flecks with the skin, but keep the window reflection still.
export const rollingApple = defineShape({
  name: 'rolling-apple',
  about: 'A two-lobed apple with a sunken crown, waxy cheek and little freckles.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.13;
  float a = cos(p_turn), b = sin(p_turn);
  vec2 v = vec2(a*q.x - b*q.y, b*q.x + a*q.y);
  float notch = exp(-19.0*v.x*v.x);
  vec2 pear = vec2(v.x * (1.0 - 0.115*v.y), v.y * (1.02 + notch * (0.13 + 0.065*v.y)));
  float d = length(pear) - 0.985;
  float sun = dot(q, vec2(-0.55, 0.76));
  float shade = smoothstep(0.02, 0.84, -sun + 0.28*dot(q,q));
  vec3 flesh = mix(c0, c1 * 0.56, shade);
  flesh = mix(flesh, c2, 0.48*smoothstep(0.24, 0.82, sun));
  float rim = fillw(abs(d+0.105)-0.038, 0.08) * smoothstep(0.35, 0.84, -sun);
  flesh = mix(flesh, c0, rim * 0.7);
  float cheek = length((q + vec2(0.04, -0.02)) * vec2(1.03,1.0));
  float shine = fillw(abs(cheek - 0.665) - 0.070, 0.14) * smoothstep(0.51, 0.59, sun);
  float spot = length(q - vec2(-0.645, 0.105)) - 0.078;
  float flecks = min(length(v - vec2(0.36,-0.39))-0.044, length(v - vec2(0.49,-0.24))-0.033);
  flesh = mix(flesh, c2, 0.75*fillw(flecks,0.06));
  flesh = mix(flesh, mix(c2, c2 + c0, 0.42), max(shine,fillw(spot,0.1)));
  return vec4(inked(flesh,d),fillw(d,0.32));
}`,
});

export const appleCrown = defineShape({
  name: 'apple-crown',
  about: 'A short curved stalk and pointed leaf with a central vein.',
  params: { leaf: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.82;
  q = (q - vec2(0.0,0.76)) / p_leaf + vec2(0.0,0.76);
  float h = clamp((q.y-0.76)/0.68, 0.0, 1.0);
  float stem = length(q - vec2(0.07*h - 0.28*h*h, 0.76+0.68*h)) - 0.065;
  vec2 p = q - vec2(0.34,1.28);
  vec2 leaf = vec2(dot(p,vec2(0.86,0.51)), dot(p,vec2(-0.51,0.86)));
  leaf.y -= 0.05 - 0.19*leaf.x*leaf.x;
  float blade = length(vec2(leaf.x,abs(leaf.y)+0.38)) - 0.603;
  float vein = fillw(abs(leaf.y)-0.024,0.04) * (1.0-smoothstep(0.18,0.42,leaf.x));
  vec3 green = mix(c0*0.63,c0,smoothstep(-0.02,0.03,leaf.y));
  green = mix(green,c2,0.7*vein);
  float d = min(stem,blade);
  return vec4(inked(mix(c1*0.56,green,fillw(blade,0.12)),d*1.4),fillw(d,0.15));
}`,
});

export const rollingTwig = defineShape({
  name: 'rolling-twig',
  about: 'A slender wooden stick with rolling bark ridges, a knot and a cut end.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x + 0.052*sin(uv.y*6.3);
  float y = uv.y;
  float shaft = max(abs(x) - (0.69 + 0.09*y), abs(y)-0.79);
  float endGrain = length(vec2(x, (y+0.79)*4.6))-0.62;
  float d = min(shaft,endGrain);
  float phase = asin(clamp(x/0.78,-1.0,1.0)) - p_turn;
  float curl = length(vec2(0.53*sin(phase*0.5),y-0.24));
  float grain = sin(phase*5.0 + y*2.1 + 2.0*exp(-45.0*curl*curl));
  vec3 bark = mix(c1,c0,0.53+0.28*grain-0.32*x);
  bark = mix(bark,c1,fillw(abs(curl-0.10)-0.029,0.07));
  bark = mix(bark,c2,0.62*fillw(abs(grain-0.99)-0.085,0.12));
  vec3 cut = mix(c2,c1,0.58*fillw(abs(endGrain+0.27)-0.08,0.1));
  return vec4(inked(mix(bark,cut,fillw(endGrain,0.12)),d*1.45),fillw(d,0.24));
}`,
});
