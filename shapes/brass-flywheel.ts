import { defineShape } from '../core/define.ts';

/** The cutouts turn under a stationary key light, rather than carrying the light with them. */
export const brassFlywheel = defineShape({
  name: 'brass-flywheel',
  about: 'A pierced flywheel with a beaded edge, a turned double rim and a collared axle.',
  params: { angle: 0, spokes: 6, gauge: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float angle = atan(uv.y, uv.x + 0.00001);
  float pitch = 6.2831853 / p_spokes;
  float sector = mod(angle - p_angle + 0.5 * pitch, pitch) - 0.5 * pitch;
  vec2 q = r * vec2(cos(sector), sin(sector));
  float web = max(abs(q.y) - (max(0.08, PIXEL * 0.52) + 0.075 * abs(q.x - 0.46)), abs(q.x - 0.45) - 0.26);
  float bead = length(q - vec2(0.845, 0.0));
  float rim = abs(r - (0.91 - p_gauge * 0.5)) - p_gauge * 0.5;
  float inner = abs(r - 0.595) - 0.063;
  float collar = r - 0.265;
  float d = min(min(rim, inner), min(web, collar));
  d = min(d, max(abs(q.y) - 0.085, abs(q.x - 0.72) - 0.145));
  float light = dot(uv, vec2(-0.52, 0.85)) / max(r, 0.001);
  float shine = pow(abs(light), 9.0);
  float bevel = smoothstep(0.016, 0.03, -d);
  float face = 0.71 + 0.24 * light + 0.21 * shine;
  vec3 brass = mix(c1 * 0.38, c0 * face, 0.24 + 0.76 * bevel);
  float thread = 1.0 - smoothstep(0.012, 0.024, abs(r - 0.875));
  float pin = 1.0 - smoothstep(0.03, 0.05, bead);
  float boss = 1.0 - smoothstep(0.12, 0.15, r);
  float gleam = max(max(pin, boss), max(thread, shine * 0.64) * (0.57 + 0.4 * light));
  brass = mix(brass, c2, gleam);
  return vec4(inked(brass, d * 1.9), fillw(d, 0.18));
}`,
});
