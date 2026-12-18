import { defineShape } from '../core/index.ts';

// All passes share the same ridge lines so the terminator can climb the land
// without spilling into the sky, even when the valley scenery is switched off.
export const valleyNightfall = defineShape({
  name: 'valley-nightfall',
  about: 'A descending sun and an oblique shadow crossing a wooded river valley.',
  params: { pass: 0, relief: 1, pines: 19, sun: 0.19, channel: 1, phase: 0, tilt: 0.31, depth: 0.72 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float t = p_phase;
  float shift = PLAY * 0.16 - 0.08;
  float frame = length(uv * vec2(1.04, 1.36)) - 0.97;
  float peakL = 0.5 - abs(x + 0.51 + shift) * 0.91;
  float peakR = 0.42 - abs(x - 0.59 + shift) * 0.77;
  float saddle = 0.17 - abs(x + 0.12) * 0.48;
  float crags = 0.027 * sin(28.0*x + PLAY*5.0) + 0.013 * sin(61.0*x);
  float farBank = p_relief * (max(saddle, max(peakL, peakR)) + crags);
  float middle = -0.135 + p_relief * (abs(x - 0.13) * 0.45 + 0.04 * sin(11.0*x + shift*8.0));
  float bank = -0.33 + abs(x + 0.08) * 0.4 + 0.052 * sin(8.0*x + 0.6);
  float tree = (x + shift) * p_pines * 0.5;
  float crown = 1.0 - abs(fract(tree)*2.0 - 1.0);
  float wood = bank + (0.055 + 0.06 * hash21(vec2(floor(tree), PLAY))) * crown * smoothstep(0.17, 0.49, abs(x));
  float land = max(farBank, max(middle, wood));
  float floorY = -0.16 - y;
  float bend = 0.06 + (0.036 + 0.31 * floorY) * sin(15.0 * floorY + shift*4.0);
  float stream = max(-floorY, abs(x-bend) - (0.007 + floorY * 0.20) * p_channel);
  float front = -0.83 + 1.46 * t - p_tilt * x + 0.085 * sin(8.0*x+shift*8.0) + 0.15 * abs(x);
  front += smoothstep(0.77,1.0,t) * (0.11 + 0.55 * abs(p_tilt));
  float line = y - front;
  float night = smoothstep(0.15, 0.91, t);
  if (p_pass < 0.5) {
    vec2 solar = uv - vec2(0.125+shift, 0.49 - (0.56+p_sun)*t);
    float disc = length(solar) - p_sun;
    float aura = halo(max(0.0, disc), 0.38);
    vec3 sky = mix(c0,c1,smoothstep(0.08,0.73,y)) * (1.0 - 0.54*night);
    vec3 sunlight = max(c2, max(c0,c1)*0.91);
    sky = mix(sky,sunlight,0.31*aura + 0.68*fillw(disc,0.2));
    return vec4(inked(sky,frame),fill(frame));
  }
  float edge = max(frame, y-land);
  if (p_pass < 1.5) {
    float face = smoothstep(-0.022,0.022, x+0.51+shift - (peakL-y)*0.53 + crags);
    vec3 summit = mix(c1*0.72,c0*0.87,face);
    summit = mix(summit,c2,0.66 * fillw(farBank-y-0.045,0.1));
    vec3 hills = mix(c0,c1,0.49 + 0.15*sin(x*5.0)) * 0.77;
    vec3 terrain = mix(summit,hills,fillw(y-middle,0.2));
    terrain = mix(terrain,mix(c1,c0,0.25)*0.55,fillw(y-wood,0.12));
    return vec4(inked(terrain,edge),fillw(edge,0.3));
  }
  if (p_pass < 2.5) {
    float d = max(frame,stream);
    vec3 water = mix(c0,c1,smoothstep(0.0,0.6,floorY));
    water = mix(water,mix(c2,c1,0.25)*(0.78-0.46*p_depth),fillw(line,0.22));
    return vec4(water,fillw(d,0.07));
  }
  float shadowEdge = max(edge,line);
  float band = smoothstep(-0.24,0.0,line);
  vec3 dusk = mix(c0,c1,0.22+0.26*band);
  dusk = mix(dusk,c2,0.19*band);
  dusk *= 0.92 - 0.61*p_depth;
  dusk *= 1.0 - 0.26*fillw(y-middle,0.2) - 0.22*fillw(y-wood,0.12);
  return vec4(dusk,fillw(shadowEdge,0.22));
}`,
});
