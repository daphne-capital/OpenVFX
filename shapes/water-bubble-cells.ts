import { defineShape } from '../core/define.ts';

export const bubbleCells = defineShape({
  name: 'water-bubble-cells',
  about: 'A patch of wet foam with yielding common walls, coloured menisci and paired glints.',
  params: { phase: 0, density: 2.35, pressure: 0.65, wobble: 0.85, pace: 0.54, rim: 0.075, glint: 1, clock: 0, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float scale = p_density + 0.48;
  vec2 q = uv * scale;
  float t = p_clock;
  vec2 heave = mix(vec2(sin(t + p_phase), cos(t)), vec2(sin(3.0*t + p_phase), cos(3.0*t)), p_pace);
  q += 0.075 * p_wobble * heave * sin(2.5 * q.yx + p_phase);
  // Search three staggered rows. The two least signed distances determine both sides
  // of a shared wall, so an expanding bubble actually takes room from its neighbour.
  float best = 8.0;
  float second = 8.0;
  vec2 local = vec2(0.0);
  float radius = 0.5;
  float tone = 0.0;
  float row = floor(q.y / 0.8660254 + 0.5);
  for (int j = -1; j <= 1; j++) {
    float y = row + float(j);
    float shift = 0.5 * mod(y, 2.0);
    float col = floor(q.x - shift + 0.5);
    for (int i = -1; i <= 1; i++) {
      vec2 cell = vec2(col + float(i) + shift, y * 0.8660254);
      float rnd = hash21(cell + vec2(p_phase, 1.27));
      float angle = 6.283185 * rnd + p_phase;
      vec2 slow = vec2(sin(t + angle), cos(t - angle));
      vec2 quick = vec2(cos(3.0*t + angle), sin(3.0*t - angle));
      vec2 drift = mix(slow, quick, p_pace);
      vec2 site = cell + 0.105 * vec2(cos(angle), sin(angle)) + 0.126 * p_wobble * drift;
      float r = min(p_pressure + (rnd - 0.5) * 0.26 + 0.058 * p_wobble * drift.y, scale * 0.94 - length(cell) - 0.17);
      float d = r > 0.18 ? length(q - site) - r : 8.0;
      if (d < best) {
        second = best;
        best = d;
        local = q - site;
        radius = r;
        tone = rnd;
      } else {
        second = min(d, second);
      }
    }
  }
  // Round off the three-way junctions instead of cutting sharp polygon corners.
  float seam = 0.5 * (best - second);
  float bevel = max(0.0, 0.14 - abs(best - seam));
  float wall = max(best, seam) + bevel * bevel / 0.56;
  float edge = wall / scale;
  float w = max(p_rim, 0.68 * PIXEL * scale);
  vec2 n = local / radius;
  float slope = dot(n, vec2(-0.52, 0.85));
  float depth = smoothstep(-0.42, -0.025, wall);
  if (p_pass < 0.5) {
    float tint = clamp(0.35 + 0.45 * slope + 0.25 * tone, 0.0, 1.0);
    vec3 film = mix(c0, c1, tint);
    film = mix(film, c2, depth * (0.45 - 0.32 * slope));
    // In flat styles cut a clear window through each bubble rather than dithering the film.
    float windowD = (-wall - 0.26 * radius - w) / scale;
    float skin = EDGE > 0.2 ? edge : max(edge, windowD);
    float opacity = EDGE > 0.2 ? 0.24 + 0.5 * depth : 1.0;
    return vec4(inked(film, edge * 4.0), fillw(skin, 0.15) * opacity);
  }
  if (p_pass < 1.5) {
    float d = max(wall, -wall - w) / scale;
    vec3 lip = mix(c1, c0, smoothstep(-0.55, 0.6, slope));
    lip = mix(lip, c2, 0.65 * smoothstep(-0.35*w, 0.0, wall));
    return vec4(inked(lip, d * 8.0), fillw(d, 0.09));
  }
  // A bent window reflection and a smaller pinprick sit inside each cell.
  vec2 lens = vec2(dot(n, vec2(0.85, 0.52)), slope);
  float crescent = length(vec2(lens.x * 0.38, lens.y + 0.8*lens.x*lens.x - 0.55)) - 0.105 * p_glint;
  float dotD = length(lens - vec2(0.42, 0.36)) - 0.071 * p_glint;
  float glint = min(crescent, dotD) * radius;
  float echo = max(abs(wall + 1.8*w) - 0.28*w, (slope + 0.43) * radius);
  float d = max(wall + 0.6*w, min(echo, glint));
  return vec4(mix(c0, c1, step(echo, glint)), fillw(d / scale, 0.065));
}`,
});
