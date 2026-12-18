import { defineShape } from '../core/define.ts';

/** A curved, open timber cot in side view, with a raised lip at either end. */
export const timberCot = defineShape({
  name: 'timber-cot',
  about: 'A hollow cradle of bowed boards with grain, scarf straps and round pegs.',
  params: { planks: 3, grain: 0, bow: 0.37 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float x2 = x*x;
  float flare = x2*x2;
  float lip = 0.25 + p_bow*flare;
  float base = -0.82 + 0.17*x2 + 0.68*flare;
  float side = x - 0.88 - 0.14*(uv.y - 0.18);
  float top = lip + 0.29*(1.0-x2);
  float d = max(side, max(uv.y-top, base-uv.y));
  float v = (uv.y-base)/(lip-base);
  float board = v*p_planks;
  float plank = floor(board);
  float f = fract(board);
  float k = (uv.x - 0.42*sin(5.0*plank+p_grain));
  float grain = f + 0.07*sin(14.0*uv.x+p_grain+plank) + 0.11*sin(5.0*uv.x+plank);
  float knot = length(vec2(k*6.0,(f-0.56)*2.5));
  float streak = sin(grain*14.0+1.5*sin(knot*5.0)/(1.0+4.0*k*k));
  vec3 wood = mix(c1,c0,0.46+0.24*v+0.14*f+0.11*streak);
  wood *= 0.58+0.35*smoothstep(0.0,0.70,v)+0.12*mod(plank,2.0);
  wood *= 1.0-0.45*fillw(abs(knot-0.56)-0.105,0.09);
  float seam = min(f,1.0-f)/p_planks;
  wood *= 1.0-0.74*fillw(seam-0.026,0.055);
  vec3 inside = mix(c1*0.24,c0*0.57,smoothstep(lip,max(top,lip+0.01),uv.y));
  vec3 col = mix(wood,inside,fillw(lip-uv.y,0.12));
  col = mix(col,c2,fillw(min(abs(uv.y-lip),abs(uv.y-top))-0.047,0.12));
  float band = abs(x - 0.696 - 0.14*(uv.y-0.18));
  col = mix(col,c1*0.4,fillw(band-0.082,0.12));
  col = mix(col,c2*0.82,fillw(band-0.061,0.10));
  float peg = length((vec2(x,uv.y)-vec2(0.696,0.18))*vec2(ASPECT,1.0));
  col = mix(col,c1*0.36,fillw(peg-0.16,0.18));
  col = mix(col,c2,fillw(peg-0.095,0.12));
  return vec4(inked(col,d),fillw(d,0.28));
}`,
});
