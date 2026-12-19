import { defineShape } from '../core/define.ts';

export const chamomileRays = defineShape({
  name: 'chamomile-rays',
  about: 'A foreshortened rosette of fluted ray petals with uneven, cleft tips.',
  params: { rays: 13, turn: 0, depth: 0.68 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float a = atan(q.y, q.x + 0.00001) - p_turn;
    float stepA = 6.2831853 / p_rays;
    float n = floor(a / stepA + 0.5);
    float t = a - n * stepA;
    float r = length(q);
    float x = r * cos(t);
    float y = r * sin(t);
    float reach = 0.84 + 0.055 * cos(n * stepA * 5.0 + 0.9) + 0.036 * sin(n * stepA * 3.0);
    float w = stepA * (0.165 + 0.13 * x) * (PIXEL > 0.0 ? 0.86 : 1.0);
    float across = (y + 0.023 * sin(5.0*x)) / w;
    float along = (x - 0.5 * (reach + 0.1)) / (0.5 * (reach - 0.1));
    float notch = 0.105 * smoothstep(0.65, 0.97, along) * exp(-18.0*across*across);
    float d = (length(vec2(across, along + notch)) - 1.0) * w;
    d = min(d, r - 0.33);
    float fold = 0.16 * exp(-28.0*across*across) + 0.21 * smoothstep(0.3, 1.0, across);
    vec3 petal = mix(c0, c1, fold + 0.48 * (1.0-smoothstep(0.29,0.64,x)));
    petal = mix(petal, c2, 0.58 * (1.0-smoothstep(0.28,0.42,r)));
    return vec4(inked(petal, d * 1.9), fillw(d,0.19));
  }`,
});

export const chamomileButton = defineShape({
  name: 'chamomile-button',
  about: 'A domed flower centre with a shaded lip and small spiral ranks of pollen.',
  params: { depth: 0.78, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001) - p_turn;
    float d = r - 0.85 + 0.018 * sin(15.0 * a);
    float side = smoothstep(0.46,0.97,length(q+vec2(0.17,0.24)));
    float grain = cos(a*9.0 + r*6.0) * cos(19.0*r);
    vec3 pollen = mix(c0,c1,0.53*side + 0.12*smoothstep(-0.7,0.4,grain));
    pollen = mix(pollen, c2, (0.09 + 0.48*smoothstep(0.36,0.91,grain))*(1.0-side));
    return vec4(inked(pollen,d),fillw(d,0.36));
  }`,
});

export const chamomileWake = defineShape({
  name: 'chamomile-wake',
  about: 'A shallow meniscus with two broken wavelets travelling out from the wet petals.',
  params: { phase: 0, depth: 0.42, width: 0.046 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x,uv.y/p_depth);
    float r = length(q);
    float a = atan(q.y,q.x + 0.00001);
    float turn = p_phase * 6.2831853;
    float wobble = 0.014*sin(a*3.0+turn) + 0.008*cos(7.0*a-turn);
    float line = r - wobble;
    float d = abs(line-0.44) - 0.065;
    vec3 rgb = mix(c1,c0,0.26+0.22*sin(a+turn));
    for(int i=0; i<2; i++) {
      float age = fract(p_phase + float(i)*0.5);
      float crest = 0.47 + 0.47*age;
      float window = sin(3.14159265*age);
      float arc = sin(3.0*a+float(i)*3.14159+turn) + 0.42*cos(5.0*a-turn);
      float band = abs(line-crest)-p_width*window*(1.06+0.19*arc);
      band = max(band, 0.09*(0.23-arc-window));
      band = max(band, 0.16*(0.12-window));
      if (band < d) {
        rgb = mix(c0,c2,smoothstep(-0.018,0.04,line-crest));
        d = band;
      }
    }
    return vec4(rgb,fillw(d,0.085));
  }`,
});
