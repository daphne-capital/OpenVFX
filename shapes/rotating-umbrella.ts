import { defineShape } from '../core/define.ts';

export const umbrellaShade = defineShape({
  name: 'rotating-umbrella-shade',
  about: 'A stationary lawn sampled in sunlight and through revolving cloth, with a fixed pole and turning ribs.',
  params: { pass: 0, angle: 0, span: 0.72, depth: 0.79, panels: 8, scallop: 0.18, tufts: 10, shade: 0.71, turf: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // Root every fan of three blades in lawn coordinates, including the ones under the cloth.
  vec2 lawn = uv * vec2(1.0, 1.07);
  vec2 g = lawn * p_tufts + vec2(p_turf, 0.0);
  g.x += floor(g.y) * 0.37;
  vec2 cell = floor(g);
  float seed = hash21(cell);
  float lean = hash21(cell + 3.7);
  vec2 blade = fract(g) - vec2(0.37 + 0.25 * lean, 0.15 + 0.32 * seed);
  blade.y /= 0.87 + 0.38 * lean;
  blade.x -= (lean - 0.38) * blade.y * 0.46;
  float h = clamp(blade.y / 0.54, 0.0, 1.0);
  float sliver = min(abs(blade.x), abs(abs(blade.x) - 0.34 * h));
  float tip = 0.54 - 0.52 * abs(blade.x);
  float tuft = fillw(max(sliver - 0.11 * (1.0 - h), max(-blade.y, blade.y - tip)) / p_tufts, 0.019);
  float mottle = vnoise(lawn * 4.2 + p_turf);
  float grain = vnoise(lawn * p_tufts * 2.5 + p_turf);
  float edge = length(lawn) - 0.89 + 0.12 * (mottle - 0.5) + 0.06 * (grain - 0.5) - tuft * 0.019;
  vec3 leaf = p_pass < 0.5 ? c0 : c1;
  vec3 root = p_pass < 0.5 ? c1 : c0;
  float sun = smoothstep(0.30, 0.74, grain + (lean - 0.5) * 0.18);
  vec3 grass = mix(leaf, root, 0.14 + 0.53 * mottle) * (0.72 + 0.22 * grain);
  grass = mix(grass, c2, max(0.52 * sun, tuft * (0.62 + 0.34 * lean)));
  if (p_pass < 0.5) return vec4(inked(grass, edge * 3.0), fillw(edge, 0.18));

  // Project the turn onto an ellipse without rotating the sun direction or the shaft.
  vec2 q = (uv - vec2(0.0, 0.065)) / vec2(1.0, p_depth);
  float r = length(q);
  float a = atan(q.y, q.x + 0.00001) - p_angle;
  float sector = 6.2831853 / p_panels;
  float arc = abs(fract(a / sector + 0.5) - 0.5) * 2.0;
  float dip = arc * (2.0 - arc);
  float rim = p_span * (1.0 - p_scallop * min(1.0, 8.0 / p_panels) * dip);
  float d = r - rim + 0.012 * (seed - 0.5) - 0.009 * tuft;
  vec2 shaft = vec2(-0.23, -0.815);
  vec2 v = uv - vec2(0.0, 0.065);
  float pole = length(v - shaft * clamp(dot(v, shaft) / dot(shaft, shaft), 0.0, 1.0)) - 0.018;
  float rib = r * sin(arc * sector * 0.5) - max(0.013, PIXEL * 0.6);
  float hub = r - 0.049;
  vec3 shade = mix(grass, root, 0.27) * (1.0 - 0.86 * p_shade);
  if (p_pass < 1.5) {
    float fold = 0.5 + 0.5 * cos(a * p_panels * 0.5 + 0.5 * a * mod(p_panels, 2.0));
    shade *= 0.84 + 0.26 * fold + 0.24 * smoothstep(-0.07, 0.0, d);
    return vec4(inked(shade, d * 3.5), fillw(d, 0.32));
  }
  float ribs = min(pole, min(hub, max(rib, r - p_span - 0.012)));
  return vec4(inked(shade * 0.34, ribs * 6.0), fillw(ribs, 0.085));
}`,
});
