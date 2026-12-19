import { defineShape } from '../core/define.ts';

/** The top ellipse and the front hoops share a projection, so the cords meet both hoops. */
export const ropeDrum = defineShape({
  name: 'rope-drum',
  about: 'A barrel drum with a stretched skin, paired hoops and zigzag lacing.',
  params: { depth: 0.54, cords: 5, phase: 0, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.8;
  float arc = sqrt(max(0.0, 1.0 - x*x));
  float y = -uv.y - 0.215 * arc;
  float skin = (length(vec2(x, uv.y / 0.215)) - 1.0) * 0.215;
  float shell = max(abs(uv.x) - 0.8, max(y - p_depth, -y));
  float d = min(skin, shell);
  float key = 0.5 + 0.5 * cos(4.0 * x + 1.2);
  vec3 paint = mix(c0, c1, 0.12 + 0.42 * key);
  paint *= (0.42 + 0.36 * arc + 0.18 * key) * (1.0 - 0.38 * y / p_depth);
  float seam = min(y, p_depth - y);
  float t = clamp((y - 0.06) / (p_depth - 0.12), 0.0, 1.0);
  float turn = asin(clamp(x, -1.0, 1.0)) / 3.141593 + 0.5;
  float cell = abs(fract(turn * p_cords + p_phase) - 0.5) * 2.0;
  float line = abs(cell - t) * 0.21;
  paint = mix(paint, c0*0.38, stroke(line, 0.065));
  paint = mix(paint, c2, stroke(line, 0.031));
  vec3 band = mix(c0, c2, 0.25 + 0.48 * key);
  band = mix(band, c2, stroke(seam - 0.026, 0.025));
  paint = mix(paint, band, fillw(seam - 0.078, 0.18));
  float head = length(vec2(x, uv.y / 0.215));
  vec3 leather = mix(c1, c2, 0.22 + 0.53 * p_heat * (1.0 - smoothstep(0.1, 0.99, head)));
  leather = mix(leather, c0, 0.65 * smoothstep(0.78, 0.93, head));
  paint = mix(paint, leather, fillw(skin + 0.013, 0.2));
  return vec4(inked(paint, d * 1.7), fillw(d, 0.35));
}`,
});

/** A half ellipsoid cut along the front of an ellipse, rather than a sphere behind a straight mask. */
export const drumCanopy = defineShape({
  name: 'drum-canopy',
  about: 'A vaulted light with a crescent reflection and a bright curved contact line.',
  params: { heat: 1, crown: 0.66, rim: 0.04, phase: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.68;
  float y = uv.y / p_crown;
  float foot = uv.y + 0.175 * sqrt(max(0.0, 1.0 - x*x));
  float r = length(vec2(x, max(y, 0.0)));
  float edge = (r - 1.0) * 0.68;
  float d = max(edge, -foot);
  float rim = stroke(edge + p_rim * 0.53, p_rim);
  float contact = stroke(foot - 0.02, 0.052);
  float source = 1.0 - smoothstep(0.0, 0.82, length(vec2(0.76*x, y + 0.12)));
  float fresnel = smoothstep(0.62, 1.0, r);
  float arc = stroke(r - 0.83, 0.075) * (1.0 - smoothstep(0.11, 0.32, abs(x + p_phase))) * step(0.35, y);
  float energy = max(source, fresnel * 0.83);
  vec3 body = mix(c1, c0, 0.22 + 0.78 * energy);
  body = mix(body, c2, max(max(rim, contact), max(arc, source * source)) * (0.28 + 0.72 * p_heat));
  body *= mix(0.38, 0.65, p_flat) + mix(0.62, 0.35, p_flat) * p_heat;
  float glass = max(max(rim, contact), max(arc, 0.23 + 0.71 * energy));
  // Flat paint loses luminous area instead of turning into a dark opaque ball.
  float inner = max(0.0, 0.96 - p_rim - 1.65 * p_heat);
  float cavity = length(vec2(x, (y - 0.34) / 0.59));
  float coverage = fillw((inner - cavity) * 0.48, 0.12);
  float a = fillw(d, 0.4) * mix(glass, coverage, p_flat);
  float spill = halo(max(d, 0.0), 0.16) * 0.38 * EDGE * p_heat;
  return vec4(inked(body, d * 2.6), max(a, spill));
}`,
});
