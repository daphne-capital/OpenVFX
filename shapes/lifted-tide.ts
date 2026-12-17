import { defineShape } from '../core/index.ts';

// Project both faces of a flared helix. The same surface coordinates drive
// the water, the broken foam line and the band of light running up its face.
export const liftedTide = defineShape({
  name: 'lifted-tide',
  about: 'A side view of rising sheets of water with a hollow fluted lip.',
  params: {
    face: 0, radius: 0.62, height: 1.38, turns: 4, phase: 0, sway: 0.08,
    fullness: 0.78, top: 1, base: 0, foam: 0.06, pulse: 0.5, power: 0.4,
  },
  glsl: `vec4 shape(vec2 uv) {
    float a = p_phase * 6.2831853 + PLAY * 6.2831853;
    float z = (uv.y + 0.74) / p_height;
    float t = clamp(z, 0.0, 1.0);
    float axis = p_sway * sin(5.4*t - 0.48*a + PLAY*3.0) * (0.34 + t*0.66);
    float x = uv.x - axis;
    float radius = p_radius * (0.225 + 0.72*t*t + 0.32*exp(-t*12.0));
    float n = clamp(x/radius, -1.0, 1.0);
    float arch = sqrt(max(0.0, 1.0 - n*n));
    float side = p_face < 0.5 ? -1.0 : 1.0;
    float az = side * asin(n);
    float ripple = sin(5.0*az - a + 3.0*t) + 0.45*sin(9.0*az - 1.7*a);
    float lift = (0.205*az + 0.02*ripple)/p_turns;
    float h = z + side*radius*0.155*arch/p_height - lift*smoothstep(0.0, 0.24, t);
    float wave = 6.2831853*h*p_turns - a + 0.32*sin(3.0*az - a + 7.0*t);
    float rim = 0.02*ripple*t*t;
    float cut = max(p_base - h, h - p_top - rim);
    float bulge = 0.935 + 0.073*sin(wave) + 0.034*cos(3.0*wave + 1.8*az);
    float border = abs(x) - radius*bulge;
    float band = (cos(wave) - cos(3.141593*(1.0-p_fullness)))*0.052;
    float d = max(max(border, cut*p_height), p_face < 0.5 ? -0.06 : band);
    float cap = max(border, max(p_base-h, abs(h-p_top-rim+0.028)-0.03)*p_height);
    d = min(d, cap);
    float crest = 0.5 + 0.5*sin(wave + 0.35);
    float shine = 0.5 + 0.5*sin(4.0*az + 4.0*h - 1.5*a);
    float water = fillw(d, 0.18);
    if (p_face < 1.5) {
      vec3 body = mix(c0, c1, 0.12 + 0.83*crest);
      body = mix(body, c2, (0.12 + 0.62*shine)*smoothstep(0.45, 1.0, crest));
      body = mix(body, c1, 0.62*fillw(cap, 0.1));
      return vec4(inked(body, d*3.8), water);
    }
    if (p_face < 2.5) {
      // Short skimming streaks, interrupted by knuckles of breaking foam.
      float breaks = sin(5.0*az - a + 9.0*h) + 0.54*sin(13.0*az + 2.0*a);
      float r = p_foam*(0.82 + 0.35*breaks);
      float thread = abs(sin(0.5*(wave-1.35))) - r*3.4;
      float white = max(max(thread*0.08, -0.045*(breaks+0.32)), d);
      float lip = max(cap, abs(h-p_top-rim+0.014)-r*0.24);
      float fleck = max(abs(sin(0.5*(wave+1.88)))*0.07-r*0.14, (0.8-breaks)*0.05);
      float foam = min(lip, min(white, max(d, fleck)));
      return vec4(mix(c0, c1, smoothstep(-0.9, 0.8, breaks)), fillw(foam, 0.07));
    }
    float distanceUp = abs(h - p_pulse) * p_height;
    float beam = max(max(cut*p_height, border), distanceUp - 0.052*p_power);
    float aura = halo(max(beam, 0.0), 0.115*p_power) * (1.0-smoothstep(1.0, 1.14, p_pulse));
    float intensity = max(fillw(beam, 0.11), EDGE*0.74*aura);
    return vec4(mix(c0, c1, smoothstep(0.0, 0.08*p_power, distanceUp)), intensity);
  }`,
});
