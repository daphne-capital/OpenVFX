import { defineShape } from '../core/define.ts';

// An empty centre in flat styles keeps the water visible through the casing.
export const roeMembrane = defineShape({
  name: 'roe-membrane', about: 'Translucent egg case with a reflected sliver and a second, broken inner rim.',
  params: { rim: 0.08, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float edge = r - 0.89;
  float sun = dot(uv, vec2(-0.61,0.79));
  float shell = max(p_rim * (EDGE > 0.2 ? 1.13 : 1.55), PIXEL * 1.1);
  float band = max(edge, -edge - shell * (1.0 + 0.27 * sun));
  float caustic = stroke(r - 0.71, 0.036) * smoothstep(0.27,0.62,-sun);
  float gleam = fillw(abs(r-0.743) - 0.052, 0.12) * smoothstep(0.59,0.72,sun + p_glint);
  float bead = fillw(length(uv - vec2(-0.686,0.168)) - 0.055, 0.12);
  float rays = max(gleam, bead);
  vec3 rim = mix(c1, c0, smoothstep(-0.88,0.22,sun));
  rim = mix(rim, c2, smoothstep(0.26,0.82,sun) * 0.85);
  float film = EDGE > 0.2 ? (0.12 + 0.39 * pow(r, 3.0)) * fill(edge) : 0.0;
  float cover = max(film, fillw(band,0.24));
  vec3 pane = mix(c0,inked(rim, edge * 1.7),smoothstep(0.6,0.84,r));
  return vec4(mix(pane,c2,rays + (1.0-rays)*caustic*0.68),max(cover,max(caustic,rays)));
}`,
});

export const roeEmbryo = defineShape({
  name: 'roe-embryo', about: 'A curled fry with a tapering tail and a bright eye lying over a yolk sac.',
  params: { yolk: 0.38, curl: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0,0.058);
  float sac = length(q) - p_yolk;
  float shade = smoothstep(-p_yolk,p_yolk,dot(q,vec2(-0.52,0.85)));
  vec3 gold = mix(mix(c0,c1,0.52),c1,shade);
  float fleck = length(q / p_yolk - vec2(-0.37,0.35)) - 0.19;
  gold = mix(gold,c2,0.61*fillw(fleck*p_yolk,0.16));
  // Unwrap clockwise from the nape, leaving a gap between the nose and the tail.
  float angle = 2.34 - atan(q.y,q.x + 0.00001);
  if (angle < -0.55) angle += 6.283185;
  float t = clamp(angle/(4.34+p_curl),0.0,1.0);
  float a = 2.34 - (4.34+p_curl)*t;
  float spine = p_yolk + 0.028 + 0.074 * t + p_curl * t * t * 0.21;
  float tail = length(q - vec2(cos(a),sin(a))*spine) - mix(0.146,0.016,t);
  vec2 head = q - (p_yolk+0.02)*vec2(-0.696,0.718);
  float body = min(length(head*vec2(0.95,1.05))-0.192,tail);
  float eye = length(head-vec2(-0.048,0.005));
  float back = stroke(tail+0.045,0.023) * smoothstep(0.35,0.65,q.y+0.16);
  vec3 fry = mix(c0,c2,max(0.48*back,fillw(eye-0.098,0.14)));
  fry = mix(fry,c0,fillw(eye-0.055,0.09));
  vec3 rgb = mix(gold,fry,fillw(body,0.18));
  float d = min(sac,body);
  return vec4(inked(rgb,d*1.9),fillw(d,0.23));
}`,
});

export const roeSand = defineShape({
  name: 'roe-sand', about: 'A shallow sand hollow with rippled banks, a contact shadow and scattered grit.',
  params: { shade: 1, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float lip = 0.21 + 0.28 * smoothstep(0.04,0.46,abs(x)) + 0.055*sin(15.0*x+p_grain);
  float top = lip - 0.54 * x*x + 0.23*vnoise(vec2(37.0*x,p_grain));
  float bottom = -0.77 + 0.77*x*x + 0.12*vnoise(vec2(26.0*x,p_grain+1.0));
  float d = max(abs(x)-0.94,max(uv.y-top,bottom-uv.y)*0.35);
  float dune = uv.y-top + 0.38 + 0.14*sin(8.0*x);
  vec3 sand = mix(c1,c0,0.34+0.6*smoothstep(-0.16,0.03,dune));
  vec2 grid = uv * vec2(14.0,3.4) + p_grain;
  float rnd = hash21(floor(grid));
  float grain = length(fract(grid)-vec2(0.5,0.34+0.3*rnd)) - (0.08+0.3*rnd);
  sand = mix(sand,mix(c1,c2,step(0.65,rnd)),0.84*fillw(grain*0.1,0.08));
  float shadow = length(vec2(uv.x*2.65,uv.y-0.16));
  sand = mix(sand,c1,(1.0-smoothstep(0.05,0.86,shadow))*p_shade);
  return vec4(inked(sand,d*2.3),fillw(d,0.18));
}`,
});
