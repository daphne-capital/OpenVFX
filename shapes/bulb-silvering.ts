import { defineShape } from '../core/define.ts';

// All passes share the same glass boundary so the moving meniscus never leaves the glass.
export const silveredGlass = defineShape({
  name: 'silvered-glass',
  about: 'A glass envelope, a deposited mirror and its moving white edge, or a print on a pane.',
  params: { layer: 0, front: 0, slope: 0.38, band: 0.08, rim: 0.03, grain: 0.03,
    shift: 0, tint: 1, imprint: 0, polish: 0.5 },
  glsl: `float glassBox(vec2 q, vec2 b, float r) {
  vec2 w = abs(q) - b + r;
  return length(max(w, vec2(0.0))) + min(max(w.x, w.y), 0.0) - r;
}
vec3 glassTone(vec3 c) {
  float luminance = 0.27*c.r + 0.63*c.g + 0.10*c.b;
  return mix(vec3(luminance), c, p_tint);
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, 0.20);
  float bulb = length(q) - 0.61;
  float neck = glassBox(uv + vec2(0.0, 0.36), vec2(0.242, 0.208), 0.065);
  float h = max(0.19 - abs(bulb - neck), 0.0);
  float shell = min(bulb, neck) - h*h / 0.76;
  float pane = glassBox(uv, vec2(0.73, 0.80), 0.095);
  float edge = mix(shell, pane, p_imprint);
  vec3 base = glassTone(c0);
  vec3 low = glassTone(c1);
  vec3 high = glassTone(c2);
  // A dark-on-light palette still needs a sky reflection against the dark mirror.
  float skyLift = (1.0 - p_tint) * (1.0 - smoothstep(0.22, 0.69, max(high.r, max(high.g, high.b))));
  if (p_layer > 0.5) high = mix(high, min(vec3(1.0), base * 2.25), skyLift);
  if (p_layer < 0.5) {
    float line = stroke(edge, p_rim);
    vec3 metal = mix(low * 0.58, base, 0.5 + 0.5*sin(uv.x*21.0 + 2.2));
    float thread = uv.y - uv.x*0.135;
    float tooth = cos(76.0*thread);
    float socket = glassBox(uv + vec2(0.0, 0.668), vec2(0.235 + 0.013*tooth, 0.147), 0.046);
    float tip = glassBox(uv + vec2(0.0, 0.811), vec2(0.123, 0.063), 0.047);
    float seat = min(socket, tip) + p_imprint;
    metal *= 0.67 + 0.33*tooth;
    metal = mix(metal, high, smoothstep(0.6, 1.0, tooth)*0.78);
    float stem = abs(abs(uv.x) - (0.087 + 0.19*(uv.y+0.34)));
    float wire = max(stem-max(0.015, 0.53*PIXEL), abs(uv.y+0.20)-0.344);
    float coil = max(abs(uv.y-0.145 + 0.035*cos(uv.x*13.0))-max(0.022, 0.58*PIXEL), abs(uv.x)-0.185);
    float filament = fillw(min(wire, coil) + p_imprint, 0.08);
    vec3 glass = mix(low, base, smoothstep(-0.22, 0.22, q.x + 0.32*q.y));
    glass = mix(glass, high, smoothstep(0.14, 0.63, q.y - q.x));
    vec3 rgb = mix(glass, inked(metal, seat*2.0), fillw(seat, 0.25));
    return vec4(rgb, max(max(line, filament), fillw(seat, 0.25)));
  }
  if (p_layer > 2.5) {
    float rail = max(abs(length(q)-0.508)-p_rim*0.85, abs(q.y-0.255)-0.162);
    float fleck = max(abs(length(q)-0.52)-p_rim*0.5, abs(q.y+0.165)-0.126);
    float arcs = min(max(rail, q.x), max(fleck, -q.x));
    float paneGlint = max(abs(uv.x - 0.47*uv.y + 0.65)-p_rim, abs(uv.y-0.45)-0.21);
    float mark = mix(arcs, paneGlint, p_imprint);
    return vec4(mix(base, high, 0.75), fillw(max(mark, edge+0.036), 0.1));
  }
  vec2 finger = vec2(uv.x - 0.19*uv.y, uv.y*0.78);
  float printEdge = length(finger) - 0.48;
  finger.y += 0.055*sin(8.0*finger.x+p_shift) + 0.12;
  float whorl = length(finger) + 0.035*sin(5.0*finger.y+1.4);
  float ridge = abs(fract(whorl*15.0)-0.5)/15.0 - max(0.019, PIXEL*0.56);
  float mask = mix(edge+0.016, max(printEdge, ridge), p_imprint);
  float mottling = vnoise(uv*16.0 + p_shift) - 0.5;
  float flow = p_slope*uv.x - q.y + 0.33*dot(q,q) + p_grain*mottling;
  float delta = flow - p_front;
  if (p_layer > 1.5) {
    float lip = max(mask, abs(delta)-p_band);
    float peak = 1.0-smoothstep(0.12*p_band, 0.64*p_band, abs(delta));
    vec3 hot = mix(base, mix(high, min(2.6*low, vec3(1.0)), skyLift), peak);
    return vec4(hot, fillw(lip, 0.16));
  }
  // A curved horizon and two long reflected windows divide the silver into bright and dark bands.
  float horizon = q.y + 0.63*q.x*q.x + 0.13*q.x + 0.045*sin(6.0*q.x+p_shift);
  float reflected = smoothstep(-0.04, 0.025, horizon);
  float sky = 0.98 - 0.92*smoothstep(0.0, 0.65, horizon);
  float ground = 0.14 + 0.79*smoothstep(0.0, 0.59, -horizon);
  float lum = mix(ground, sky, reflected);
  lum = mix(lum, 0.53 + 0.45 * lum, p_imprint);
  float window = abs(q.x - 0.31*q.y + 0.31*dot(q,q) + 0.23 - p_polish*0.18);
  float streak = 1.0-smoothstep(0.047, 0.083, window);
  streak += 0.6*(1.0-smoothstep(0.009, 0.026, abs(window-0.116)));
  vec3 coat = mix(low * (0.45 + p_tint * 0.43), base, smoothstep(0.23, 0.84, lum));
  coat = mix(coat, high, clamp(streak*0.82 + 0.25*reflected + 0.08*mottling, 0.0, 1.0));
  float d = max(mask, delta);
  return vec4(coat, fillw(d, 0.14));
}`,
});

export const silverGlint = defineShape({
  name: 'silver-glint', about: 'Four tapered rays at a specular point on the mirror.', params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float d = sqrt(q.x) + sqrt(q.y) - 0.93;
  return vec4(mix(c0, c1, smoothstep(0.05, 0.54, length(q))), fillw(d, 0.32));
}`,
});
