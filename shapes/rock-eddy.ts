import { defineShape } from '../core/define.ts';

export const eddyStone = defineShape({
  name: 'eddy-stone',
  about: 'A water-worn slab with chipped planes and a moving caustic on the upper face.',
  params: { phase: 0, skew: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x += p_skew * q.y;
  float grain = vnoise(q * 8.0 + PLAY * 3.0) - 0.5;
  float roof = max(q.y + 0.26*q.x - 0.65, q.y - 0.48*q.x - 0.89);
  float side = max(abs(q.x - 0.07) - 0.84, max(0.76*q.x + 0.55*q.y - 0.66, -q.x + 0.39*q.y - 0.72));
  float foot = max(-q.y - 0.76, abs(q.x + 0.08*q.y) - 0.48*q.y - 1.05);
  float d = max(max(roof, side), foot) + 0.054*grain;
  float brow = q.y + 0.24*q.x - 0.18 + 0.08*grain;
  float cleft = q.x + 0.31*q.y - 0.14 + 0.12*grain;
  float plane = step(0.0, brow - 0.49*abs(cleft));
  float face = step(0.0, cleft) + step(0.0, -q.x + 0.56*q.y - 0.51);
  vec3 stone = mix(c0, c1, 0.12 + 0.23*face + 0.46*plane);
  stone *= 0.34 + 0.16*face + 0.26*plane + 0.12*(q.y + 0.5) + 0.09*grain;
  float ripple = sin(8.0*q.x + 2.8*q.y + p_phase) + sin(6.0*q.y - 5.0*q.x - p_phase);
  float sun = 1.0 - smoothstep(0.04, 0.23, abs(ripple - 0.32));
  stone = mix(stone, c2, (0.36*sun + 0.34*step(-0.088, roof))*plane);
  return vec4(inked(stone, d), fillw(d, 0.18));
}`,
});

// Sample the same warped ellipse on both sides of the stone. Cartesian sampling of
// the rotating stream avoids a texture seam at the end of a revolution.
export const siltEddy = defineShape({
  name: 'silt-eddy',
  about: 'An elliptical suspended sediment bank with a rolling head and torn filaments.',
  params: { phase: 0, width: 0.2, curl: 0.06, front: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y - uv.x*0.12);
  float r = length(q);
  vec2 axis = q / max(0.01, r);
  float a = p_phase + (r-0.6)*0.98;
  vec2 dir = vec2(cos(a), sin(a));
  vec2 flow = vec2(dot(axis, dir), dot(axis, vec2(-dir.y, dir.x)));
  vec2 coord = flow * (2.6 + 2.0*r) + 4.0*PLAY;
  float cloud = fbm(coord + 0.36*dir) - 0.5;
  float wake = vnoise(coord * 3.1 + vec2(0.0, 5.0*r)) - 0.5;
  float fold = flow.y * (4.0*flow.x*flow.x - 1.0);
  float lane = r - 0.59 - p_curl*(fold + 0.57*flow.x + cloud);
  float mass = 0.58 + 0.31*flow.x + 0.22*fold + 0.85*cloud + 0.28*wake;
  float d = abs(lane + 0.04*cloud) - p_width*mass;
  float thread = abs(lane + p_width*(0.88 + 0.14*flow.y)) - p_width*(0.11 - 0.15*flow.y + 0.08*cloud);
  d = min(d, thread);
  float depth = step(0.0, -q.y*p_front) * (1.0 - smoothstep(0.86, 0.99, r));
  float lit = smoothstep(-0.15, 0.21, lane + cloud*0.26 + wake*0.07);
  vec3 tint = mix(c0, c1, lit);
  tint = mix(tint, c2, 0.58*smoothstep(0.6, 1.12, mass + wake*0.32));
  float mist = fillw(d, 0.72) * (0.27 + 0.17*mass) + (0.28 + cloud*0.26)*halo(max(0.0,d), 0.23);
  float cover = EDGE > 0.2 ? mist : fillw(max(d + p_width*0.075, r-0.88), 0.12);
  return vec4(tint, depth * cover);
}`,
});
