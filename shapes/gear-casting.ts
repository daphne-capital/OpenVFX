import { defineShape } from '../core/index.ts';

// Fold the wheel into sectors before translating them. Each sector keeps its
// tooth profile and spoke intact all the way from separation to engagement.
export const gearCasting = defineShape({
  name: 'gear-casting',
  about: 'Separate toothed castings with bevelled spokes and a keyed axle collar.',
  params: { pieces: 6, gap: 0, turn: 0, tooth: 0.16, bore: 0.13, collar: 0, polish: 0, aged: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float arc = 6.2831853 / p_pieces;
    float angle = atan(uv.y, uv.x + 0.00001) - p_turn - PLAY * arc;
    float a = mod(angle + 0.5 * arc, arc) - 0.5 * arc;
    vec2 q = (1.0 + p_gap) * length(uv) * vec2(cos(a), sin(a)) - vec2(p_gap, 0.0);
    float r = length(q);
    float side = abs(q.y) * cos(arc * 0.5) - q.x * sin(arc * 0.5);
    float sector = max(side + 0.003, 0.195 - r);
    // Two tapered teeth straddle each radial spoke.
    vec2 t = vec2(q.x, abs(q.y));
    vec2 axis = vec2(cos(arc * 0.25), sin(arc * 0.25));
    float x = dot(t, axis);
    float y = abs(dot(t, vec2(-axis.y, axis.x)));
    float crown = 0.93 - p_tooth;
    float tooth = max(max(x - 0.93, crown - 0.05 - x), y + 0.18 * (x - crown) - arc * 0.115);
    float spoke = max(r - crown + 0.1, abs(q.y) - (0.112 - 0.054 * q.x));
    float rim = max(crown - 0.195 - r, min(r - crown, tooth));
    float d = max(sector, min(rim, min(spoke, r - 0.294)));
    float groove = abs(r - (crown - 0.143)) - 0.012;
    float pin = length(q - vec2(crown - 0.08, 0.0)) - 0.042;
    if (p_collar > 0.5) {
      r = length(uv);
      float key = max(abs(q.y) - 0.112, q.x - p_bore - 0.122);
      d = max(r - 0.92, -min(r - p_bore, key));
      groove = abs(r - 0.75) - 0.04;
      pin = length(q - vec2(0.62, 0.0)) - 0.06;
    }
    float bevel = mix(0.035, 0.1, p_collar);
    float edge = smoothstep(-bevel, 0.0, d);
    float lightSide = dot(normalize(uv + vec2(0.00001)), vec2(-0.6, 0.8));
    float gleam = pow(max(0.0, 1.0 - abs(uv.x + 0.48 * uv.y - p_polish) * 3.8), 2.0);
    vec3 face = mix(c0, c0 * c0 * c0, p_aged * 0.64);
    vec3 bright = mix(c2, c0, 0.18 + 0.52 * p_aged);
    vec3 shade = mix(c1, face, 0.14 + 0.66 * p_aged) * (0.78 - 0.45 * p_aged);
    vec3 metal = mix(shade, face, 0.52 + 0.39 * lightSide);
    metal = mix(metal, mix(shade * 0.52, bright, smoothstep(-0.15, 0.25, lightSide)), edge);
    float band = abs(r - (crown - 0.1)) - 0.038;
    if (p_collar > 0.5) band = abs(r - 0.61) - 0.078;
    metal = mix(metal, bright, fillw(band, 0.1) * (0.88 - 0.6 * p_aged));
    metal = mix(metal, shade * 0.52, fillw(groove, 0.08));
    metal = mix(metal, mix(bright, shade, smoothstep(-0.024, 0.0, pin)), fillw(pin, 0.08));
    metal = mix(metal, bright, 0.78 * gleam);
    return vec4(inked(metal, d * 1.8), fillw(d, 0.15));
  }`,
});
