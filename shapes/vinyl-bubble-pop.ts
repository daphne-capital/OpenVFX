import { defineShape } from '../core/define.ts';

/** A cut piece of backing with a lifted corner. Roughness trades the cut edges for broken stone. */
export const vinylBacking = defineShape({
  name: 'vinyl-backing',
  about: 'A slanted film with a turned corner and reflections bent by local tension, or a rough mineral face.',
  params: { rough: 0, tension: 1, drift: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - uv.y * 0.135, uv.y + uv.x * 0.105);
  vec2 v = abs(q) - vec2(0.745, 0.698);
  float cut = q.x - 0.59 * q.y;
  float sheet = max(length(max(v, vec2(0.0))) + min(max(v.x,v.y),0.0) - 0.046, (cut-0.99)*0.86);
  vec2 st = q + p_grain;
  float chips = vnoise(st * 13.0);
  float stone = max(abs(q.x) * 0.92 + abs(q.y+0.04) * 0.45 - 0.89, max(abs(q.y+0.04) - 0.7,abs(q.x) - 0.81));
  stone += 0.105 * (chips-0.5) + 0.09*sin(q.x*8.0+q.y*5.0);
  float d = mix(sheet, stone, p_rough);
  float crease = exp(-7.0 * dot(q,q)) * p_tension;
  float band = q.x - 0.36*q.y + p_drift + 0.36*crease;
  float reflection = 0.75*fillw(abs(band+0.48)-0.108,0.25) + 0.94*fillw(abs(band+0.32)-0.014,0.08)
                   + 0.53*fillw(abs(band-0.52)-0.14,0.24);
  vec3 film = mix(c0,c1,clamp(0.25 + 0.21*q.y + 0.22*reflection,0.0,1.0));
  film = mix(film,c2,reflection);
  film = mix(film,c2,0.56*fillw(abs(q.y+0.678)-0.013,0.06));
  film = mix(film,c0,0.6*fillw(0.872-cut,0.09));
  film = mix(film,mix(c1,c2,smoothstep(0.89,0.99,cut)),fillw(0.9-cut,0.09));
  float facet = floor(5.0*vnoise(st*4.5))*0.2;
  vec3 rock = mix(c0,c1,clamp(0.15 + 0.24*q.y + 0.48*facet + 0.22*step(0.73,chips),0.0,1.0));
  rock = mix(rock,c2,0.43*step(0.82,vnoise(st*24.0)));
  vec3 paint = mix(film,rock,p_rough);
  paint = mix(paint,c0,0.72*fillw(-d-0.063-0.042*q.y,0.12));
  return vec4(inked(paint,d),fillw(d,0.25));
}`,
});

export const vinylPocket = defineShape({
  name: 'vinyl-pocket',
  about: 'An air dome pinned at its footprint with a collapsing crown and a curved window reflection.',
  params: { pinch: 0, gleam: 0, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x + uv.y*p_lean, uv.y);
  q.y += p_pinch * 0.69 * exp(-10.0*(q.x-0.22)*(q.x-0.22)) * max(0.0,q.y+0.16);
  q.y /= mix(0.43,1.0,smoothstep(-0.12,0.0,q.y));
  float r = length(q);
  float d = r-0.876;
  float key = clamp(0.51 + 0.38*q.y - 0.32*q.x - 0.43*r*r, 0.0,1.0);
  vec3 skin = mix(c1,c0,key);
  float edge = smoothstep(0.66,0.81,r);
  skin = mix(skin,c0,edge*clamp(0.55+0.42*q.x-0.54*q.y,0.0,1.0));
  vec2 h = vec2(q.x+p_gleam,q.y);
  float arc = max(abs(length(h)-0.647)-0.081, max(h.x-0.035,0.215-h.y));
  float glint = length((h-vec2(0.184,0.631))*vec2(1.0,1.2))-0.072;
  float lip = max(abs(r-0.777)-0.038,max(q.y+0.24,0.045-q.x));
  skin = mix(skin,c2,fillw(min(arc,glint),0.19));
  skin = mix(skin,c2,0.79*fillw(lip,0.12));
  return vec4(inked(skin,d),fillw(d,0.27));
}`,
});
