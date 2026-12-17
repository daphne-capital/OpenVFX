import { defineShape } from '../core/define.ts';

export const rockShelf = defineShape({
  name: 'rock-shelf',
  about: 'A stratified ledge with a split lip, a sunlit top and a fractured underside.',
  params: { side: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_side;
  float y = uv.y;
  float seam = x + 0.14*y;
  float foot = -0.68 + 0.24*x + 0.2*abs(fract(2.5*seam)-0.5);
  float d = max(abs(x)-0.91, max(y-0.63, foot-y));
  d = max(d, max(x-0.8-0.39*y, -x-1.06+0.41*y));
  float crack = min(abs(seam-0.31), abs(seam+0.53));
  d = max(d, 0.04-crack-0.085*abs(y-0.6));
  float lip = 0.26 + 0.09*x + 0.05*abs(x);
  vec3 stone = mix(c1, c0, 0.38 + 0.25*step(-0.1,seam));
  if (y < -0.16+0.09*x || crack < 0.053) stone = c1*0.62;
  if (abs(y+0.11-0.09*x)<0.045 && x<0.4) stone = c1;
  if (y > lip) stone = mix(c0,c2,0.42);
  if (y > 0.51) stone = c2;
  return vec4(inked(stone,d), fillw(d,0.34));
}`,
});
