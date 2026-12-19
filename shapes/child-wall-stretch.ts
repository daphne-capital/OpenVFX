import { defineShape } from '../core/define.ts';

// The pool of light moves, but the courses it reveals stay put.
export const stairLight = defineShape({
  name: 'stair-light',
  about: 'An oblique lamp pool on staggered masonry, with a double ledge at the floor.',
  params: { breadth: 0.76, courses: 7, aim: 0, seams: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
    // The lamp grazes the upper courses, leaving room for the outstretched fingers.
    vec2 q = vec2((uv.x - p_aim * (uv.y + 0.78)) / mix(p_breadth,0.84,smoothstep(0.0,0.68,uv.y)), (uv.y - 0.025) / 0.93);
    vec2 sq = q*q;
    float r = mix(length(q), sqrt(length(sq)), smoothstep(-0.65,0.45,uv.y));
    float grain = vnoise(uv * 29.0 + p_grain) - 0.5;
    float pool = max(r - 0.99 + grain * 0.025, -0.86 - uv.y);
    float y = (uv.y + 0.72) * p_courses / 1.62;
    float row = floor(y);
    float x = uv.x * p_courses / 3.7 + mod(row, 2.0) * 0.5 + p_grain;
    vec2 joint = min(fract(vec2(x,y)), 1.0 - fract(vec2(x,y))) * vec2(3.7,1.62) / p_courses;
    float mortar = min(joint.x, joint.y);
    float base = uv.y + 0.72;
    float light = clamp(1.0 - r * 0.95 + grain * 0.09 - uv.y * 0.14, 0.0, 1.0);
    if (EDGE < 0.2) light = floor(light * 4.0 + 0.5) * 0.25;
    if (p_seams > 0.5) {
      float ledge = min(abs(base + 0.024) - 0.017, abs(base + 0.085) - 0.008);
      float cut = min(ledge, max(mortar - max(0.009, PIXEL * 0.48), -base));
      float d = max(cut, pool + 0.04);
      vec3 tint = mix(c0, c1, light * 0.4) * 0.52;
      if (base < -0.044) tint = c2 * 0.75;
      return vec4(tint, fillw(d, 0.07) * (EDGE < 0.2 ? 1.0 : 0.76 * smoothstep(0.0,0.25,-pool)));
    }
    vec3 col = mix(c1, c0, smoothstep(0.0,0.6,light));
    // Carry the lamp colour out onto the bricks either side of the occluded centre.
    col = mix(col, c2, smoothstep(0.16,0.78,light));
    if (base < 0.0) col = mix(col,c1,0.36);
    float coverage = EDGE < 0.2 ? fill(pool) : fill(pool) * smoothstep(0.0,0.37,-pool);
    return vec4(inked(col, pool), coverage);
  }`,
});

export const childProjection = defineShape({
  name: 'child-projection',
  about: 'Stretched cast silhouette of a child with tied hair, a flaring hem and one hand held up.',
  params: { reach: 1.5, lean: 0.1, lift: 0.12, breadth: 1, blur: 0.03, fringe: 0 },
  glsl: `float childLine(vec2 p, vec2 a, vec2 b, float ra, float rb) {
    vec2 ab = b-a;
    float t = clamp(dot(p-a, ab) / dot(ab,ab), 0.0, 1.0);
    return length(p-a-ab*t) - mix(ra,rb,t);
  }
  float childOval(vec2 p, vec2 radius) {
    return (length(p/radius) - 1.0) * min(radius.x,radius.y);
  }
  vec4 shape(vec2 uv) {
    float h = (uv.y + 0.80) / p_reach;
    vec2 p = vec2((uv.x - p_lean*h) / p_breadth, h);
    vec2 side = vec2(abs(p.x), h);
    float d = childLine(side, vec2(0.065,0.35), vec2(0.097,0.037), 0.043,0.026);
    d = min(d,childOval(side - vec2(0.118,0.024),vec2(0.061,0.023)));
    float skirt = max(abs(p.x) - 0.107 - (0.52-h)*0.40, max(0.313-h+0.009*cos(p.x*45.0),h-0.53));
    d = min(d,skirt);
    d = min(d,childLine(p,vec2(0.0,0.49),vec2(0.0,0.616),0.102,0.114));
    d = min(d,childLine(p,vec2(0.0,0.64),vec2(0.0,0.776),0.051,0.043));
    d = min(d,childLine(side,vec2(0.077,0.642),vec2(0.151,0.598),0.057,0.052));
    d = min(d,childLine(p,vec2(-0.146,0.606),vec2(-0.24,0.458),0.036,0.021));
    d = min(d,childOval(p-vec2(-0.251,0.444),vec2(0.034,0.034)));
    vec2 elbow = vec2(0.305,0.548+p_lift*0.46);
    vec2 hand = vec2(0.395,0.647+p_lift);
    d = min(d,childLine(p,vec2(0.14,0.617),elbow,0.036,0.029));
    d = min(d,childLine(p,elbow,hand,0.029,0.021));
    d = min(d,childOval(p-hand,vec2(0.041,0.032)));
    d = min(d,childLine(p-hand,vec2(-0.019,0.0),vec2(-0.062,0.035),0.016,0.009));
    for (int i = 0; i < 4; i++) {
      float f = float(i)-1.5;
      d = min(d,childLine(p-hand, vec2(f*0.017,0.014),vec2(f*0.029+0.019,0.078-0.009*f*f),0.013,0.008));
    }
    vec2 head = p-vec2(-0.012,0.856);
    head.y *= clamp(p_reach / 1.19,0.75,1.12);
    d = min(d,childOval(head,vec2(0.145,0.137)));
    vec2 hair = vec2(abs(head.x),head.y);
    d = min(d,childOval(hair-vec2(0.15,0.026),vec2(0.044,0.032)));
    d = min(d,childLine(hair,vec2(0.183,0.034),vec2(0.218,0.016),0.029,0.043));
    d = min(d,childLine(hair,vec2(0.219,0.016),vec2(0.264,-0.058),0.043,0.006));
    float foot = childOval(uv-vec2(0.0,-0.799), vec2(0.26*p_breadth,0.021));
    d = min(d,foot);
    float fog = p_blur * (0.27+0.73*clamp(h,0.0,1.0));
    if (p_fringe > 0.5) {
      float margin = EDGE < 0.2 ? fillw(d-fog*0.55,0.12) : halo(max(d,0.0),fog*2.4);
      return vec4(mix(c0,c1,0.26)*0.42,margin * (EDGE < 0.2 ? 1.0 : 0.7));
    }
    vec3 shade = mix(c0,c1,0.32*clamp(h,0.0,1.0));
    shade = mix(shade,c2,0.17*smoothstep(-fog,0.0,d));
    return vec4(inked(shade*0.105,d), fillw(d,0.115));
  }`,
});
