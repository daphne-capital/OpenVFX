import { defineShape } from '../core/index.ts';

// The cut bank, wet cast and incoming rope share one profile. In particular the
// last wave cannot leak through a notch in the wall when the bank is hidden.
export const ashCast = defineShape({
  name: 'ash-cavity-cast',
  about: 'A broken bank of volcanic ash with a rising gypsum meniscus and a narrowing pour.',
  params: { layer: 0, depth: 0.42, roughness: 0.1, level: 0, flow: 0, thickness: 0.07, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.0, 0.235);
    vec2 bank = q / vec2(0.72, p_depth);
    bank.x += 0.10 * bank.y + 0.055 * sin(5.0 * bank.y + PLAY * 3.0);
    vec2 grain = bank + vec2(PLAY * 11.0, PLAY * 5.0);
    float grit = vnoise(grain * 34.0);
    float stone = vnoise(grain * 9.0);
    float cut = p_roughness * (1.4 * (vnoise(grain * 3.6) - 0.5) + (stone - 0.5) + 0.32 * (grit - 0.5));
    float lip = length(bank) + cut;
    float wall = (lip - 0.86) * p_depth;
    float phase = T * 14.0;
    float agitation = p_motion * p_flow;
    float reach = p_depth * (-0.94 + 1.60 * p_level);
    float dx = q.x + 0.035;
    float wave = abs(dx) * 39.0 - phase;
    float surface = reach + 0.10 * dx * dx + agitation * (0.014 * sin(wave) - 0.026 * exp(-180.0 * dx * dx));
    if (p_layer < 0.5) {
      float facets = floor(4.0 * stone + 1.6 * grit) * 0.16;
      float strata = fract(9.0 * lip + stone * 0.65);
      float shelf = smoothstep(-0.14, -0.018, wall);
      vec3 shade = c0 * (0.20 + 0.19 * facets + 0.12 * step(0.75, strata) + 0.41 * shelf);
      return vec4(inked(shade, wall - 0.022), fillw(wall - 0.022, 0.13));
    }
    if (p_layer > 2.5) {
      float outer = (lip - 1.13 + 0.09 * (grit - 0.5)) * p_depth;
      float facets = floor(4.0 * stone + 1.6 * grit) * 0.16;
      float ledge = smoothstep(0.03, 0.07, wall + 0.018 * (stone - 0.5));
      vec3 shale = mix(c0, c1, 0.28 * step(0.65, stone)) * (0.40 + 0.54 * facets);
      vec3 rim = mix(shale, c2, 0.10 * ledge + 0.32 * step(0.74, grit));
      return vec4(inked(rim, outer), fillw(max(outer, -wall), 0.09));
    }
    if (p_layer < 1.5) {
      float top = q.y - surface;
      float d = max(wall, top);
      float wet = smoothstep(-0.14, -0.012, top);
      float bevel = smoothstep(-0.068, -0.006, wall);
      float fold = sin(23.0 * q.y + 2.6 * sin(7.0 * q.x) + stone + p_level * 9.0);
      vec3 paste = mix(c0, c1, 0.13 + 0.10 * fold + 0.22 * bevel);
      paste = mix(paste, c2, 0.53 * bevel + 0.21 * (1.0 - wet));
      float rings = length(vec2(dx, (top + 0.060) * 4.5));
      float crest = smoothstep(0.68, 0.95, sin(36.0 * rings - phase)) * (1.0 - smoothstep(0.15, 0.50, rings));
      paste = mix(paste, c1, 0.55 * crest * agitation);
      float edge = abs(top + 0.059 + 0.025 * cos(8.0 * dx));
      float arc = fillw(edge - max(0.012, 0.56 * PIXEL), 0.03) * (1.0 - smoothstep(0.26, 0.42, abs(dx)));
      paste = mix(paste, c2, 0.48 * arc);
      paste = mix(paste, c0, 0.84 * fillw(abs(top + 0.022) - 0.012, 0.035));
      return vec4(inked(paste, d), fillw(d, 0.08));
    }
    float source = 1.13 - 1.55 * p_thickness;
    float h = clamp((q.y - reach) / (source - reach), 0.0, 1.0);
    float bend = 0.36 * h * h * h + p_motion * 0.016 * sin(phase + h * 12.0) * h;
    float arrival = smoothstep(0.16, 0.32, T);
    float tail = reach + (source - reach) * (T < 0.32 ? 1.0 : p_flow);
    float tip = mix(source, reach, arrival);
    float radius = p_thickness * sqrt(p_flow) * (0.82 + 0.74 * h * h + 0.08 * sin(phase + h * 21.0));
    float offset = dx + bend;
    float rope = length(vec2(offset, max(0.0, max(q.y - tail, tip - q.y)))) - radius;
    float foot = length(vec2(dx, (q.y - reach + 0.03) * 2.4)) - 1.94 * p_thickness * p_flow * smoothstep(0.94, 1.0, arrival);
    float d = max(min(rope, foot), min(wall, 0.04 - q.y));
    float ridge = offset / max(0.001, radius);
    vec3 milk = mix(c2, c1, 0.15 + 0.47 * smoothstep(-0.12, 0.94, ridge));
    milk = mix(milk, c0, 0.68 * smoothstep(0.48, 0.98, abs(ridge)));
    milk = mix(milk, c0, 0.87 * fillw(abs(foot + 0.03) - 0.012, 0.035));
    return vec4(inked(milk, d), fillw(d, 0.075) * step(0.005, p_flow));
  }`,
});
