import { defineShape } from '../core/define.ts';

export const tippingPail = defineShape({
  name: 'gravel-tipping-pail',
  about: 'Tapered metal pail with a rolled lip, a recessed opening and a wire bail.',
  params: { tilt: 0, load: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float a = cos(p_tilt), b = sin(p_tilt);
    vec2 q = vec2(a*uv.x-b*uv.y, b*uv.x+a*uv.y);
    float x = abs(q.x);
    float w = 0.48 + 0.155*q.y;
    float base = q.y + 0.54 - 0.30*x*x;
    float side = max(x-w, max(-base, q.y-0.39));
    float rim = length((q-vec2(0.0,0.39))*vec2(1.0,3.25))-0.595;
    float d = min(side,rim*0.38);
    float band = q.x/w;
    vec3 col = mix(c1*0.58,c0,0.33+0.65*smoothstep(-1.0,-0.45,band)-0.80*smoothstep(0.2,0.46,band));
    col = mix(col,c2,0.58*fillw(abs(band+0.55)-0.105,0.12));
    float swage = min(abs(base-0.09),abs(base-0.65));
    col = mix(col,c1*0.58,fillw(swage-0.038,0.08));
    col = mix(col,c2,fillw(swage-0.016,0.04));
    col = mix(col,c2,fillw(rim*0.38,0.14));
    float inner = length((q-vec2(0.0,0.415))*vec2(1.0,4.1))-0.515;
    vec3 inside = mix(c1*0.24,c1*0.68,smoothstep(0.30,0.53,q.y));
    vec2 grain = q*vec2(9.0,12.0);
    float h = hash21(floor(grain)+PLAY);
    float fillLine = 0.29 + p_load*0.27 - 0.32*q.x*q.x + 0.035*h;
    inside = mix(inside,mix(c1,c2,h),fillw(q.y-fillLine,0.05));
    col = mix(col,inside,fillw(inner*0.33,0.12));
    vec2 bail = vec2(q.x,q.y-0.12);
    float wire = max(abs(length(bail)-0.457)-0.025,bail.y);
    float grip = max(abs(bail.x)-0.16,abs(bail.y+0.447)-0.053);
    float stud = length(vec2(x-0.455,bail.y))-0.074;
    col = mix(col,c1*0.28,fillw(min(min(wire,grip),stud)-0.013,0.05));
    col = mix(col,c2,fillw(min(wire+0.009,stud+0.028),0.04));
    d = min(d,min(stud,wire));
    return vec4(inked(col,d),fillw(d,0.26));
  }`,
});

export const gravelHeap = defineShape({
  name: 'gravel-bucket-heap',
  about: 'A scree slope built from tightly packed, irregular split pebbles.',
  params: { columns: 9 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y+0.81)*0.55);
    vec2 grid = vec2(q.x+0.24*q.y,q.y-0.14*q.x)*p_columns;
    float nearDist = 5.0, nextDist = 5.0, r = 0.0;
    vec2 f = vec2(0.0);
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        vec2 cell = floor(grid)+vec2(float(i),float(j));
        float id = hash21(cell+vec2(PLAY*8.0,3.6));
        vec2 delta = grid-cell-0.18-0.64*vec2(id,hash21(cell.yx+vec2(3.0,PLAY*5.0)));
        float dist = dot(delta,delta);
        if (dist < nearDist) {
          nextDist = nearDist;
          nearDist = dist;
          f = delta;
          r = id;
        } else {
          nextDist = min(nextDist,dist);
        }
      }
    }
    float facet = smoothstep(0.08,0.18,f.y-0.34*f.x);
    vec3 stone = mix(c1,c0,0.16+0.8*r);
    stone = mix(stone,c2,facet*(0.74-0.46*r));
    stone *= 0.56+0.44*smoothstep(-0.4,0.24,f.y-f.x*0.46);
    vec3 col = mix(c1*0.34,stone,smoothstep(0.02,0.14,nextDist-nearDist));
    float contour = 0.88-0.95*abs(q.x+0.035)-0.065*q.x;
    float grit = vnoise(vec2(q.x*p_columns*2.4,PLAY*4.0))-0.5;
    float d = max(q.y-contour-0.12*grit, -q.y+0.064*q.x*q.x-0.018*grit);
    return vec4(inked(col,d),fillw(d,0.12));
  }`,
});
