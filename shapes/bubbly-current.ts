import { defineShape } from '../core/define.ts';

// The cross-section uses stream coordinates: x follows the run and y spans the two banks.
export const bubblyRun = defineShape({
  name: 'bubbly-run',
  about: 'A twisting liquid ribbon with a shaded underside and broken ribbons of reflected light.',
  params: { bend: 0.24, depth: 0.26, phase: 0, ripple: 0.04, shine: 0, gloss: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / 0.94;
    float a = 3.141593 * x;
    float t = 6.283185 * p_phase;
    float wave = 2.0 * a - t;
    float mid = -p_bend * sin(a) + p_ripple * sin(wave);
    float bank = p_depth * (1.0 + 0.16 * sin(3.0*a - t) + 0.08 * cos(5.0*a - 2.0*t));
    float endcap = max(0.0, (abs(x) - 0.81) / 0.19);
    float h = (uv.y - mid) / bank;
    float d = (length(vec2(endcap,h)) - 1.0) * bank;
    float curl = 0.14 * sin(wave + h) + 0.07 * sin(4.0*a - 2.0*t);
    float y = h + curl;
    float softness = 0.025 + EDGE * 0.38;
    float slope = smoothstep(-0.42-softness,-0.42+softness,y);
    vec3 water = mix(c1,c0,0.17 + 0.83*slope);
    water = mix(water,c2,0.68 * smoothstep(0.36-softness,0.36+softness,y));
    water = mix(water,c1,0.64 * smoothstep(0.77,0.95,h));
    if (p_shine > 0.5) {
      float skip = 0.52 * sin(3.0*a-t) + 0.48 * cos(5.0*a-2.0*t);
      float lip = abs(h - 0.71 + 0.07*sin(wave)) - p_gloss * (0.58 + skip);
      float thread = abs(y + 0.57) - p_gloss * (0.44 - 0.53*sin(4.0*a-2.0*t));
      float glint = max(d + 0.025, min(lip,thread) * bank);
      return vec4(mix(c0,c1,step(0.0,h)), fillw(glint,0.08));
    }
    return vec4(inked(water,d*2.2), fillw(d,0.24));
  }`,
});

export const currentPearl = defineShape({
  name: 'current-pearl',
  about: 'Air pocket with a dark refracted rim, a lower crescent and a pair of highlights.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    uv = uv * 1.36;
    float r = length(uv);
    float d = r - 0.88;
    vec3 film = mix(c1,c0,0.23 + 0.28*uv.y);
    film = mix(film,c2,0.95 * smoothstep(0.44,0.68,length(uv-vec2(0.04,0.19))));
    film = mix(film,c1,smoothstep(0.68,0.75,r));
    float lens = length((uv-vec2(-0.27,0.36))*vec2(0.82,1.28)) - 0.265;
    float dotLight = length(uv-vec2(0.16,0.51)) - 0.085;
    film = mix(film,c2,fillw(min(lens,dotLight),0.25));
    return vec4(inked(film,d),fillw(d,0.55));
  }`,
});
