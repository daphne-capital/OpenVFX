import { defineShape } from '../core/define.ts';

// The arch is half a circle above two straight jambs. The two bands share a
// centre, so the opening can unfold horizontally without changing the spring line.
export const mirageArch = defineShape({
  name: 'mirage-arch',
  about: 'A double arch with radial stone joints, a diamond keystone and flared feet.',
  params: { rim: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), (uv.y - 0.20) * 1.32);
    float r = length(vec2(q.x, max(q.y, 0.0)));
    float d = max(abs(r - 0.71) - p_rim, -0.77 - uv.y);
    float course = q.y > 0.0 ? atan(q.x, max(q.y, 0.0001)) * 3.81972 : -q.y * 3.05;
    float cut = smoothstep(0.008, 0.055, abs(fract(course + 0.5) - 0.5));
    float edge = abs(r - 0.71) / p_rim;
    vec3 col = mix(c0, c1, (0.18 + 0.62 * step(r, 0.71)) * cut);
    col = mix(col, c2, step(0.71, edge) * cut);
    float foot = max(abs(q.x - 0.71) - p_rim * 1.55, abs(uv.y + 0.69) - 0.084);
    float cap = max(abs(q.x - 0.71) - p_rim * 1.33, abs(uv.y - 0.20) - 0.039);
    float key = q.x * 0.84 + abs(uv.y - 0.74) - 0.159;
    float blocks = min(foot, cap);
    col = mix(col, mix(c0, c2, step(0.0, uv.y + 0.69) * 0.75), step(blocks, 0.0));
    col = mix(col, mix(c1, c2, step(-0.097, key)), step(key, 0.0));
    d = min(d, min(key, blocks));
    return vec4(inked(col, d * 1.9), fillw(d, 0.19));
  }`,
});

export const mirageVeil = defineShape({
  name: 'mirage-veil',
  about: 'Rising folds of light above a hot threshold, clipped to an arched opening.',
  params: { phase: 0, wobble: 0.04, rim: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(vec2(uv.x, max(0.0, (uv.y - 0.20) * 1.32)));
    float d = max(r - 0.705 + p_rim, -0.77 - uv.y);
    float wave = sin(uv.y * 18.0 - p_phase + PLAY * 6.28) + 0.47 * sin(uv.y * 31.0 - 1.7 * p_phase);
    float x = uv.x + wave * p_wobble;
    float folds = sin(17.0*x + 2.0*sin(x*5.0 + p_phase*0.4) + 1.8*uv.y);
    float ray = smoothstep(0.40, 1.0, folds) * smoothstep(0.23, 1.24, 1.03 - uv.y);
    float hot = smoothstep(0.20, 0.86, -uv.y + 0.13 * folds - 0.35 * abs(x));
    vec3 col = mix(c1, c0, clamp(0.37 - 0.47*uv.y + 0.30*ray, 0.0, 1.0));
    col = mix(col, c2, max(hot, max(ray*0.54, 0.77 * smoothstep(-0.10, -0.01, d))));
    return vec4(inked(col, 3.0*d), max(fillw(d, 0.16), EDGE*0.43*halo(max(0.0,d),0.19)));
  }`,
});

export const mirageTread = defineShape({
  name: 'mirage-tread',
  about: 'A receding stair slab with a bright lip and a bevel at either end.',
  params: { shine: 0, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 tread = uv * vec2(1.22, 2.0) / max(0.001, p_reveal);
    float x = abs(tread.x);
    float d = max(abs(tread.y)-0.82, (x - 0.95 + 0.117*max(0.0,tread.y)) * 3.0);
    vec3 col = mix(c1, c0, step(-0.12,tread.y));
    col = mix(col, c2, max(1.0 - smoothstep(0.08,0.20,abs(tread.y+0.08)), p_shine*max(0.0,1.0-x)));
    return vec4(inked(col,d), fillw(d,0.25)*smoothstep(0.0,0.14,p_reveal));
  }`,
});

export const mirageFront = defineShape({
  name: 'mirage-front',
  about: 'A heat wave with a wavering leading edge and a broken second reflection.',
  params: { phase: 0, wobble: 0.035, width: 0.045, erosion: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float a = p_phase + 6.28*PLAY;
    float bend = sin(18.0*uv.y - a) + 0.48*sin(33.0*uv.y - 1.6*a + uv.x*4.0);
    vec2 q = uv + p_wobble * vec2(bend, 0.45*sin(12.0*uv.x+a));
    float d = length(q) - 0.84;
    float fleck = 0.5 + 0.5*sin(uv.x*8.0 + uv.y*5.0 - a*0.6 + bend*0.53);
    float weight = p_width*(0.52 + 0.82*fleck);
    float crest = abs(d) - 0.5*weight;
    float echo = max(abs(d + 0.082 + 0.014*bend) - weight*0.22, 0.13*(0.56-fleck));
    float edge = max(min(crest,echo), 0.11*(p_erosion - fleck));
    vec3 col = mix(c0, c1, smoothstep(-0.5,0.25,d/max(weight,0.001)));
    col = mix(col, c2, step(echo,crest));
    float glow = EDGE*0.43*halo(max(0.0,edge),0.06)*(1.0-p_erosion);
    return vec4(col, max(fillw(edge,0.065),glow));
  }`,
});
