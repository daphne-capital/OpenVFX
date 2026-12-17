import { defineShape } from '../core/define.ts';

export const stormProjection = defineShape({
  name: 'storm-projection',
  about: 'A sloping patch of storm light split by mullion shadows, with a broken fork behind the panes.',
  params: { layer: 0, lean: 0.3, rows: 3, bars: 0.04, strike: 0, power: 1, width: 0.02, close: 0 },
  glsl: `float channelDistance(vec2 v, vec2 a, vec2 b) {
  vec2 dir = b - a;
  float s = clamp(dot(v-a, dir) / dot(dir,dir), 0.0, 1.0);
  return length(v-a-dir*s);
}
vec4 shape(vec2 uv) {
  // The far edge is narrower. The rails share the perspective of the sill.
  float x = (uv.x - p_lean * uv.y) / (1.0 - 0.115 * uv.y);
  float y = uv.y - 0.105 * x;
  float edge = max(abs(x) - 0.515, abs(y) - 0.738);
  float row = 1.476 / p_rows;
  float sash = abs(fract((y + 0.738) / row + 0.5) - 0.5) * row;
  float rail = min(abs(x) - p_bars, sash - p_bars * 0.75);
  float d = max(edge, -rail) + p_close;
  if (p_layer < 0.5) {
    float shade = max(edge - p_bars, rail - 0.01);
    shade = min(shade, abs(edge) - p_bars * 0.84);
    float retreat = p_close * (p_bars + 0.011) * 6.0;
    return vec4(c0, fillw(shade + retreat, 0.22));
  }
  if (p_layer < 1.5) {
    float hot = clamp(0.5 + y * 0.48 + 0.28 * p_power - abs(x) * 0.48, 0.0, 1.0);
    vec3 col = mix(c1, c0, hot);
    col = mix(col, c2, 0.68 * smoothstep(0.13, 0.68, -y));
    col *= 0.50 + 0.42 * p_power + 0.14 * vnoise(uv * 6.0);
    float fringe = 1.0 - smoothstep(0.0, 0.026, -d);
    col = mix(col, c0, fringe * 0.55);
    float spill = EDGE * 0.48 * halo(max(d, 0.0), 0.068);
    return vec4(col, max(fillw(d, 0.3), spill));
  }
  vec2 v = vec2(x - p_strike, y);
  vec2 a = vec2(0.22, 0.78);
  vec2 b = vec2(-0.11, 0.32);
  vec2 c = vec2(0.10, 0.39);
  vec2 e = vec2(-0.18, -0.06);
  vec2 f = vec2(0.05, 0.03);
  vec2 g = vec2(-0.28, -0.75);
  float upper = min(channelDistance(v,a,b), channelDistance(v,b,c));
  float lower = min(channelDistance(v,e,f), channelDistance(v,f,g));
  float line = min(min(upper, lower), channelDistance(v,c,e));
  vec2 spur = vec2(0.32, -0.35);
  float branch = min(channelDistance(v,f,spur), channelDistance(v,spur,vec2(0.31,-0.6)));
  line = min(line, branch * 1.85);
  float dist = line - max(PIXEL * 0.72, p_width * (1.42 + y * 0.5)) * p_power;
  float flare = halo(max(0.0, dist), 0.072);
  float coverage = max(fillw(dist - 0.012 * p_power, 0.1), EDGE * flare * 0.75);
  return vec4(mix(c1, c0, fillw(dist, 0.09)), coverage * fillw(d, 0.2));
}`,
});
