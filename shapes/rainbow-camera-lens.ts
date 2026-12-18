import { defineShape } from '../core/index.ts';

// The seam in each sector starts at a corner of the moving polygonal pupil.
export const lensIris = defineShape({
  name: 'rainbow-lens-iris',
  about: 'A knurled focus barrel surrounding overlapping diaphragm blades and a recessed pupil.',
  params: { blades: 7, opening: 0.25, turn: 0, exposure: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) + 0.7 * (PLAY - 0.5);
  float sector = 6.2831853 / p_blades;
  float local = mod(a + p_turn + sector * 0.5, sector) - sector * 0.5;
  float pupil = r * cos(local) - p_opening;
  float skew = acos(clamp(p_opening / max(r, 0.001), 0.0, 1.0));
  float leaf = fract((a + p_turn + skew) / sector);
  float bevel = smoothstep(0.0, 0.08, leaf) * (1.0 - smoothstep(0.94, 1.0, leaf));
  float shine = 0.5 + 0.5 * cos(a - 2.3);
  vec3 steel = mix(c0, c1, 0.12 + 0.38 * leaf) * (0.28 + 0.47 * bevel) * (0.6 + 0.4 * shine);
  vec3 well = mix(c0 * 0.12, c2, p_exposure * (1.0 - smoothstep(0.0, p_opening * 1.1, r)));
  vec3 col = mix(steel, well, fillw(pupil, 0.12));
  col += c1 * 0.42 * stroke(pupil, 0.016);
  float ridges = 0.5 + 0.5 * cos(48.0 * a);
  vec3 rim = mix(c0, c1, shine * 0.42) * (0.23 + 0.24 * ridges);
  col = mix(col, rim, fillw(0.76 - r, 0.08));
  col = mix(col, c0 * 0.12, stroke(r - 0.778, 0.048));
  col = mix(col, mix(c1, c2, 0.4 + 0.6 * shine), stroke(r - 0.827, 0.028));
  col = mix(col, mix(c0, c2, 0.35 + 0.55 * shine), stroke(r - 0.914, 0.042));
  // A window reflected in the curved glass, split by its narrow mullion.
  vec2 pane = vec2(uv.x + uv.y, uv.y - uv.x) * 0.7071;
  float arc = abs(length(uv - vec2(0.045, -0.045)) - max(0.485, p_opening + 0.135)) - 0.034;
  float glint = max(arc, max(abs(pane.x) - 0.24, 0.28 - pane.y));
  glint = max(glint, 0.018 - abs(pane.x - 0.09));
  col = mix(col, mix(c1, c2, 0.6), fillw(glint, 0.055) * (0.68 - 0.3 * p_exposure));
  float d = r - 0.95;
  return vec4(inked(col, d), fillw(d, 0.22));
}`,
});

export const lensCoating = defineShape({
  name: 'rainbow-lens-coating',
  about: 'Spectral interference around the glass, with a curved reflection from the opposite edge.',
  params: { radius: 0.63, band: 0.14, sweep: 0, exposure: 0, dispersion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) + 0.7 * (PLAY - 0.5) + p_sweep;
  float t = (r - p_radius) / p_band;
  float phase = a + 1.3 * t;
  float wave = 0.5 + 0.5 * cos(phase);
  vec3 dye = mix(mix(c0, c1, wave), c2, 0.5 + 0.5 * sin(phase));
  vec3 axis = normalize(vec3(1.0));
  vec3 neutral = dot(axis, c0) * axis;
  vec3 chroma = c0 - neutral;
  vec3 spectral = neutral + 1.45 * (chroma * cos(phase) + cross(axis, chroma) * sin(phase));
  vec3 col = mix(dye, max(spectral, vec3(0.0)), p_dispersion);
  float split = 0.59 + 0.41 * cos(2.0 * a + 0.5);
  float d = abs(r - p_radius) - p_band * (0.14 + 0.55 * split) * (0.45 + 0.55 * p_exposure);
  float echo = abs(r - p_radius + p_band * 1.08) - p_band * 0.16 * split;
  float edge = min(d, max(echo, 0.28 - split));
  float body = fillw(edge, p_band);
  float shine = halo(max(edge, 0.0), 0.105) * 0.48 * p_exposure;
  return vec4(col * (0.54 + 0.65 * p_exposure), EDGE > 0.2 ? max(body, shine) : body);
}`,
});

export const lensStar = defineShape({
  name: 'rainbow-lens-star',
  about: 'Long horizontal diffraction spikes with short diagonal rays and a round luminous source.',
  params: { bloom: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float r = length(q);
  float rays = min(q.y + q.x * 0.045 - 0.042, q.x + q.y * 0.085 - 0.042);
  float crossRay = abs(q.x - q.y) * 0.707 + 0.09 * r - 0.032;
  float d = min(r - p_bloom, min(rays, crossRay));
  float body = fillw(d, 0.12);
  vec3 col = mix(c1, c0, 1.0 - smoothstep(p_bloom * 0.65, p_bloom + 0.14, r));
  float light = halo(max(d, 0.0), 0.1) * (1.0 - smoothstep(0.35, 0.96, r));
  return vec4(col, EDGE > 0.2 ? max(body, light * 0.74) : body);
}`,
});
