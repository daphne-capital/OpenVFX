import { defineShape } from '../core/define.ts';

export const estuary = defineShape({
  name: 'estuary-front',
  about: 'Two surface currents with a shared rolling sediment edge and broken lines of foam.',
  params: { layer: 0, phase: 0, reach: 0, curl: 1, ripples: 8, froth: 1, drift: 1, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float t = p_phase;
    vec2 cycle = vec2(cos(t), sin(t));
    vec2 q = uv;
    float coast = vnoise(uv * 5.0 + p_seed + 0.22 * cycle);
    vec2 bankShape = abs(vec2(q.x, (q.y + 0.09 * q.x + 0.039 * sin(6.0 * q.x + t)) * 1.31));
    float edge = pow(dot(bankShape * bankShape, bankShape * bankShape), 0.25) - 0.825
               + 0.18 * (coast - 0.5) + 0.026 * sin(18.0 * q.y + 3.0 * q.x - t);
    float wet = fillw(edge, 0.27);
    // A tongue of river water runs seaward. Two counter-rotating rolls fold its margins back.
    vec2 a = vec2(0.08 + p_reach, 0.31) + 0.058 * cycle;
    vec2 b = vec2(0.22 + p_reach, -0.18) - 0.076 * cycle.yx;
    vec2 da = q - a;
    float wa = 1.0 - smoothstep(0.0, 0.41, length(da));
    q = a + rot2(p_curl * wa * (1.52 + 0.56 * cycle.y)) * da;
    vec2 db = q - b;
    float wb = 1.0 - smoothstep(0.0, 0.39, length(db));
    q = b + rot2(-p_curl * wb * (2.1 + 0.7 * cycle.x)) * db;
    vec2 flow = q * vec2(4.5, 9.0) + p_seed;
    float silt = vnoise(flow + p_drift * cycle);
    float grain = vnoise(flow * 2.7 - cycle.yx);
    float mouth = -0.25 + 0.64 * exp(-10.0 * (q.y - 0.04) * (q.y - 0.04)) + p_reach;
    float d = q.x - mouth + 0.13 * (silt - 0.5) + 0.047 * (grain - 0.5)
            - 0.065 * sin(7.0 * q.y + t) * p_drift;
    float chop = sin(q.y * p_ripples * 6.283 + 4.0 * silt + 2.5 * q.x - t);
    float crest = smoothstep(0.71, 0.98, chop) * smoothstep(0.35, 0.8, grain);
    if (p_layer < 0.5) {
      float shallows = 1.0 - smoothstep(-0.02, 0.41, d + 0.14 * (grain - 0.5));
      vec3 water = mix(c0, c1, clamp(0.16 + 0.53 * silt + 0.18 * chop, 0.0, 1.0));
      water = mix(water, c2, 0.37 + 0.34 * shallows + 0.26 * crest);
      return vec4(inked(water, edge), wet);
    }
    if (p_layer < 1.5) {
      float tendril = sin(32.0 * d + 4.0 * grain + t);
      float bank = 0.68 + 0.25 * silt + 0.052 * tendril + 0.046 * chop;
      vec3 mud = mix(c0, c1, 0.12 + 0.29 * (1.0 - silt));
      mud = mix(mud * bank, c2, 0.22 * crest + 0.18 * smoothstep(-0.24, 0.0, d));
      return vec4(inked(mud, edge), min(wet, fillw(d, 0.15)));
    }
    float gaps = smoothstep(0.21, 0.65, grain + 0.16 * chop);
    float line = abs(d - 0.012) - p_froth * (0.004 + 0.023 * gaps);
    float spume = max(line, 0.085 * (0.21 - gaps));
    float thread = max(abs(d - 0.078 - 0.03 * silt) - 0.009 * p_froth, 0.08 * (0.59 - silt));
    float broken = max(abs(d + 0.09) - 0.012 * p_froth, 0.09 * (0.63 - grain));
    float lace = min(spume, min(thread, broken));
    return vec4(mix(c1, c0, gaps), min(fillw(lace, 0.045), fillw(edge + 0.033, 0.07)));
  }`,
});
