import { defineShape } from '../core/define.ts';

/** Both cut faces share a grain coordinate and the same sawtooth boundary. */
export const splitPost = defineShape({
  name: 'split-post',
  about: 'A half post with a knot, annular end grain and a matching torn edge.',
  params: { side: 1, depth: 0.24, open: 0, knot: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.86;
  float y = uv.y + p_side * 0.54;
  float t = clamp(0.5 + x * 0.5, 0.0, 1.0);
  float cut = mix(-0.45, 0.08, clamp(t*8.0, 0.0, 1.0));
  cut += -0.91 * clamp(t*8.0-1.0, 0.0, 1.0) + 1.70 * clamp(t*8.0-2.0, 0.0, 1.0);
  cut += -1.04 * clamp(t*8.0-3.0, 0.0, 1.0) + 0.57 * clamp(t*8.0-4.0, 0.0, 1.0);
  cut += -0.95 * clamp(t*8.0-5.0, 0.0, 1.0) + 1.29 * clamp(t*8.0-6.0, 0.0, 1.0);
  cut -= 0.40 * clamp(t*8.0-7.0, 0.0, 1.0);
  float seam = (p_depth * cut - y) * p_side;
  float endY = y - 1.30;
  float cap = length(vec2(x, endY / 0.115));
  float edge = abs(x) - 1.0 + 0.018*sin(13.0*y+PLAY*4.0);
  float outer = max(edge, max(-1.32-y, endY));
  outer = min(outer, 0.115 * (cap-1.0));
  vec2 knot = vec2(x - p_knot, (y-0.73)*2.6);
  float r = length(knot);
  float grain = x + 0.042*sin(y*5.0+x*3.0) - 0.36*knot.x*exp(-5.0*r*r);
  float stripes = sin(22.0*grain + 1.8*sin(6.0*grain+PLAY*5.0) + y);
  float shade = 0.16 + 0.14*x + 0.47*smoothstep(0.30,0.58,x) + 0.20*smoothstep(0.4,0.9,stripes);
  vec3 wood = mix(c0, c1*0.65, shade);
  wood = mix(wood, c2, 0.65 * (1.0-smoothstep(0.04,0.12,abs(grain+0.66))));
  wood = mix(wood, c1*0.44, max(1.0-smoothstep(0.09,0.14,r),stroke(r-0.245,0.049)));
  float rings = sin(18.0*length(vec2(x*0.84+0.1, endY/0.115)));
  vec3 endWood = mix(c2, c1, 0.38*smoothstep(0.15,0.8,rings));
  wood = mix(wood, endWood, 1.0-smoothstep(0.92,1.0,cap));
  wood = mix(wood, c2, p_open * (1.0-smoothstep(0.04,0.12+0.05*stripes,-seam)));
  // Back the cut with solid wood until the front half pulls away. Otherwise both
  // antialiased lips show the background through the unbroken grain.
  float backing = p_side < 0.0 ? (p_depth * (0.94 - cut) + 0.025) * (1.0-p_open) : 0.0;
  float d = max(outer, seam - backing);
  float outline = max(outer, seam - backing - 0.12*(1.0-p_open));
  return vec4(inked(wood, outline), fillw(d,0.24));
}`,
});
