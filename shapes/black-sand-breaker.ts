import { defineShape } from '../core/index.ts';

export const basaltBeach = defineShape({
  name: 'basalt-beach',
  about: 'A bank of coarse wet sand with a scalloped tide mark and scattered mineral grains.',
  params: { grain: 1, wet: 0, depth: 1, tone: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2((uv.x - 0.06) / 0.88, (uv.y + 0.17 - 0.063 * uv.x) / (0.235 * p_depth));
    float grit = vnoise(uv * vec2(17.0, 34.0) + PLAY * 9.0);
    float d = (length(q) - 0.94) * 0.24 + 0.045 * (grit - 0.5);
    vec2 cell = uv * vec2(38.0, 62.0) / p_grain;
    float seed = hash21(floor(cell) + PLAY * 13.0);
    float grain = 1.0 - smoothstep(0.15, 0.32, length(fract(cell) - 0.5));
    float tide = uv.x - 0.34 - p_wet + 0.12 * sin(uv.y * 19.0) + 0.07 * grit;
    float wet = 1.0 - smoothstep(-0.015, 0.02, tide);
    vec3 mineral = mix(c0, c1, 0.12 + 0.12 * grit);
    vec3 sand = mineral * p_tone * (0.91 - 0.34 * wet + 0.19 * grit);
    sand = mix(sand, c2, grain * step(0.74, seed) * (0.26 + seed * 0.33));
    sand += c1 * (0.23 * stroke(tide, 0.016) + 0.08 * wet * grit);
    return vec4(inked(sand, d), fillw(d, 0.2));
  }`,
});

export const shoreCurl = defineShape({
  name: 'shore-curl',
  about: 'A breaking lip curls around an open barrel, then flattens into a runnel of white water.',
  params: { height: 1, run: 0, fold: 0, chop: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float run = p_run;
    float fold = p_fold;
    float x = uv.x + 0.29 - run * 0.49;
    float y = (uv.y + 0.09 - 0.05 * uv.x) / p_height;
    float noise = vnoise(uv * 22.0 + vec2(PLAY * 7.0 - run * 4.0, fold * 3.0));
    float froth = (noise - 0.5) * p_chop;
    float h = 1.0 - fold * 0.84;
    vec2 a = vec2((x + 0.07) / 0.33, (y - 0.195 * h) / (0.35 * h));
    vec2 b = vec2((x - 0.12) / 0.207, (y - 0.178 * h) / (0.231 * h));
    float arc = max((length(a) - 1.0) * 0.31, (1.0 - length(b)) * 0.195);
    float back = (length(vec2((uv.x + 0.43 - 0.17 * run) / (0.4 + 0.23 * run), (y - 0.025) / 0.126)) - 1.0) * 0.126;
    float ramp = (length(vec2((x + 0.32) / 0.29, (y - h * (x + 0.53) * 0.78) / (0.175 * h))) - 1.0) * 0.16;
    float surge = (length(vec2((uv.x + 0.25 - run * 0.43) / (0.32 + 0.35 * run), (y + 0.026) / (0.09 + 0.035 * fold))) - 1.0) * 0.1;
    float d = min(min(arc, ramp), min(back, surge)) + froth * 0.043;
    float crest = smoothstep(0.33, 0.52, y / h + froth * 0.1);
    float edge = 1.0 - smoothstep(0.012, 0.046, -d + 0.048 * froth);
    float flutes = sin(length(b) * 17.0 + 2.5 * fold + noise * 1.2);
    float stripes = smoothstep(0.71, 0.94, flutes) * smoothstep(0.04, 0.18, y);
    vec3 water = mix(c1, c0, clamp(0.37 + y * 1.4 + stripes * 0.45 + noise * 0.18, 0.0, 1.0));
    water = mix(water, c2, max(crest, edge * (0.42 + 0.55 * noise)));
    return vec4(inked(water, d * 2.2), fillw(d, 0.12));
  }`,
});
