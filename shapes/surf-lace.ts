import { defineShape } from '../core/index.ts';

// The wet edge runs ahead of the froth. Each cell leaves an expanding air pocket
// behind it, then breaks open on one side as the last film drains away.
export const surfLace = defineShape({
  name: 'surf-lace',
  about: 'A low scalloped crest draining into two ragged rows of popping foam cells.',
  params: { breadth: 0.8, crest: 0.25, froth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float run = 1.0 - pow(1.0 - U, 3.0);
    float span = p_breadth * (0.23 + 0.77 * run);
    float x = uv.x / span;
    float envelope = max(0.0, 1.0 - x * x);
    float wave = sin(x * 8.0 - run * 3.0 + PLAY * 5.0);
    float rise = p_crest * envelope * (0.75 + 0.25 * wave) * (0.2 + 0.8 * sin(3.14159 * pow(U, 0.58)));
    float y = uv.y - 0.028 * wave * envelope;
    float scallop = 0.015 * sin(26.0 * x + PLAY * 9.0) + 0.012 * sin(41.0 * x - run);
    float band = max(abs(x) - 0.98, max(-y - 0.024, y - rise - scallop));
    float water = band + 0.18 * smoothstep(0.16, 0.62, U);
    float lace = 1.0;
    float sheen = 0.0;
    for (int j = 0; j < 2; ++j) {
      float row = float(j);
      float cell = x * 6.0 + 0.5 * row;
      float index = floor(cell + 0.5);
      float seed = hash21(vec2(index + 7.0, row + PLAY * 3.0));
      float age = smoothstep(0.16 + 0.28 * seed, 0.65 + 0.34 * seed, U);
      float r = (0.045 + 0.031 * seed) * p_froth * (0.42 + 0.58 * run) * (1.0 - age * age);
      float cy = (0.24 + 0.63 * row) * rise + 0.024 * seed + 0.038 * age;
      vec2 q = vec2((cell - index) * span / 6.0, y - cy);
      float dist = length(q);
      float wall = r * (0.72 - 0.56 * age) + q.x * (seed - 0.5) * age;
      float film = max(dist - r, r - wall - dist);
      lace = min(lace, max(film, max(abs(x) - 0.96, age - 0.97)));
      sheen = max(sheen, smoothstep(0.08, 0.8, q.y / max(r, 0.001)) * fillw(film, 0.06));
    }
    float d = min(water, lace);
    vec3 body = mix(c1, c0, smoothstep(-0.04, 0.065, y));
    body = mix(body, c2, 0.76 * smoothstep(0.01, 0.105, y));
    vec3 foam = mix(c0, c2, 0.85 + 0.15 * sheen);
    vec3 paint = mix(body, foam, fillw(lace, 0.05));
    return vec4(inked(paint, d * 3.0), fillw(d, 0.085));
  }`,
});
