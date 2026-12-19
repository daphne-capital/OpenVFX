import { defineShape } from '../core/define.ts';

// Bend in trunk space so the feet stay planted and the heavy shelves ride the same curve.
export const gustFir = defineShape({
  name: 'gust-fir',
  about: 'Four overlapping skirts of fir needles with separate, receding shelves of snow.',
  params: { bend: 0, span: 0.52, phase: 0, snow: 0, depth: 0.15, right: 0, left: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = clamp((uv.y + 0.92) / 1.8, 0.0, 1.0);
  float x = uv.x - p_bend * h * h;
  float side = step(0.0, x);
  float d = max(abs(x) - (0.061 - 0.046*h), abs(uv.y + 0.18) - 0.74);
  vec3 col = mix(c0,c1,0.25*side);
  if (p_snow > 0.5) d = 2.0;
  for (int j = 0; j < 4; ++j) {
    float i = 3.0 - float(j);
    float a = p_phase + 2.6*i + side*1.7;
    float span = p_span * (0.49 + 0.17*i) * (1.0 + 0.055*sin(a));
    float r = abs(x) / span;
    float level = 0.88 - i*0.315 - uv.y;
    float slope = (0.43 + 0.032*i) * (1.21*r - 0.21*r*r);
    float tufts = 0.05 * abs(fract(4.5*r + 0.1*sin(a)) - 0.5) * 2.0;
    float bottom = 0.32 + 0.018*i + (0.205 + 0.014*i)*r*r - tufts;
    float edge = max((r-1.0)*span, max((slope-level)*0.58, level-bottom));
    vec3 needle = mix(c0,c1,0.22 + 0.40*(1.0-side) + 0.24*step(level, bottom-0.085));
    vec3 paint = mix(needle,c0,0.5*smoothstep(0.24,0.43,level));
    if (p_snow > 0.5) {
      float loss = smoothstep(0.0, 0.43, mix(p_left,p_right,side) - 0.16*i);
      float lump = 0.017*cos(r*19.0 + a) + 0.012*sin(r*31.0 + a);
      float lip = slope + (p_depth + lump)*(1.0-0.44*loss)*(1.0-0.54*r);
      float end = 0.96 - (0.51 + 0.09*sin(a))*loss;
      edge = max((r-end)*span, max((slope-0.026-level)*0.58, (level-lip)*0.64));
      edge += 0.015 * smoothstep(end-0.08,end,r);
      paint = mix(c1,c0,smoothstep(lip-0.066,lip-0.026,level));
      paint = mix(paint,c2,0.26*side);
    }
    if (edge < 0.002) col = paint;
    d = min(d, edge);
  }
  return vec4(inked(col, d*2.5), fillw(d, 0.14));
}`,
});
