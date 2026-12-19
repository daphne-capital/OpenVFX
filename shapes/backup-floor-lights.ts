import { defineShape } from '../core/define.ts';

// Fold the aisle down its centreline: one draw per opposing pair, even during ignition.
const circuit = `
  float relay(float side) {
    float t = T / p_ignition;
    if (p_calm > 0.5) return smoothstep(0.0,0.82,t);
    float lag = 0.04 + side * p_lag;
    float test = smoothstep(0.13+lag,0.22+lag,t)*(1.0-smoothstep(0.42,0.5,t));
    return 0.74*test + smoothstep(0.64+lag,0.74+lag,t);
  }`;
const supply = { ignition: 0.38, lag: 0.02, calm: 0, power: 1, closing: 1 };

export const floorPocket = defineShape({
  name: 'backup-floor-pocket',
  about: 'Recessed carriers with a chamfered lip, a dark well and two retaining pins.',
  params: { centre: 0.75, width: 0.16, closing: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 local = vec2((abs(uv.x)-p_centre)/p_width, uv.y*1.14)/max(0.001,p_closing);
    vec2 q = abs(local);
    float edge = max(max(q.x - 0.93, q.y - 0.95), q.y + 0.42*q.x - 1.20);
    float well = max(q.x - 0.59, q.y - 0.75);
    vec3 lip = mix(c0, c1, clamp(0.32 + 0.35*local.x - 0.21*local.y,0.0,1.0));
    vec3 body = mix(lip, c0*0.18, fillw(well, 0.36));
    float stud = length(vec2(q.x, (q.y - 0.85)*2.6)) - 0.105;
    return vec4(inked(mix(body,c2,fillw(stud,0.1)), edge), fillw(edge,0.38)*step(0.002,p_closing));
  }`,
});

export const floorTube = defineShape({
  name: 'backup-floor-tube',
  about: 'Prismatic strip diffusers with a bright filament and coloured end seals.',
  params: { ...supply, centre: 0.75, width: 0.16, focus: 0.3 },
  glsl: `${circuit}
  vec4 shape(vec2 uv) {
    float live = relay(sign(uv.x))*p_closing;
    vec2 q = abs(vec2((abs(uv.x)-p_centre)/p_width, uv.y*1.2))/max(0.001,live);
    float d = max(max(q.x - 0.9,q.y - 0.94),q.y + 0.29*q.x - 1.12);
    float line = max(q.x - p_focus,q.y - 0.75);
    vec3 glass = mix(c0, c1, fillw(line,0.32));
    glass = mix(glass, c2, smoothstep(0.74,0.82,q.y));
    return vec4(glass,fillw(d,0.4)*step(0.002,live)*p_power);
  }`,
});

export const floorSpill = defineShape({
  name: 'backup-floor-spill',
  about: 'Two opposing fans of light across the floor with a narrow fringe behind the fixtures.',
  params: { ...supply, centre: 0.75, reach: 0.6 },
  glsl: `${circuit}
  vec4 shape(vec2 uv) {
    float live = relay(sign(uv.x))*p_closing;
    float reach = (p_centre-abs(uv.x))/(p_reach*max(live,0.001));
    float v = abs(uv.y)/((0.45+0.52*max(reach,0.0))*max(live,0.001));
    float along = max(reach,-3.15*reach);
    float d = pow(along*along*along + v*v*v, 0.333333);
    float mask = step(0.002,live)*p_power;
    if (EDGE < 0.2) {
      float fan = max(max(v-0.69,reach-0.78),-reach-0.18);
      fan = max(fan, v+reach*0.72-1.02);
      float centre = max(v-0.44,reach+0.28*v-0.56);
      vec3 tint = mix(c1,c0,fillw(centre,0.32));
      return vec4(mix(tint,c2,fillw(max(v-0.35,reach-0.34),0.2)),fillw(fan,0.36)*mask);
    }
    vec3 tint = mix(c0, c1, smoothstep(0.32,0.96,d));
    tint = mix(c2, tint, smoothstep(0.09,0.45,d));
    float pool = (1.0-smoothstep(0.12,1.0,d))*fillw(d-0.97,0.35);
    return vec4(tint, pool*mask);
  }`,
});
