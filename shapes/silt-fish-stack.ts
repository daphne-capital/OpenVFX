import { defineShape } from '../core/define.ts';

export const riverPerch = defineShape({
  name: 'silt-river-perch',
  about: 'A striped perch with a folding forked tail, swept fins and a round eye.',
  params: { beat: 0, roll: 0, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // Use the half length as the unit along both axes.
  float x = uv.x;
  float hinge = smoothstep(0.24, 0.94, -x);
  float y = uv.y * 0.49 - hinge * 0.105 * p_beat;
  y /= p_depth;
  float t = (x - 0.115) / 0.72;
  float belly = (y - 0.021 * sin(4.0*x)) / (0.25 + 0.067*t);
  float trunk = (length(vec2(t, belly)) - 1.0) * 0.245;
  float fan = (-x - 0.45) / (0.455 - 0.06*abs(p_beat));
  float tail = max(max(-fan, fan - 0.62 - abs(y)*1.7)*0.4, abs(y) - (0.038 + 0.198*fan));
  float dorsal = max(abs(x+0.08) * 0.56 + abs(y-0.191) - 0.173, 0.12-y);
  float pelvic = max(abs(x-0.025+0.76*(-y-0.19))*0.9 + abs(y+0.19) - 0.145, y+0.1);
  float d = min(min(trunk, tail), min(dorsal, pelvic));
  vec3 fin = mix(c1, c2, 0.22 + 0.54*smoothstep(0.14, 0.36, abs(y)));
  float line = y - 0.027*sin(4.7*x + p_roll) + 0.026;
  vec3 flank = mix(c2, c0, smoothstep(-0.16, -0.055, line));
  flank = mix(flank, c1, 0.8*smoothstep(0.035, 0.205, line));
  float bars = smoothstep(0.45, 0.77, cos(25.0*(x-0.25*y))) * smoothstep(-0.015,0.145,y);
  flank = mix(flank, c1 * 0.58, bars * (1.0-smoothstep(0.19,0.39,x)));
  flank = mix(flank, c2, 0.88*fillw(abs(line)-0.017,0.09));
  float gill = abs(length(vec2(x-0.62, y-0.045))-0.265) - 0.012;
  flank = mix(flank,c1*0.46,fillw(gill,0.08)*(1.0-smoothstep(0.4,0.48,x)));
  float finlet = length(vec2((x-0.15)*0.47, y+0.063-0.35*(x-0.15))) - 0.064;
  flank = mix(flank, fin, fillw(finlet,0.14));
  vec3 body = mix(fin,flank,fillw(trunk,0.3));
  vec2 eye = vec2(x-0.592,y-0.064);
  body = mix(body,c2,fillw(length(eye)-0.081,0.13));
  body = mix(body,c1*0.13,fillw(length(eye-vec2(0.01,0.0))-0.054,0.08));
  body = mix(body,c2,fillw(length(eye-vec2(0.023,0.02))-0.016,0.04));
  return vec4(inked(body,d*1.55),fillw(d,0.32));
}`,
});

export const riverSilt = defineShape({
  name: 'silt-river-bank',
  about: 'A slowly billowing lens of suspended sediment with scalloped edges.',
  params: { drift: 0, swell: 0, turbidity: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pos = uv * vec2(2.7,4.9) + vec2(PLAY*5.0,0.0);
  float folds = vnoise(pos + vec2(p_drift, p_swell));
  float grain = vnoise(pos*2.4 - vec2(p_swell, p_drift));
  float fog = 0.72*folds + 0.28*grain;
  float drift = vnoise(vec2(uv.y * 13.0 + p_swell, PLAY*3.0 + p_drift));
  vec2 eddy = vec2(uv.x + (drift-0.5)*0.19, uv.y*0.91);
  float d = max(length(eddy) - 0.69 - (fog-0.5)*0.37, length(uv) - 0.94);
  float shade = clamp(0.48 + 0.42*fog - 0.53*uv.y,0.0,1.0);
  float density = smoothstep(0.25, 0.76, fog + 0.13*uv.y);
  vec3 pigment = mix(c0, c1, 0.12 + 0.76*density);
  pigment = mix(pigment, c2, 0.32*shade*(1.0-density));
  if (EDGE < 0.2) {
    float strand = vnoise(vec2(uv.x*3.6 + p_drift, uv.y*13.0 + p_swell));
    float wisp = max(d + 0.26*(0.62-strand), length(uv)-0.94);
    float band = 0.23 + 0.12*step(wisp,-0.09) + 0.13*step(wisp,-0.29);
    return vec4(inked(pigment*band*p_turbidity, wisp*3.0),fill(wisp));
  }
  float mist = (1.0-smoothstep(-0.49,0.23,d)) * (0.61+0.38*fog);
  return vec4(pigment * (0.24+0.37*shade) * p_turbidity, mist);
}`,
});
