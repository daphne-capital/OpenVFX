import { defineShape } from '../core/define.ts';

// All three passes use the same material coordinates. The welt bows at the
// wet front, carrying its punch holes and the waxed thread with it.
export const leatherWelt = defineShape({
  name: 'leather-welt',
  about: 'A rolled, saddle-stitched edge with a pair of advancing capillary fronts.',
  params: { layer: 0, width: 0.3, front: 0, stitches: 26, depth: 0.55, swell: 0.04, grain: 1, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_width <= 0.0) return vec4(c0, 0.0);
  float r = length(uv);
  vec2 n = uv / max(r, 0.001);
  float tilt = (PLAY - 0.5) * 1.4;
  vec2 pole = vec2(sin(tilt), cos(tilt));
  float arc = acos(clamp(dot(n, pole), -1.0, 1.0)) / 3.14159265;
  vec2 hide = uv * vec2(23.0, 37.0) * p_grain + PLAY * 11.0;
  float pores = vnoise(hide) - 0.5;
  float fold = vnoise(hide * 0.27) - 0.5;
  float run = mix(arc, 0.5, p_calm) + 0.055 * fold - p_front;
  float ridge = 1.0 - smoothstep(0.0, 0.108, abs(run));
  float w = max(p_width, 0.001);
  float d = r - 0.714 - 0.019 * fold - p_swell * ridge;
  float z = d / w;
  float edge = abs(d) - 0.5 * w;
  float soak = run + 0.13 * z + 0.042 * pores;
  float seam = abs(z - 0.21);
  float bevel = smoothstep(0.32, 0.5, abs(z));
  float roll = 1.0 - smoothstep(0.0, 0.09, abs(z + 0.32));
  float shade = 0.81 + 0.28 * pores + 0.17 * fold + 0.1 * n.y - 0.44 * bevel;
  shade -= 0.28 * (1.0 - smoothstep(0.04, 0.115, seam));
  if (p_layer < 1.5) {
    float welt = smoothstep(0.025, 0.085, z);
    float lining = 1.0 - smoothstep(-0.26, -0.19, z);
    vec3 hideColor = mix(c0, c1, welt);
    hideColor = mix(hideColor, c2, lining * 0.88);
    float coverage = fillw(edge, w);
    if (p_layer > 0.5) {
      float lip = 1.0 - smoothstep(0.0, 0.055, abs(soak));
      hideColor = mix(c1, c0, welt) * (1.0 - p_depth);
      hideColor = mix(hideColor, c2 * (0.82 - 0.5 * p_depth + 0.3 * roll), lining);
      hideColor = mix(hideColor, c2, 0.87 * lip);
      coverage *= fillw(soak - 0.034, 0.075);
    }
    return vec4(inked(hideColor * shade, edge * 3.0), coverage);
  }
  float phase = atan(uv.y, uv.x) / 6.28318531 * p_stitches + PLAY;
  float along = fract(phase + 0.5) - 0.5;
  float pitch = 4.49 / p_stitches;
  float thread = max(0.052 * w, PIXEL * 0.59);
  float span = max(abs(along) - 0.294, 0.0) * pitch;
  float across = d - (0.21 + 0.105 * along) * w;
  float dash = length(vec2(span, across)) - thread;
  float hole = length(vec2((abs(along) - 0.315) * pitch, across)) - thread * 1.56;
  vec3 yarn = mix(c0, c2, 0.62 + 0.32 * along);
  yarn = mix(c1 * 0.35, yarn, fillw(dash, thread));
  yarn *= 1.0 - 0.55 * p_depth * (1.0 - smoothstep(-0.065, 0.01, soak));
  return vec4(yarn, fillw(max(edge, min(hole, dash)), thread));
}`,
});
