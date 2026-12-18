import { defineShape } from '../core/define.ts';

export const milkSpiral = defineShape({
  name: 'milk-spiral',
  about: 'A pool with an open spiral channel and a separate rolled meniscus along its banks.',
  params: { sweep: 8.6, head: 1, gap: 0.1, bank: 0.055, phase: 0, lip: 0, angle: 0 },
  glsl: `vec4 shape(vec2 point) {
  vec2 axis = vec2(cos(p_angle),sin(p_angle));
  vec2 uv = vec2(dot(point,axis),dot(point,vec2(-axis.y,axis.x)));
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float edge = 0.912 + 0.025 * sin(3.0*a + p_phase) + 0.015 * cos(5.0*a - 0.7*p_phase)
                       + 0.009 * sin(8.0*a + p_phase);
  float pool = r - edge;
  float widthScale = 1.0 - 0.19*smoothstep(8.5,11.1,p_sweep);
  float channel = length(uv - vec2(0.038,0.0)) - p_gap*widthScale*(0.74 + 0.10*cos(p_phase));
  // Project onto the tangent of each possible winding. Clamping the foot
  // to the advancing tip gives it a round end, including across the angle seam.
  float reach = 0.725 - 0.36*max(0.0,p_gap);
  for (int i = 0; i < 3; i++) {
    float t = (a + float(i) * 6.2831853) / p_sweep;
    float radius = max(0.0, 0.038 + reach*t);
    float tangent = radius * p_sweep;
    t = clamp(t + (r-radius)*reach / (reach*reach + tangent*tangent), 0.0, p_head);
    float turn = t*p_sweep;
    vec2 foot = (0.038 + reach*t) * vec2(cos(turn), sin(turn));
    float breadth = 0.74 + 0.34*sin(3.14159*t) + 0.10*cos(turn*1.7 + p_phase);
    channel = min(channel, length(uv-foot) - p_gap*widthScale*breadth);
  }
  float surface = max(pool, -channel);
  float depth = min(-pool, channel);
  float lightSide = 0.5 + 0.5 * sin(a + 0.9 + 0.3*p_phase);
  float fold = 0.5 + 0.5 * cos(a - r*p_sweep/0.75 + 0.12*sin(4.0*a + p_phase));
  if (p_lip > 0.5) {
    float band = max(surface, depth-p_bank*(0.8+0.35*lightSide));
    float ridge = smoothstep(0.28,0.94,depth/p_bank);
    vec3 tint = mix(c1, c0, ridge);
    float shine = smoothstep(0.56,0.74,lightSide + 0.24*sin(a*5.0 + r*11.0));
    float glint = 1.0 - smoothstep(0.1,0.31,abs(depth/p_bank - 0.55));
    tint = mix(tint,c2,shine*glint);
    return vec4(inked(tint, surface*3.2), fillw(band,0.09));
  }
  float shade = (0.06 + 0.18*fold + 0.08*(1.0-lightSide)) + 0.38*(1.0-smoothstep(0.0,0.16,depth));
  vec3 milk = mix(c0, c1, shade);
  milk = mix(milk,c2,0.06 + 0.13*fold*fold + 0.44*(1.0-smoothstep(0.0,0.19,depth)));
  return vec4(inked(milk, surface*2.5), fillw(surface,0.13));
}`,
});
