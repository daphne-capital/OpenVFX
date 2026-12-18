import { defineShape } from '../core/index.ts';

// The strip is extruded along a slant. Removing the slant lets each scan line
// intersect the roll as three circular arcs, from the inner lip to the foot.
export const stripPeel = defineShape({
  name: 'strip-peel',
  about: 'Film seen obliquely with a growing roll and a tighter inner turn.',
  params: { frame: 1, offset: 0, reach: 0.69, breadth: 0.3, radius: 0.235, advance: 0.5, ripple: 0, pattern: 0, gloss: 0.85, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
    uv = uv * p_frame - vec2(0.0,p_offset);
    float t = p_advance;
    float h = p_breadth;
    float r = p_radius * (0.28 + 0.72 * sqrt(t)) * (1.0 + p_ripple + 0.04*sin(6.283*PLAY));
    float foot = p_reach * (0.82 - 1.56 * t);
    float base = -0.5*h - 0.68*p_radius;
    float y = uv.y - base;
    float x = uv.x - 0.42*(uv.y + 0.68*p_radius);
    float q = x - foot;
    float rim = max(0.009, PIXEL * 0.6);
    float endAngle = 1.04 + 5.34 * smoothstep(0.0, 0.8, t);
    float sheet = max(max(-p_reach - x, q), abs(y - 0.5*h) - 0.5*h);
    float crossEdge = min(y, h - y);
    float gleam = x + 0.3*y + p_reach * (1.65*t - 0.65);
    float shine = exp(-abs(gleam)*23.0) + 0.38*exp(-abs(gleam+0.105)*62.0);
    vec2 tile = abs(fract(vec2((x+p_reach)/h, y/h)*vec2(1.25, 2.0))-0.5);
    float motif = 1.0 - smoothstep(0.03, 0.08, abs(tile.x+tile.y-0.34));
    float band = 1.0 - smoothstep(0.012,0.022,abs(crossEdge-0.11*h));
    float shade = smoothstep(-r*1.25, 0.0, q);
    vec3 face = mix(c0,c1,0.14 + 0.38*y/h + 0.38*shade);
    face = mix(face,c2,0.18 + p_pattern * 0.8 * max(motif,band));
    face = mix(face,c0,clamp(shine * p_gloss,0.0,1.0));
    if (p_pass < 0.5) {
      float opacity = EDGE > 0.2 ? 0.75 + 0.25*max(p_pattern,shine) : 1.0;
      return vec4(inked(face,sheet*1.8),fillw(sheet,0.22)*min(1.0,opacity));
    }
    float best = 5.0;
    float lip = 5.0;
    vec3 coat = c0;
    float spec = 0.0;
    for (int j=0; j<3; j++) {
      float a0 = j==0 ? 4.712389 : (j==1 ? 1.570796 : 0.0);
      float a1 = j==0 ? 6.4 : (j==1 ? 4.712389 : 1.570796);
      if (endAngle > a0) {
        float rad = j==0 ? 0.60*r : r;
        float cx = j==0 ? -0.40*r : 0.0;
        float signY = j==1 ? 1.0 : -1.0;
        float left = cx + rad*sin(a0);
        float right = cx + rad*sin(min(endAngle,a1));
        float dx = max(min(left,right)-q,q-max(left,right));
        float z = clamp((q-cx)/rad,-1.0,1.0);
        float normal = sqrt(max(0.0,1.0-z*z));
        float along = y - (r + signY * rad * normal);
        float d = max(dx,max(-along,along-h)*max(normal,0.22)) - 0.012;
        float edge = max(dx-0.009,abs(along)*max(normal,0.24)-rim);
        if (d < best || d <= 0.0) {
          float light = clamp(0.5 + 0.44*z - 0.23*signY*normal,0.0,1.0);
          coat = mix(c1,c0,light);
          coat = mix(coat,c2,0.12+0.32*clamp(along/h,0.0,1.0));
          float stripe = abs(z - 0.63 + 0.07*along/h);
          spec = (1.0-smoothstep(0.03,0.23,stripe))*p_gloss;
          coat = mix(coat,c2,0.62*spec);
          lip = edge;
          best = d;
        }
      }
    }
    if (p_pass < 1.5) return vec4(inked(coat,best*1.85),fillw(best,0.18));
    float seam = max(sheet, crossEdge-rim*0.7);
    float line = min(lip, max(seam,-best));
    float shineLine = max(best,(0.84-spec)*0.12);
    float reflection = max(max(sheet,-best),abs(gleam)-rim*p_gloss);
    return vec4(mix(c1,c0,0.78),fillw(min(line,min(shineLine,reflection)),0.085));
  }`,
});
