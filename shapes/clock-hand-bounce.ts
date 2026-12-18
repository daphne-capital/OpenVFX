import { defineShape } from '../core/define.ts';

/** An open clock face: concentric metal lips, engraved minutes and twelve raised hour batons. */
export const clockHandDial = defineShape({
  name: 'clock-hand-dial',
  about: 'A bevelled skeleton dial with lozenge quarter marks and an exposed spindle.',
  params: { rim: 0.09, baton: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float outer = 0.95;
  float inner = outer - p_rim;
  float bevel = (outer - r) / p_rim;
  float band = max(r - outer, inner - r);
  float shine = smoothstep(-0.6, 0.7, sin(2.0 * a + 0.9));
  vec3 metal = mix(c0, c1, 0.15 + 0.72 * shine);
  metal = mix(metal, c2, 0.8 * smoothstep(0.52, 0.61, bevel));
  metal = mix(metal, c1, 1.0 - smoothstep(0.03, 0.14, abs(bevel - 0.27)));
  float rail = abs(r - (inner - 0.038)) - 0.009;
  float q = abs(fract(a * 1.9098593 + 0.5) - 0.5) * 0.5235988;
  float quarter = abs(fract(a * 0.6366198 + 0.5) - 0.5);
  float h = inner - 0.08 - r;
  float stick = max(q * r - 0.026, max(-h, h - p_baton));
  float jewel = abs(h - p_baton * 0.62) + q * r * 1.55 - p_baton * 0.78;
  float hour = quarter < 0.06 ? jewel : stick;
  float minute = abs(fract(a * 9.5492966 + 0.5) - 0.5) * 0.1047198;
  float tick = max(minute * r - 0.009, abs(h - 0.022) - 0.021);
  float stud = min(abs(r - 0.091) - 0.019, r - 0.042);
  float detail = min(min(hour, tick), min(rail, stud));
  float d = min(band, detail);
  vec3 face = quarter < 0.06 && hour < tick ? c1 : c0;
  if (rail < min(hour, tick) || r < 0.12) face = c2;
  vec3 rgb = band < detail ? metal : face;
  return vec4(inked(rgb, d * 4.0), fillw(d, 0.045));
}`,
});
