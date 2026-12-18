import { defineShape } from '../core/define.ts';

export const lanternPool = defineShape({
  name: 'lantern-pool',
  about: 'A soft pool of light with a broken caustic at its outer edge.',
  params: { rays: 12, phase: 0, aperture: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 beam = vec2(uv.x / max(0.001, p_aperture), uv.y);
  float r = length(beam);
  float a = atan(beam.y, beam.x + 0.00001) + p_phase;
  float fan = pow(max(0.0, cos(p_rays * a)), 5.0);
  float reach = 0.68 + 0.055 * cos(a * 2.0) + 0.12 * fan;
  float edge = r - reach;
  float rim = stroke(edge, 0.018 + 0.016 * fan) * smoothstep(0.25, 0.72, cos(4.0*a));
  if (EDGE < 0.2) {
    float outer = fill(r - 0.65 - 0.05 * cos(2.0*a) - 0.045 * fan);
    float inner = fill(r - 0.43 - 0.035 * fan);
    float arc = stroke(r - 0.57 - 0.046 * cos(2.0*a), 0.034 + 0.012 * fan);
    vec3 band = mix(c1, c0, inner);
    return vec4(mix(band, c2, 0.68 * arc), outer);
  }
  float light = exp(-4.8 * r * r) * (1.0 - smoothstep(0.72, 0.98, r));
  float shafts = fan * smoothstep(0.26, 0.46, r) * (1.0 - smoothstep(0.45, 0.92, r));
  vec3 color = mix(c0, c1, smoothstep(0.22, 0.69, r));
  return vec4(mix(color, c2, rim), max(light + 0.17 * shafts, rim * 0.42));
}`,
});

export const lanternCase = defineShape({
  name: 'lantern-case',
  about: 'Loop handle, flared vent cap, sliding metal leaves and a stepped foot around a clear opening.',
  params: { gap: 0.35 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float hoop = abs(length(vec2(x, y - 0.735)) - 0.172) - 0.047;
  float neck = max(x - 0.157, abs(y - 0.574) - 0.067);
  float roof = max(abs(y - 0.45) - 0.102, (x + 1.48 * (y - 0.35) - 0.515) * 0.56);
  float sill = max(x - 0.51, abs(y - 0.344) - 0.038);
  float foot = max(abs(y + 0.53) - 0.083, (x + 0.52 * (y + 0.53) - 0.425) * 0.88);
  float lip = max(x - 0.497, abs(y + 0.621) - 0.042);
  float body = max(abs(y + 0.068) - 0.401, x - 0.409 - y * 0.055);
  float leaves = max(body, p_gap - x);
  float frame = min(min(min(hoop, neck), min(roof, sill)), min(min(foot, lip), leaves));
  float seam = min(abs(x - p_gap - 0.025), abs(x - 0.365 - y * 0.055));
  float trim = max(stroke(seam, 0.026) * fill(body), max(fill(sill), fill(lip)));
  float bevel = smoothstep(-0.42, 0.38, uv.x) * 0.42;
  vec3 metal = mix(c0, c1, bevel + 0.21 * fill(roof));
  metal = mix(metal, c2, trim * 0.86);
  float vents = max(abs(y - 0.454) - 0.041, min(x, abs(x - 0.13)) - 0.026);
  frame = max(frame, -vents);
  return vec4(inked(metal, frame * 2.8), fillw(frame, 0.12));
}`,
});

export const lanternPane = defineShape({
  name: 'lantern-pane',
  about: 'A tapered tongue of light behind the faceted glass of a lantern.',
  params: { sway: 0, wick: 0.55 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 glassPoint = uv * 1.5;
  float y = glassPoint.y * 0.5 + 0.5;
  float x = abs(glassPoint.x);
  float pane = max(x - 1.02, abs(glassPoint.y) - 1.0) / 1.5;
  float t = (y - 0.12) / p_wick;
  float waist = max(0.0, 4.0 * t * (1.0 - t));
  float fire = abs(glassPoint.x - p_sway*t*t) - 0.59 * sqrt(waist) * (1.0 - 0.71*t);
  fire = max(fire, max(-t, t - 1.0));
  float facet = smoothstep(0.55, 0.59, x) * 0.35 + 0.33 * y;
  vec3 glass = mix(c0, c1, facet);
  float flame = max(fillw(fire, 0.23), EDGE * halo(max(0.0, fire), 0.31));
  return vec4(mix(glass, c2, flame), fillw(pane, 0.08));
}`,
});
