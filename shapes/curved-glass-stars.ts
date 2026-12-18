import { defineShape } from '../core/define.ts';

// Look up each star in the undistorted sky. Wrapping the column before hashing
// gives the same patch of sky on either side of the loop seam.
export const passingStars = defineShape({
  name: 'passing-stars',
  about: 'A scrolling star plane viewed through a convex oval window.',
  params: { columns: 10, travel: 1, bend: 0.3, phase: 0, point: 0.1, rays: 1, flicker: 1, visibility: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.88;
  float r = length(q);
  vec2 sky = q * (1.0 + p_bend * dot(q,q)) / (1.0 + p_bend);
  vec2 grid = (sky * vec2(0.5, 0.36) + vec2(p_phase + U * p_travel, p_phase * 0.71)) * p_columns;
  vec2 cell = floor(grid);
  cell.x = mod(cell.x, p_columns);
  float h = hash21(cell + vec2(2.7, 4.2));
  vec2 offset = vec2(hash21(cell + 3.1), hash21(cell + 9.8)) - 0.5;
  // Leave space for the longest ray without lining up the dimmer stars.
  float bright = smoothstep(0.62, 0.84, h) * p_rays;
  vec2 d = abs(fract(grid) - 0.5 - offset * (0.57 - 0.24 * bright));
  float pulse = 0.5 + 0.5 * cos(6.2831853 * (h * 7.0 + U * (3.0 + floor(h * 4.0))));
  float twinkle = mix(1.0, 0.68 + 0.48 * pulse, p_flicker);
  float unit = 1.76 / p_columns;
  float radius = p_point * (0.54 + h * 0.66 + 0.32 * bright) * twinkle;
  float visible = smoothstep(0.0, 0.18, p_visibility - 0.8 * (1.0 - h));
  float limb = (1.0 - smoothstep(0.82, 0.99, r)) * visible;
  float coreSize = max(radius, 0.42 * PIXEL / unit) * limb;
  float dist = length(d);
  // Pinched four-point diffraction crosses on the brighter stars only.
  float arm = d.x + 0.82 * d.y + 14.0 * d.x * d.y;
  float spike = min(0.27, 2.35 * radius) * bright * limb;
  float sdf = min(dist - coreSize, arm - spike) * unit;
  float a = fillw(sdf, max(0.001, coreSize * unit));
  float haze = EDGE * 0.52 * halo(dist, max(0.001, 2.3 * radius)) * limb;
  vec3 tint = mix(c0, c1, smoothstep(0.35, 0.65, h));
  tint = mix(tint, c2, smoothstep(0.76, 0.94, h));
  return vec4(tint, max(a, haze) * visible * (1.0 - smoothstep(0.96, 0.99, r)));
}`,
});

export const curvedPane = defineShape({
  name: 'curved-star-pane',
  about: 'A bevelled glass edge with paired curved reflections from the cabin.',
  params: { rim: 0.048, shine: 1, sway: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float w = max(p_rim, PIXEL * 1.2);
  float edge = r - 0.89;
  float band = abs(edge) - w * 0.5;
  float facing = dot(uv, vec2(-0.62, 0.78));
  float bevel = smoothstep(-0.38, 0.24, edge / w + facing * 0.42);
  vec3 glass = mix(c1, c0, bevel);
  glass = mix(glass, c2, smoothstep(0.65, 0.89, abs(facing)) * 0.72);
  float a = fillw(band, w);
  float film = EDGE * 0.28 * pow(min(1.0, r / 0.89), 4.0) * fillw(edge, 0.08);
  float slide = 0.085 * sin(6.2831853 * (U + p_phase)) * p_sway;
  vec2 v = uv / max(0.01,r);
  float lobe = smoothstep(0.76, 1.0, dot(v, vec2(-0.68, 0.733)) + slide * v.x);
  float echo = smoothstep(0.87, 1.0, dot(v, vec2(0.84, -0.543)) - slide * v.y);
  float arc = abs(r - 0.763 + 0.035 * uv.x) - 0.048 * lobe * p_shine;
  float streak = abs(r - 0.687 + 0.06 * uv.x) - 0.014 * lobe * p_shine;
  float bounce = abs(r - 0.803) - 0.029 * echo * p_shine;
  float gleam = max(fillw(min(arc, streak), 0.035) * smoothstep(0.0, 0.14, lobe),
                    fillw(bounce, 0.025) * smoothstep(0.0, 0.14, echo));
  return vec4(mix(glass, c2, gleam), max(max(a, film), gleam));
}`,
});
