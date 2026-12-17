import { defineShape } from '../core/define.ts';

/** Both valves pivot about their common heel. The seam bows out as the husk dries. */
export const seedValves = defineShape({
  name: 'seed-valves',
  about: 'Fluted seed case with two hinged valves, a hot seam and a short curled stalk.',
  params: { open: 0, heat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.62;
  float a = p_open;
  float s = sin(a), c = cos(a);
  vec2 h = vec2(abs(q.x), q.y + 0.48);
  vec2 v = vec2(c*h.x - s*h.y, s*h.x + c*h.y - 0.48);
  float t = clamp((v.y + 0.53) / 1.33, 0.0, 1.0);
  float belly = sin(t * 3.14159);
  float outer = (0.52 - 0.27*t) * sqrt(max(belly, 0.0)) + 0.026;
  float inner = 0.105 * a * belly - 0.014;
  float wall = max(max(inner - v.x, v.x - outer), max(-0.53 - v.y, v.y - 0.80));
  float stem = max(abs(q.x + 0.60*(q.y+0.49)*(q.y+0.49)) - 0.054, abs(q.y+0.67)-0.22);
  float d = min(wall, stem);
  float rib = (v.x - inner) / max(0.04, outer-inner);
  float flute = smoothstep(0.19,0.26,rib) - smoothstep(0.54,0.63,rib);
  vec3 col = mix(c1, c0, 0.16 + 0.70*flute + 0.13*t);
  col = mix(col, c2, (1.0-smoothstep(0.015,0.042,abs(v.x-0.79*outer))) * belly);
  float seam = (1.0-smoothstep(0.024,0.063 + 0.086*p_heat,v.x-inner));
  float pip = length(vec2((v.x-inner)*1.25, fract(t*5.0+0.05)*0.266-0.133));
  col = mix(col, c2, max(seam * (0.35+0.65*p_heat), 1.0-smoothstep(0.065,0.08,pip)));
  col = mix(col, c1, step(stem, wall));
  return vec4(inked(col, d*1.45), fillw(d*0.62,0.28));
}`,
});
