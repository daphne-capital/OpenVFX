import { defineShape } from '../core/define.ts';

/** A round silk fan, with the handle and its binding in the same local frame as the paper. */
export const roundHandFan = defineShape({
  name: 'round-hand-fan',
  about: 'Ribs rising from a bound handle under a circular leaf with a printed plum blossom.',
  params: { ribs: 11, bloomSize: 0.22, turn: 0, grip: 0.56 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, 0.31);
  float r = length(q);
  float leaf = r - 0.6;
  float h = -uv.y - 0.26;
  float grip = length(vec2(uv.x, h - clamp(h, 0.0, p_grip))) - 0.075;
  float collar = max(abs(uv.x)-0.103, abs(h-0.068)-0.069);
  float endCap = length(vec2(uv.x,h-p_grip))-0.083;
  float handle = min(grip, min(collar, endCap));
  vec3 lacquer = mix(c1, c2, 0.34 * fillw(abs(uv.x+0.019)-0.013, 0.018));
  lacquer = mix(lacquer, c2, max(fillw(collar,0.04),fillw(endCap,0.04)));
  lacquer = mix(lacquer,c1,fillw(abs(h-0.07)-0.018,0.015));

  // A sheaf of bamboo splints converges at the foot of the leaf, not its centre.
  vec2 stem = q + vec2(0.0, 0.61);
  float a = atan(stem.x, max(stem.y,0.001));
  float rib = abs(sin(a * p_ribs)) * length(stem) / p_ribs;
  float slats = fillw(rib-0.018,0.022) * (1.0-smoothstep(-0.12,0.37,q.y));
  vec3 paper = mix(c0, c2, 0.08 + 0.12 * (q.y+0.6));
  paper = mix(paper, c1, slats * 0.94);
  paper = mix(paper, c1, fillw(max(abs(a)-0.55,stem.y-0.19),0.05));
  paper = mix(paper, c2, fillw(length(stem-vec2(0.0,0.084))-0.033,0.04));

  vec2 flower = q - vec2(0.085,0.10);
  float petal = atan(flower.y,flower.x+0.00001) + p_turn;
  float petals = length(flower) - p_bloomSize * (0.76+0.24*cos(5.0*petal));
  paper = mix(paper,c2,fillw(petals,0.08));
  paper = mix(paper,c1,fillw(length(flower)-0.24*p_bloomSize,0.04));
  paper = mix(paper,c2,fillw(abs(r-0.498)-0.012,0.018));
  paper = mix(paper,c1,fillw(0.541-r,0.04));
  float d = min(leaf,handle);
  vec3 paint = mix(lacquer,paper,fillw(leaf,0.035));
  return vec4(inked(paint,d*1.7),fillw(d,0.12));
}`,
});
