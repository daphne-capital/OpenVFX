import { defineShape } from '../core/index.ts';

// Ground coordinates start at the hinge, with positive depth towards the viewer.
export const doorProjection = defineShape({
  name: 'door-projection',
  about: 'A threshold, projected door with four clear panes, and the light on the floor behind it.',
  params: { layer: 0, span: 1.7, depth: 2.45, rake: 0.46, angle: 0, glazing: 0.9, softness: 0.045, boards: 7, offset: 0, reach: 1.85 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv * vec2(1.0,-1.0) * p_reach + vec2(0.18,1.39)) / vec2(1.0,0.74);
    vec2 axis = vec2(cos(p_angle), sin(p_angle));
    vec2 projectionDir = vec2(-p_rake, 1.0);
    float det = axis.x + p_rake * axis.y;
    float x = (q.x + p_rake * q.y) / det;
    float z = (axis.x * q.y - axis.y * q.x) / det;
    float side = abs(x - p_span * 0.5) - p_span * 0.5;
    float end = abs(z - p_depth * 0.5) - p_depth * 0.5;
    float pane = max(abs(x - 0.5*p_span) - 0.345*p_span*p_glazing,
                     abs(z - 0.695*p_depth) - 0.20*p_depth*p_glazing);
    pane = max(pane, 0.054 - min(abs(x-0.5*p_span), abs(z-0.695*p_depth)));
    float shade = max(max(side,end), -pane) * det;
    vec2 knob = q - p_span * axis - 0.425 * p_depth * projectionDir;
    vec2 normal = normalize(vec2(1.0,p_rake));
    float neck = max(abs(dot(knob,normal)-0.045)-0.082,abs(dot(knob,normalize(projectionDir)))-0.042);
    shade = min(shade, min(length(knob - 0.133*normal)-0.091,neck));
    if (p_layer < 0.5) {
      float s = q.y / p_depth;
      float across = q.x + p_rake*q.y - 0.5*p_span;
      float border = abs(across) - p_span*(0.5+0.075*s);
      float edge = max(border, max(-q.y, q.y-p_depth*1.13));
      float plank = abs(fract(q.y*p_boards / p_depth + p_offset)-0.5);
      float seam = 1.0-smoothstep(0.012,0.044,plank);
      vec3 pool = mix(c0,c1,smoothstep(0.14,0.98,s));
      float paneLight = 1.0 - smoothstep(0.51,0.86,abs(across)/p_span + 0.32*abs(s-0.65));
      pool = mix(pool,c2,0.64*paneLight*smoothstep(0.38,0.65,s));
      pool *= 1.0-0.29*seam;
      float falloff = EDGE > 0.2 ? 1.0-0.24*smoothstep(0.35,1.14,s) : 1.0;
      return vec4(inked(pool,edge/p_reach),fillw(edge/p_reach,0.27)*falloff);
    }
    if (p_layer < 1.5) {
      float away = clamp(z / p_depth,0.0,1.0);
      float blur = p_softness * (0.12+away) * EDGE;
      float cover = fillw(shade/p_reach,0.05+blur*2.8);
      vec3 umbra = mix(c0,c1,0.48+0.22*away) * (0.59+0.18*away);
      umbra = mix(umbra,c2,0.12*smoothstep(-0.07,0.0,shade));
      return vec4(inked(umbra,shade/p_reach),cover*(EDGE > 0.2 ? 0.97-0.13*away : 1.0));
    }
    if (p_layer < 2.5) {
      float along = dot(q,axis);
      float dist = abs(dot(q,vec2(-axis.y,axis.x)));
      float lip = max(abs(along-0.5*p_span)-0.5*p_span,dist-0.047);
      float pivot = length(q)-0.088;
      float d = min(lip,pivot);
      vec3 stripe = mix(c0,c1,smoothstep(0.0,p_span,along));
      return vec4(mix(stripe,c2,1.0-smoothstep(0.045,0.06,length(q))),fillw(d/p_reach,0.065));
    }
    float sill = max(abs(q.x-p_span*0.5)-p_span*0.5-0.058,abs(q.y+0.065)-0.069);
    float jamb = max(abs(abs(q.x-p_span*0.5)-p_span*0.5)-0.082,abs(q.y+0.02)-0.15);
    float d = min(sill,jamb);
    vec3 trim = mix(c0,c1,smoothstep(-0.11,-0.035,q.y));
    return vec4(mix(trim,c2,fillw(jamb/p_reach,0.08)),fillw(d/p_reach,0.085));
  }`,
});
