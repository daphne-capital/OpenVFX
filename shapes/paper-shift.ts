import { defineShape } from '../core/index.ts';

// The cut edge, the ruling and the advancing pigment share paper coordinates.
export const paperWash = defineShape({
  name: 'paper-wash',
  about: 'A dog-eared notebook leaf with a capillary dye front and a rolled lip.',
  params: { layer: 0, span: 0.61, fold: 0.32, rows: 7, front: 0, bleed: 0.15, grain: 0.06, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y += 0.022 * sin(q.x * 4.5 + PLAY * 3.0);
  vec2 edge = vec2(p_span, 0.82) - q;
  float cut = (p_fold - edge.x - edge.y) * 0.7071;
  float border = max(abs(q.x) - p_span, abs(q.y) - 0.82);
  float d = max(border, cut);
  vec2 punch = vec2(q.x + p_span - 0.085, mod(q.y + 0.28, 0.56) - 0.28);
  d = max(d, 0.035 - length(punch));
  float fibre = vnoise(q * vec2(13.0, 61.0) + PLAY * 8.0);
  float tide = q.y + 0.42 * q.x + 0.065 * sin(q.x * 7.0 + PLAY * 5.0)
             + p_grain * (vnoise(q * 9.0 + PLAY * 5.0) + fibre - 1.0) - p_front;
  float dye = 1.0 - smoothstep(-p_bleed, p_bleed, tide);
  vec3 dry = mix(c0, c2, 0.32 * max(-p_tint, 0.0));
  vec3 soaked = mix(c1, c2, 0.46 * max(p_tint, 0.0));
  vec3 paint = mix(dry, soaked, dye);
  float fringe = 1.0 - smoothstep(0.0, p_bleed * 1.5, abs(tide));
  paint = mix(paint, c2, fringe * 0.52);
  float curl = min(p_fold - edge.x, p_fold - edge.y);
  if (p_layer < 0.5) {
    float shadow = smoothstep(-0.085, 0.0, curl) * (1.0 - smoothstep(p_fold, p_fold + 0.07, max(edge.x, edge.y)));
    paint *= 0.94 + 0.10 * fibre + 0.045 * q.y;
    paint *= 1.0 - 0.28 * shadow;
    paint = mix(paint, c2, 0.24 * fillw(-d - 0.039, 0.06));
    return vec4(inked(paint, d), fillw(d, 0.13));
  }
  if (p_layer < 1.5) {
    float row = (q.y + 0.60) * p_rows / 1.12;
    float line = abs(fract(row + 0.5) - 0.5) * 1.12 / p_rows;
    float ends = max(abs(q.x - 0.048) - (p_span - 0.147), abs(q.y + 0.04) - 0.58);
    float ruling = max(ends, line - max(0.012, PIXEL * 0.5));
    float margin = max(abs(q.x + p_span - 0.20) - 0.013, abs(q.y) - 0.78);
    return vec4(mix(paint * 0.36, c2, 0.13), fillw(max(d, min(ruling, margin)), 0.025));
  }
  if (p_layer < 2.5) {
    float flap = max(-curl, cut);
    float crease = clamp(-cut / p_fold, 0.0, 1.0);
    vec3 back = mix(c2, paint, 0.25 + 0.65 * crease);
    return vec4(inked(back, flap * 1.7), fillw(flap, 0.09));
  }
  float wet = abs(tide - 0.24 * p_bleed) - max(0.54 * PIXEL, 0.009 + 0.028 * p_bleed);
  float rim = max(max(d + 0.021, curl), wet);
  return vec4(mix(c2, paint, 0.22), fillw(rim, 0.045));
}`,
});
