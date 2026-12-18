import { defineShape } from '../core/define.ts';

// The grazing light is stationary: spinning the reflection with the label would
// make the record look like a wheel with spokes instead of polished vinyl.
export const pressing = defineShape({
  name: 'vinyl-pressing',
  about: 'Grooves, a pair of grazing reflections and a bevel on a lacquer disc.',
  params: { grooves: 18, gleam: 0.35, azimuth: 0.6, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = max(r - 0.94, 0.032 - r);
    float ray = abs(dot(uv, vec2(cos(p_azimuth), sin(p_azimuth)))) / max(r, 0.001);
    float shine = smoothstep(1.0 - p_gleam, 1.0, ray);
    float narrow = smoothstep(1.0 - p_gleam * 0.09, 1.0, ray);
    float track = r * p_grooves * 1.65;
    float ridges = 0.5 + 0.5 * cos(6.2831853 * track);
    float detail = smoothstep(0.15, 0.78, SIZE.x) * (1.0 - smoothstep(0.32, 0.82, PIXEL * p_grooves * 1.65));
    float grooves = mix(0.45, ridges, detail);
    float bands = 1.0 - 0.45 * detail * (1.0 - smoothstep(0.06, 0.14, abs(fract(track * 0.25) - 0.5)));
    float level = (0.11 + 0.085 * grooves + 0.29 * shine + 0.11 * narrow) * bands;
    float dyed = (0.62 + 0.16 * grooves + 0.15 * shine) * bands;
    vec3 lacquer = mix(c0, c1, shine * 0.48) * mix(level, dyed, p_tint);
    lacquer += c2 * (0.04 + 0.14 * grooves) * narrow;
    float rim = stroke(r - 0.921, 0.013) + 0.45 * stroke(r - 0.889, 0.008);
    lacquer = mix(lacquer, c1, min(1.0, rim) * (0.35 + 0.6 * shine));
    return vec4(inked(lacquer, d * 2.8), fillw(d, 0.05));
  }`,
});

export const recordLabel = defineShape({
  name: 'vinyl-label',
  about: 'Printed paper label with a split sun motif, short catalogue lines and spindle eye.',
  params: { hole: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = max(r - 0.94, p_hole - r);
    vec3 paper = mix(c0, c1, fillw(uv.y + 0.17, 0.1));
    float sun = length(uv - vec2(0.0, 0.39)) - 0.255;
    paper = mix(paper, c2, fillw(max(sun, 0.32 - uv.y), 0.15));
    float dash = max(abs(uv.x) - 0.46, abs(uv.y - 0.225) - 0.029);
    float line = max(abs(uv.x) - 0.39, abs(uv.y + 0.43) - 0.047);
    float small = max(abs(uv.x) - 0.24, abs(uv.y + 0.59) - 0.025);
    paper = mix(paper, c2, fillw(min(dash, min(line, small)), 0.07));
    paper = mix(paper, c2, stroke(r - 0.845, 0.026));
    paper = mix(paper, c1 * 0.22, fillw(r - p_hole - 0.06, 0.06));
    return vec4(inked(paper, d), fillw(d, 0.08));
  }`,
});

export const vinylTrails = defineShape({
  name: 'vinyl-trails',
  about: 'Curved motion exposures with bright leading tips and long chromatic tails.',
  params: { inner: 0.35, count: 7, length: 2.5, width: 0.6, phase: 0, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float pitch = (0.89 - p_inner) / p_count;
    float ring = (r - p_inner) / pitch;
    float lane = clamp(floor(ring), 0.0, p_count - 1.0);
    float jitter = fract(lane * 0.618 + p_phase);
    float head = 2.39996 * lane + 0.68 * sin(lane * 7.3 + p_phase * 6.28);
    float a = atan(uv.y, uv.x + 0.00001) - head - p_angle;
    float arc = p_length * (0.74 + 0.4 * jitter);
    float t = mod(a + 0.24, 6.2831853) - 0.24;
    float tail = 1.0 - smoothstep(0.0, arc, t);
    float taper = EDGE > 0.2 ? 0.3 + 0.7 * tail : 0.58 + 0.42 * tail;
    float h = max(min(PIXEL * 0.56, pitch * 0.44), pitch * 0.48 * p_width * (0.7 + 0.3 * jitter) * taper);
    float side = abs(ring - lane - 0.5) * pitch;
    float leading = smoothstep(-0.18, 0.04, t);
    float exposure = leading * tail;
    float dist = max(side - h, max(-t - 0.09, t - arc));
    float soft = halo(side, max(0.001, h * 2.6)) * exposure;
    float solid = fillw(dist, 0.04);
    vec3 pigment = mix(c0, c1, smoothstep(0.24, 0.78, jitter));
    pigment = mix(pigment, c2, 0.7 * (1.0 - smoothstep(0.0, 0.32, abs(t))));
    float coverage = EDGE > 0.2 ? max(soft * 0.72, solid * exposure) : solid;
    return vec4(pigment * (0.45 + 0.55 * tail), coverage);
  }`,
});
