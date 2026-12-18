import { defineShape } from '../core/index.ts';

// A chamfered plaque with opposed slotted screw heads and a turned lamp socket.
export const brassMount = defineShape({
  name: 'brass-tick-mount',
  about: 'A milled indicator plate catching a narrow travelling reflection.',
  params: { cut: 0.16, angle: 0.5, seat: 0.3, count: 16, shine: 0.5, wave: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float d = max(max(q.x - 0.92, q.y - 0.58), (q.x + q.y - 1.50 + p_cut) * 0.7071);
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001);
    float slope = uv.x + uv.y * 0.36;
    float band = exp(-32.0 * pow(abs(slope + 0.42 - 0.1 * p_angle), 2.0));
    float grain = sin(uv.y * 192.0 + 2.0 * sin(uv.y * 87.0));
    float sheen = 0.42 + 0.24 * uv.y + 0.34 * band + 0.035 * grain;
    float bevel = smoothstep(-0.07, -0.065, d);
    sheen = mix(sheen, 0.47 + uv.y * 0.56 - 0.16 * uv.x, bevel);
    sheen *= 1.0 - 0.72 * stroke(d + 0.088, 0.015);
    vec3 metal = mix(c0, c1, fillw(d + 0.09, 0.04)) * sheen;
    float face = r - p_seat;
    float turn = pow(abs(cos(a + p_angle)), 6.0);
    float collar = fillw(face - 0.15, 0.09);
    float level = 0.2 + 0.68 * turn + 0.12 * sin(face * 85.0);
    level *= 1.0 - 0.8 * stroke(face - 0.12, 0.022);
    level *= 1.0 - 0.76 * fillw(0.48 - cos(a * p_count), 0.08) * stroke(face - 0.078, 0.051);
    metal = mix(metal, c2 * level, collar);
    metal = mix(metal, c1 * 0.14, fillw(face - 0.027, 0.04));
    vec2 screw = vec2(q.x - 0.683, uv.y);
    float bolt = length(screw);
    float slit = dot(screw, vec2(cos(p_angle), sin(p_angle)));
    float head = (0.56 + 3.5 * screw.y) * (1.0 - 0.86 * stroke(slit, 0.026));
    metal = mix(metal, c0 * 0.13, fillw(bolt - 0.106, 0.09));
    metal = mix(metal, c0 * head, fillw(bolt - 0.079, 0.08));
    float ripple = 1.0 - smoothstep(0.0, 0.18, abs(r - p_wave));
    vec3 flash = mix(c0, c2, 0.24) * (1.04 + 0.36 * band);
    float recess = smoothstep(0.078, 0.13, bolt);
    metal = mix(metal, flash, p_shine * ripple * (0.52 + 0.45 * sheen) * recess);
    return vec4(inked(metal, d), fillw(d, 0.28));
  }`,
});

export const tickLens = defineShape({
  name: 'brass-tick-lens',
  about: 'A domed jewel with a bright filament behind cut glass.',
  params: { beat: 0.5, facets: 12, phase: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - 0.9;
    float a = atan(uv.y, uv.x + 0.00001);
    float facet = 0.5 + 0.5 * cos(a * p_facets + p_phase);
    vec3 rim = mix(c1, c2, 0.24 + facet * 0.55) * (0.64 - 0.29 * uv.y);
    vec3 glass = mix(c1, c0, 0.4 + 0.36 * p_beat - 0.21 * uv.y);
    glass *= 0.52 + 0.42 * p_beat;
    glass = mix(glass, rim, smoothstep(0.58, 0.72, r));
    float filament = fillw(r - 0.17 - 0.37 * p_beat, 0.22);
    glass = mix(glass, c2, filament * (0.36 + 0.64 * p_beat));
    float catchlight = length((uv - vec2(-0.29, 0.42)) * vec2(0.75, 1.38));
    glass = mix(glass, c2, fillw(catchlight - 0.15, 0.14));
    return vec4(inked(glass, d), fillw(d, 0.2));
  }`,
});

export const tickStar = defineShape({
  name: 'brass-tick-star',
  about: 'A sharp pin of light with long, tapered horizontal rays.',
  params: { waist: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) * vec2(1.0, 1.6);
    float d = min(q.x, q.y) - p_waist * pow(max(0.0, 1.0 - max(q.x, q.y)), 3.0);
    d = max(d, max(q.x, q.y) - 0.92);
    return vec4(mix(c0, c1, smoothstep(0.08, 0.82, length(q))), fillw(d, 0.08));
  }`,
});
