import { defineShape } from '../core/define.ts';

// A bank of overlapping lobes. The offset inner contours follow the same lobes as the silhouette.
export const summitBank = defineShape({
  name: 'summit-bank',
  about: 'A scalloped cloud bank with backlit shoulders and a shaded underside.',
  params: { phase: 0, roll: 0 },
  glsl: `float bank(vec2 q) {
    float d = length(q * vec2(0.98, 0.91) - vec2(0.04 * sin(p_phase), 0.21)) - 0.46;
    d = min(d, length(q - vec2(-0.36, 0.05 + 0.09*sin(p_phase + p_roll))) - 0.36);
    d = min(d, length(q - vec2(0.35, 0.12 + 0.09*cos(p_phase + p_roll))) - 0.32);
    d = min(d, length(q - vec2(-0.62, -0.17)) - 0.24);
    d = min(d, length(q - vec2(0.58, -0.14)) - 0.28);
    d = min(d, length((q + vec2(0.03,0.24))*vec2(0.54,1.0)) - 0.33);
    return d;
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv + 0.023 * sin(uv.yx * 13.0 + p_phase + vec2(p_roll, -p_roll));
    float d = bank(q);
    float shadow = bank(q + vec2(-0.12, 0.29));
    float edge = bank(q + vec2(0.04, 0.095));
    float feather = 0.01 + 0.21 * EDGE;
    vec3 body = mix(c1, c0, smoothstep(-feather, feather, shadow));
    body = mix(body, c2, smoothstep(-feather, feather, edge));
    return vec4(inked(body, d*1.5), fillw(d, 0.38));
  }`,
});

export const vaultRim = defineShape({
  name: 'vault-rim',
  about: 'A translucent raised hemisphere with an elliptical foot and an opening at its pole.',
  params: { gap: 0, rim: 0.04, flat: 0, rear: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv + vec2(0.0,0.48)) / vec2(0.74,1.12);
    float r = length(q);
    float arc = max(abs(r - 1.0), max(-q.y, p_gap - abs(q.x)));
    float foot = abs(length(q*vec2(1.0,6.0))-1.0) * 0.53;
    float line = p_rear > 0.5 ? max(foot,-q.y) : min(arc,max(foot,q.y));
    float sheen = smoothstep(0.78,0.96,r) * smoothstep(0.0,0.28,q.y);
    float film = (1.0-p_rear) * (1.0-p_flat) * fillw(max(r-1.0, -q.y),0.3) * (0.1+0.28*sheen);
    float light = halo(line, 0.12) * (1.0-p_flat) * 0.68;
    float band = stroke(line,p_rim);
    vec3 color = mix(c1,c0,clamp(sheen+light+band,0.0,1.0));
    color = mix(color,c2,stroke(line,p_rim * 0.38));
    return vec4(color, max(max(film,light),band));
  }`,
});
