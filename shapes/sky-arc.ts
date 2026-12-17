import { defineShape } from '../core/index.ts';

// Work in fractions of the viewport, so the horizon reaches both edges even on a wide display.
export const dawnSky = defineShape({
  name: 'dawn-sky',
  about: 'An upper sky with fading stars and a broad bank of light below the rising horizon.',
  params: { height: 0, bend: 0.6, day: 0.5, stars: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    float d = uv.y - p_height + p_bend * uv.x * uv.x;
    float air = smoothstep(-0.65, 1.35, uv.y - 0.4 * p_day);
    float morning = 1.0 - smoothstep(-0.6, 0.48, d);
    vec3 tint = mix(c0, c1, air * 0.75 + 0.18);
    vec3 sky = mix(tint * (0.22 + p_day * 0.69), c0, morning * 0.74);
    sky = mix(sky, c0, 0.28 * p_day * (1.0 - morning));
    vec3 daylight = mix(c2, c0 * 1.25, 0.25);
    sky = mix(sky, daylight, morning * (0.12 + p_day * 0.39) + 0.19 * halo(abs(d), 0.58));
    vec2 cell = (uv * vec2(ASPECT, 1.0) + PLAY) * 5.5;
    vec2 id = floor(cell);
    float chance = hash21(id + 5.3);
    vec2 pin = fract(cell) - 0.2 - 0.6 * vec2(hash21(id), hash21(id + 1.3));
    float star = fillw(length(pin) / 5.5 - max(0.52 * PIXEL, 0.006 + 0.009 * chance), 0.015);
    star *= step(0.53, chance) * smoothstep(0.12, 0.8, d) * (1.0 - p_day) * p_stars;
    return vec4(mix(sky, daylight, star), 1.0);
  }`,
});

export const dawnFan = defineShape({
  name: 'dawn-fan',
  about: 'Uneven shafts fanning up from just beneath the crest.',
  params: { height: 0, bend: 0.6, count: 9, reach: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
    float d = uv.y - p_height + p_bend * uv.x * uv.x;
    float angle = atan(uv.x, max(0.08, uv.y - p_height + 0.84));
    float lane = angle * p_count + PLAY;
    float rnd = hash21(vec2(floor(lane), PLAY));
    float center = 0.37 + 0.26 * hash21(vec2(PLAY, floor(lane)));
    float shaft = 1.0 - smoothstep(0.025, 0.15 + 0.21 * rnd, abs(fract(lane) - center));
    float span = p_reach * (0.5 + 0.65 * rnd);
    float mask = smoothstep(-0.07, 0.07, d) * (1.0 - smoothstep(0.0, span, d));
    mask *= 1.0 - smoothstep(0.5, 1.05, abs(uv.x));
    return vec4(mix(c0, c1, rnd), shaft * mask * (0.3 + 0.7 * rnd));
  }`,
});

export const dawnArc = defineShape({
  name: 'dawn-arc',
  about: 'A curved atmospheric limb with a bright hairline and a softer inner colour band.',
  params: { height: 0, bend: 0.6, width: 0.06, mist: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
    float slope = 2.0 * p_bend * uv.x / ASPECT;
    float d = (uv.y - p_height + p_bend * uv.x * uv.x) / sqrt(1.0 + slope * slope);
    float crown = 1.0 - smoothstep(0.0, 0.81, abs(uv.x));
    float width = p_width * (0.64 + 0.55 * crown);
    float band = stroke(d + 0.37 * width, width);
    float line = stroke(d - 0.13 * width, 0.29 * width);
    float haze = halo(abs(d), p_mist * (0.75 + crown));
    vec3 rim = mix(c0, c1, smoothstep(-width, 0.0, d));
    vec3 tint = mix(c0, rim, band);
    vec3 crest = mix(c2, c1 * 1.45, step(length(c2), length(c1)));
    tint = mix(tint, crest, max(line, crown * haze * 0.7));
    return vec4(tint, max(max(band, line), haze * 0.7));
  }`,
});
