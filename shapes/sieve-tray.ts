import { defineShape } from '../core/define.ts';

// The same inverse projection puts the floor, the cargo and both lips in one tray.
export const sieveTray = defineShape({
  name: 'sieve-tray',
  about: 'A shallow metal tray with an open woven floor, rolled rim and sliding pairs of discs.',
  params: { pass: 0, pitch: 0.4, skew: 0.09, lip: 0.14, cells: 10, wire: 0.014, pairs: 1, turn: 0, calm: 0 },
  glsl: `float trayEdge(vec2 q) {
  vec2 r = abs(q) - vec2(0.65, p_pitch - 0.075);
  return length(max(r, vec2(0.0))) + min(max(r.x, r.y), 0.0) - 0.075;
}
vec2 trayPlane(vec2 uv, float level) {
  float z = (uv.y - level) / p_pitch;
  return vec2((uv.x - p_skew*z) / (1.0 - 0.085*clamp(z,-1.3,1.3)), z*p_pitch);
}
vec4 shape(vec2 uv) {
  vec2 floorPt = trayPlane(uv, -p_lip*0.5);
  vec2 topPt = trayPlane(uv, p_lip*0.5);
  float base = trayEdge(floorPt);
  float top = trayEdge(topPt);
  float shine = smoothstep(0.58, 1.0, sin(uv.x*7.0 + uv.y*3.0 - p_turn));
  if (p_pass < 0.5) {
    vec2 grid = vec2(floorPt.x, floorPt.y * 1.45) * (p_cells/1.45);
    vec2 gap = abs(fract(grid+0.5)-0.5) * (1.45/p_cells);
    float thread = min(gap.x, gap.y/1.45);
    float crosswise = step(gap.y/1.45, gap.x);
    float over = step(0.0, cos(grid.x*3.14159)*cos(grid.y*3.14159));
    vec3 weave = mix(c1,c0,0.2 + 0.62*abs(over-crosswise));
    weave = mix(weave,c2,shine*(0.18+0.48*crosswise));
    float d = max(base+0.012,thread-max(p_wire,0.42*PIXEL));
    return vec4(weave,fillw(d,0.03));
  }
  if (p_pass < 1.5) {
    // An opposite pair slides out of each mixed row into size-specific lanes.
    vec3 paint = c0;
    float nearest = 1.0;
    for (int i=0; i<8; i++) {
      float row = floor(float(i)*0.5);
      if (row < p_pairs) {
        float side = mod(float(i),2.0)*2.0-1.0;
        float travel = smoothstep(0.05+0.055*row,0.62+0.045*row,U);
        float start = (mod(row,2.0)-0.5)*0.42 - side*0.115;
        float dest = side*(0.29 + 0.21*mod(row,2.0));
        float x = mix(start,dest,mix(travel,0.9,p_calm));
        float z = ((row+0.5)/p_pairs-0.5)*1.16 + 0.06 + 0.125*side*sin(travel*3.14159)*(1.0-p_calm);
        vec2 delta = floorPt - vec2(x,z*p_pitch);
        delta.y *= 1.45;
        float show = smoothstep(0.0,0.10,U)*(1.0-smoothstep(0.86,1.0,U));
        float rad = (0.086+0.019*side)*mix(show,1.0,p_calm);
        float dist = length(delta) - rad;
        if (dist < nearest) {
          nearest = dist;
          vec3 face = mix(c0,c1,step(0.0,side));
          paint = mix(face,c2,0.7*smoothstep(-0.014,-0.004,dist) + 0.25*step(0.01,delta.y));
        }
      }
    }
    return vec4(inked(paint,nearest*4.0),fillw(nearest,0.1));
  }
  // The near wall covers the weave; the far wall shows through the opening.
  float mid = trayEdge(trayPlane(uv,0.0));
  float wall = max(min(mid,min(base,top)), -max(base,top)-0.033);
  float roll = abs(top+0.012)-0.035;
  float edge = min(wall,roll);
  float rib = smoothstep(0.32,0.47,abs(fract(topPt.x*3.6)-0.5));
  vec3 metal = mix(c1,c0,0.13 + 0.24*rib + 0.25*shine);
  metal = mix(metal,c0,fillw(roll,0.07));
  metal = mix(metal,c2,fillw(abs(top+0.022)-0.012,0.025)*(0.46+0.54*shine));
  return vec4(inked(metal,edge*3.0),fillw(edge,0.12));
}`,
});
