import { defineShape } from '../core/define.ts';

// In the sheared frame a line across the shaving runs vertically. Each turn
// of the scroll is a height field, so the front lip can hide the return.
export const shaving = defineShape({
  name: 'wood-shaving-ripple',
  about: 'A planed strip of wood rolled back on itself, with travelling corrugations and torn end grain.',
  params: { breadth: 0.17, curl: 0.36, ridges: 8, depth: 0.04, travel: 0, seed: 0, cut: 0, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x + 0.48 * uv.y;
  float y = uv.y - 0.23 * x + 0.015;
  float h = p_breadth;
  float r = p_curl;
  float b = 0.31;
  float t = (x - b) / r;
  float arc = sqrt(max(0.0, 1.0 - t*t));
  float inner = (t + 0.39) / 0.61;
  float seed = p_seed;
  float chip = 0.017 * sin(y*39.0 + seed) + 0.008 * sin(76.0*y + seed);
  float w = (x + 0.85) / 1.16;
  float angle = clamp(t, -1.0, 1.0);
  float along = x < b ? w : 1.0 + r * asin(angle) / 1.16;
  float swell = sin(6.2831853 * (along*p_ridges - p_travel) + seed + 0.6*sin(7.0*w));
  // Closely spaced crests flex less, keeping the cut edge free of sharp folds.
  float lift = p_depth * (0.74*swell * min(1.0,6.5/p_ridges) + 0.26*sin(12.0*w - p_travel*2.0));
  float front = -r * (x < b ? 1.0 : arc) + 0.29 * pow(max(0.0, 1.0-w), 2.0)
                + lift * smoothstep(-0.02,0.14,w) * (1.0-smoothstep(0.85,1.34,w));
  float halfWidth = h*(0.62+0.38*smoothstep(-0.02,0.44,w)) + 0.007*sin(20.0*w+seed);
  float body = 1.0 - smoothstep(0.72, 1.0, abs(t));
  float edge = (1.0-body) * 0.022;
  float fd = max(abs(y-front)-halfWidth, max(-0.85+chip-x, x-b-r-edge));
  float top = r*arc;
  float td = max(abs(y-top)-h, abs(x-b)-r-edge);
  float back = -0.47*r*sqrt(max(0.0,1.0-inner*inner));
  float bd = max(abs(y-back)-h, max(b-r-edge-x, x-b-0.12*r-chip));
  float d = min(fd,min(td,bd));
  float crosswise = (y-top)/h;
  float s = 1.0 + r*(3.14159265-asin(angle))/1.16;
  float shade = 0.48 + 0.41*arc;
  float lip = td;
  if (bd < 0.0 && (td >= 0.0 || t < -0.04)) {
    crosswise = (y-back)/h;
    s = 1.0 + r*(4.71239+0.61*acos(clamp(-inner,-1.0,1.0)))/1.16;
    shade = 0.38 + 0.24*(1.0+inner);
    lip = bd;
  }
  if (fd < 0.0 || fd <= min(td,bd)) {
    crosswise = (y-front)/halfWidth;
    s = along;
    shade = 0.82 - 0.38*max(t,0.0) + 0.12*sin(5.0*w);
    lip = fd;
  }
  float fibre = crosswise + 0.07*sin(10.0*s+seed+crosswise*2.0) + 0.04*sin(19.0*s+crosswise);
  float streak = sin(22.0*fibre + seed) + 0.45*sin(53.0*fibre + 4.0*s);
  float phase = 6.2831853*(s*p_ridges-p_travel) + seed + 0.6*sin(7.0*s) + 0.6*crosswise;
  float wave = cos(phase);
  float relief = clamp(0.48 + wave*0.32 + 0.12*streak*p_grain,0.0,1.0);
  vec3 col = mix(c1,c0,relief) * shade * (0.86+0.14*wave+0.085*streak*p_grain);
  if (p_cut > 1.5) {
    d = max(d,abs(lip+0.016)-0.012);
    col = mix(c0,c2,0.36+0.29*sin(s*14.0+seed)) * (crosswise<0.0 ? 0.72 : 1.0);
  } else if (p_cut > 0.5) {
    d = max(d,min((0.38-wave)*0.035, (1.05-streak)*0.014));
    col = mix(c0,c2,0.18+0.26*wave) * shade * (0.95+0.12*streak*p_grain);
  } else {
    col = inked(col,lip*3.0);
  }
  return vec4(col,fillw(d,0.07));
}`,
});
