import { defineShape } from '../core/define.ts';

// A slit of light with a hot spine and two separated spectral fringes.
export const slitBeam = defineShape({
  name: 'blackout-slit-beam',
  about: 'A beam opening from a single focal point along a lens axis.',
  params: { focus: 0, tilt: 0, boost: 0, width: 0.05, reach: 1, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = rot2(p_tilt) * vec2((uv.x - p_focus) * ASPECT, uv.y);
  float x = abs(v.x) / (ASPECT + abs(p_focus) * ASPECT + 0.3);
  float y = abs(v.y);
  float w = max(0.001, p_width * (0.24 + 0.76 * p_power) / (1.0 + 3.2 * x));
  float d = max(y - w, (x - p_reach) * ASPECT);
  float body = fillw(d, w);
  float hot = fillw(y - 0.55 * w, w * 0.5);
  float ray = stroke(y - w * 1.67, w * 0.18) * (1.0 - smoothstep(0.0, p_reach + 0.001, x));
  float spill = halo(max(0.0, d), w * 3.7) * EDGE * 0.69;
  vec3 spine = c2 + p_boost * (c0 + c1);
  vec3 rgb = mix(c1, mix(c0, spine, hot), body);
  return vec4(rgb, max(body, max(ray, spill)));
}`,
});

export const shutterFlare = defineShape({
  name: 'blackout-shutter-flare',
  about: 'A pointed aperture star with a broken spectral reflection.',
  params: { focus: 0, tilt: 0, boost: 0, radius: 0.65, points: 6, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = rot2(p_tilt) * vec2((uv.x - p_focus) * ASPECT, uv.y) / max(0.001, p_radius);
  float r = length(v);
  float angle = atan(v.y, v.x + 0.00001);
  float spokes = pow(abs(cos((angle - p_phase) * p_points)), 14.0);
  float lens = max(0.0, 1.0 - abs(v.x) * 9.0);
  float edge = 0.16 + 0.49 * spokes + 0.61 * lens * lens * (1.0 - 0.8 * spokes);
  float star = fillw(r - edge, 0.18);
  float corona = halo(r, 0.51) * EDGE;
  float ghost = stroke(r - 0.73, 0.018) * 0.48 * smoothstep(0.65, 1.0, abs(sin(angle + p_phase + 0.48)));
  vec3 centre = c2 + p_boost * (c0 + c1);
  vec3 rgb = mix(c1, mix(c0, centre, 1.0 - smoothstep(0.17, 0.58, r)), star);
  return vec4(rgb, max(star, max(ghost, corona)));
}`,
});

export const blackoutVeil = defineShape({
  name: 'blackout-veil',
  about: 'The screen goes dark from both sides of a closing slit, then clears evenly.',
  params: { focus: 0, tilt: 0, shut: 0, tint: 0.08, painted: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = rot2(p_tilt) * vec2((uv.x - p_focus) * ASPECT, uv.y);
  float edge = smoothstep(0.0, 1.1, abs(v.y) + 0.18 * abs(uv.x));
  float a = smoothstep(0.0, 1.0, p_shut + 0.55 * edge * (1.0 - p_shut));
  vec3 band = mix(c0, c1, smoothstep(0.1, 0.51, edge));
  vec3 dye = mix(band, c2, smoothstep(0.56, 0.89, edge));
  float shade = mix(p_tint * (1.0 - 0.82 * edge), 0.78 + p_tint * 0.6 - 0.19 * edge, p_painted);
  return vec4(dye * shade, a);
}`,
});
