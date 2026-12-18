import { defineShape } from '../core/define.ts';

// Front view: a folding yoke, rubber foot, carry grip and a recessed reflector.
export const workLampFrame = defineShape({
  name: 'work-lamp-frame',
  about: 'A portable round floodlight in a pivoting stand.',
  params: { stand: 0.75, power: 0.5 },
  glsl: `float lampBox(vec2 q, vec2 b, float bevel) {
  vec2 e = abs(q) - b + bevel;
  return length(max(e, vec2(0.0))) + min(max(e.x, e.y), 0.0) - bevel;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  float r = length(uv);
  float handle = abs(lampBox(uv - vec2(0.0, 0.55), vec2(0.28, 0.17), 0.09)) - 0.038;
  float grip = lampBox(uv - vec2(0.0, 0.72), vec2(0.19, 0.057), 0.035);
  float rail = abs(lampBox(uv + vec2(0.0, 0.1), vec2(0.64, p_stand - 0.1), 0.12)) - 0.041;
  rail = max(rail, uv.y - 0.016);
  float foot = lampBox(q - vec2(0.42, -p_stand), vec2(0.19, 0.064), 0.036);
  float axle = lampBox(q - vec2(0.57, 0.0), vec2(0.12, 0.076), 0.031);
  float bolt = length(q - vec2(0.64, 0.0)) - 0.092;
  float frame = min(min(handle, grip), min(min(foot, rail), min(axle, bolt)));
  float d = min(frame, r - 0.565);
  vec3 metal = mix(c0, c1, 0.26 + 0.34 * q.y);
  metal = mix(metal, c2, fillw(min(grip, foot), 0.12));
  metal = mix(metal, c0, fillw(bolt, 0.13));
  metal = mix(metal, c2, fillw(bolt + 0.051, 0.07));
  float shine = clamp(0.43 + 0.55 * (uv.y - uv.x), 0.0, 1.0);
  vec3 bezel = mix(c0, c1, shine);
  bezel = mix(bezel, c2, stroke(r - 0.54, 0.017));
  bezel = mix(bezel, c0 * 0.38, fillw(r - 0.511, 0.2));
  float facet = abs(fract(atan(uv.y, uv.x + 0.00001) * 1.90986) - 0.5);
  vec3 mirror = mix(c0, c1, 0.15 + 0.42 * facet + 0.25 * shine);
  mirror *= 0.32 + 0.51 * p_power + 0.6 * r;
  bezel = mix(bezel, mirror, fillw(r - 0.315, 0.15));
  bezel = mix(bezel, c2, stroke(r - 0.289, 0.015));
  return vec4(inked(mix(metal, bezel, fillw(r - 0.565, 0.16)), d), fillw(d, 0.21));
}`,
});

export const workLampDiodes = defineShape({
  name: 'work-lamp-diodes',
  about: 'A bright annular diffuser with individual curved LED windows.',
  params: { count: 16, angle: 0, band: 0.135, power: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float radial = abs(r - 0.406);
  float sector = (atan(uv.y, uv.x + 0.00001) + p_angle) * 0.15915494 * p_count;
  float side = (abs(fract(sector) - 0.5) - 0.416) * 2.55 / p_count;
  float w = p_band * (0.3 + 0.2 * p_power);
  float d = radial - w;
  vec2 cell = vec2(side, radial - w * 0.76) + 0.012;
  float led = length(max(cell, vec2(0.0))) + min(max(cell.x, cell.y), 0.0) - 0.012;
  float glint = pow(abs(cos(3.14159265 * sector / p_count * 2.0 + 0.7)), 6.0);
  vec3 glass = mix(c0, c1, 0.12 + 0.22 * p_power + 0.22 * glint);
  vec3 emit = mix(c1, c2, 0.08 + 0.54 * p_power);
  glass = mix(glass, emit, fillw(led, 0.075));
  glass = mix(glass, c2, fillw(led + 0.021, 0.05) * (0.12 + 0.75 * p_power));
  return vec4(glass, fillw(d, 0.11));
}`,
});

export const workLampSpill = defineShape({
  name: 'work-lamp-spill',
  about: 'Light leaking past the lip of the reflector as a soft halo or a solid rim.',
  params: { reach: 0.28, power: 0.5, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) + p_angle;
  float streak = pow(abs(cos(a * 3.0)), 10.0);
  float spread = p_reach * (0.36 + 0.64 * p_power) * (0.87 + 0.13 * streak);
  float d = abs(r - 0.514) - 0.062;
  vec3 col = mix(c0, c1, smoothstep(0.56, 0.56 + spread * 0.74, r));
  if (EDGE <= 0.2) {
    float band = max(r - 0.568 - spread * 0.48, 0.456 - r);
    return vec4(mix(col, c1, 0.4), fillw(band, 0.14));
  }
  float bloom = 1.0 - smoothstep(0.0, spread, max(d, 0.0));
  return vec4(col, bloom * bloom * (0.32 + 0.61 * p_power));
}`,
});
