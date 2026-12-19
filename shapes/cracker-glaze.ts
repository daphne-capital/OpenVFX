import { defineShape } from '../core/define.ts';

/** The three passes share a die, a docking grid and the same uneven meniscus. */
export const crackerGlaze = defineShape({
  name: 'cracker-glaze',
  about: 'Fluted biscuit, thin setting film and broken window reflection on its wet surface.',
  params: { pass: 0, depth: 0.74, inset: 0.105, holes: 4, shine: 1, grain: 1, cool: 0, salt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - 0.05) / p_depth);
  vec2 d = abs(q) - 0.64;
  float edge = length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - 0.18;
  float teeth = 0.019 * cos(41.0 * min(abs(q.x), abs(q.y)));
  float crust = edge + teeth;
  vec2 noisePos = q + vec2(p_salt, -p_salt);
  float pores = vnoise(noisePos * 48.0);
  float lumps = vnoise(noisePos * 9.0);
  float flecks = vnoise(noisePos * 24.0);
  float glaze = edge + p_inset + 0.052 * (lumps - 0.5) + 0.013 * (flecks - 0.5);
  float spacing = 1.04 / (p_holes - 1.0);
  vec2 centre = clamp(floor(q / spacing + 0.5 * p_holes), vec2(0.0), vec2(p_holes - 1.0));
  vec2 pin = q - (centre - 0.5 * (p_holes - 1.0)) * spacing;
  float eye = length(pin) - min(0.046, spacing * 0.19);
  if (p_pass < 0.5) {
    vec2 foot = abs(q + vec2(0.0, 0.135)) - 0.64;
    float bottom = length(max(foot, vec2(0.0))) + min(max(foot.x, foot.y), 0.0) - 0.18 + teeth;
    float outline = min(crust, bottom);
    float toast = 0.65 + 0.24 * lumps + 0.18 * (pores - 0.5) - 0.25 * smoothstep(-0.075, 0.0, crust);
    vec3 crumb = mix(c0, c2, 0.17 * smoothstep(0.64, 0.8, flecks)) * toast;
    vec3 side = mix(c0, c1, 0.27) * (0.48 + 0.22 * pores + 0.09 * cos(65.0 * q.x));
    vec3 biscuit = mix(side, crumb, fillw(crust, 0.07));
    biscuit *= 1.0 - 0.76 * fillw(eye, 0.05);
    return vec4(inked(biscuit, outline * 1.8), fillw(outline, 0.14));
  }
  // A dry front travels from the exposed edge to the last pool near the centre.
  float distanceIn = -glaze + 0.12 * (lumps - 0.5) + 0.06 * (flecks - 0.5);
  float dry = smoothstep(distanceIn - 0.18, distanceIn + 0.20, p_cool * 1.26 - 0.25);
  float wet = 1.0 - dry;
  float film = max(glaze, -eye + 0.004);
  if (p_pass < 1.5) {
    float lip = smoothstep(-0.074, -0.008, film);
    float grain = (pores - 0.5) * p_grain;
    vec3 syrup = mix(c0, c1, 0.14 + 0.24 * lip + 0.09 * (1.0 - q.y));
    syrup *= 0.91 + 0.15 * lumps + wet * 0.13 * q.y;
    vec3 setGlaze = mix(c0, c1, 0.29) * (0.72 + 0.22 * grain + 0.1 * flecks);
    vec3 coat = mix(syrup, setGlaze, dry);
    coat = mix(coat, c2, 0.26 * wet * fillw(abs(film + 0.033) - 0.014, 0.03));
    return vec4(inked(coat, film * 4.0), fillw(film, 0.08));
  }
  float stripe = q.x - 0.46 * q.y + 0.24 - 0.18 * p_cool + 0.12 * q.y * q.y;
  stripe += 0.066 * (lumps - 0.5) + 0.022 * (flecks - 0.5);
  float gloss = p_shine * wet * (1.0 - 0.65 * p_cool);
  float band = min(abs(stripe) - 0.104 * gloss, abs(stripe - 0.18) - 0.028 * gloss);
  float glint = max(abs(film + 0.035) - 0.019 * gloss, 0.14 - q.y + q.x * 0.35);
  float reflection = max(min(band, glint), film + 0.014);
  float cover = fillw(reflection, 0.065) * smoothstep(0.02, 0.19, gloss);
  // A glossy film concentrates the light into a narrow crest, even over a bright backdrop.
  float crest = 1.0 - smoothstep(0.01, 0.13 * p_shine, abs(stripe));
  vec3 shine = mix(c0, c1, 0.23) * (1.18 + 0.62 * crest) + 0.35 * c2;
  shine = mix(shine, vec3(max(shine.r, max(shine.g, shine.b))), 0.32 * crest);
  return vec4(mix(c2, shine, wet * wet), cover);
}`,
});
