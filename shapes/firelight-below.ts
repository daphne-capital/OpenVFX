import { defineShape } from '../core/index.ts';

// The light fans out above a narrow ledge. Its brightest lobes drift independently
// but the fire, the spill and the reflected highlights all follow the same pulse.
export const fireSpill = defineShape({
  name: 'fire-spill',
  about: 'Ragged fans of light cast upward from a low fire.',
  params: { heat: 1, phase: 0, ripple: 1, fingers: 5, flame: 0, opening: 1 },
  glsl: `vec4 shape(vec2 uv) {
    if (p_opening <= 0.0) return vec4(c0,0.0);
    float y = (uv.y + 0.8) * 0.6 / p_opening;
    float t = p_phase;
    float x = uv.x / p_opening + y * p_ripple * (0.09 * sin(t + y*5.0) + 0.04 * sin(3.0*t - y*9.0));
    float a = x * p_fingers / (0.78 + 0.46 * max(y,0.0));
    float wave = sin(3.7*a + p_ripple*sin(t + a) - 3.0*y);
    float tooth = 0.5 + 0.5 * sin(5.7*a + 1.4*wave + p_ripple*cos(2.0*t - 6.0*y));
    float rays = 0.48 + 0.33*wave + 0.19*cos(2.3*a + t);
    float side = abs(x) / (0.59 + 0.34*max(y,0.0));
    float h = (0.46 + 0.23*rays + 0.15*tooth) * p_heat;
    h *= 1.0 - 0.7 * smoothstep(0.04,1.0,side);
    float floorD = -y - 0.05*(1.0 - min(side,1.0));
    float d = max(max(y-h, floorD), (side-1.0)*0.44);
    float power = (1.0-smoothstep(0.0,1.0,side)) * (1.0-smoothstep(0.0, max(0.1,h), y));
    power *= 0.66 + 0.34*rays;
    if (p_flame > 0.5) {
      float level = clamp((h-y) / max(0.04,h), 0.0,1.0);
      vec3 col = mix(c0,c1,smoothstep(0.14,0.68,level));
      col = mix(col,c2,smoothstep(0.65,0.95,level)*smoothstep(0.0,0.5,1.0-side));
      return vec4(inked(col,d),fillw(d,0.18));
    }
    if (EDGE < 0.2) {
      float band = power > 0.33 ? 0.8 : 0.18;
      return vec4(inked(mix(c0,c1,band),d),fill(d));
    }
    float glow = smoothstep(-0.085,0.022,y)*power;
    vec3 col = mix(c0,c1,smoothstep(0.08,0.57,power));
    return vec4(mix(col,c2,0.45*power),fill(d)*glow*p_heat);
  }`,
});

export const reflectedFire = defineShape({
  name: 'reflected-fire',
  about: 'A pool of reflected light interrupted by angled facets and hairline seams.',
  params: { heat: 1, phase: 0, facets: 6 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv*vec2(1.08,1.11));
    vec2 pt = vec2(uv.x*0.68 + uv.y*0.23,uv.y - uv.x*0.12)*p_facets + PLAY*7.0;
    pt += vec2(vnoise(pt*0.78),vnoise(pt*0.63 + 4.0)) * 0.92;
    vec2 cell = floor(pt);
    vec2 f = fract(pt);
    float tilt = hash21(cell) - 0.5;
    float seam = f.x + f.y - 1.0;
    float facet = hash21(cell + step(0.0,seam)*vec2(8.0,3.0));
    float mirror = abs(uv.x + 0.13*tilt + 0.04*sin(p_phase + 4.0*uv.y));
    float shine = (1.0-smoothstep(0.0,0.23 + 0.42*p_heat,mirror)) * p_heat;
    float lip = min(abs(seam),min(f.y,1.0-f.y));
    float glint = stroke(lip / p_facets,0.017)*step(0.56,facet);
    float d = r - (0.75 + 0.16*facet);
    float value = clamp(shine*(0.36 + 0.8*facet) + glint*0.43,0.0,1.0);
    vec3 col = mix(c0,c1,0.46*facet + 0.38*value);
    col = mix(col,c2,smoothstep(0.25,0.84,value));
    float opacity = EDGE < 0.2 ? 1.0 : (1.0-smoothstep(0.37,0.92,r))*(0.36+0.64*value);
    return vec4(col,fillw(d,0.2)*opacity);
  }`,
});
