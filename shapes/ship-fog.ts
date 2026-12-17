import { defineShape } from '../core/define.ts';

export const harbourFog = defineShape({
  name: 'harbour-fog',
  about: 'Rolling banks with a curling edge on each side of a widening channel.',
  params: { gap: 0, density: 1, roll: 1, drift: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = U * p_drift;
    vec2 q = vec2(abs(uv.x), uv.y);
    float side = 2.0 * smoothstep(-0.28,0.28,uv.x) - 1.0;
    vec2 coord = vec2(uv.x - t * 0.24 * side, q.y * 0.78 + t * 0.09) * p_roll;
    coord += vec2(SEED * 8.0, 3.2);
    float n = fbm(coord * 3.6);
    float curl = vnoise(coord * 8.0 + vec2(n, -t));
    float fleck = vnoise(coord * vec2(14.0, 25.0) + 3.0 * n);
    float field = n * 0.58 + curl * 0.30 + fleck * 0.12;
    float centre = 0.26 + 0.13 * smoothstep(-0.25,0.3,p_gap);
    float envelope = length(vec2((q.x - centre) * 1.25, q.y + 0.07)) - 0.66;
    float channel = p_gap - q.x - 0.12 * q.y + 0.045 * sin(8.0 * q.y + 4.0 * n);
    float d = max(channel, envelope) + (field - 0.5) * 0.43 + 0.21 * (1.0 - p_density);
    d = max(d, (q.x - 0.88) + (field - 0.5) * 0.25);
    float rim = smoothstep(-0.24, 0.06, d);
    vec3 col = mix(c1, c0, smoothstep(0.17, 0.72, field + q.y * 0.40));
    col = mix(col, c2, rim * 0.52 + 0.28 * smoothstep(0.45, 0.70, curl));
    return vec4(inked(col, d * 2.4), fill(d) * (1.0 - smoothstep(0.84, 0.99, max(q.x,abs(q.y)))));
  }`,
});

export const ferryBow = defineShape({
  name: 'ferry-bow',
  about: 'A tapered hull with painted gunwales, portholes, glazed wheelhouse and running lights.',
  params: { beam: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x) / p_beam;
    float y = uv.y;
    float top = y - 0.01 + x * 0.24;
    float hull = max(max(top, -y - 0.66 + 0.23 * x), x - 0.64 - y * 0.62);
    float decks = max(x - 0.44, abs(y - 0.025) - 0.16);
    float bridge = max(x - 0.34 - (y - 0.29) * 0.24, abs(y - 0.29) - 0.14);
    float roof = max(x - 0.41, abs(y - 0.445) - 0.034);
    float mast = max(x - 0.033, abs(y - 0.64) - 0.19);
    float yard = max(x - 0.22, abs(y - 0.65) - 0.018);
    float stack = max(abs(x - 0.19) - 0.07, abs(y - 0.51) - 0.09);
    float body = min(min(hull,decks), min(min(bridge,roof),min(stack,min(mast,yard))));
    float ports = length(vec2(abs(x - 0.28) - 0.105, top + 0.145)) - 0.041;
    float windows = max(abs(abs(x - 0.154) - 0.075) - 0.059,abs(y - 0.294) - 0.071);
    float lamp = length(vec2(x, y - 0.83)) - 0.056;
    float lights = min(lamp,min(ports,windows));
    vec3 steel = mix(c0, c1, uv.x > 0.0 ? 0.24 : 0.52);
    vec3 paint = mix(steel, c1, fillw(hull,0.25));
    paint *= mix(0.39,0.80,step(0.0,uv.x));
    paint = mix(paint, c0, fillw(abs(top + 0.035) - 0.027,0.15));
    paint = mix(paint, c0, fillw(abs(y + 0.48 - 0.32 * x) - 0.026,0.12));
    paint = mix(paint, c2, fillw(lights,0.15));
    float d = min(lamp,body);
    return vec4(inked(paint, d * 2.5), fillw(d,0.30));
  }`,
});

export const ferryLight = defineShape({
  name: 'ferry-light',
  about: 'A masthead beacon with a narrow horizontal flare and a wash from the bridge.',
  params: { shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(0.0,0.553);
    float flare = length(q * vec2(0.32,3.5));
    float d = length(q);
    float bridge = length((uv - vec2(0.0,0.19)) * vec2(0.54,1.5));
    float a = halo(d,0.19*p_shine) + halo(flare,0.15*p_shine) + 0.54*halo(bridge,0.28*p_shine);
    return vec4(mix(c1,c0,smoothstep(0.18,0.92,a)),min(a,1.0));
  }`,
});
