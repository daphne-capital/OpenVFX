import { defineShape } from '../core/define.ts';

export const dampWipe = defineShape({
  name: 'damp-wipe',
  about: 'A curved cloth print whose thin margins evaporate before the wet spine.',
  params: { pass: 0, phase: 1, front: 1, dry: 0, bend: 0.4, threads: 7, ratio: 0.45, bead: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_bend * (0.29 - x*x) - 0.018*sin(6.0*x + p_phase);
  float head = x - p_front + 0.24*y*y;
  float dry = p_dry;

  // Small drops squeezed from either edge stay put, even after the cloth track retreats.
  if (p_pass > 1.5) {
    float lane = x*5.0 + 0.31*sign(y);
    float cell = floor(lane);
    float r = hash21(vec2(cell + p_phase, sign(y)));
    float scatter = hash21(vec2(sign(y)*p_phase,cell+5.0));
    float offset = 0.56 + 0.21*scatter - 0.19*x*x;
    vec2 q = vec2((fract(lane)-0.5-(scatter-0.5)*(0.58-0.45*r))/5.0, (abs(y)-offset)*p_ratio);
    q.y *= sign(y);
    float radius = min(0.064, 0.155*p_ratio)*(0.16+0.84*r*r)*p_bead*max(0.0, 1.0-dry/(0.19+0.52*r));
    float d = length(q) - radius;
    float a = fillw(d, 0.05)*smoothstep(0.0, 0.009, radius);
    float gleam = fillw(length(q-vec2(-0.28,0.34)*radius)-0.36*radius, 0.025);
    vec3 tint = mix(c1,c0,smoothstep(-0.85,0.85,q.y/max(0.001,radius)));
    return vec4(mix(tint,c2,gleam), a*step(head,0.0)*step(abs(cell+0.5),3.6));
  }

  // Track coordinates are fixed: drying uncovers the surface rather than scaling the print.
  float line = y*p_threads + p_phase;
  float fibre = vnoise(vec2(2.8*x+p_phase, line*2.6));
  float tooth = vnoise(vec2(8.0*x, 4.0*y+p_phase));
  float end = abs(x) + 0.55*y*y + 0.065*(fibre-0.5) - 0.86 + 0.30*dry + 0.62*dry*dry*dry;
  float side = abs(y) + 0.13*x*x + 0.15*(tooth-0.5) + 0.09*(fibre-0.5) - 0.55 + 0.61*dry;
  vec2 margin = vec2(max(end,head),side*p_ratio) + 0.07;
  float d = length(max(margin,vec2(0.0))) + min(max(margin.x,margin.y),0.0) - 0.07;
  float groove = sin(6.28318*line + 2.3*fibre + 0.38*x);
  float thin = smoothstep(0.5,0.95,groove)*smoothstep(0.36,0.76,fibre);
  d += thin*(0.032+0.085*dry);
  float coverage = fillw(d, 0.22);
  if (p_pass < 0.5) {
    float depth = smoothstep(-0.22,0.36,y + 0.38*(fibre-0.5));
    vec3 film = mix(c1,c0,0.2+0.72*depth);
    film = mix(film,c2,0.32*thin + 0.24*smoothstep(0.4,0.8,tooth));
    float alpha = EDGE > 0.2 ? 0.42+0.24*fibre+0.2*smoothstep(-0.05,0.0,d) : 1.0;
    float edgeScale = 2.6 / max(0.18, 1.0-dry);
    return vec4(inked(film,d*edgeScale), coverage*alpha);
  }

  // A bright contact line follows the meniscus. Longer, interrupted glints follow cloth fibres.
  float rim = fillw(abs(d+0.015)-0.009,0.045)*smoothstep(0.23,0.52,tooth+0.32*y);
  float shine = smoothstep(0.66,0.95,groove)*smoothstep(0.46,0.65,fibre+0.12*x);
  float stripe = abs(x-0.23*y+0.07*(fibre-0.5)+0.26);
  float reflection = fillw(stripe-0.075,0.09)*smoothstep(0.39,0.56,fibre+0.15*y);
  float light = max(max(rim,shine),reflection)*coverage;
  return vec4(mix(c0,c2,max(0.85*reflection,smoothstep(0.39,0.65,tooth))), light);
}`,
});
