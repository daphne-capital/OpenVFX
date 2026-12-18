import { defineShape } from '../core/define.ts';

// Water and mineral deposits sample the same height field, fixed in ground space.
export const dryingPuddle = defineShape({
  name: 'drying-puddle',
  about: 'A shallow basin with reflective water and crust left at former water levels.',
  thin: 'thickness',
  params: {
    layer: 0, phase: 0, bend: 0.1, level: 0.76, bands: 3, thickness: 0.04,
    wear: 0, shine: 0.07, drift: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.x += p_bend * (0.82*sin(6.4*uv.y+p_phase) + 0.34*sin(11.0*uv.y-3.0*uv.x));
    q.y += p_bend * (0.74*cos(5.6*uv.x-p_phase) + 0.37*sin(10.0*uv.x+4.2*uv.y+p_phase));
    float height = length(q) + p_bend*0.33*(vnoise(uv*9.0+p_phase)-0.5);
    float bank = height - p_level;
    if (p_layer < 0.5) {
      float stepSize = 0.45/max(1.0,p_bands-1.0);
      float id = clamp(floor((0.76-height)/stepSize+0.5),0.0,p_bands-1.0);
      float level = 0.76-id*stepSize;
      float grain = vnoise(uv*37.0+p_phase);
      float crust = 0.58*vnoise(uv*8.0-p_phase)+0.42*grain;
      float weight = p_thickness*(0.78+crust)*(1.0-0.08*id);
      float distanceToShore = height-level+0.012*(grain-0.5);
      float d = abs(distanceToShore)-0.5*max(weight,PIXEL*1.2);
      float erosion = p_wear*(1.0+0.11*id);
      d = max(d, max(-bank, (erosion-crust)*0.26));
      float edge = smoothstep(0.04,0.31,distanceToShore/max(weight,0.0001));
      vec3 salt = mix(c1,c0,smoothstep(0.10,0.55,crust));
      return vec4(mix(salt,c2,edge*0.8),fillw(d,0.055));
    }
    if (p_layer < 1.5) {
      float shallows = smoothstep(-0.16,-0.05,bank);
      float sky = smoothstep(-0.28,0.37,uv.y-0.24*uv.x+0.055*sin(9.0*uv.x+p_phase));
      vec3 body = mix(c1,c0,0.19+0.71*sky);
      body = mix(body,c2,0.57*shallows);
      return vec4(inked(body,bank*2.6),fillw(bank,0.24));
    }
    // Two broken ribbons of sky and a sliver of reflected light on the wet lip.
    float y = uv.y-0.16*uv.x+0.018*sin(13.0*uv.x+p_phase)+p_drift;
    float first = length(vec2((uv.x+0.24)*0.21,y-0.19))-p_shine;
    float second = length(vec2((uv.x-0.18)*0.30,y+0.055))-p_shine*0.58;
    float glints = min(first,second);
    float lip = max(abs(bank+0.038)-0.016,uv.y+0.36*uv.x+0.09);
    float d = max(min(lip,glints),bank+0.019);
    return vec4(mix(c0,c1,0.26),fillw(d,0.04));
  }`,
});
