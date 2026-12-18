import { defineShape } from '../core/define.ts';

export const freightWagon = defineShape({
  name: 'freight-wagon',
  about: 'Side of a two-axle boxcar with a braced sliding door, sprung bumpers and flanged wheels.',
  params: { side: 1, roll: 0, roof: 0.78, compression: 0 },
  glsl: `float wagonBox(vec2 q, vec2 b) {
  vec2 t = abs(q) - b;
  return length(max(t, vec2(0.0))) + min(max(t.x, t.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side, uv.y);
  float h = p_roof;
  float x = abs(q.x - 0.06);
  float y = q.y;
  float wall = wagonBox(vec2(x, y - (h + 0.09) * 0.5), vec2(0.785, (h - 0.09) * 0.5));
  float cap = wagonBox(vec2(x, y - h), vec2(0.81, 0.046)) - 0.012;
  float sill = wagonBox(vec2(x, y - 0.035), vec2(0.835, 0.068));
  float drawbar = wagonBox(vec2(q.x + 0.825 - 0.5 * p_compression, y), vec2(0.091 - 0.5 * p_compression, 0.046));
  float bumper = wagonBox(vec2(q.x + 0.896 - p_compression, y), vec2(0.044, 0.105));
  vec2 axle = vec2(x - 0.516, y + 0.174);
  float wheel = length(axle);
  float truck = wagonBox(vec2(axle.x, y + 0.057), vec2(0.215, 0.052));
  float frame = min(min(drawbar, bumper), min(truck, sill));
  float d = min(min(wall, cap), min(frame, wheel - 0.174));
  vec3 steel = c1 * 0.39;
  vec3 paint = mix(c0 * 0.65, c0, smoothstep(0.12, h, y));
  // The side ribs catch light on their leading edges.
  float rib = abs(mod(x + 0.075, 0.15) - 0.075);
  paint = mix(paint, c1, fillw(rib - 0.018, 0.06));
  float doorY = (y - 0.11) / (h - 0.16);
  vec2 door = vec2(x, abs(doorY - 0.5) * (h - 0.16));
  float panel = wagonBox(door, vec2(0.31, 0.5 * (h - 0.16)));
  float brace = abs(x - abs(doorY - 0.5) * 0.58) - 0.024;
  vec3 hatch = mix(c1, c0, fillw(min(brace, -panel - 0.038), 0.09));
  paint = mix(paint, hatch, fillw(panel, 0.16));
  float stripe = wagonBox(vec2(x - 0.555, y - h + 0.17), vec2(0.175, 0.058));
  paint = mix(paint, c2, fillw(stripe, 0.09));
  paint = mix(paint, steel, fillw(cap, 0.12));
  paint = mix(paint, c2, fillw(abs(y - h - 0.024) - 0.014, 0.04));
  paint = mix(paint, steel, fillw(frame, 0.12));
  paint = mix(paint, c0, fillw(drawbar, 0.09));
  paint = mix(paint, c2, fillw(min(bumper, max(abs(y - 0.067) - 0.021, sill)), 0.06));
  vec2 spoke = rot2(p_roll * sign(q.x - 0.06)) * axle;
  float rim = abs(wheel - 0.122) - 0.016;
  float hub = min(wheel - 0.048, max(min(abs(spoke.x), abs(spoke.y)) - 0.012, wheel - 0.12));
  vec3 iron = mix(steel, c2, fillw(min(hub, rim), 0.06));
  paint = mix(paint, iron, fillw(wheel - 0.174, 0.2));
  return vec4(inked(paint, d), fillw(d, 0.19));
}`,
});
