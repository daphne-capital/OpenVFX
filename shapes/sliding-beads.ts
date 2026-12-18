import { defineShape } from '../core/define.ts';

/** Turned glass, with a transverse bore and a narrow reflection of the rail. */
export const counterBead = defineShape({
  name: 'counter-bead',
  about: 'Polished counting bead with drilled ends, a moving catchlight and a lower caustic.',
  params: { glint: 0, strike: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.1;
  float r = length(q);
  float d = max(r - 1.0, abs(q.x) - 0.968);
  float z = sqrt(max(0.0, 1.0 - dot(q,q)));
  float key = dot(vec3(q,z), vec3(-0.35,0.68,0.64));
  float lit = smoothstep(-0.24,0.68,key);
  if (EDGE < 0.2) lit = 0.24 + 0.76 * step(0.28,key);
  vec3 glass = mix(c1, c0, lit);
  float low = length((q - vec2(0.15,-0.1)) * vec2(1.12,1.0));
  float bounce = smoothstep(0.43,0.78,low) * (1.0-smoothstep(0.78,0.91,low)) * smoothstep(0.25,0.62,-q.y);
  glass = mix(glass,mix(c0,c2,0.38),bounce);
  float bore = length((abs(q) - vec2(0.97,0.0)) * vec2(1.7,1.0));
  glass = mix(glass,c1,fillw(bore-0.28,0.2));
  glass = mix(glass,c2,0.36 * p_strike * (1.0-q.x));
  vec2 h = q - vec2(-0.30+p_glint,0.47);
  float spot = length(vec2(h.x-0.55*h.y,h.y*1.5));
  float pin = length(h - vec2(0.34,0.08));
  float gloss = max(fillw(spot-0.27,0.22),fillw(pin-0.083,0.09));
  glass = mix(glass,c2,gloss);
  return vec4(inked(glass,d),fill(d));
}`,
});

/** Two opposing fans stay attached to the actual contact point as the bead recoils. */
export const beadClack = defineShape({
  name: 'bead-clack',
  about: 'A pinpoint diamond between two short fans of tapered click strokes.',
  params: { open: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float a = p_open;
  float tip = 0.68 + 0.26*a;
  float foot = 0.08 + 0.69*a;
  float mainD = max(q.x - (0.11-0.042*a)*(1.0-0.52*q.y), max(foot-q.y,q.y-tip));
  vec2 s = vec2(0.87*q.x-0.49*q.y,0.49*q.x+0.87*q.y);
  float sideD = max(abs(s.x) - (0.076-0.037*a), max(foot*0.83-s.y,s.y-tip*0.81));
  float star = q.x*1.45+q.y*0.82-0.28*(1.0-a);
  float ray = min(mainD,sideD);
  vec3 paint = mix(c0,c1,smoothstep(0.12,0.74,length(q)));
  return vec4(paint,max(fillw(star,0.17),fillw(ray,0.06)));
}`,
});
