import { defineShape } from '../core/define.ts';

export const shelfWood = defineShape({
  name: 'sagging-shelf-wood',
  about: 'A bowed plank with curved growth rings, a bevel and two end brackets.',
  params: { sag: 0.3, tilt: 0, depth: 0.12, knot: -0.4, brackets: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.95;
  float top = -p_sag * (1.0 - x*x) - p_tilt*x;
  float y = (top - uv.y) / p_depth;
  if (p_brackets > 0.5) {
    float a = abs(x) - 0.87;
    float b = top - uv.y - 0.55*p_depth;
    float wall = max(abs(a - 0.032) - 0.038, abs(b - 0.14) - 0.15);
    float brace = max(abs(b - 0.19 - 1.22*a) - 0.039, abs(a + 0.061) - 0.106);
    float d = min(wall, brace);
    float stud = length(vec2(a - 0.032, b - 0.21));
    vec3 metal = mix(c1, c0, fillw(a - 0.025, 0.08));
    metal = mix(metal, c2, fillw(stud - 0.018, 0.04));
    return vec4(inked(metal, d*3.5), fillw(d, 0.16));
  }
  float d = max(abs(uv.x) - 0.95, (abs(y - 0.5) - 0.5)*p_depth);
  float a = (x - p_knot) * 6.0;
  float b = (y - 0.54) * 2.6;
  float oval = length(vec2(a,b));
  float sway = 0.55*sin(9.0*x + PLAY*5.0) + 0.38*sin(17.0*x + 2.0*y);
  float line = sin(18.0*y + sway + 3.8*exp(-a*a)*b);
  float grain = mix(line, cos(10.0*oval), 1.0-smoothstep(0.55,1.8,oval));
  vec3 wood = mix(c0,c1,0.12 + 0.58*smoothstep(0.3,0.92,grain) + 0.13*y);
  wood *= 0.9 - 0.22*smoothstep(0.38,0.91,grain);
  wood = mix(wood,c1,1.0-smoothstep(0.14,0.32,oval));
  wood = mix(wood,c1,smoothstep(0.75,0.83,y));
  wood = mix(wood,c2,1.0-smoothstep(0.13,0.22,y));
  return vec4(inked(wood,d*3.4),fillw(d,0.16));
}`,
});

export const shelfVolume = defineShape({
  name: 'sagging-shelf-volume',
  about: 'A rounded book spine with cloth shading, a page block and stamped bands.',
  params: { badge: 0.2, band: 0.62 },
  glsl: `vec4 shape(vec2 uv) {
  uv *= vec2(1.18,1.16);
  vec2 q = abs(uv)-vec2(0.81,0.9);
  float d = length(max(q,vec2(0.0))) + min(max(q.x,q.y),0.0) - 0.085;
  float x = uv.x;
  float y = uv.y;
  vec3 cloth = mix(c0,c1,0.1+0.64*smoothstep(0.27,0.9,x));
  cloth = mix(cloth,c2,0.31*(1.0-smoothstep(0.04,0.14,abs(x+0.59))));
  float page = max(abs(x)-0.66, abs(y-0.895)-0.045);
  float band = min(abs(y-p_band),abs(y+0.71));
  float trim = min(band-0.036,abs(band-0.095)-0.012);
  float label = max(abs(x)-0.62,abs(y-0.22)-0.185);
  float diamond = abs(x)*0.36+abs(y+0.253)-0.115;
  float mark = p_badge < 0.5 ? diamond : abs(diamond)-0.025;
  vec3 col = mix(cloth,c1,fillw(label,0.25));
  float title = max(abs(x)-0.39,abs(abs(y-0.22)-0.052)-0.019);
  col = mix(col,c2,fillw(min(min(page,trim),min(mark,title)),0.09));
  return vec4(inked(col,d*1.2),fillw(d,0.28));
}`,
});
