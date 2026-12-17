import { defineShape } from '../core/index.ts';

// The deck and projection share a perspective transform. The moving pool is
// measured on the deck, not in the image plane, so its far side foreshortens.
export const stageGobo = defineShape({
  name: 'stage-gobo',
  about: 'A pivoting theatre light and its lattice projected onto a raked stage.',
  params: { layer: 0, pan: 0, turn: 0, radius: 0.55, cells: 6, bar: 0.14, depth: 0.36, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float z = (uv.y + 0.23) / p_depth;
  float perspective = 1.0 - 0.24 * z;
  float deck = max(abs(uv.x) - (0.765 - 0.15*z), (abs(z) - 1.0)*p_depth);
  float lens = 0.75;
  float drop = lens - uv.y;
  float ray = uv.x - p_pan * drop / 0.98;
  if (p_layer < 0.5) {
    float lip = max(abs(uv.x) - 0.915, abs(uv.y + 0.23 + p_depth + 0.047) - 0.047);
    float lamps = max(abs(fract(uv.x*9.0 + 0.5)-0.5)/9.0 - 0.026, lip+0.031);
    vec3 face = mix(c0*0.28, c1*0.55, 0.5+0.5*z);
    vec3 trim = mix(c0*0.45, c2, fillw(lamps, 0.05));
    vec3 paint = mix(trim, face, fillw(deck,0.12));
    float seam = abs(deck + 0.018) - 0.006;
    paint = mix(paint, c1, fillw(seam,0.04));
    return vec4(paint, fillw(min(deck,lip),0.14));
  }
  if (p_layer < 1.5) {
    float aperture = min(p_radius*0.82, 0.72-abs(p_pan));
    float span = 0.036 + max(drop,0.0)*aperture;
    float across = abs(ray)/span;
    float beam = max(abs(ray)-span, max(-drop, drop-0.98));
    float ribs = abs(fract(3.0*ray/span + 0.5)-0.5);
    float strength = (1.0-smoothstep(0.0,1.0,drop))*0.64 + 0.1;
    float veil = (1.0-smoothstep(0.2,1.0,across))*(0.48+0.5*ribs)*strength;
    if (p_flat > 0.5) {
      float shaft = ribs*span/3.0 - max(0.009 + drop*0.007, PIXEL*0.55);
      beam = max(beam, max(shaft,drop-0.87));
      veil = 1.0;
    }
    return vec4(mix(c0,c1,clamp(drop,0.0,1.0)), fillw(beam,0.14)*veil);
  }
  if (p_layer < 2.5) {
    vec2 local = rot2(atan(p_pan,0.98)) * vec2(uv.x,uv.y-lens);
    float hood = max(abs(local.x) - 0.091 + local.y*0.22, abs(local.y - 0.061)-0.065);
    float bulb = length(local*vec2(1.0,2.6))-0.079;
    vec3 paint = mix(c0,c1,smoothstep(-0.062,0.055,local.x));
    return vec4(mix(paint,c2,fillw(bulb,0.08)),fillw(min(hood,bulb),0.11));
  }
  vec2 floorPos = vec2(uv.x/max(perspective,0.5)-p_pan, z*0.51);
  vec2 q = rot2(p_turn)*floorPos;
  float pool = length(q)-p_radius;
  float edge = max(pool,deck);
  float focus = 1.0-smoothstep(-p_radius,0.0,pool);
  if (p_layer < 3.5) {
    vec3 wash = mix(c0,c1,focus);
    float level = p_flat > 0.5 ? 1.0 : 0.32 + focus*0.54;
    return vec4(wash,fillw(edge,0.5)*level);
  }
  float pitch = 2.0*p_radius/p_cells;
  vec2 bars = abs(fract(q/pitch+0.5)-0.5)*pitch;
  float halfBar = max(pitch*p_bar*0.5, PIXEL*0.68);
  float line = min(bars.x,bars.y)-halfBar;
  float node = length(bars)-halfBar*1.58;
  float cut = max(min(line,node),edge);
  float weight = 0.12 + 0.38*smoothstep(-0.45,0.45,q.x+q.y*0.65);
  vec3 lattice = mix(c0,c1,weight)*1.18;
  lattice = mix(lattice,c2,fillw(node,0.035)*0.8);
  return vec4(lattice,fillw(cut,0.047));
}`,
});
