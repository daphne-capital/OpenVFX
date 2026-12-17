import { defineShape } from '../core/define.ts';

/** One face of a wave. A shared phase keeps the slope and reflections on the same contour. */
export const waterVibrationFace = defineShape({
  name: 'water-vibration-face',
  about: 'A rippled water contour that breaks into arcs as the swell flattens.',
  params: { radius: 0.5, width: 0.04, phase: 0, bend: 0.01, side: 0, light: 0, loss: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(0.0001, r);
  float a = atan(n.y, n.x + 0.00001);
  float drift = p_phase + 2.7 * U;
  float slope = sin(5.0*a + drift) + 0.52*sin(9.0*a - drift) + 0.27*sin(17.0*a + p_phase);
  float shine = 0.5 + 0.5*cos(2.0*a + p_light + 0.32*slope);
  float fleck = 0.5 + 0.5*sin(11.0*a - drift + 1.6*slope);
  float crest = r - p_radius - p_bend*slope;
  float w = p_width*(0.75 + 0.42*shine + 0.19*fleck);
  float h = 0.5*w;
  float d = crest;
  float mask = 0.62 + 0.25*shine + 0.13*fleck;
  if (p_side < -0.5) {
    d += 1.15*w;
    h *= 0.84;
    mask -= 0.13 + 0.16*fleck;
  }
  if (p_side > 0.5) {
    d -= 0.36*w;
    h *= 0.49;
    mask = 0.57*shine + 0.61*fleck - 0.56 + 0.1*sin(21.0*a + drift);
  }
  float dist = max(abs(d) - max(h, 0.32*PIXEL), 0.12*(p_loss - mask));
  float stripe = smoothstep(-0.8, 0.75, d/max(h, 0.0001) + 0.45*slope);
  vec3 tint = mix(c0, c1, stripe);
  tint = mix(tint, c2, smoothstep(0.58, 1.0, shine*fleck));
  float coverage = fillw(dist, 0.13);
  if (EDGE > 0.2) {
    coverage = max(coverage, 0.34 * halo(max(dist, 0.0), w * 0.68));
  }
  return vec4(tint, coverage);
}`,
});
