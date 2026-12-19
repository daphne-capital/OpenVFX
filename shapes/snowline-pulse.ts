import { defineShape } from '../core/define.ts';

/** Uneven front and rear lips share a centre line, so a thaw can cut through both. */
export const powderBank = defineShape({
  name: 'powder-bank',
  about: 'A scalloped shelf of snow with a lit rim and a channel that opens behind a thaw front.',
  params: { phase: 0, light: 0, thaw: 0, front: -1, roughness: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x * 1.12;
    float y = uv.y * 1.18;
    float t = x + p_phase;
    float endCap = sqrt(max(0.0, 1.0 - x*x));
    float ridge = (0.085*sin(10.0*t) + 0.044*sin(25.0*t) + 0.03*sin(49.0*t))*p_roughness;
    float grain = vnoise(vec2(t*36.0, y*5.0));
    float back = (0.56 + ridge + 0.09*grain)*endCap;
    float lip = (0.64 + 0.09*cos(14.0*t) + 0.06*sin(33.0*t) + 0.10*grain)*endCap;
    float d = max(max(y-back, -y-lip), (abs(x)-0.985)*4.0);
    float channel = p_thaw*(1.0-smoothstep(p_front-0.18, p_front+0.04, x));
    float cut = abs(y-0.045*ridge) - channel*(0.13+0.18*grain)*endCap;
    float edge = y + lip;
    float shelf = smoothstep(0.13, 0.23, edge-0.14*grain);
    float snow = smoothstep(-0.32, 0.48, y + 0.35*grain - 0.3*ridge);
    vec3 col = mix(c2, mix(c1, c0, 0.2 + 0.75*snow), shelf);
    float bounce = (1.0-smoothstep(0.0, 0.52, abs(y)))*p_light;
    col = mix(col, c2, 0.72*(1.0-smoothstep(0.08,0.43,abs(y))));
    col = mix(col, c0, 0.29*bounce);
    col = mix(col, c2, (1.0-smoothstep(-0.015,0.035,cut))*smoothstep(0.02,0.18,channel));
    float water = smoothstep(0.01, 0.06, -cut)*smoothstep(0.12, 0.33, channel);
    float glint = smoothstep(0.6,0.85,vnoise(vec2(17.0*t,24.0*y)));
    col = mix(col, mix(c2,c1,0.18+0.74*glint), water);
    return vec4(inked(col,d),fillw(d,0.24));
  }`,
});

export const iceRosette = defineShape({
  name: 'ice-rosette',
  about: 'Six needles of rime, each with a pair of short side branches.',
  params: { stem: 0.064 },
  glsl: `vec4 shape(vec2 uv) {
    float a = mod(atan(uv.y,uv.x+0.00001)+0.523599,1.047198)-0.523599;
    vec2 p = length(uv)*vec2(cos(a),abs(sin(a)));
    vec2 q = p-vec2(0.4,0.0);
    vec2 v = vec2(0.21,0.245);
    float fork = length(q-v*clamp(dot(q,v)/dot(v,v),0.0,1.0));
    float ray = length(p-vec2(min(p.x,0.83),0.0));
    float d = min(ray,fork)-max(0.48*PIXEL,p_stem);
    return vec4(mix(c0,c1,smoothstep(0.18,0.85,p.x)),fillw(d,0.14));
  }`,
});
