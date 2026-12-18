import { defineShape } from '../core/index.ts';

// Three passes share one chipped outline and the same warped fracture coordinates.
export const splitSlate = defineShape({
  name: 'split-slate',
  about: 'A cut face of slate, capillary staining and the branching seams that feed it.',
  params: { pass: 0, rays: 7, jag: 0.06, gap: 0.024, front: 0, soak: 0, tone: 1, salt: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 key = vec2(p_salt, 7.0 * PLAY);
    float grain = vnoise(uv * 28.0 + key);
    float chips = vnoise(uv * 9.0 - key);
    vec2 q = uv + (chips - 0.5) * 0.034;
    float cut = max(max(abs(q.x + 0.14*q.y) - 0.84, abs(q.y - 0.07*q.x) - 0.79),
                    max(abs(0.83*q.x + 0.56*q.y) - 0.86, abs(0.62*q.x - 0.79*q.y) - 0.85));
    cut += 0.036 * (grain - 0.5) + 0.055 * (chips - 0.5);
    float edge = fillw(cut, 0.12);
    float strata = vnoise(vec2(uv.x*4.0, uv.y*14.0 + uv.x*4.0) + key);
    if (p_pass < 0.5) {
      float value = 0.21 + 0.42*strata + 0.24*grain + 0.13*chips;
      vec3 rock = mix(c1, c0, value);
      rock = mix(rock, c2, 0.17 + 0.22*step(0.63, value));
      float bevel = smoothstep(-0.085, -0.046, cut + 0.045*(strata - 0.5));
      rock *= mix(1.0, 0.46 + 0.53*step(0.0, q.y - q.x), bevel);
      float stoneLight = 0.5 * (min(rock.r, min(rock.g, rock.b)) + max(rock.r, max(rock.g, rock.b)));
      rock = mix(rock, vec3(stoneLight), p_tone*0.76);
      return vec4(inked(rock, cut), edge);
    }
    vec2 warp = vec2(vnoise(uv*7.0 + key), vnoise(uv*8.0 - key)) - 0.5;
    vec2 w = uv + p_jag * (warp + 0.35*(grain-0.5));
    float r = length(w);
    float sector = 6.2831853 / p_rays;
    float a = atan(w.y, w.x + 0.00001) / sector + 0.35*PLAY;
    float n = floor(a + 0.5);
    float h = hash21(vec2(mod(n,p_rays),p_salt));
    float along = (a - n)*sector*r;
    float spine = along - (h-0.5)*0.37*sector*r;
    float fork = (0.21 + 0.29*h);
    float side = mix(-1.0,1.0,step(0.48,h));
    float split = spine*side - (r-fork)*(0.45+0.34*h);
    float tine = max(abs(split)*1.42, max(fork-r, r-fork-0.24-0.13*h));
    // Meet the next spoke at its own radius so the web has no sector seams.
    float base = floor(a);
    float left = hash21(vec2(mod(base,p_rays),p_salt));
    float right = hash21(vec2(mod(base+1.0,p_rays),p_salt));
    float web = mix(left, right, fract(a));
    float crosscut = abs(r-0.46-0.24*web+0.19*fract(a)*(1.0-fract(a))) * 1.48;
    float seam = min(abs(spine), min(tine, crosscut));
    float depth = r*(0.86+0.25*h) + 0.09*(chips-0.5);
    if (p_pass < 1.5) {
      float stain = depth + min(0.29, 1.7*seam) + 0.13*(grain-0.5) - p_soak;
      vec3 ash = mix(c1,c0, 0.2+0.6*strata) * (0.67+0.32*grain);
      float ashLight = 0.5 * (min(ash.r, min(ash.g, ash.b)) + max(ash.r, max(ash.g, ash.b)));
      ash = mix(ash, vec3(ashLight), 0.81*p_tone);
      ash *= mix(1.0, 0.115 + 0.17*chips, p_tone);
      float ledge = 0.35*smoothstep(-0.095, -0.012, cut + 0.055*(strata-0.5));
      ash = mix(ash, c2, max(ledge, 0.23*smoothstep(-0.12,0.0,stain)));
      return vec4(inked(ash,cut), edge * fillw(stain,0.09));
    }
    float spacing = mix(0.59, 1.0, smoothstep(0.05,0.42,r)) * sqrt(7.0/p_rays);
    float width = max(0.55*PIXEL, p_gap*spacing*(1.17-0.83*min(r,1.0))*(0.68+0.72*chips));
    float crack = seam - width;
    float lip = max(0.53*PIXEL, 0.59*width + 0.008);
    float rim = smoothstep(-0.005,0.002,crack);
    vec3 pit = mix(c1,c0,grain) * mix(0.65,0.028,p_tone);
    vec3 glint = mix(c0,c2, 0.28+0.55*chips) * (0.44+0.56*step(0.0,spine));
    return vec4(mix(pit,glint,rim), edge * fillw(max(crack-lip,depth-p_front),0.024));
  }`,
});
