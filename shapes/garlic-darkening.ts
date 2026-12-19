import { defineShape } from '../core/define.ts';

// All three passes share the contour and the same material coordinates. In particular the
// stain is measured up the clove, not up the screen, even when the cloves are fanned out.
export const agingClove = defineShape({
  name: 'aging-clove',
  about: 'Curved garlic wedge with a sliced root plate and a stain that follows the fibres.',
  params: { pass: 0, bend: 0.5, phase: 0, front: 0, depth: 0.8, grain: 0.08, panels: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = clamp((uv.y + 0.89) / 1.76, 0.0, 1.0);
  float spine = p_bend * (1.32*h*h*h + 0.32*h*h - 0.54*h - 0.13);
  float x = uv.x - spine;
  float bulb = sqrt(max(0.0, 4.0*h*(1.0-h)));
  float radius = bulb * (0.14 + 0.83 * (1.0-smoothstep(0.18,0.89,h)));
  float side = abs(x) - radius;
  float cut = -0.775 - uv.y + 0.11*x*x;
  float d = max(max(side, cut), uv.y - 0.87);
  float across = x / max(0.12, radius);
  float rib = sin(14.0*across + 2.8*h + p_phase);
  float grain = vnoise(vec2(x*12.0 + p_phase, h*5.0));
  float vein = (grain-0.5)*1.22 + 0.12*rib + 0.22*sin(x*8.0+p_phase);
  float edge = h - p_front + p_grain*vein + 0.032*across*across;
  float shade = smoothstep(-0.45, 1.0, across) + 0.2*(1.0-smoothstep(0.05,0.29,h));
  float sheen = (1.0-smoothstep(0.0,0.26,abs(across+0.44))) * smoothstep(0.12,0.4,h) * (1.0-smoothstep(0.63,0.9,h));
  float lightness = 0.96 - 0.34*shade + 0.035*rib + 0.04*grain;
  vec3 skin = mix(c0, c1, 0.14 + 0.5*shade);
  skin = mix(skin, c2, 0.25*smoothstep(0.46,0.96,across));
  // A supplied palette follows the ridges: lit cheek, middle plane and rolled edge.
  if (p_panels > 0.5) {
    float fold = across + 0.04*rib + 0.1*(h-0.5);
    skin = mix(c0,c1,smoothstep(-0.46,-0.12,fold));
    skin = mix(skin,c2,smoothstep(0.14,0.48,fold));
  }
  vec3 paint = mix(skin*lightness, c0, sheen*0.94);
  if (p_pass > 1.5) {
    vec2 root = vec2((uv.x + p_bend*0.174)/0.46, (uv.y+0.708)/0.093);
    d = length(root) - 1.0;
    float fibres = 0.5+0.5*cos(18.0*root.x+root.y*1.4);
    paint = mix(c1,c0,0.24+0.54*fibres) * (0.82-0.44*p_depth*smoothstep(0.02,0.24,p_front));
    paint = mix(paint,c2,0.32*smoothstep(0.28,0.83,root.y));
    return vec4(inked(paint,d*0.34),fillw(d*0.12,0.18));
  }
  if (p_pass > 0.5) {
    float wet = smoothstep(-0.17,0.0,edge);
    float pits = smoothstep(0.54,0.77,vnoise(vec2(x*21.0,h*25.0+p_phase)));
    vec3 bruise = mix(c1,c2,0.21+0.37*grain);
    bruise = mix(bruise,c0,0.72*wet);
    float value = (1.0-p_depth*(1.0-0.56*wet)) * (lightness - 0.22*pits);
    float rim = smoothstep(0.68,0.95,abs(across));
    paint = bruise*value + c0*(0.29*sheen + 0.21*rim) + c2*0.07*grain;
    return vec4(inked(paint,d),min(fill(d),fillw(edge*1.7,0.26)));
  }
  return vec4(inked(paint,d),fill(d));
}`,
});
