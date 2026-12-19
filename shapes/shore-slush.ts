import { defineShape } from '../core/index.ts';

// All three passes sample the same high-water mark. Only the wet edge moves;
// the ice left behind loses contact with the water and breaks up in place.
export const shoreSlush = defineShape({
  name: 'shore-slush',
  about: 'Scalloped backwash, packed ice and loose grains along a common tide line.',
  params: { layer: 0, salt: 1, depth: 1, bend: 1, grains: 14, dry: 0, retreat: 1, packing: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float seed = p_salt;
    float mark = 0.12*x + p_bend*(0.085*sin(5.4*x+seed) + 0.04*sin(10.7*x-seed)
      + 0.055*(vnoise(vec2(x*12.0, seed))-0.5));
    vec2 q = vec2(x, (uv.y-mark)/p_depth);
    float taper = sqrt(max(0.0, 1.0-x*x*1.2));
    float endCap = abs(x)-0.91;
    float lumps = vnoise(q*vec2(7.0, 10.0)+seed);
    float grit = vnoise(q*vec2(36.0, 43.0)-seed);
    float bank = 0.10*taper + 0.18*(lumps-0.5) + 0.07*(grit-0.5);
    float lee = 0.5 + 0.5*sin(8.5*x+seed);
    float dry = p_dry;
    if (p_layer < 0.5) {
      // The wave pulls seaward in lobes, then the remaining puddles separate.
      float recede = smoothstep(0.06, 0.86, dry);
      float front = bank - recede*p_retreat*(0.32+0.20*lee);
      float back = -(0.24+0.10*lee)*taper + 0.13*(lumps-0.5) + 0.045*(grit-0.5);
      float d = max(max(q.y-front, back-q.y), endCap + 0.08*recede);
      d += 0.32*smoothstep(0.54, 0.85, dry);
      float bar = vnoise(vec2(x*8.0+seed+dry*1.8, q.y*54.0+dry*5.0));
      float streak = smoothstep(0.73, 0.83, bar);
      float lip = smoothstep(0.0, 0.025, q.y-front+0.036);
      vec3 tint = mix(c0, c1, clamp(0.48+1.8*q.y+0.32*(lumps-0.5), 0.0, 1.0));
      tint = mix(tint, c2, max(lip, streak*0.84));
      return vec4(inked(tint,d*3.0), fillw(d,0.10));
    }
    // Offset the rows of a crushed-ice bed, retaining a stable centre and
    // fracture plane for each granule as the surrounding water evaporates.
    bool loose = p_layer > 1.5;
    float density = p_grains*(loose ? 1.6 : 0.76);
    vec2 cell = q*vec2(density, density*1.12) + vec2(seed, -seed);
    cell.x += 0.45*mod(floor(cell.y), 2.0);
    vec2 id = floor(cell);
    float pick = hash21(id + vec2(3.8, seed));
    float tilt = hash21(id + vec2(seed, 7.7));
    vec2 g = fract(cell)-0.5 - (vec2(pick,tilt)-0.5)*0.27;
    float facet = max(max(abs(g.x), abs(g.y)*1.1), (abs(g.x)+abs(g.y))*0.68);
    float loss = smoothstep(0.23, 1.05, dry+0.12*(grit-0.5)+0.26*(0.5-lumps));
    float r = (0.28+0.27*pick)*p_packing;
    float edge = max(abs(q.y-0.025)-bank-0.034, endCap+0.04);
    if (loose) {
      float coast = max(abs(q.y-0.035)-0.235*taper-0.04*lee, endCap-0.012);
      float bead = (length(g)-r*0.62*(1.0-loss))/density + 0.04*smoothstep(0.68,0.95,loss);
      float d = max(max(coast, bead), (0.52+0.46*dry-pick)*0.1);
      vec3 fleck = mix(c0,c1,step(0.5,tilt));
      return vec4(inked(fleck,d*6.0), fillw(d,0.028));
    }
    float chunk = (facet-r*(1.0-loss*loss))/density;
    float packedBed = edge + loss*0.30 + 0.05*(grit-0.5);
    float d = max(edge-0.04, min(packedBed, chunk + max(0.0,loss-0.72)*0.16));
    float shade = smoothstep(-0.15, 0.16, g.y + (tilt-0.5)*g.x + pick-0.56);
    vec3 ice = mix(c0, c1, 0.24+0.76*shade);
    ice = mix(ice, c2, smoothstep(0.19,0.24,g.y-0.32*abs(g.x))*step(0.25, pick));
    ice = mix(ice,c0,0.56*smoothstep(0.38,0.49,facet));
    return vec4(inked(ice, d*3.4), fillw(d,0.048));
  }`,
});
