import { defineShape } from '../core/define.ts';

// A tapered tongue with a round foot on the tiles and room for the tip to curl.
export const roofFlame = defineShape({
  name: 'roof-flame',
  about: 'A flickering tongue that clings to a roof slope and splits along the hot core.',
  params: { speed: 1, sway: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = T * p_speed + 6.28 * SEED;
  float h = clamp((uv.y + 0.69) / 1.41, 0.0, 1.0);
  float bend = p_sway * h * (0.22 * sin(t * 5.1 - h * 6.2) + 0.1 * sin(9.3 * t - h * 9.6));
  float x = uv.x - bend;
  float curl = vnoise(vec2(x * 6.0 + SEED * 19.0, h * 4.3 - t * 3.4)) - 0.5;
  float radius = (0.58 + 0.34 * h) * (1.0 - h) + curl * 0.34 * h;
  float foot = -0.71 - uv.y + 1.06 * x * x;
  float tip = uv.y - 0.68 + 0.64 * abs(x) - curl * 0.19;
  float d = max(abs(x) - radius, max(foot, tip));
  float heat = -d + 0.11 - 0.22 * h + 0.2 * curl;
  vec3 paint = mix(c2, c1, smoothstep(0.0, 0.13, heat));
  paint = mix(paint, c0, smoothstep(0.19, 0.29, heat));
  return vec4(inked(paint, d), max(fillw(d, 0.42), EDGE * 0.36 * halo(max(d, 0.0), 0.13)));
}`,
});

export const gabledHouse = defineShape({
  name: 'gabled-house',
  about: 'A pitched roof, capped chimney and shuttered windows that catch the light from the ridge.',
  params: { heat: 0, side: 1 },
  glsl: `float cottageBox(vec2 q, vec2 halfSize) {
  vec2 d = abs(q) - halfSize;
  return min(max(d.x, d.y), 0.0) + length(max(d, vec2(0.0)));
}
vec4 shape(vec2 uv) {
  vec2 local = uv * 1.35;
  float x = local.x * p_side;
  float a = abs(x);
  float y = local.y;
  float slope = y + 0.76 * a;
  float wall = max(max(a - 0.74, -0.84 - y), slope - 0.66);
  float roof = max(abs(slope - 0.67) - 0.11, a - 0.94);
  float flue = min(cottageBox(vec2(x + 0.53, y - 0.47), vec2(0.105, 0.27)),
                   cottageBox(vec2(x + 0.53, y - 0.73), vec2(0.15, 0.06)));
  float d = min(min(wall, roof), flue);
  float heat = p_heat;
  vec3 shade = c0 * 0.23;
  vec3 masonry = mix(c0 * 0.68, c1 * 0.77, 0.28 + 0.36 * heat);
  vec3 paint = mix(masonry, shade, fillw(slope - 0.25, 0.15) * 0.24);
  paint = mix(paint, shade, fillw(flue, 0.15));
  float door = max(a - 0.145, y + 0.29);
  paint = mix(paint, shade, fillw(door, 0.2));
  vec2 pane = vec2(a - 0.44, y + 0.375);
  float frame = cottageBox(pane, vec2(0.185, 0.225));
  paint = mix(paint, shade, fillw(frame, 0.25));
  float glass = max(frame + 0.04, 0.022 - min(abs(pane.x), abs(pane.y)));
  float attic = length(vec2(x, y - 0.21)) - 0.107;
  vec3 lit = mix(c1 * 0.55, c2, heat);
  paint = mix(paint, lit, fillw(min(glass, attic), 0.1));
  paint = mix(paint, shade, fillw(roof - 0.048, 0.16));
  vec3 tiles = mix(c1 * 0.69, c2, heat * (0.94 - 0.52 * a));
  paint = mix(paint, tiles, fillw(roof, 0.16));
  return vec4(inked(paint, d), fillw(d, 0.45));
}`,
});
