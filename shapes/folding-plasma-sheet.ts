import { defineShape } from '../core/define.ts';

/** A strip twisting about a travelling wave. Projecting its cross section almost edge-on
 * squeezes the field lines into a bright crease, then exposes the other face. */
export const plasmaFold = defineShape({
  name: 'plasma-fold',
  about: 'A turning plasma membrane, its magnetic contours and its two luminous edges.',
  params: { phase: 0, bend: 0.3, turns: 1.4, depth: 0.4, lines: 6, weight: 1, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.91;
  float phase = p_phase;
  float arc = 4.3*x - phase + 0.38*sin(2.6*x + phase);
  float axis = p_bend*(sin(arc) + 0.18*sin(2.0*arc + 0.7)) + 0.085*x;
  float twist = 3.141593*p_turns*x - phase + 0.39*sin(arc + 1.3);
  float face = cos(twist);
  float endcap = pow(max(0.0, 1.0 - x*x), 0.78);
  float breadth = p_depth*endcap*sqrt(face*face + 0.016);
  float y = uv.y - axis;
  float across = y / max(0.012, breadth);
  float rim = abs(y) - breadth;
  float d = max(rim, abs(uv.x) - 0.91);
  float crease = 1.0 - abs(face);
  float charge = 0.5 + 0.5*cos(9.0*x - 2.0*phase + 1.5*sin(twist));
  float soft = step(0.21, EDGE);
  if (p_pass < 0.5) {
    float shade = clamp(0.44 + 0.33*face + 0.21*across*sin(twist) + 0.12*charge, 0.0, 1.0);
    vec3 body = mix(c1, c0, shade);
    body = mix(body, c2, 0.52*pow(crease, 3.0));
    float fog = halo(max(0.0, d), 0.12) * 0.29 * soft;
    float coverage = fillw(d, 0.18) * (1.0 - soft*(0.38 - 0.28*crease));
    return vec4(inked(body, d*2.0), max(coverage, fog));
  }
  if (p_pass < 1.5) {
    float count = PIXEL > 0.0 ? 2.0 + 0.45*p_lines : p_lines;
    float lanes = floor(count + 0.5) + 1.0;
    float warp = 0.14*sin(5.0*x + phase + across*2.4)*(1.0 - clamp(across*across, 0.0, 1.0));
    float band = (0.5 + 0.5*(across + warp))*lanes;
    float nearest = clamp(floor(band + 0.5), 1.0, lanes - 1.0);
    float dist = abs(band - nearest) * (2.0*breadth / lanes);
    float pulse = pow(0.5 + 0.5*cos(10.0*x - 3.0*phase + nearest*1.3), 5.0);
    float w = p_weight*(0.013 + 0.014*pulse + 0.012*(1.0-soft));
    float a = max(stroke(dist, w), soft*0.45*halo(dist, 0.04));
    vec3 line = mix(c0, c1, (0.22 + 0.28*soft)*(1.0 + sin(nearest*2.4 + phase)));
    return vec4(mix(line, c2, pulse), a*fillw(d + 0.014, 0.04));
  }
  float edge = abs(rim);
  float width = p_weight*(0.026 + 0.019*charge + 0.016*crease);
  float shine = max(stroke(edge, width), soft*0.64*halo(edge, 0.078));
  vec3 rail = mix(c0, c1, smoothstep(-0.035, 0.035, y*face));
  return vec4(mix(rail, c2, charge*charge), shine*fillw(abs(uv.x)-0.91, 0.05));
}`,
});
