import { defineShape } from '../core/define.ts';

/** The three passes share an aperture, so a round iris is covered rather than squashed. */
export const dimmingEye = defineShape({
  name: 'dimming-eye',
  about: 'A descending eyelid, a recessed iris and the light spilling from their opening.',
  params: { layer: 0, opening: 1, height: 0.35, iris: 0.28, pupil: 0.45, gaze: 0, power: 1, weight: 0.035 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.79;
  float bow = max(0.0, 1.0 - x*x);
  float base = 0.055*x*x - 0.16*bow;
  float top = base + bow * p_opening * (p_height + 0.16);
  float bottom = base - bow * p_opening * (p_height * 0.78 - 0.16);
  float span = abs(uv.x) - 0.79;
  float aperture = max(span, max(uv.y - top, bottom - uv.y));
  float taper = sqrt(bow);
  float w = p_weight * taper;
  vec2 q = uv - vec2(p_gaze, 0.025);
  float r = length(q);
  float lit = p_power * (0.35 + 0.65*p_opening);

  if (p_layer < 0.5) {
    float spill = max(0.0, aperture);
    float pool = halo(spill, 0.14 + 0.1*p_opening) * bow;
    float a = EDGE > 0.2 ? pool * 0.44 * p_opening * p_power :
      fillw(spill - w * (1.0 + 1.8*lit) * p_opening, 0.15) * step(0.01, bow*p_opening);
    return vec4(mix(c0, c1, bow*0.65), a);
  }
  if (p_layer < 1.5) {
    float shade = smoothstep(0.0, 0.19, top - uv.y);
    vec3 white = mix(c1, c0, 0.12 + 0.6*shade*bow);
    float rho = r / p_iris;
    float angle = atan(q.y, q.x + 0.00001);
    float rays = 0.5 + 0.25*cos(23.0*angle + PLAY*6.28) + 0.25*sin(37.0*angle);
    float fibers = smoothstep(0.18, 0.59, rho) * (1.0 - smoothstep(0.81, 1.0, rho));
    vec3 iris = mix(c1*0.3, c2, fibers*(0.52 + 0.4*rays));
    float ring = stroke(r - p_iris*p_pupil, p_iris*0.115);
    iris = mix(iris, c0, ring*0.85);
    iris = mix(iris, c1*0.09, fillw(r - p_iris*(p_pupil-0.045), 0.18));
    vec3 eye = mix(white, iris, fillw(r - p_iris, 0.32));
    eye *= min(1.0, lit*(0.46 + 0.27*shade));
    vec2 glint = q / p_iris + vec2(0.32, -0.32);
    float shine = max(fillw((length(glint) - 0.135)*p_iris, 0.06),
                      fillw((length(glint + vec2(0.19, 0.21)) - 0.063)*p_iris, 0.035));
    eye = mix(eye, c0, shine*min(1.0, lit));
    return vec4(eye, fillw(aperture, 0.24)*smoothstep(0.0, 0.045, p_opening));
  }
  float upper = abs(uv.y - top) - w;
  float lower = abs(uv.y - bottom) - w*0.55;
  float fold = (0.055 + 0.105*p_opening)*smoothstep(0.02, 0.22, p_opening);
  float crease = abs(uv.y - top - fold*bow) - w*0.36;
  float lid = max(span, min(min(upper, lower), max(crease, abs(x + 0.06) - 0.78)));
  // Short lashes pivot down as the moving rim comes to rest.
  for (int i = 0; i < 3; ++i) {
    float root = 0.48 + float(i)*0.18;
    float start = 0.055*root*root + (1.0-root*root)*(p_opening*(p_height+0.16)-0.16);
    vec2 offset = vec2(abs(uv.x) - 0.79*root, uv.y - start);
    vec2 tip = vec2(0.049 + 0.025*float(i), 0.15*p_opening - 0.099 + 0.014*float(i));
    float s = clamp(dot(offset, tip)/dot(tip, tip), 0.0, 1.0);
    lid = min(lid, length(offset-tip*s) - p_weight*0.81*(1.0-s));
  }
  vec3 rim = mix(c1, c0, (0.24 + 0.68*p_opening)*taper);
  rim = mix(rim, c2, 0.56*fillw(lower, 0.05)*p_opening);
  return vec4(rim, fillw(lid, 0.12));
}`,
});
