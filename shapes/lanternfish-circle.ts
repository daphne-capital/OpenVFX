import { defineShape } from '../core/index.ts';

// Local +x points toward the snout. The same bend carries both the tail and its lights.
export const lanternfish = defineShape({
  name: 'lanternfish',
  about: 'A fork-tailed fish with a high dorsal fin, a dark eye and a luminous lateral line.',
  params: { beat: 0, light: 0, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = (uv.y - p_beat * pow(max(0.0, 0.25-x), 2.0)) / p_depth;
    float side = y + 0.025*x;
    float h = 0.285 * sqrt(max(0.0, 1.0 - pow(abs((x-0.09)/0.73), 2.0)));
    float body = max(abs(side) - h*(0.81 + 0.32*x), abs(x-0.09)-0.73);
    float tail = max(abs(y) - (0.067 + 0.73*(-x-0.47)), -x - 0.715 - 0.52*abs(y));
    float fin = max(max(y - 0.405 + 0.55*abs(x+0.18), -y+0.08), -x-0.14-0.5*y);
    float d = min(body, min(tail, fin));
    vec3 skin = mix(c1, c0, smoothstep(-0.16, 0.16, -side));
    skin = mix(skin, c2, 0.69*fillw(min(fin,tail),0.14));
    float stripe = abs(side + 0.052 - 0.068*x*x) - 0.032 - 0.037*p_light;
    skin = mix(skin, c2, fillw(stripe,0.07)*(0.55+0.45*p_light));
    float eye = length(vec2(x-0.53, y-0.037));
    skin = mix(skin, c2, fillw(eye-0.098,0.1));
    skin = mix(skin, c1*0.24, fillw(eye-0.065,0.06));
    return vec4(inked(skin,d), fillw(d,0.36));
  }`,
});

export const fishLights = defineShape({
  name: 'fish-lights',
  about: 'Beads of light along a fish flank, with a four-point glint at the gill.',
  params: { beat: 0, light: 0, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y - p_beat*pow(max(0.0,0.25-x),2.0) + p_depth*(0.052+0.025*x-0.068*x*x);
    float cell = clamp(floor((0.305-x)/0.171+0.5),0.0,4.0);
    vec2 q = vec2(x-0.305,y);
    float dots = length(vec2(q.x+cell*0.171,y)) - (0.051+0.047*p_light)*(1.0-0.09*cell);
    vec2 a = abs(q);
    float ray = (a.x+a.y+10.0*a.x*a.y) - 0.42*p_light;
    float d = min(dots, ray);
    return vec4(mix(c0,c1,0.84*p_light),fillw(d,0.1));
  }`,
});

export const fishBloom = defineShape({
  name: 'fish-bloom',
  about: 'Local light cast into the water around a flashing fish.',
  params: { light: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length((uv-vec2(0.08,0.0))*vec2(1.0,1.26));
    float radius = 0.26 + 0.5*p_light;
    float a = EDGE > 0.2 ? halo(r,radius)*(0.26+0.6*p_light) : stroke(r-radius*0.65,0.042+0.041*p_light);
    return vec4(mix(c0,c1,p_light*0.5),a);
  }`,
});
