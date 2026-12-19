import { defineShape } from '../core/define.ts';

/** One bare sole, pointing along local +y. Mirror the arch and the row of toes together. */
export const circlingFoot = defineShape({
  name: 'circling-foot',
  about: 'A curved heel and instep rolling into five separate toe pads.',
  params: { side: 1, press: 1, wear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side, uv.y);
  float heel = length((q - vec2(0.025,-0.587)) * vec2(1.0,0.92)) - 0.261;
  float ball = length((q - vec2(-0.012,0.235)) * vec2(0.84,1.0)) - 0.353;
  float arch = length((q - vec2(0.102,-0.196)) * vec2(1.0,0.47)) - 0.188;
  float sole = min(min(heel,ball),arch);
  float toe = length((q - vec2(-0.316,0.753)) * vec2(1.0,0.9)) - 0.158;
  toe = min(toe,length(q - vec2(-0.008,0.764)) - 0.118);
  toe = min(toe,length(q - vec2(0.227,0.683)) - 0.104);
  toe = min(toe,length(q - vec2(0.394,0.531)) - 0.091);
  toe = min(toe,length(q - vec2(0.494,0.367)) - 0.078);
  float d = min(sole,toe);
  float grit = vnoise(q * 10.0 + SEED * 18.0);
  d += p_wear * (0.035 + grit * 0.24);
  d = max(d, q.y + 0.94 - 1.94 * p_press);
  vec3 paint = mix(c1,c0,smoothstep(-0.52,0.02,q.y));
  paint = mix(paint,c2,1.0-smoothstep(-0.012,0.012,toe-sole));
  paint = mix(paint,c1,0.46*smoothstep(-0.105,-0.015,d));
  return vec4(inked(paint,d*1.8),fillw(d,0.19));
}`,
});
