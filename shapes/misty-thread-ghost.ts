import { defineShape } from '../core/index.ts';

// The hem splits into curling points. Its high spots follow the same wave as the loose silk.
export const mistyThreadGhost = defineShape({
  name: 'misty-thread-ghost',
  about: 'A floating cowl with hollow eyes, outstretched sleeves and a torn veil of mist.',
  params: { phase: 0, breadth: 1, curl: 1, gaze: 1, haze: 1, bob: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(0.0, p_bob);
    float t = p_phase;
    float veil = 1.0 - smoothstep(-0.55, 0.26, q.y);
    q.x -= p_curl * veil * (0.085*sin(6.4*q.y+t) + 0.04*sin(11.0*q.y-1.3*t));
    q.x /= p_breadth;
    float x = abs(q.x);
    float y = q.y;
    float hem = -0.49 + 0.10*sin(26.0*q.x+t) + 0.07*sin(43.0*q.x-1.6*t) + 0.04*cos(13.0*q.x-t);
    float wide = 0.316 + 0.046*veil*sin(8.0*y+t) - 0.12*max(0.0,-y);
    float hood = length(vec2(x, max(y-0.295,0.0)*0.88)) - wide;
    float cloth = max(hood, hem-y);
    float reach = clamp((x-0.25)/0.37,0.0,1.0);
    float seam = 0.14 - 0.18*sin(3.1*reach) + 0.06*reach*sin(t+1.1);
    vec2 hand = vec2(x-(0.25+0.37*reach), y-seam);
    float sleeve = length(hand) - mix(0.165,0.024,reach);
    float d = min(cloth, sleeve) - 0.046*max(0.0,1.0-abs(cloth-sleeve)/0.184);
    float fog = vnoise(q*6.5 + vec2(PLAY*7.0,-t*0.55));
    d += (fog-0.5)*0.063*veil*p_haze;
    float fold = 0.5+0.5*cos(36.0*q.x+3.0*sin(5.0*y+t));
    vec3 silk = mix(c1,c0,clamp(0.54+0.58*y+0.28*fold*veil+0.15*fog,0.0,1.0));
    silk = mix(silk,c2,0.77*(1.0-smoothstep(0.0,0.06,abs(d))));
    vec2 face = vec2(q.x, y-0.30);
    float mask = length(face*vec2(1.0,1.27)) - 0.25 + 0.025*cos(12.0*q.x);
    silk = mix(silk,c1,fillw(mask,0.18)*0.9);
    float eye = length(vec2((x-0.108)/p_gaze,(y-0.30-0.23*(x-0.108))*0.57)) - 0.039;
    silk = mix(silk,c2,fillw(eye,0.055));
    float a = fillw(d,0.27);
    if (EDGE > 0.2) {
      a *= 1.0-veil*(0.57-0.34*fog-0.12*fold);
      a = max(a,0.43*halo(max(d,0.0),0.15*p_haze)*(0.46+0.54*fog));
    }
    return vec4(inked(silk,d),a);
  }`,
});
