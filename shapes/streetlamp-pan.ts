import { defineShape } from '../core/define.ts';

// The camera samples a smaller window of the scene so neither edge needs to smear.
export const streetPan = defineShape({
  name: 'streetlamp-truck', warp: true,
  about: 'Horizontal camera travel within a gently cropped picture.',
  params: { inset: 0.1, side: 0 },
  glsl: `vec2 warp(vec2 uv) {
    return vec2((p_side - uv.x) * ASPECT, -uv.y) * p_inset;
  }`,
});

// Work in half-frame widths horizontally and half-frame heights vertically. All
// three passes look up the same bay, including the partial ones at the edges.
const row = { count: 4, travel: 0, seed: 0, radius: 1, height: 0.3, shine: 1, focus: 0 };
const bay = `
  float lane = (uv.x + p_travel) * p_count * 0.5;
  float index = floor(lane + 0.5);
  float x = (lane - index) * 2.0 / p_count;
  float y = uv.y - p_height;
  float vary = hash21(vec2(index + 13.0, p_seed));
  float scale = p_radius * (0.93 + vary * 0.14);
  float edge = EDGE < 0.2 ? step(abs(uv.x), 0.947) : 1.0 - smoothstep(0.78, 0.985, abs(uv.x));
  float beam = exp(-5.5 * (uv.x - x - p_focus) * (uv.x - x - p_focus));
  float power = p_shine * (0.66 + 0.16 * vary + 0.33 * beam);
`;

export const streetFixtures = defineShape({
  name: 'streetlamp-fixtures', about: 'Finials, copper hoods, tapering lantern frames and fluted posts.',
  params: row,
  glsl: `vec4 shape(vec2 uv) {${bay}
    vec2 q = vec2(abs(x), y) / scale;
    float foot = uv.y + 0.73;
    float shaft = max(abs(x) - (0.019 + 0.011 * clamp(-y, 0.0, 1.0)) * scale, max(y + 0.14 * scale, -foot));
    float base = max(abs(x) - scale * (0.053 - 0.15 * foot), abs(foot - 0.09) - 0.09);
    float rim = max(abs(x) - 0.067 * scale, abs(foot - 0.022) - 0.022);
    float collar = max(q.x - 0.047, abs(q.y + 0.234) - 0.022);
    float cup = max(q.x - 0.078, abs(q.y + 0.17) - 0.034);
    float cage = max(q.x - (0.087 + 0.117 * q.y), abs(q.y) - 0.16);
    float hood = max(q.x + 0.89 * (q.y - 0.182) - 0.133, abs(q.y - 0.246) - 0.072);
    float eave = max(q.x - 0.14, abs(q.y - 0.164) - 0.019);
    float knob = length(vec2(q.x * 1.42, q.y - 0.347)) - 0.042;
    float metal = min(min(shaft, min(base, rim)), min(min(collar, cup), min(cage, min(knob, min(hood, eave)))));
    float trim = min(rim, min(collar, min(eave, knob)));
    vec3 brass = mix(c0, c1, 0.23 + 0.46 * step(x, 0.0));
    brass = mix(brass, c2, 0.84 * fillw(trim, 0.035));
    brass *= 0.49 + 0.39 * fillw(trim, 0.04) + 0.22 * step(0.15, q.y) + 0.32 * fillw(shaft, 0.04);
    return vec4(inked(brass, metal * 3.8), fillw(metal, 0.065) * edge);
  }`,
});

export const streetGlass = defineShape({
  name: 'streetlamp-glass', about: 'A hot central mantle behind three tapered panes of luminous glass.',
  params: row,
  glsl: `vec4 shape(vec2 uv) {${bay}
    vec2 q = vec2(x, y) / scale;
    float span = 0.075 + 0.117 * q.y;
    float pane = max(abs(q.x) - span, abs(q.y - 0.004) - 0.132);
    float ribs = abs(abs(q.x) - span * 0.64) - 0.004;
    float d = PIXEL > 0.009 ? pane : max(pane, -ribs);
    float hot = length(vec2(q.x * 1.98, q.y + 0.01));
    vec3 glass = mix(c1, c0, smoothstep(0.04, 0.15, hot));
    glass = mix(glass, c2, 1.0 - smoothstep(0.03, 0.105, hot / power));
    return vec4(glass, fillw(d, 0.045) * edge);
  }`,
});

export const streetHalo = defineShape({
  name: 'streetlamp-halo', about: 'Light scattering through haze with fine horizontal glints.',
  params: { ...row, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {${bay}
    float haze = scale * p_reach * sqrt(power);
    vec2 v = vec2(x * 1.43 / min(haze, 5.35 / p_count), y / haze);
    float r = length(v);
    float glint = length(v * vec2(0.62, 9.0));
    float a = halo(r, 0.31) * 0.92 + halo(glint, 0.27) * 0.72;
    if (EDGE < 0.2) {
      float rays = max(abs(v.y) + abs(v.x) * 0.14 - 0.042, 0.16 - abs(v.x));
      a = max(fillw(r - 0.214, 0.15), fillw(rays, 0.04));
    }
    vec3 tint = mix(c0, c1, smoothstep(0.07, 0.29, r));
    return vec4(tint, edge * a * (1.0 - smoothstep(0.35, 0.5, abs(lane - index))));
  }`,
});

export const streetPools = defineShape({
  name: 'streetlamp-pools', about: 'Pavement reflections broken into offset horizontal slivers.',
  params: { ...row, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {${bay}
    float h = (uv.y + 0.747) / p_spread;
    float strip = floor(h * 27.0 + 0.5);
    float jitter = hash21(vec2(strip + 6.0, 19.0 + vary));
    float w = (0.166 - abs(h) * 0.79) * (0.68 + 0.37 * jitter) * sqrt(power);
    float dx = x - 0.046 * (jitter - 0.5);
    float line = max(abs(dx) - w, abs(h - strip / 27.0) - 0.011);
    float pool = length(vec2(x, h * 2.8)) - 0.154 * scale;
    float a = max(fillw(line, 0.03), EDGE * 0.52 * halo(max(pool, 0.0), 0.07));
    return vec4(mix(c0, c1, smoothstep(0.01, 0.147, abs(dx) + abs(h))), a * edge);
  }`,
});

export const streetDistance = defineShape({
  name: 'streetlamp-distance', about: 'A second, out-of-focus line of harbour lights behind the street.',
  params: { travel: 0, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float lane = (uv.x + p_travel) * 7.5;
    float i = floor(lane);
    float k = hash21(vec2(i + 15.0, p_seed));
    float r = 0.018 + 0.034 * k;
    vec2 v = vec2((fract(lane) - 0.36 - 0.23 * k) * 0.19, uv.y + 0.33 - 0.29 * k);
    float d = length(v);
    float a = EDGE < 0.2 ? fillw(d - r * 0.78, r) : 0.36 * fillw(d - r, r) + 0.37 * halo(d, r * 1.48);
    return vec4(mix(c0, c1, k), a * (1.0 - smoothstep(0.79, 0.98, abs(uv.x))));
  }`,
});
