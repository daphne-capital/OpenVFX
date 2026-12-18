import { defineShape } from '../core/define.ts';

// Two passes use the same bite, including the play seed. Hiding the boulder leaves just the wet front.
export const acidRock = defineShape({
  name: 'acid-rock',
  about: 'A fractured boulder and the foaming edge of a widening chemical bite.',
  params: { bite: 0, wet: 0, widthRatio: 1, film: 0.16, grain: 0.1, tint: 0.25, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.16 + vec2(0.0, 0.045);
  vec2 seed = vec2(PLAY * 13.4, PLAY * 5.2);
  float grit = vnoise(q * 30.0 + seed);
  float rough = vnoise(q * 8.0 + seed);
  float chips = (rough - 0.5) * 0.065 + (grit - 0.5) * 0.025;
  // The sloping crown, two broken shoulders and a wide, chipped foot.
  float top = max(q.y + 0.16*q.x - 0.61, q.y - 0.45*q.x - 0.74);
  float sides = max(abs(q.x + q.y*0.09) - 0.85, abs(q.x - 0.06)*0.83 + q.y*0.54 - 0.71);
  float foot = max(-q.y - 0.53 + 0.05*q.x, abs(q.x + 0.04)*0.49 - 0.86*q.y - 0.72);
  float rock = max(top, max(sides, foot)) + chips;
  vec2 delta = vec2((q.x + 0.105) / p_widthRatio, (q.y - 0.635)*0.83);
  float run = vnoise(vec2(q.x*15.0, q.y*2.8) + seed);
  float bite = length(delta) - p_bite + p_grain * (1.27*(run - 0.5) + rough - 0.5 + 0.35*(grit - 0.5));
  if (p_wet < 0.5) {
    float d = max(rock, -bite);
    vec2 f = q + chips * 0.65;
    float crown = f.y - max(0.17 - 0.36*f.x, 0.24 + 0.21*f.x);
    float facet = f.x + 0.36*f.y - 0.27;
    float ledge = f.y + 0.28 - abs(f.x - 0.21)*0.21;
    float value = 0.44 + 0.12*f.y + 0.13*rough + 0.08*grit;
    value += 0.27*step(0.0, crown) - 0.19*step(0.0, facet) - 0.16*step(ledge, 0.0);
    value += 0.12*step(f.x + 0.43, f.y*0.47) + 0.08*step(0.69, grit);
    float fissure = abs(f.x + 0.31 + abs(f.y - 0.12)*0.42 + chips*1.7);
    value *= 1.0 - 0.58*fillw(fissure - 0.012, 0.04)*smoothstep(-0.27, 0.02, f.y);
    vec3 stone = mix(c0, c1, 0.18 + 0.64 * clamp(value,0.0,1.0));
    float grey = stone.r * 0.3 + stone.g * 0.55 + stone.b * 0.15;
    stone = mix(vec3(grey), stone, p_tint) * value;
    stone = mix(stone, c2, 0.62 * halo(max(bite, 0.0), 0.16*p_bloom));
    return vec4(inked(stone, d*1.8), fillw(d, 0.16));
  }
  float depth = p_film * (0.86 + 0.34 * run);
  float liquid = mix(bite, length(delta) - p_bite, 0.65);
  // Scallops sit on the free surface, while their lower halves stay submerged in the film.
  vec2 cell = vec2(q.x, liquid) / max(0.12, p_film);
  float bead = hash21(vec2(floor(cell.x), PLAY));
  float cap = length(vec2(fract(cell.x)-0.5, cell.y+0.91)) - (0.18+0.22*bead)*(0.78+0.21*sin(9.0*T+bead*6.0));
  float wetEdge = max(liquid + depth, -cap * p_film);
  float d = max(rock - 0.022, max(-wetEdge, bite - 0.048));
  float rim = abs(wetEdge - 0.027);
  float foam = vnoise(q * 10.0 + seed + vec2(0.0, -T*2.0));
  float submerged = smoothstep(-0.48*p_film, 0.03, bite);
  vec3 acid = mix(c0, c1, max(0.88*submerged, smoothstep(0.38,0.86, foam + 0.08*run)));
  acid = mix(acid, c2, max(0.93*fillw(rim - 0.018, 0.045), 0.82*smoothstep(0.72,0.86,foam)));
  float a = max(fillw(d, 0.09), EDGE * 0.64 * halo(max(d,0.0), 0.14*p_bloom));
  return vec4(inked(acid, d*4.5), a);
}`,
});
