import { defineShape } from '../core/define.ts';

// The four corners of the upper face are (-.88,.39), (-.18,.74),
// (.88,.39) and (.18,.04). The salt samples the same two oblique axes.
export const saltIce = defineShape({
  name: 'salt-ice',
  about: 'Bevelled ice with a trapped air seam, cut reflections and a polished lip.',
  params: { polish: 0, vein: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float back = 0.74 - max((-x-0.18)*0.5, (x+0.18)*0.33);
  float rim = 0.04 + max((0.18-x)*0.33, (x-0.18)*0.5);
  float base = rim - 0.84;
  float side = abs(x)-0.88;
  float cap = max(y-back,base-y);
  float d = max(max(side,cap), (side+cap+0.065)*0.707);
  d = max(d, max(y-0.715,-0.775-y));
  float top = y-rim;
  float fold = x-0.18;
  float stripe = x - 0.53*y - p_vein;
  float band = max(fillw(abs(stripe)-0.082,0.06),fillw(abs(stripe-0.16)-0.019,0.02));
  float wall = y-base;
  float edge = min(abs(top),max(abs(fold),top));
  float air = min(length(uv-vec2(p_vein,-0.32))-0.043,
                  length(uv-vec2(p_vein+0.074,-0.23))-0.021);
  float vein = abs(x+0.55+0.17*y-0.32*abs(y+0.19)-0.47*abs(y+0.07));
  float fracture = max(vein-0.015,abs(y+0.075)-0.25);
  if (p_polish > 0.5) {
    float line = min(max(edge-0.016,-0.39-y),max(abs(d+0.045)-0.016,0.28-y));
    float chip = max(abs(top-0.043)-0.025,abs(x+0.4)-0.18);
    float shine = min(min(line,chip),min(fracture,air));
    return vec4(c0,fillw(max(d+0.02,shine),0.025));
  }
  vec3 left = mix(c1,c0,0.28+0.63*clamp(wall,0.0,1.0));
  vec3 right = mix(c1,c0,0.10+0.25*clamp(wall,0.0,1.0));
  vec3 body = mix(left,right,step(0.0,fold));
  float splinter = step(wall,0.34*abs(x+0.32)+0.052);
  body = mix(body,c0,0.44*splinter);
  body = mix(body,c2,0.31*band+0.18*fillw(abs(fold)-0.066,0.04));
  vec3 lid = mix(c0,c2,0.29+0.32*band+0.19*step(0.23,top));
  vec3 ice = mix(body,lid,fillw(-top,0.035));
  ice = mix(ice,c2,0.57*fillw(-d-0.068,0.06));
  return vec4(inked(ice,d),fillw(d,0.095));
}`,
});
