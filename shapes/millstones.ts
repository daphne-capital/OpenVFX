import { defineShape } from '../core/define.ts';

/** A pair of short cylinders viewed from just above the grinding plane. */
export const millstones = defineShape({
  name: 'millstone-pair',
  about: 'Counter-rotating dressed stones with a feed eye, deep furrows and a recessed grinding seam.',
  params: { angle: 0, thickness: 0.27, gap: 0.035, flutes: 10 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.91;
  float y = uv.y - 0.13;
  float reach = sqrt(max(0.0, 1.0 - x*x));
  float lip = 0.245 * reach;
  float cap = p_thickness + p_gap;
  float d = (length(vec2(x, (y - clamp(y, -cap, cap)) / 0.245)) - 1.0) * 0.34;
  float front = y + lip;
  float upper = step(p_gap, front);
  float turn = mix(-p_angle, p_angle, upper);
  float longitude = asin(clamp(x, -1.0, 1.0)) - turn;
  float band = front - mix(-cap, p_gap, upper);
  float course = longitude * (p_flutes + 2.0 * (1.0 - upper)) / 6.2831853;
  float groove = abs(fract(course + 0.05 * band) - 0.5);
  float nick = vnoise(vec2(cos(longitude), sin(longitude)) * 17.0 + band * 22.0);
  float wallLight = 0.22 + 0.38 * reach - 0.19 * x + 0.16 * upper;
  vec3 col = mix(c1, c0, wallLight) * (0.67 + 0.31 * nick);
  col *= 1.0 - 0.49 * fillw(groove - 0.036, 0.05);
  col = mix(col, c2, 0.54 * fillw(abs(band - p_thickness + 0.028) - 0.013, 0.025));
  col *= 0.64 + 0.36 * smoothstep(0.0, 0.075, band);
  // The lower face shows through the slot, mostly shadowed under the runner.
  float slot = fillw(abs(front) - p_gap, 0.03);
  col = mix(col, c1 * (0.21 + 0.3 * smoothstep(-p_gap, p_gap, -front)), slot);
  vec2 face = vec2(x, (y - cap) / 0.245);
  float r = length(face);
  float a = atan(face.y, face.x + 0.00001) - p_angle;
  float tool = fract(a * p_flutes / 6.2831853 + r * 0.62);
  float furrow = abs(tool - 0.5) * r;
  float stone = vnoise(vec2(cos(a), sin(a)) * r * 19.0);
  vec3 top = mix(c0, c2, clamp(0.44 - 0.24 * x + 0.18 * face.y + 0.27 * stone, 0.0, 1.0));
  top = mix(top, c1 * 0.45, fillw(furrow - 0.064, 0.045) * fillw(r - 0.92, 0.1));
  top = mix(top, c2, fillw(abs(r - 0.94) - 0.025, 0.04));
  top = mix(top, c1, fillw(r - 0.285, 0.09));
  top = mix(top, c2, fillw(r - 0.245, 0.07));
  top = mix(top, c1 * 0.23, fillw(r - 0.19, 0.04));
  col = mix(col, top, fillw(r - 1.0, 0.09));
  return vec4(inked(col, d), fillw(d, 0.13));
}`,
});
