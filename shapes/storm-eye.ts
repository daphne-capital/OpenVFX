import { defineShape } from '../core/index.ts';

// Shear the noise field in Cartesian space so there is no join across the angle seam.
export const stormBank = defineShape({
  name: 'storm-eye-bank',
  about: 'A wind-sheared bank of clouds with a clear eye and curling, broken outer arms.',
  params: { eye: 0.36, reach: 0.52, curl: 3, roughness: 0.2, phase: 0, arms: 3, cover: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float x = (r - p_eye) / p_reach;
    float a = p_phase + PLAY * 6.283185 + p_curl * x;
    vec2 q = vec2(uv.x*cos(a) - uv.y*sin(a), uv.y*cos(a) + uv.x*sin(a));
    vec2 drift = vec2(cos(p_phase), sin(p_phase));
    vec2 air = vec2(uv.x*drift.x - uv.y*drift.y, uv.y*drift.x + uv.x*drift.y);
    vec2 eddy = air*7.0 + drift*0.4 + PLAY*19.0;
    float bank = vnoise(eddy);
    float tuft = vnoise(eddy*2.1 - drift*0.7 + bank);
    float mist = vnoise(q*16.0 + tuft);
    float cloud = 0.55*bank + 0.32*tuft + 0.13*mist;
    float angle = atan(q.y, q.x + 0.00001);
    float wave = 0.5 + 0.5*cos(angle*p_arms + 1.6*bank);
    float ridge = 0.68*wave + 0.32*cloud;
    float limit = 0.35 + 0.56*ridge + p_roughness*(0.78*bank + 0.22*tuft - 0.5)*0.72;
    float inner = 0.008 + 0.10*(1.0-cloud);
    float edge = max(inner - x, x - limit) + (1.0-p_cover)*0.68;
    float d = edge*p_reach;
    float height = 0.55*ridge + 0.45*tuft - 0.25*x;
    float lit = smoothstep(0.29,0.61,height);
    float top = smoothstep(0.56,0.74,height);
    if (EDGE < 0.2) {
      lit = step(0.42,height);
      top = step(0.59,height);
    }
    vec3 paint = mix(mix(c0,c1,lit),c2,top);
    return vec4(inked(paint,d),fillw(d,0.34));
  }`,
});
