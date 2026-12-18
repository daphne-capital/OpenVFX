import { defineShape } from '../core/index.ts';

// The vanes bend with the shaft. Oblique cuts get deeper towards the trailing edge.
export const silverPlume = defineShape({
  name: 'silver-plume',
  about: 'A bowed flight feather with parted barbs and a moving band of reflected light.',
  params: { width: 0.25, bend: 0.15, breath: 0.5, silver: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = clamp((uv.y + 0.53) / 1.40, 0.0, 1.0);
    float x = uv.x - p_bend * (uv.y * uv.y - 0.35);
    float side = step(0.0, x);
    float span = p_width * (0.8 + 0.34 * side) * pow(max(0.0, 4.0*t*(1.0-t)), 0.66) * (1.25 - 0.6*t);
    float edge = abs(x) / max(0.01, span);
    float row = (uv.y - abs(x) * (0.64 + 0.58*t) + side * 0.11) * (PIXEL > 0.0 ? 4.0 : 8.5);
    float groove = abs(fract(row) - 0.5);
    float split = smoothstep(0.25, 0.45, groove) * ((PIXEL > 0.0 ? 0.35 : 0.15) + 0.45 * pow(0.5 + 0.5*sin(floor(row)*4.1), 5.0));
    float d = max(abs(x) - span * (1.0 - split), max(-0.53-uv.y, uv.y-0.87));
    float shaft = max(abs(x) - mix(0.024, 0.005, t), max(-0.87-uv.y, uv.y-0.78));
    float shine = 1.0 - smoothstep(0.03, 0.43, abs(uv.y - 0.85*abs(x) - (p_breath*1.28-0.55)));
    vec3 vane = mix(c1, c0, 0.19 + 0.54*side + 0.19*groove);
    vane = mix(vane, c2, 0.12 + shine*0.55 + 0.14*clamp(edge,0.0,1.0));
    vane = mix(vane, vec3((vane.r + vane.g + vane.b) / 3.0), p_silver);
    float quill = fillw(shaft, 0.07);
    vane *= 0.51 + 0.24*side + 0.18*shine + 0.07*p_breath;
    vec3 stem = mix(c2, vec3((c2.r + c2.g + c2.b) / 3.0), p_silver);
    vec3 paint = mix(inked(vane, d), stem * (0.58 + 0.42*t), quill);
    return vec4(paint, max(fillw(d, 0.18), quill));
  }`,
});

export const breathingVeil = defineShape({
  name: 'breathing-veil',
  about: 'Two curling banks of haze swell and recede around an open patch of light.',
  params: { breath: 0.5, silver: 1, drift: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0, 1.3);
    vec2 shift = vec2(p_drift, p_breath) * 0.6 + PLAY;
    float fold = fbm(q*3.0 + shift);
    float curl = fbm(q*vec2(2.0,4.5) + fold - shift);
    float d = length(q) - (0.32 + 0.20*p_breath) - 0.48*(curl - 0.42);
    vec3 fog = mix(c1, c0, smoothstep(0.20,0.70,fold));
    fog = mix(fog, c2, smoothstep(0.30,0.75,curl));
    fog = mix(fog, vec3((fog.r + fog.g + fog.b) / 3.0), p_silver);
    float a = halo(max(d,0.0),0.24) * (0.3 + 0.7*curl) * (1.0-smoothstep(0.72,0.96,length(q)));
    if (EDGE < 0.2) {
      a = fill(d + 0.04);
      fog *= 1.0 - 0.22 * step(0.5,curl);
    }
    return vec4(fog, a);
  }`,
});
