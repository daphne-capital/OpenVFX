import { defineShape } from '../core/define.ts';

export const acorn = defineShape({
  name: 'acorn-cup',
  about: 'Tapered kernel, ridged cupule and a crooked stalk.',
  params: { sheen: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  vec2 body = vec2(x, (y + 0.15) * 0.84);
  float nut = length(body) - 0.56 - 0.10*y - 0.08*exp(-25.0*abs(x));
  float brim = y - 0.13 - 0.33*x*x;
  float cup = max(length(vec2(x, (y - 0.22)*1.36)) - 0.64, -brim);
  vec2 stem = uv - vec2(-0.07, 0.73);
  float stalk = length(vec2(stem.x + 0.57*stem.y, max(abs(stem.y)-0.14, 0.0))) - 0.069;
  float d = min(nut, min(cup, stalk));
  float shine = length((uv - vec2(-0.26, -0.15))*vec2(1.0, 0.48));
  float rim = 1.0 - smoothstep(0.0, 0.12, -nut);
  vec3 shell = c0 * (0.85 - 0.41*x + 0.14*y + 0.035*cos(34.0*x + y*x*14.0));
  shell = mix(shell, c1*0.46, 0.32*rim + 0.38*smoothstep(-0.13, 0.0, brim));
  shell = mix(shell, c2, p_sheen * (0.64*fillw(shine-0.074, 0.1) + 0.24*halo(shine, 0.25)));
  vec2 weave = vec2(5.8*x, 7.2*brim);
  weave.x += 0.5*mod(floor(weave.y), 2.0);
  float scale = length(fract(weave)-0.5);
  vec3 bark = mix(c1, c0, 0.18 + 0.22*fillw(scale-0.34, 0.12))*(0.6 - 0.38*x);
  bark = mix(bark, c1*0.32, 1.0-smoothstep(0.012, 0.075, brim));
  if (stalk < cup) bark = mix(c1, c0, 0.34)*0.53;
  vec3 paint = mix(shell, bark, fillw(min(stalk,cup),0.26));
  return vec4(inked(paint,d), fillw(d,0.32));
}`,
});

export const oakLeaf = defineShape({
  name: 'acorn-oak-leaf',
  about: 'A folded, lobed leaf with branching veins and drifting patches of sunlight.',
  params: { light: 1, bend: 0, phase: 0, shade: 0, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - (0.1 + p_bend)*(x*x-0.4);
  float h = abs(y);
  float lobes = 0.83 + 0.12*cos(18.0*x + 0.4) + 0.05*sin(31.0*x);
  float margin = (1.0 - pow(abs((x-0.055)/0.88), 2.0)) * lobes * (0.81 + 0.18*x);
  float blade = h - margin;
  float stalk = length(vec2(max(abs(x+0.79)-0.145,0.0), y))-0.032;
  float d = min(blade, stalk);
  float veins = abs(fract(3.0*(x - h*0.49) + 0.48)-0.5)/3.0;
  float vein = max(fillw(h-0.023*(1.0-x),0.04), fillw(veins-0.009,0.04) * (1.0-smoothstep(0.12,0.56,h)));
  float sun = sin(8.0*x - 3.0*y + p_phase) + 0.7*sin(12.0*y + 4.0*x + 0.48*p_phase);
  float spot = smoothstep(0.56, 1.15, sun);
  vec3 side = mix(c1*0.72, c0, 0.36 + 0.57*smoothstep(-0.03,0.02,y));
  side *= 0.74 + 0.22*x + 0.14*h;
  side = mix(side, c2, p_light*(0.48*spot + 0.38*vein + 0.12*smoothstep(-0.1,0.0,blade)));
  float shadow = length((uv - vec2(p_drift,0.28))*vec2(1.0,1.6));
  side *= 1.0 - 0.62*p_shade*(1.0-smoothstep(0.18,0.46,shadow));
  return vec4(inked(side,d),fillw(d,0.34));
}`,
});
