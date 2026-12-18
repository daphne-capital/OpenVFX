import { defineShape } from '../core/index.ts';

// Polar coordinates keep the two diffracted edges concentric as the bow opens.
export const wireSunbow = defineShape({
  name: 'wire-sunbow',
  about: 'An arc of dispersed light intercepted by the oblique shadow of a wire.',
  params: { arc: 1.3, breadth: 0.25, wire: 0.06, slope: 0.4, offset: 0, layer: 0, dispersion: 1, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.0, 0.52);
    float angle = atan(q.x, max(q.y, 0.001));
    float r = length(q) - 0.775;
    float endDist = (abs(angle) - p_arc) * 0.775;
    float taper = smoothstep(0.0, 0.28, -endDist);
    float halfBand = 0.5 * p_breadth * (0.5 + 0.5 * taper);
    float d = max(abs(r) - halfBand, endDist);
    float band = clamp(0.5 + 0.5 * r / max(halfBand, 0.001), 0.0, 1.0);
    float beam = angle - p_sweep;
    float gleam = exp(-16.0 * beam * beam);
    float lineX = p_offset + 0.085 * (PLAY - 0.5);
    float lineY = sqrt(max(0.0, 0.775 * 0.775 - lineX * lineX));
    float slit = abs(q.x - lineX - p_slope * (q.y - lineY));
    float edge = slit - max(0.5 * p_wire, 0.6 * PIXEL);
    if (p_layer > 1.5) {
      float shade = fillw(edge, 0.055);
      if (EDGE > 0.2) shade = max(shade, 0.42 * halo(max(0.0, edge), 0.035));
      return vec4(c0, shade * fillw(d, 0.13));
    }
    if (p_layer > 0.5) {
      float line = abs(r + 0.5 * p_breadth + 0.059) - max(0.024, PIXEL * 0.65);
      float rim = fillw(max(line, endDist + 0.14), 0.04);
      return vec4(mix(c0, c1, gleam), rim * fillw(-edge, 0.05));
    }
    // Rotate the theme pigment around the neutral axis to disperse its hue.
    // Explicit game palettes instead span the band in their given order.
    vec3 axis = normalize(vec3(1.0));
    float phase = (band - 0.35) * -4.85;
    vec3 gray = axis * dot(axis, c0);
    vec3 rainbow = gray + (c0 - gray) * cos(phase) + cross(axis, c0) * sin(phase);
    vec3 palette = mix(mix(c2, c1, smoothstep(0.0, 0.52, band)), c0, smoothstep(0.52, 1.0, band));
    vec3 pigment = mix(palette, clamp(rainbow, 0.0, 1.0), 0.88 * p_dispersion);
    float caustic = 0.5 + 0.5 * cos(37.7 * band);
    vec3 col = pigment * (0.86 + 0.14 * caustic) + 0.18 * gleam * c1;
    float cover = fillw(d, 0.14);
    if (EDGE > 0.2) cover = max(cover, 0.36 * halo(max(d, 0.0), 0.07)) * mix(0.15, 1.0, taper);
    return vec4(inked(col, d), cover);
  }`,
});
