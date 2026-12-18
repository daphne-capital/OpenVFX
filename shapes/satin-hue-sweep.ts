import { defineShape } from '../core/define.ts';

export const satinSweep = defineShape({
  name: 'satin-hue-sweep',
  about: 'Gathered satin with a descending dye wave and a broken specular ribbon on the ridges.',
  params: { folds: 4.5, flare: 0.25, bands: 1.24, shine: 0.48, slant: 0.12, seed: 0, travel: 0, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float v = (0.9 - uv.y) / 1.8;
  float seedAngle = tau * p_seed;
  float bend = sin(v * 4.7 + seedAngle) * 0.045;
  float span = 0.89 * (1.0 - p_flare * (1.0 - v)) + 0.024 * sin(7.0 * v);
  float x = (uv.x - bend) / span;
  // Folds fan out and lean into each other rather than staying parallel.
  float crease = 0.5 * (x + 1.0) * p_folds + p_seed;
  crease += 0.12 * sin(4.4 * x + 3.1 * v) + 0.075 * sin(8.0 * x - 4.0 * v + seedAngle);
  float a = tau * crease;
  float ridge = cos(a);
  float face = 0.5 + 0.5 * cos(a - 0.62 + 0.32 * sin(a));
  float scallop = 0.047 * ridge + 0.037 * sin(3.2 * x + seedAngle);
  float bottom = -uv.y - 0.865 - scallop;
  float top = uv.y - 0.875 + 0.048 * (1.0 - x * x) + 0.013 * ridge;
  float d = max(max(top, bottom), abs(uv.x - bend) - span);
  float seam = abs(bottom + 0.056);
  float piping = 1.0 - smoothstep(0.005, 0.014, seam);
  float hemLight = 0.32 + 0.58 * face;
  float edge = fillw(d, 0.12);
  float phase = tau * (v * p_bands - p_travel + p_slant * x - 0.047 * ridge - 0.08 * x * x);
  float wave = cos(phase);
  float lightness = 0.41 + 0.55 * face + 0.085 * sin(a * 2.0 + 0.6);
  if (p_pass < 0.5) {
    vec3 base = mix(c1, c0, 0.16 + 0.7 * face);
    base = mix(base, c2, 0.18 * pow(face, 4.0));
    return vec4(inked(mix(base * lightness, c2 * hemLight, piping), d * 2.0), edge);
  }
  if (p_pass < 1.5) {
    float band = smoothstep(-0.92, -0.22, wave);
    if (EDGE < 0.2) band = step(-0.61, wave);
    vec3 dye = mix(c2, c1, smoothstep(-0.8, 0.08, wave));
    dye = mix(dye, c0, smoothstep(-0.18, 0.94, wave + 0.24 * sin(phase)));
    return vec4(inked(mix(dye * lightness, c1 * hemLight, piping), d * 2.0), edge * band);
  }
  float reflected = cos(a - 0.12 - 0.38 * sin(phase));
  float flash = 0.5 + 0.5 * cos(phase - 0.56);
  float breadth = p_shine * (1.0 - 0.32 * smoothstep(4.5, 7.0, p_folds));
  float beam = (1.0 - reflected) / (breadth * (0.14 + 0.76 * flash));
  float gloss = 1.0 - smoothstep(0.0, 1.0, beam);
  float streak = gloss * (0.16 + 0.84 * flash * flash);
  if (EDGE < 0.2) streak = step(0.32, streak);
  float filament = 1.0 - smoothstep(0.0, 0.105, beam);
  vec3 satinLight = c0 + (c1 + 0.48 * c2) * filament * 0.86;
  vec3 glint = mix(mix(c1, c2, flash), satinLight, 0.36 + 0.64 * flash);
  return vec4(glint, streak * fillw(d + 0.019, 0.08));
}`,
});
