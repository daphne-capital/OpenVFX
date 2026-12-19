import { defineShape } from '../core/define.ts';

/** A sloping sand bank with a lip that rolls over its sheltered face. */
export const sandFold = defineShape({
  name: 'sand-fold',
  about: 'A granular slip face under a tapering scroll of wind-packed sand.',
  params: { roll: 0.7, flat: 0, twist: 1, grit: 0.04, facet: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.72);
  float x = q.x;
  float f = p_flat;
  float lip = (1.0 - smoothstep(0.12, 0.88, f)) * p_twist;
  float foot = -0.114 * (1.0 - x*x) + 0.014 * sin(11.0*x + p_facet);
  float ridge = -0.14 + 0.19*f + 0.045*sin(p_facet);
  float slope = (x-ridge)/(0.91-sign(x-ridge)*ridge);
  float rise = max(0.0, 1.0 - abs(slope));
  float top = 1.14 * pow(rise, mix(0.95, 0.58, f));
  top -= (1.0-f) * 0.22 * smoothstep(-0.18, 0.13, x) * rise;
  top += 0.024 * sin(12.0*x+p_facet) * rise;
  float bank = max(max(q.y-top, foot-q.y), abs(x)-0.91);

  // Measure the first winding and the turn tucked into it, with a rounded free tip.
  float tuck = smoothstep(0.1,0.75,f);
  vec2 hub = vec2(ridge + 0.34 - 0.16*tuck, 0.96 - 0.13*p_roll - 0.78*tuck);
  vec2 v = q-hub;
  float a = atan(v.y, v.x + 0.00001);
  float turn = 3.141593 - a;
  float endArc = 2.1 + 5.15*p_roll;
  float band = 2.0;
  float stripe = 2.0;
  for (int i=0; i<2; ++i) {
    float s = min(endArc, turn + 6.283185*float(i));
    float r = 0.34 - 0.034*s;
    vec2 offset = v - r*vec2(-cos(s),sin(s));
    float thickness = (0.205 - 0.022*s)*min(1.02,lip);
    band = min(band, length(offset)-thickness);
    stripe = min(stripe, abs(length(v)-r-0.32*thickness) + max(0.0,turn+6.283185*float(i)-endArc));
  }
  band += 0.35*(1.0-smoothstep(0.0,0.28,lip));
  vec2 grain = floor((q+vec2(1.0,0.0)) / p_grit);
  float fleck = hash21(grain + vec2(13.0*PLAY,p_facet));
  float d = min(bank, band) + (fleck-0.5)*p_grit*0.53;
  float seam = x-ridge - (0.23 + 0.12*sin(q.y*4.6+p_facet)) * (1.12-q.y);
  float shade = smoothstep(-0.025,0.045,seam);
  float bed = q.y + 0.22*x*x + 0.09*sin(5.2*x + q.y*2.8 + p_facet) - 0.14*f;
  float stratum = smoothstep(0.76, 0.94, sin(bed*24.0 + 0.23*fleck));
  float rim = 1.0-smoothstep(0.035,0.115,top-q.y);
  vec3 sand = mix(c0,c1,0.1 + 0.63*shade);
  sand = mix(sand,c2,0.23*stratum + 0.34*rim);
  sand = mix(sand,c1,0.55*(1.0-smoothstep(0.02,0.14,q.y-foot)));
  vec3 curl = mix(c0,c2,0.22+0.62*(1.0-smoothstep(0.01,0.05,stripe)));
  curl = mix(curl,c1,0.42*smoothstep(-0.05,0.01,band));
  sand = mix(sand,curl,(1.0-smoothstep(-0.03,0.01,band))*(1.0-smoothstep(0.23,0.59,f)));
  sand = mix(sand, fleck>0.5 ? c2 : c1, 0.56*smoothstep(0.33,0.49,abs(fleck-0.5)));
  return vec4(inked(sand,d*1.55),fillw(d,0.38));
}`,
});
