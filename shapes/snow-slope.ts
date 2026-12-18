import { defineShape } from '../core/index.ts';

// All four passes share the same skyline and melt contour, including the seed.
export const snowSlope = defineShape({
  name: 'snow-slope',
  about: 'A folded mountain face, its receding snow cover, wet lip and beads of reflected light.',
  params: { pass: 0, level: 0, relief: 1, roughness: 1, slope: 0, count: 9, radius: 0.03, clock: 0, focus: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y / p_relief;
    float seed = PLAY * 5.0;
    float crags = 0.035 * sin(31.0*x + seed) + 0.018 * sin(58.0*x - seed);
    float summit = 0.74 - abs(x + 0.09) * 1.52;
    float spur = 0.37 - abs(x - 0.44) * 1.77;
    float shoulder = 0.19 - abs(x + 0.54) * 1.91;
    float sky = max(max(summit, spur), shoulder) + crags;
    float base = -0.66 + 0.22*x*x + 0.047*sin(8.0*x+seed) + 0.4*crags;
    float edge = max((y-sky)*0.56, max(base-y, abs(x)-0.94));
    float fold = x + 0.09 + (0.74-y)*0.27 + 0.025*sin(17.0*y+seed);
    if (spur > summit) { fold = x - 0.44 - 0.3*(0.37-y); }
    if (shoulder > summit) { fold = x + 0.54 + 0.2*(0.19-y); }
    float run = x + (0.74-y)*clamp(1.9*fold,-0.55,0.55) + 0.026*sin(10.0*y+seed);
    float flutes = sin(23.0*run+seed) + 0.47*sin(51.0*run-seed) + 0.2*sin(111.0*run);
    float shade = smoothstep(-0.014,0.014,fold+0.042*flutes);
    float ledge = smoothstep(0.63,0.7,flutes + 0.48*sin(17.0*y));
    if (p_pass < 0.5) {
      vec3 stone = mix(c0,c1,0.19+0.46*shade+0.09*flutes);
      stone *= 0.56 + 0.24*shade + 0.13*ledge;
      stone = mix(stone,c2,0.31*ledge*(1.0-shade*0.65));
      return vec4(inked(stone,edge),fillw(edge,0.23));
    }
    float scallops = 0.052*sin(13.0*x+seed) + 0.027*sin(29.0*x-seed) + 0.012*sin(75.0*x);
    float front = p_level + p_slope*x + p_roughness*(scallops + 0.037*flutes);
    float melt = front-y;
    if (p_pass < 1.5) {
      float cover = max(edge,melt*0.67);
      vec3 snow = mix(c0,c1,0.025 + 0.33*shade + 0.1*ledge);
      snow = mix(snow,c2,0.34*smoothstep(0.86,0.91,flutes)*shade);
      return vec4(inked(snow,edge),fillw(cover,0.14));
    }
    if (p_pass < 2.5) {
      float wet = max(edge+0.012,abs(melt-0.012) - (0.032 + 0.011*flutes));
      vec3 water = mix(c0,c1,smoothstep(-0.025,0.017,melt));
      return vec4(water,fillw(wet,0.05));
    }
    // A single glint per cell. Sample its height at the cell centre so the
    // contour moves the reflection without bending the star itself.
    float span = 0.84 - p_focus*0.65*max(0.0,p_level+0.1);
    float cell = 2.0*span/p_count;
    float index = clamp(floor((x+span)/cell),0.0,p_count-1.0);
    float cx = (index+0.5)*cell-span;
    float cy = p_level + p_slope*cx + p_roughness*(0.052*sin(13.0*cx+seed) + 0.027*sin(29.0*cx-seed) + 0.012*sin(75.0*cx));
    float flicker = 0.5+0.5*cos(6.28318*(p_clock - index*0.29 + PLAY));
    vec2 q = abs(vec2(x-cx,uv.y-cy*p_relief));
    float r = min(cell*0.27,p_radius*(0.52+0.7*flicker));
    float star = min(length(q)-r, max(q.x,q.y)*0.44 + min(q.x,q.y)*2.0 - r);
    float mask = max(abs(x)-span,edge - (1.0-p_focus));
    float a = fillw(max(star,mask),0.04);
    if (EDGE > 0.2) { a = max(a,0.52*halo(max(mask,length(q)),r*2.8)); }
    return vec4(mix(c0,c1,smoothstep(r*0.42,r*1.1,length(q))),a);
  }`,
});
