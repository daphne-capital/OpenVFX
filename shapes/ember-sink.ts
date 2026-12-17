import { defineShape } from '../core/define.ts';

// A sheared top face with a separate cut edge. The origin is on the upper surface.
export const forgePlate = defineShape({
  name: 'forge-plate',
  about: 'Brushed plate with clipped corners, a milled bevel and four slotted fasteners.',
  params: { depth: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
    float v = uv.y - 0.06;
    float y = clamp(v, -0.55, 0.55);
    float x = uv.x - 0.18 * y;
    vec2 b = abs(vec2(x, v)) - vec2(0.82, 0.55);
    float face = max(max(b.x, b.y * 0.52), b.x + b.y * 0.52 + 0.076);
    vec2 edge = vec2(max(abs(x) - 0.82, abs(x) - 0.744 + (abs(y) - 0.55) * 0.52),
                     max(v - 0.55, -v - 0.55 - p_depth) * 0.52);
    float body = max(edge.x, edge.y);
    float sweep = x - 0.32 * v;
    float sheen = 1.0 - smoothstep(0.0, 0.29, abs(sweep + 0.38));
    float grain = hash21(vec2(floor(uv.y * 83.0), floor(uv.x * 2.0)));
    vec3 steel = mix(c0, c1, 0.37 + 0.18 * v + 0.10 * grain);
    steel = mix(steel, c2, 0.12 + 0.42 * sheen + 0.17 * step(0.48, sweep));
    vec3 rim = mix(c0 * 0.48, c1, 0.24 + 0.18 * sheen);
    rim *= 0.6 + 0.4 * smoothstep(-0.80, -0.50, v);
    vec3 metal = mix(rim, steel, fillw(face, 0.22));
    float bevel = stroke(face + 0.025, max(0.029, PIXEL));
    metal = mix(metal, mix(c1, c2, 0.65 + 0.28 * sign(v - x)), bevel);
    vec2 screw = (abs(vec2(x, v)) - vec2(0.647, 0.285)) * vec2(1.0, 0.66);
    float r = length(screw);
    metal = mix(metal, c0 * 0.35, fillw(r - 0.075, 0.09));
    vec3 bolt = mix(c1, c2, 0.42 + 0.34 * sign(screw.y));
    bolt = mix(bolt, c0 * 0.45, stroke(screw.x + 0.45 * screw.y, 0.022));
    metal = mix(metal, bolt, fillw(r - 0.051, 0.06));
    return vec4(inked(metal, body * 1.7), fillw(body, 0.32));
  }`,
});

export const forgeCoal = defineShape({
  name: 'forge-coal',
  about: 'A faceted cinder with a luminous fracture, occluded from below by the molten lip.',
  params: { cut: -1, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = rot2(p_turn) * uv;
    float side = max(abs(q.x + 0.15 * q.y) - 0.62, abs(q.y - 0.22 * q.x) - 0.71);
    float corner = max(abs(q.x + q.y) - 0.98, abs(q.x - q.y) - 0.91);
    float d = max(max(side, corner * 0.71), p_cut - uv.y);
    float seam = abs(q.x - 0.31 * abs(q.y + 0.17) + 0.14);
    float facet = step(0.0, q.x + 0.58 * q.y - 0.09);
    vec3 coal = mix(c1 * 0.55, c0, 0.28 + 0.63 * facet);
    coal = mix(coal, c0, 0.75 * fillw(d + 0.12, 0.25));
    coal = mix(coal, c2, max(fillw(seam - 0.071, 0.12), fillw(length(q + vec2(0.18, 0.23)) - 0.22, 0.25)));
    return vec4(inked(coal, d), max(fillw(d, 0.48), EDGE * 0.42 * halo(max(0.0, d), 0.23)));
  }`,
});

export const forgePool = defineShape({
  name: 'forge-pool',
  about: 'Hot uneven lip around a cooling pit, with short radial fissures.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.y, uv.x + 0.0001);
    float r = length(uv);
    float wave = sin(7.0 * a + 5.0 * PLAY) + 0.5 * sin(13.0 * a + 2.0);
    float lip = r - 0.54 - 0.038 * wave;
    float ray = abs(sin(4.0 * a + 0.45 * sin(11.0 * r) + PLAY));
    float crack = max(ray * r * 0.24 - 0.022, r - 0.75 - 0.12 * sin(5.0 * a));
    float d = min(lip - 0.085, max(crack, 0.48 - r));
    vec3 valley = mix(c1 * 0.24, c0, p_heat * (0.23 + 0.38 * r));
    vec3 hot = mix(c0, c2, p_heat * (0.55 + 0.32 * wave));
    vec3 col = mix(valley, hot, smoothstep(-0.17, -0.055, lip) * (0.33 + 0.67 * p_heat));
    return vec4(inked(col, d * 3.0), max(fillw(d, 0.14), EDGE * 0.5 * p_heat * halo(max(0.0, d), 0.24)));
  }`,
});
