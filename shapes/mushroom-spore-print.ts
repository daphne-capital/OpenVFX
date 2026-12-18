import { defineShape } from '../core/index.ts';

export const specimenPaper = defineShape({
  name: 'specimen-paper',
  about: 'A fibrous specimen sheet with a turned corner and a small mushroom stamp in the margin.',
  params: { fold: 0.27 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    float fibre = vnoise(q * vec2(27.0, 104.0) + PLAY * 7.0);
    float cut = q.x + q.y - (1.67 - p_fold);
    float edge = max(max(abs(q.x) - 0.88, abs(q.y) - 0.79), cut * 0.707) + 0.009 * (fibre - 0.5);
    float flap = min(q.x - (0.88 - p_fold), q.y - (0.79 - p_fold));
    float wash = smoothstep(-1.2, 1.2, q.x - q.y + 0.15 * (fibre - 0.5));
    vec3 pulp = mix(c0, mix(c1, c2, wash), 0.54 + 0.12 * fibre);
    vec3 page = sqrt(abs(pulp)) * (0.94 + 0.06 * fibre);
    page = mix(page, c2, 0.52 * fillw(-flap - 0.017, 0.05));
    page = mix(page, mix(c0, c1, 0.48), fillw(-flap, 0.04));
    page = mix(page, c2, 0.7 * fillw(-edge - 0.02, 0.02));
    vec2 m = (q + vec2(0.686, 0.62)) * 8.0;
    float cap = max(length(m * vec2(1.0, 1.42)) - 0.95, -m.y - 0.05);
    float stem = max(abs(m.x + 0.06 * m.y) - 0.16 + 0.10 * m.y, abs(m.y + 0.48) - 0.32);
    float spots = min(length(m - vec2(0.29, 0.29)) - 0.14, length(m + vec2(0.32, -0.18)) - 0.10);
    float stamp = min(max(cap, -spots), stem);
    page = mix(page, c2 * 0.56, fillw(stamp * 0.125, 0.06));
    return vec4(inked(page, edge), fillw(edge, 0.09));
  }`,
});

export const sporeVeins = defineShape({
  name: 'spore-veins',
  about: 'Long radial gill deposits interleaved with short lamellae around the bare stalk scar.',
  params: { count: 36, gap: 0.16, curl: 0.12, load: 1, progress: 1, bleed: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(0.95, 1.035);
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001) + PLAY * 6.283185;
    float wave = sin(a * 3.0 + 0.8) * 0.037 + sin(a * 7.0) * 0.019 + 0.012 * sin(a * 13.0);
    float outer = 0.81 + wave;
    float inner = p_gap + 0.02 * cos(a * 4.0) + 0.04 * sin(a);
    float t = clamp((r - inner) / (outer - inner), 0.0, 1.0);
    float fuzz = vnoise(q * 39.0 + PLAY * 11.0);
    float dust = hash21(floor(q * 92.0) + PLAY);
    float arc = a + p_curl * t * (1.0 - 0.6 * t) + 0.012 * sin(a * 9.0 + t * 4.0);
    float sector = arc * p_count / 6.283185;
    float rib = abs(fract(sector + 0.5) - 0.5);
    float split = 0.5 - rib;
    float branch = smoothstep(0.29, 0.65, t + 0.12 * sin(a * 11.0));
    float bed = min(rib, split + 0.38 * (1.0 - branch));
    float front = p_progress * 1.55 - 0.39 * t + 0.13 * sin(a * 3.0 + t) + 0.12 * (fuzz - 0.5);
    float settle = smoothstep(0.0, 1.0, front);
    float weight = (0.04 + 0.155 * settle) * p_load * (0.94 + 0.2 * sin(a * 16.0));
    float stripe = 1.0 - smoothstep(weight * 0.52, weight + 0.045, bed + 0.05 * (dust - 0.5));
    float pigment = settle * (0.16 + p_bleed * 0.55 + stripe * 0.82 + (fuzz - 0.5) * 0.33);
    float limit = max(inner - r, r - outer) + (fuzz - 0.5) * 0.054;
    float cover = fillw(limit, 0.14) * smoothstep(0.015, 0.15, front + 0.08 * (dust - 0.5));
    vec3 tone = mix(c0, c2, 0.28 + 0.17 * sin(3.0 * a + t) + 0.2 * dust);
    tone = mix(tone, c1, 0.2 + 0.76 * stripe);
    tone *= 1.0 - 0.69 * min(1.0, pigment);
    float deposit = smoothstep(0.0, 0.22, pigment - 0.34 * dust);
    return vec4(tone, cover * deposit);
  }`,
});

export const sporeScatter = defineShape({
  name: 'spore-scatter',
  about: 'Isolated islands of spore dust settle just beyond the uneven cap margin.',
  params: { progress: 1, scatter: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(0.95, 1.035);
    vec2 grid = q * 16.0 + PLAY * 8.0;
    vec2 cell = floor(grid);
    float h = hash21(cell);
    vec2 offset = vec2(h, hash21(cell.yx + 6.9)) * 0.36 + 0.32;
    float d = length(fract(grid) - offset);
    float r = length((cell + offset - PLAY * 8.0) / 16.0);
    float band = 1.0 - smoothstep(0.05, 0.135, abs(r - 0.815));
    float amount = smoothstep(h * 0.7, h * 0.7 + 0.25, p_progress);
    float rad = min(0.315, (0.10 + 0.17 * hash21(cell + 2.8)) * p_scatter) * band * amount;
    vec3 dye = mix(c0, c1, h) * 0.52;
    return vec4(dye, fillw((d - rad) / 16.0, 0.016) * step(0.045, rad));
  }`,
});
