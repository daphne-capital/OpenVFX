import { defineShape } from '../core/define.ts';

// The semicircular crown and straight jambs share one signed distance on every layer.
const arch = `float archDist(vec2 p, float w) {
  float spring = 0.77 - w;
  return max(length(vec2(p.x, max(0.0, p.y - spring))) - w, -p.y - 0.76);
}`;

export const farWindow = defineShape({
  name: 'far-window',
  about: 'An arched view over two ridges, with a sun, a fanlight and a divided sash.',
  params: { breadth: 0.54, sun: 0.13, bar: 0.026, drift: 0, salt: 0.5 },
  glsl: `${arch}
vec4 shape(vec2 uv) {
  float d = archDist(uv, p_breadth);
  float x = uv.x / p_breadth;
  float y = uv.y;
  float high = 0.77 - p_breadth;
  vec2 sun = uv - vec2(p_breadth * (-0.46 + 0.07 * p_salt), high + 0.415 * p_breadth);
  float radius = p_sun * p_breadth / 0.54;
  vec3 sky = mix(c2, c0, smoothstep(-0.26, 0.75, y));
  sky = mix(sky, c2, 0.42 * halo(length(sun), radius * 2.4));
  sky = mix(sky, c1 * 0.64, fillw(length(sun) - radius - 0.018, 0.07));
  sky = mix(sky, c2, fillw(length(sun) - radius, 0.075));
  float ridge = -0.23 + 0.29 * (1.0 - abs(x - 0.54)) + 0.045 * sin(10.0 * x + p_salt) + p_drift;
  float nearHill = -0.49 - 0.19 * x + 0.04 * sin(6.5 * x + p_salt * 4.0);
  vec3 view = mix(sky, mix(c0, c1, 0.65) * 0.81, fillw(y - ridge, 0.2));
  view = mix(view, c1 * 0.53, fillw(y - nearHill, 0.17));
  float post = min(abs(uv.x), min(abs(y - high), abs(y + 0.28)));
  float bevel = min(abs(uv.x + p_bar * 0.7), min(abs(y - high - p_bar * 0.7), abs(y + 0.28 - p_bar * 0.7)));
  vec3 wood = mix(c1 * 0.34, c0, 0.62 * fillw(bevel - p_bar * 0.23, 0.035));
  view = mix(view, wood, fillw(post - p_bar, 0.045));
  return vec4(inked(view, d), fillw(d, 0.12));
}`,
});

export const mirrorSilver = defineShape({
  name: 'mirror-silver',
  about: 'A reflected bust and paired glints in silvering eaten away by a luminous granular tide.',
  params: { breadth: 0.54, phase: 0, salt: 0.5, grain: 9, gleam: 0.09, track: 0 },
  glsl: `${arch}
vec4 shape(vec2 uv) {
  float d = archDist(uv, p_breadth);
  vec2 q = vec2(uv.x / p_breadth, uv.y / 0.76);
  vec2 grain = p_grain * uv + vec2(7.0, 17.0) * p_salt;
  float pits = 0.35 * (vnoise(grain) - 0.5) + 0.16 * (vnoise(grain * 3.4) - 0.5);
  float tide = length(q - vec2(-0.11, 0.09)) + pits + 0.32 - p_phase * 2.32;
  float cut = max(d, -tide);
  float strip = uv.x - 0.51 * uv.y - p_track;
  vec3 silver = mix(c1, c0, 0.46 + 0.34 * uv.y + 0.15 * sin(5.0 * strip));
  vec2 face = uv - vec2(0.14 * p_track, 0.025);
  float head = length(face * vec2(1.26, 1.0)) - 0.239;
  float neck = max(abs(face.x) - 0.102, abs(face.y + 0.26) - 0.12);
  float coat = length((face + vec2(0.0, 0.71)) * vec2(0.83, 1.0)) - 0.39;
  float reflection = min(head, min(neck, coat));
  silver = mix(silver, c1 * 0.42, fillw(reflection, 0.3));
  float shine = min(abs(strip) - p_gleam, abs(strip - p_gleam * 1.85) - p_gleam * 0.29);
  silver = mix(silver, c2, 0.77 * fillw(shine, 0.09));
  silver = mix(silver, c2, 0.35 * fillw(abs(strip - 0.56) - p_gleam * 0.5, 0.06));
  silver = mix(silver, c1 * 0.46, fillw(tide - 0.125, 0.06));
  silver = mix(silver, c2, fillw(tide - 0.071, 0.05));
  return vec4(silver, fillw(cut, 0.05));
}`,
});

export const windowBezel = defineShape({
  name: 'window-bezel',
  about: 'A stepped gilt arch with a flared sill, cut jewel and a bevel that catches the light.',
  params: { breadth: 0.54, rim: 0.112, glint: 0 },
  glsl: `${arch}
vec4 shape(vec2 uv) {
  float d = archDist(uv, p_breadth);
  float band = max(-0.014 - d, d - p_rim);
  vec2 ledge = abs(uv + vec2(0.0, 0.76 + 0.5 * p_rim)) - vec2(p_breadth + 1.42 * p_rim, 0.61 * p_rim);
  float sill = max(ledge.x, ledge.y);
  float jewel = abs(uv.x) + 0.8 * abs(uv.y - 0.77 - 0.41 * p_rim) - 0.62 * p_rim;
  float edge = min(band, min(sill, jewel));
  float level = d / p_rim;
  float glint = 0.5 + 0.5 * sin(8.0 * (uv.x - uv.y) + p_glint);
  vec3 rail = mix(c1 * 0.54, c0, 0.36 + 0.54 * glint);
  rail = mix(rail, c2, (0.35 + 0.53 * glint) * fillw(abs(level - 0.24) - 0.1, 0.07));
  rail = mix(rail, c1 * 0.43, fillw(abs(level - 0.62) - 0.085, 0.06));
  rail = mix(rail, mix(c1 * 0.5, c0, step(-0.76 - 0.48 * p_rim, uv.y)), fillw(sill, 0.05));
  rail = mix(rail, mix(c2, c0, step(0.0, uv.x)), fillw(jewel, 0.05));
  return vec4(inked(rail, edge), fillw(edge, 0.08));
}`,
});
