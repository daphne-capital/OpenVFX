import { defineShape } from '../core/index.ts';

// In profile, a turned cylinder has a broad diffuse band and a narrow reflection.
export const jointProfile = defineShape({
  name: 'joint-profile',
  about: 'A split coupling with stepped ferrules, or a lidded glass jar in profile.',
  params: { height: 0.5, gap: 0, radius: 0.34, vessel: 0, gleam: 0.5 },
  glsl: `
float jointBox(vec2 pt, vec2 halfSize, float corner) {
  vec2 q = abs(pt) - halfSize + corner;
  return length(max(q, vec2(0.0))) + min(max(q.x,q.y),0.0) - corner;
}
vec4 shape(vec2 uv) {
  vec2 pt = uv * 1.7 - vec2(0.0, p_height);
  float r = p_radius;
  float x = abs(pt.x) - p_gap;
  float y = pt.y / r;
  float shaft = jointBox(vec2(x - 0.55, pt.y), vec2(0.47, r * 0.64), 0.045);
  float flange = jointBox(vec2(x - 0.197, pt.y), vec2(0.203, r), 0.045);
  float lip = jointBox(vec2(x - 0.49, pt.y), vec2(0.055, r * 0.76), 0.025);
  float d = min(shaft, min(flange, lip));
  float band = y / mix(0.64, 1.0, fillw(flange,0.12));
  float stripe = fillw(abs(x - 0.12) - 0.041, 0.07);
  float edge = fillw(min(lip,abs(x - 0.355) - 0.024),0.06);
  float shade = fillw(0.4 - x, 0.05) * fillw(x - 0.61,0.08);
  if (p_vessel > 0.5) {
    // The shoulder rolls into a short neck under the ridged cap.
    float body = jointBox(pt - vec2(0.0, 0.04),vec2(r * 1.18, r + 0.04),r * 0.36);
    float neck = jointBox(pt - vec2(0.0,r + 0.09),vec2(r * 0.84,0.15),0.03);
    float cap = jointBox(pt - vec2(0.0,r + 0.2),vec2(r * 1.03,0.09),0.038);
    d = min(body, min(neck,cap));
    band = -pt.x / (r * 1.18);
    stripe = fillw(cap,0.09);
    edge = max(fillw(abs(body + 0.065) - 0.017,0.04),stripe * step(0.6,cos(pt.x * 72.0)));
    shade = fillw(pt.y - 0.01 - 0.04 * cos(pt.x * 5.0),0.09);
  }
  float shine = 0.42 + 0.14 * PLAY + 0.12 * p_gleam;
  float line = fillw(abs(band - shine) - 0.095,0.15);
  if (p_vessel > 0.5) line *= fillw(pt.y - r - 0.055,0.08);
  float face = smoothstep(-0.85, 0.36, band) * (1.0 - 0.52 * smoothstep(0.65, 1.0, band));
  vec3 paint = mix(c1, c0, face);
  paint = mix(paint, c2, max(stripe,edge) * 0.95);
  paint *= 1.0 - 0.38 * shade;
  paint = mix(paint, c0, line * 0.65) * (1.0 + line * 0.42);
  return vec4(inked(paint, d / 1.7), fillw(d / 1.7, 0.24));
}`,
});

export const jointCast = defineShape({
  name: 'joint-cast',
  about: 'An oblique cast with a pinched barrel, a wider collar and a soft outer margin.',
  params: { reach: 1, depth: 0.23, drift: 0, split: 0, vessel: 0, soft: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pt = uv * 1.7;
  float x = (pt.x - p_drift) / p_reach;
  float y = (pt.y + pt.x * 0.085) / p_depth;
  float a = (abs(x) - p_split) / (1.0 - p_split);
  float barrel = length(vec2(max(a - 0.79,0.0) / 0.21, y / 0.62)) - 1.0;
  float collar = length(vec2(max(a - 0.18,0.0) / 0.21, y)) - 1.0;
  float seam = -a * 4.0 - 0.025 - (1.0 - smoothstep(0.0, 0.022, p_split));
  float dist = max(min(barrel, collar), seam);
  if (p_vessel > 0.5) dist = length(vec2(x,y)) - 1.0;
  float d = dist * p_depth / 1.7;
  float body = fillw(d, 0.2);
  float penumbra = halo(max(d,0.0), p_soft);
  float alpha = EDGE > 0.2 ? mix(body, penumbra, 0.46) : body;
  vec3 tint = mix(c0, c1, 0.37 + 0.13 * smoothstep(-0.8,0.12,dist));
  return vec4(tint, alpha);
}`,
});
