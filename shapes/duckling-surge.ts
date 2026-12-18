import { defineShape } from '../core/define.ts';

// Distances in the same units as the horizontal half span, even for a shallow bank.
export const ducklingBreaker = defineShape({
  name: 'duckling-breaker',
  about: 'A travelling swell with a scalloped cap and broken subsurface streaks.',
  params: { phase: 0, swell: 0.1, frequency: 6, foam: 0.04, front: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y * 0.48;
    float wave = x * p_frequency - p_phase;
    float level = p_swell * (sin(wave) + 0.23 * sin(2.0 * wave - 0.8));
    float edge = sqrt(max(0.0, 1.0 - x * x));
    float z = y - level * edge;
    float end = abs(x) - 0.965;
    float depth = 0.30 * sqrt(max(0.0, 0.93 - x*x));
    float bottom = -depth - z + 0.023 * sin(11.0*x + p_phase);
    if (p_front < 0.5) {
      float d = max(end, max(bottom, z - 0.018 * edge));
      float line = z + depth * 0.55 + 0.03 * sin(9.0*x - p_phase);
      float stream = fillw(line, 0.12);
      vec3 water = mix(c0, c1, 0.18 + 0.73 * stream);
      float sheen = abs(line + 0.053) - 0.011 + 0.018 * sin(24.0*x - 2.0*p_phase);
      float ripples = abs(z + 0.084 + 0.024*sin(12.0*x-p_phase)) - 0.01 + 0.017*cos(19.0*x-p_phase);
      water = mix(water, c2, 0.85*fillw(min(sheen, ripples), 0.035));
      return vec4(inked(water, d*2.5), fillw(d, 0.16));
    }
    // Two interlocking trains of bubbles thin to a line between crests.
    float tide = p_foam * (0.84 + 0.31*sin(wave)) * edge;
    float q = x * 9.0 - p_phase * 0.47746483;
    float a = (fract(q) - 0.5) / 9.0;
    float b = (fract(q * 2.0 + 0.3) - 0.5) / 18.0;
    float bead = length(vec2(a, z - tide*0.36)) - min(0.055,tide * (0.83 + 0.19*cos(x*34.0)));
    float froth = length(vec2(b, z + tide*0.42)) - min(0.027,tide*0.63);
    float lip = abs(z) - tide*0.57;
    float spray = length(vec2(b, z - tide*(1.24 + 0.56*sin(31.0*x-p_phase)))) - min(0.022, tide*0.39);
    float d = max(end, min(min(lip,spray),min(bead,froth)));
    vec3 color = mix(c1,c0,fillw(-z - tide*0.42, 0.045));
    return vec4(inked(color, 4.5*d), fillw(d, 0.06));
  }`,
});

export const ducklingProfile = defineShape({
  name: 'duckling-profile',
  about: 'Downy duck in profile with an upturned tail, paddle bill and folded wing.',
  params: { blink: 1, flap: 0 },
  glsl: `float oval(vec2 v, vec2 r) {
    return (length(v / r) - 1.0) * min(r.x, r.y);
  }
  vec4 shape(vec2 uv) {
    vec2 v = uv * 1.36 - vec2(0.0,0.39);
    float head = length(v - vec2(0.266,0.405)) - 0.408;
    float body = oval(v - vec2(-0.072,-0.104),vec2(0.675,0.432));
    float tail = oval(vec2(v.x+0.607,v.y-0.02+0.63*(v.x+0.607)),vec2(0.247,0.146));
    float tuft = oval(vec2(v.x-0.116,v.y-0.775+0.46*(v.x-0.116)),vec2(0.17,0.067));
    float down = min(min(body,head),min(tail,tuft));
    float bill = oval(vec2(v.x-0.708,v.y-0.292-0.12*(v.x-0.708)),vec2(0.237,0.108));
    float d = min(down,bill);
    vec3 plumage = mix(c0*0.68, c0, smoothstep(-0.33,0.15,v.y));
    float bib = oval(v - vec2(0.34,0.014),vec2(0.24,0.24));
    plumage = mix(plumage, mix(c0,c1,0.54), fillw(bib,0.16));
    float wing = oval(vec2(v.x+0.188,v.y+0.049+0.24*(v.x+0.188)-p_flap),vec2(0.342,0.185));
    plumage = mix(plumage, c0*0.53, fillw(wing,0.16));
    plumage = mix(plumage, mix(c0,c1,0.3), fillw(wing+0.054-v.y*0.1,0.1));
    vec3 paint = mix(plumage,c0*0.53,fillw(bill,0.08));
    vec2 eye = v - vec2(0.412,0.477);
    float pupil = oval(eye, vec2(max(0.079,PIXEL*0.64),max(0.09*p_blink,PIXEL*0.64)));
    paint = mix(paint, c2, fillw(pupil,0.08));
    paint = mix(paint, c1, fillw(length(eye-vec2(0.022,0.033))-0.026*p_blink,0.03));
    return vec4(inked(paint,d),fillw(d,0.23));
  }`,
});
