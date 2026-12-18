import { defineShape } from '../core/index.ts';

// The origin is the meeting line of the two lips, not the centre of the box.
export const coffer = defineShape({
  name: 'closing-coffer',
  about: 'A banded coffer seen straight on, with a vaulted lid and a hanging key plate.',
  params: { gap: 0.2, depth: 0.5, strap: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float h = p_depth;
  float y = uv.y - p_gap;
  float bevel = max(0.0, x - 0.725);
  float base = max(x - 0.79, max(uv.y, -uv.y - h + bevel));
  float crown = 0.37 - 0.065*x*x - 1.65*max(0.0, x - 0.65);
  float lid = max(x - 0.815, max(-y, y - crown));
  float rail = min(abs(uv.y + 0.045), abs(y - 0.043));
  float band = abs(x - 0.575) - p_strap*0.5;
  float metal = min(band, min(rail - 0.043, uv.y + h - 0.058));
  float face = min(base, lid);
  float planks = abs(fract((uv.y + h)*3.0/h) - 0.5);
  vec3 wood = c1 * (0.36 + 0.28*smoothstep(-h,0.0,uv.y));
  wood *= 1.0 - 0.52*smoothstep(0.41,0.48,planks);
  if (y >= 0.0) {
    wood = mix(c1*0.47, c0*0.74, smoothstep(0.03,0.32,y));
    wood += c0*0.22*fillw(abs(y - 0.247 + 0.06*x*x)-0.015,0.04);
  }
  vec3 hardware = mix(c0*0.67,c2,0.45 + 0.38*cos(18.0*uv.y));
  hardware = mix(hardware,c2,fillw(abs(band+0.018)-0.009,0.025));
  hardware *= 1.0 - 0.54*fillw(rail-0.036,0.04)*smoothstep(0.0,0.035,band);
  vec3 paint = mix(wood,hardware,fillw(metal,0.07));
  float rivet = length(vec2(x-0.575,min(abs(uv.y+h-0.091),abs(y-0.153)))) - 0.026;
  paint = mix(paint,c2,fillw(rivet,0.05));
  float plate = max(x-0.122, max(y-0.094,-y-0.163+max(0.0,x-0.06)));
  float key = min(length(vec2(x,y+0.012))-0.041,max(x-0.018,abs(y+0.062)-0.045));
  vec3 latch = mix(c2,c0,fillw(plate+0.022,0.04));
  latch = mix(latch,c1*0.2,fillw(key,0.04));
  paint = mix(paint,latch,fillw(plate,0.1));
  float d = min(face,plate);
  return vec4(inked(paint,d),fillw(d,0.22));
}`,
});

export const cofferSeam = defineShape({
  name: 'coffer-seam',
  about: 'A strip of escaped light pinched from both ends as the lid shuts.',
  params: { gap: 0.2, span: 0.79, lip: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = abs(uv.y-0.5*p_gap);
  float tip = x/max(p_span,0.001);
  float w = p_gap*0.5 + p_lip*(1.0-smoothstep(0.66,1.0,tip));
  float d = max(x-p_span,y-w);
  float line = fillw(d,0.065);
  float spill = halo(max(0.0,d),0.135) * smoothstep(0.2,0.8,EDGE);
  vec3 beam = mix(c1,c0,1.0-smoothstep(0.2,1.0,tip));
  beam = mix(beam,c2,fillw(y-0.37*w,0.04));
  float under = uv.y-p_gap;
  float cover = max(x-0.119,max(under-0.09,-under-0.16+max(0.0,x-0.06)));
  float shadow = 1.0-0.91*fillw(cover,0.06);
  return vec4(mix(c1,beam,line),max(line,0.67*spill)*shadow);
}`,
});

export const claspGlint = defineShape({
  name: 'clasp-glint',
  about: 'A four-point reflection with a bright diamond at its heart.',
  params: { pinch: 0.11 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv)*vec2(1.0,1.16);
  float d = max(max(q.x,q.y)-0.91,(q.x+0.095)*(q.y+0.095)-0.096);
  float gem = q.x+q.y-p_pinch;
  return vec4(mix(c0,c1,fillw(gem,0.14)),fillw(min(d,gem),0.18));
}`,
});
