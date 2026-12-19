import { defineShape } from '../core/define.ts';

/** One sheet of card stock. The same die cuts the pile, the patterned back and the turned face. */
export const drawCard = defineShape({
  name: 'draw-card-stock',
  about: 'Round-corner playing card with a compass back, diamond pips and a moving foil reflection.',
  params: { face: 0, gleam: -2, detail: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  vec2 v = q - vec2(0.53, 0.80);
  float edge = length(max(v, vec2(0.0))) + min(max(v.x,v.y),0.0) - 0.10;
  vec3 col = mix(c2, c0, fillw(edge + 0.068, 0.1));
  if (p_detail > 0.5) {
    float frame = stroke(edge + 0.13, 0.035);
    if (p_face < 0.5) {
      float lozenge = q.x + 0.66*q.y;
      float rays = min(q.x + q.y*0.30, q.y + q.x*0.42);
      float star = fillw(rays - 0.162, 0.2);
      float corners = fillw(abs(q.x - 0.363) + abs(q.y - 0.62) - 0.072, 0.1);
      col = mix(col, c1, max(frame, stroke(lozenge - 0.39, 0.054)));
      col = mix(col, c2, max(star, corners));
      col = mix(col, c1, fillw(lozenge - 0.10, 0.12));
    } else {
      vec2 corner = abs(uv - (uv.y > 0.0 ? vec2(-0.38,0.60) : vec2(0.38,-0.60)));
      float small = fillw(corner.x + 0.72*corner.y - 0.112, 0.16);
      float gem = q.x + 0.72*q.y;
      col = mix(c0, c2, fillw(edge + 0.078, 0.12));
      col = mix(col, c0, max(small, fillw(gem - 0.33, 0.32)));
      col = mix(col, c1, fillw(gem - 0.26, 0.24) * step(0.0, uv.x));
      col = mix(col, c0, stroke(gem - 0.411, 0.036));
    }
    float shine = fillw(abs(uv.x - 0.43*uv.y - p_gleam) - 0.105, 0.15);
    col = mix(col, c2, 0.48*shine);
  }
  return vec4(inked(col, edge), fillw(edge, 0.24));
}`,
});
