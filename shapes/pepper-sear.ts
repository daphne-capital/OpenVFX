import { defineShape } from '../core/define.ts';

export const searingChilli = defineShape({
  name: 'searing-chilli',
  about: 'A hooked chilli with a fluted cap and islands of blistered, blackening skin.',
  params: { side: 1, bend: 0.27, heat: 0, salt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_side, 0.52);
  float s = clamp((q.x + 0.47) / 1.37, 0.0, 1.0);
  float mid = -0.07 - 0.085 * sin(3.14*s) + p_bend * s*s*s*s;
  float r = 0.226 * (1.0 - pow(s, 1.55)) * (1.0 + 0.04*sin(15.0*s));
  vec2 skin = vec2(q.x, q.y - mid);
  float d = length(vec2(q.x + 0.47 - s*1.37, skin.y)) - r;
  float h = skin.y / max(0.015, r);
  float flank = smoothstep(-0.65,0.08-0.22*p_side,h) * (1.0 - 0.45*smoothstep(0.7,1.0,h));
  vec3 pod = mix(0.82*c1, c0, flank);
  float gloss = abs(h - 0.56 - 0.07*sin(12.0*s)) - 0.11;
  pod = mix(pod, c0 + 0.52*c2, fillw(gloss*0.16,0.04) * smoothstep(-0.62,-0.46,q.x) * (1.0-smoothstep(0.35,0.68,s)));

  // The same skin cells inflate, catch the light along their lips, then carbonise.
  vec2 st = skin*vec2(5.0,7.0) + vec2(p_salt, 2.0*p_salt);
  vec2 cell = st + 0.61*vec2(vnoise(st*1.6),vnoise(st*1.8+3.2));
  vec2 local = fract(cell) - 0.5;
  float age = p_heat - 0.54*hash21(floor(cell)) - 0.19*s;
  float pit = length(local) + 0.28*(vnoise(st*5.0)-0.5) - 0.67*age;
  float scorch = vnoise(st*1.3) + 0.3*vnoise(st*4.8) + 0.82*p_heat - 1.53;
  float dome = max((1.0-smoothstep(-0.04,0.04,pit))*smoothstep(0.0,0.18,age),smoothstep(-0.08,0.06,scorch));
  float edge = (1.0-smoothstep(0.0,0.09,abs(pit))) * smoothstep(0.05,0.23,age);
  vec3 charred = mix(c1,c0,0.24)*(0.04+0.12*vnoise(st*9.0));
  pod = mix(pod, mix(c0*0.7+c2*0.3,charred,smoothstep(0.15,0.38,age)), dome);
  pod = mix(pod, c2, 0.75*edge*smoothstep(-0.1,0.2,local.y));
  float lip = smoothstep(-0.055,-0.023,d) * smoothstep(0.08,0.42,p_heat);
  pod = mix(pod, mix(c1,c0,0.74+0.22*h), lip);

  float t = clamp((-q.x-0.60)/0.31,0.0,1.0);
  float stalk = length(vec2(q.x+0.60+0.31*t, q.y+0.035-0.27*t*t)) - 0.054 + 0.02*t;
  float cap = length(vec2((q.x+0.62)*1.65, q.y+0.068)) - 0.185 - 0.047*cos(43.0*(q.y+0.068));
  float green = min(cap, stalk);
  vec3 rgb = mix(pod, c2*(0.63+0.37*smoothstep(-0.18,0.04,q.y)), fillw(green,0.08));
  float outline = min(d,green);
  return vec4(inked(rgb,outline*1.8),fillw(outline,0.17));
}`,
});

export const cracklingOil = defineShape({
  name: 'crackling-oil',
  about: 'A thin pool with a broken meniscus and bubbles opening and popping around the edge.',
  params: { fizz: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float wave = vnoise(uv*5.0 + vec2(PLAY*7.0,T*1.8));
  float d = length(uv) - 0.85 + 0.12*(wave-0.5);
  float rim = stroke(d+0.068,0.041)*smoothstep(0.3,0.64,wave);
  vec2 st = uv*vec2(9.0,5.0);
  st.x += 0.43*floor(st.y);
  float seed = hash21(floor(st)+PLAY);
  float life = fract(T*p_fizz*(1.4+seed)+seed*15.0);
  vec2 bubble = fract(st)-0.5 + 0.32*(vec2(seed,hash21(floor(st)+2.3))-0.5);
  float b = length(bubble) - (0.1+0.23*seed)*sqrt(life);
  float bead = (1.0-smoothstep(0.04,0.13,abs(b)))*smoothstep(0.0,0.3,life)*(1.0-smoothstep(0.76,1.0,life));
  vec3 oil = mix(c0*(0.42+0.18*wave),mix(c0,c1,0.29)*0.86,smoothstep(-0.53,0.0,d));
  oil = mix(oil,c2,max(rim,bead*(0.45+0.55*step(0.0,bubble.y))));
  return vec4(inked(oil,d*1.8),fillw(d,0.2));
}`,
});
