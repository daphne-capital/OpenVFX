import { defineShape } from '../core/define.ts';

/** The curved film holds a smaller pair of cells in its lower lip. */
export const mintFoam = defineShape({
  name: 'mint-foam',
  about: 'A cushion of wet foam with a shaded belly, pearl lip and reflected crescent.',
  params: { shine: 1, side: 1, froth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(0.79, 0.75);
  float r = length(q);
  float d = r - 1.0;
  float lit = clamp(0.50 + 0.36*q.y - 0.19*q.x - 0.32*r*r, 0.0, 1.0);
  float wash = EDGE > 0.2 ? lit : smoothstep(0.18, 0.23, lit);
  vec3 film = mix(c1, c0, 0.16 + 0.84*wash);
  float lip = smoothstep(0.74, 0.91, r);
  film = mix(film, c2, 0.26*lit + lip*0.69);
  float arc = abs(length(q - vec2(0.025,-0.035)) - 0.72);
  float gleam = fillw(max(arc - 0.067*p_shine, abs(q.x + 0.42) - 0.22*p_shine), 0.1) * step(0.0,q.y);
  gleam = max(gleam, fillw(length(q - vec2(-0.026,0.69)) - 0.075*p_shine, 0.09));
  film = mix(film, c2, gleam);
  vec2 bead = vec2(q.x*p_side, q.y) - vec2(0.63,-0.53);
  float a = length(bead) - 0.232*p_froth;
  float b = length(bead - vec2(-0.31,-0.13)) - 0.127*p_froth;
  float pearls = min(a,b);
  film = mix(film, mix(c0,c2,0.75), fillw(pearls,0.2));
  film = mix(film, c1, fillw(pearls + 0.069*p_froth,0.12));
  float edge = min(d,pearls)*0.75;
  return vec4(inked(film,edge),fillw(edge,0.42));
}`,
});
