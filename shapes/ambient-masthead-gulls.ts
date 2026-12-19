import { defineShape } from '../core/define.ts';

export const mastGull = defineShape({
  name: 'masthead-gull',
  about: 'A banking gull with swept blacktip markings, flared pinions and a folded side profile.',
  params: { beat: 0, fold: 0, reach: 0, face: 1, nod: 0 },
  glsl: `float ovalGull(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_face, uv.y);
  float f = p_fold;
  float spread = 0.92 - 0.82 * f;
  float x = clamp(abs(q.x) / spread, 0.0, 1.0);
  float arch = 0.28 * sin(3.55 * x) + p_beat * (0.18 * x + 0.32 * x*x);
  float chord = (0.115 + 0.06 * sin(3.14*x)) * (1.0-x*x) * (1.0-f);
  float wing = max(abs(q.y - arch * (1.0-f)) - chord, abs(q.x)-spread);
  float side = 0.34 + 0.66*f;
  float chest = ovalGull(q, vec2(0.16+0.18*side, 0.16+0.025*f));
  vec2 head = q - vec2(0.27*side, 0.09 + 0.095*f + p_nod);
  float crown = length(head) - 0.135;
  float bill = max(abs(head.y+0.024+0.075*head.x) - (0.074-0.21*head.x), abs(head.x-0.18)-0.135);
  float tail = max(abs(q.y + 0.08 + 0.31*q.x) - (0.108+0.09*q.x), abs(q.x+0.31*side)-0.24*side);
  vec2 mantle = vec2(q.x+0.12, q.y-0.033+0.18*q.x);
  float back = ovalGull(mantle, vec2(0.31,0.115));
  float foot = max(abs(abs(q.x)-0.077)-max(0.022,0.51*PIXEL), abs(q.y+0.215)-0.095*p_reach);
  foot = min(foot, max(abs(abs(q.x-0.025)-0.077)-0.062, abs(q.y+0.295)-0.021));
  foot = max(foot,0.31*(1.0-p_reach)-q.y-0.315);
  float body = min(min(chest,crown),tail);
  float d = min(min(body,wing),min(foot,bill));
  vec3 plumage = mix(c0,c1,smoothstep(0.36,0.74,x));
  plumage = mix(plumage,c2,smoothstep(0.71,0.77,x));
  vec3 coat = mix(c0,mix(c1,c2,smoothstep(0.18,0.36,-q.x)),fillw(back,0.12)*f);
  vec3 bird = mix(plumage,coat,fillw(body,0.15));
  bird = mix(bird,c2,fillw(min(bill,foot),0.04)*(1.0-fillw(body,0.12)));
  bird = mix(bird,c2,fillw(length(head-vec2(0.042,0.025))-0.032,0.04));
  return vec4(inked(bird,2.1*d),fillw(d,0.17));
}`,
});

export const gullMast = defineShape({
  name: 'gull-landing-mast',
  about: 'Tapered spar, bound yard, shrouds and a flat cap for a pair of webbed feet.',
  params: { yard: 0.78 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float spar = max(x-(0.093-0.033*uv.y), abs(uv.y+0.02)-0.94);
  float top = max(x-0.34, abs(uv.y-0.89)-0.059);
  float yard = max(x-p_yard, abs(uv.y-0.19)-0.042);
  float wraps = max(x-0.14, min(abs(uv.y-0.19)-0.115,abs(uv.y-0.72)-0.04));
  float cable = max(abs(x - (0.77-uv.y)*p_yard*1.58)-max(0.033,0.54*PIXEL),abs(uv.y-0.48)-0.29);
  float shroud = max(abs(x - (0.73-uv.y)*0.52)-max(0.033,0.54*PIXEL),abs(uv.y+0.11)-0.84);
  float d = min(min(spar,top),min(min(wraps,yard),min(cable,shroud)));
  vec3 paint = mix(c1,c0,fillw(min(spar,yard),0.075));
  paint = mix(paint,c1,fillw(spar,0.06)*smoothstep(-0.045,0.015,uv.x));
  paint = mix(paint,c2,fillw(min(top,wraps),0.07));
  return vec4(inked(paint,3.2*d),fillw(d,0.065));
}`,
});
