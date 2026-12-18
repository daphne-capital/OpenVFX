import { defineShape } from '../core/define.ts';

// Both passes use the same folded edge. The hot pass also works over a game's own armour.
export const crushedSeam = defineShape({
  name: 'crushed-seam',
  about: 'Opposing chamfered sheets that buckle into a shared torn edge, or the heat along that edge.',
  params: { press: 0, buckle: 0.13, heat: 0, span: 1, thickness: 0.06, metal: 1, steel: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float ax = abs(x);
  float fold = x * 5.6 + 0.32 + PLAY * 0.55;
  float cell = floor(fold);
  float a = hash21(vec2(cell, PLAY));
  float b = hash21(vec2(cell + 1.0, PLAY));
  float tooth = mix(a, b, fract(fold)) - 0.5;
  float ridge = (tooth * 1.45 + 0.38 * (abs(fract(2.7*x+0.12)-0.5)*4.0-1.0)) * p_buckle;
  float y = uv.y - ridge * p_press;
  float h = abs(y);
  float tip = 0.94 - ax;
  if (p_metal < 0.5) {
    float reach = p_span * (0.92 + 0.05 * tooth) - ax;
    float w = p_thickness * (0.91 + 0.42 * tooth) * (1.0 - 0.52 * ax);
    float d = max(h - w, -reach);
    float body = fillw(d, 0.085);
    float aura = halo(max(d, 0.0), 0.055 + 2.9 * w) * p_heat * (1.0 - smoothstep(0.85, 0.995, ax));
    float hot = fillw(h - w * (0.14 + 0.14 * p_heat), 0.032) * p_heat;
    vec3 rgb = mix(c0, c1, hot * 0.68);
    rgb = mix(rgb, c2, 0.16 * hot * smoothstep(0.42, 0.88, p_heat));
    return vec4(rgb, max(body, aura * (EDGE > 0.2 ? 0.78 : 0.0)));
  }
  float gap = mix(0.243, -0.012, p_press);
  float outer = 0.88 - p_press * (0.27 + 0.13 * (1.0 - ax));
  float lip = h - gap;
  float depth = outer - abs(uv.y);
  float corner = (tip + depth - 0.135) * 0.71;
  float edge = min(min(depth, tip), min(corner, lip));
  float side = sign(y);
  float pleat = lip - p_press * (0.14 + 0.075 * side * tooth + 0.09 * abs(fract(fold)-0.5));
  float band = smoothstep(0.01, 0.13, abs(pleat));
  float shade = 0.29 + 0.09 * side + 0.14 * depth + 0.11 * sin(8.0*x + 2.8*uv.y);
  shade += p_press * (1.0 - band) * (pleat > 0.0 ? 0.37 : -0.19);
  shade += 0.27 * fillw(abs(depth - 0.044) - 0.018, 0.04);
  shade -= 0.16 * fillw(abs(depth - 0.095) - 0.014, 0.035);
  shade += 0.24 * fillw(abs(lip - 0.045) - 0.021, 0.055);
  vec2 bolt = vec2((ax - 0.74) * ASPECT, depth - 0.19);
  float r = length(bolt);
  shade = mix(shade, 0.09, fillw(r - 0.079, 0.08));
  shade = mix(shade, 0.48 + 0.28 * side * bolt.y / 0.054, fillw(r - 0.053, 0.055));
  vec3 alloy = mix(c0, c1, smoothstep(0.16, 0.69, shade));
  alloy = mix(alloy, c2, smoothstep(0.53, 0.91, shade));
  float grey = (alloy.r + alloy.g + alloy.b) / 3.0;
  vec3 tint = mix(alloy, vec3(grey), 0.78 * p_steel);
  return vec4(inked(tint * (0.36 + 0.94 * shade), -edge * 1.9), fillw(-edge, 0.19));
}`,
});
