import { defineShape } from '../core/define.ts';

export const wickingGrain = defineShape({
  name: 'wicking-grain',
  about: 'Knotted timber, a spreading stain and the wet menisci riding its growth lines.',
  params: {
    pass: 0, fibres: 7, knot: 0.24, bend: 0, eye: 0, thickness: 0.047,
    reach: 1, beat: 0, rise: 0, dry: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Use the same warped transverse coordinate for the dry grain and the paths.
  float y = uv.y;
  float drift = 0.043 * sin(6.2*y + PLAY*5.0) + 0.018 * sin(11.0*y);
  vec2 q = vec2(uv.x - drift - p_bend, (y - p_eye)*1.15);
  float r = length(q);
  float grain = uv.x - drift - q.x * min(1.0, p_knot*p_knot/max(0.001, r*r));
  float rough = vnoise(vec2(uv.x*45.0, y*3.0 + PLAY));
  float edge = max(abs(uv.x) - 0.87 + 0.014*sin(y*14.0), abs(y) - 0.91 + 0.045*rough);
  float stepX = 1.48/p_fibres;
  float f = grain/stepX + 0.5*p_fibres;
  float i = clamp(floor(f), 0.0, p_fibres - 1.0);
  float x = (f - i - 0.5)*stepX;
  float seed = fract(i*0.618 + 0.32*hash21(vec2(i, PLAY*9.0)) + PLAY);
  float eye = r - p_knot;
  if (p_pass < 0.5) {
    float rings = eye < 0.0 ? 10.0*r : 5.0*grain;
    float stria = fract(rings + 0.13*rough);
    float tone = 0.28 + 0.42*stria + 0.18*rough;
    tone *= 1.0 - 0.65*stroke(x, 0.023);
    tone *= 0.32 + 0.68*smoothstep(-0.03, 0.025, eye);
    vec3 wood = mix(c1, c0, tone) * (0.52 + 0.29*rough);
    wood *= 1.0 - 0.55*stroke(eye, 0.023) - 0.29*stroke(r - 0.5*p_knot, 0.023);
    return vec4(inked(wood, edge), fillw(edge, 0.06));
  }
  float start = 0.28*(1.0-seed);
  float progress = max(0.0, p_rise-start)/(1.0-start);
  float height = progress*p_reach*mix(0.53 + 0.47*seed, 1.0, step(p_fibres, 1.1));
  float top = -0.91 + height*1.60;
  float bottom = -0.94 + p_dry*(2.0 + 0.47*seed);
  float w = max(PIXEL*0.6, p_thickness * (0.73 + 0.36*rough + 0.65*p_beat));
  float cut = max(edge + 0.013, max(bottom-y, -eye));
  float cap = length(vec2(x, max(y-top, 0.0)*1.5));
  if (p_pass < 1.5) {
    float stain = min(cap - w*1.72, y + 0.9 - height*(0.45 + 0.36*rough));
    return vec4(mix(c0, c1, rough*0.35)*0.44, fillw(max(cut, stain), 0.065));
  }
  if (p_pass < 2.5) {
    float glint = stroke(x + w*0.39, w*0.35);
    vec3 liquid = mix(c1*0.52, c0, 0.44 + 0.42*rough);
    liquid = mix(liquid, c2, 0.52*glint + p_beat*0.43);
    return vec4(liquid, fillw(max(cut, cap - w), 0.04));
  }
  vec2 bead = vec2(x, (y - top)*1.42)/w;
  float drop = length(bead);
  vec3 col = mix(c0, c1*0.42, smoothstep(0.44, 1.54, drop));
  col = mix(col, c2, fillw((length(bead - vec2(-0.44, 0.5))-0.55)*w, 0.025));
  return vec4(col, fillw(max(cut, (drop-1.52)*w), 0.035));
}`,
});
