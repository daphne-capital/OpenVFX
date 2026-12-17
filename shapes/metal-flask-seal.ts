import { defineShape } from '../core/index.ts';

// All layers share the same square, with the lip at y = .56. The back half
// of the torus goes behind the glassware; the near half welds to the lip.
export const flaskVessel = defineShape({
  name: 'flask-vessel',
  about: 'Round metal flask with rolled lip, open bore and curved reflections.',
  params: { belly: 0.53, neck: 0.17, sweep: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y;
    vec2 b = (uv + vec2(0.0, .29)) / vec2(p_belly, .54);
    float bulb = max((length(b) - 1.0) * .52, -.78 - y);
    float stem = max(abs(x) - p_neck, abs(y - .345) - .217);
    float join = max(.12 - abs(bulb - stem), 0.0);
    float body = min(bulb, stem) - join * join / .48;
    float lip = p_neck + .067;
    float top = length(vec2(x, (y - .56) * 3.1)) - lip;
    float rim = length(vec2(x, max(abs(y - .525) - .035, 0.0) * 3.1)) - lip;
    float d = min(body, rim * .45);
    float z = sqrt(max(0.0, 1.0 - dot(b,b)));
    float side = mix(b.x, x / p_neck, smoothstep(.12, .27, y));
    float n = side + z * (.41 + .28 * b.y) + .09 * p_sweep;
    float band = smoothstep(.01,.12,n) - smoothstep(.26,.37,n);
    float shine = 1.0 - smoothstep(.03,.14,abs(n + .21));
    float edge = 1.0 - smoothstep(.0,.19,abs(side - .84));
    vec3 col = mix(c0 * .38, c0, .26 + .68 * z);
    col = mix(col, c1, .64 * band + .32 * edge);
    col = mix(col, c2, .87 * shine + .24 * edge);
    float horizon = y + .35 - .13 * b.x * b.x;
    col *= .57 + .43 * smoothstep(-.02,.015,horizon);
    col = mix(col, c1, .75 * (1.0 - smoothstep(.018,.06,abs(b.y + .72 - .16 * b.x * b.x))));
    float glint = length((b - vec2(-.56,.51)) * vec2(1.35,2.1));
    col = mix(col, c2, 1.0 - smoothstep(.12,.22,glint));
    float seam = abs(y - .326 - .025 * side * side);
    col = mix(col, c1, 1.0 - smoothstep(.012,.023,seam));
    if (rim < .0) {
      col = mix(c0 * .42, c2, .16 + .67 * shine + .16 * edge);
      col = mix(col, c1, fillw(top * .4,.2));
      col = mix(col, c2, stroke(top + .034,.027));
      col = mix(col, c0 * .19, fillw((top + .075) * .45,.12));
    }
    return vec4(inked(col,d * 1.6), fillw(d,.23));
  }`,
});

export const flaskQuicksilver = defineShape({
  name: 'flask-quicksilver',
  about: 'A wobbling torus of liquid metal that cinches shut and floods the opening.',
  params: { reach: .7, neck: .17, gauge: .068, draw: 0, flow: 0, rear: 0, flood: 0, lobes: 5 },
  glsl: `vec4 shape(vec2 uv) {
    float loose = 1.0 - p_draw;
    float r = mix(p_reach,p_neck + .056,p_draw);
    vec2 q = uv - vec2(0.0,.556 + .056 * loose);
    vec2 v = vec2(q.x, q.y * 3.75);
    float a = atan(v.y, v.x + .00001);
    float wave = sin(p_lobes*a + p_flow) + .55 * sin(3.0*a - p_flow);
    float bend = wave * loose * .037;
    float gauge = p_gauge * (.72 + loose * (.28 + .23 * wave + .17 * cos(2.0*a - p_flow)));
    float slope = length(vec2(1.3 * cos(a),3.5 * sin(a)));
    float h = (length(v) - r - bend) / slope;
    float shell = abs(h) - gauge;
    float split = p_rear > .5 ? -q.y : q.y - .008;
    float d = max(shell, split);
    float t = h / gauge;
    float gleam = .5 + .5 * sin(5.0*a + p_flow + .8 * t);
    float stripe = 1.0 - smoothstep(.03,.26,abs(t + .29 + .18 * gleam));
    vec3 metal = mix(c0 * .38,c1,.13 + .74 * gleam);
    metal = mix(metal, c2, .4 * smoothstep(.35,.8,t) + .55 * pow(gleam,6.0));
    metal = mix(metal, c2, stripe);
    if (p_rear < .5 && p_flood > .0) {
      float puddle = (length(v) - r - .012) * .32;
      float hole = (r * (1.0 - p_flood) - length(v)) * .32;
      float cap = max(puddle,hole - .012);
      vec3 lid = mix(c1,c2,.38 + .38 * cos(17.0 * q.x - p_flow + 2.0 * v.y));
      metal = mix(metal, lid, fillw(cap,.12));
      shell = min(shell,cap);
      d = min(d,cap);
    }
    return vec4(inked(metal, shell * 3.2), fillw(d,.1));
  }`,
});

export const flaskRipples = defineShape({
  name: 'flask-ripples',
  about: 'Paired bright and shaded wavefronts following the curved face of the flask.',
  params: { belly: .53, travel: 0, count: 3, depth: .5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 b = (uv + vec2(0.0,.29)) / vec2(p_belly,.54);
    float radius = length(b);
    vec2 focus = b - vec2(-.11,.22) * (1.0 - radius);
    float dist = asin(min(.999,length(focus))) * .73;
    float wave = (dist - p_travel) * p_count;
    float phase = fract(wave + .5) - .5;
    float reflection = .5 + .5 * sin(b.x * 6.0 + b.y * 5.0 - p_travel * 2.0);
    float width = (.025 + .049 * p_depth) * (.42 + .65 * reflection);
    float crest = abs(phase / p_count) - max(width, PIXEL * 1.15);
    float d = max(crest, max(dist - p_travel, p_travel - dist - .88) - width);
    d = max(d, max(radius - .92, -.82 - b.y));
    float side = smoothstep(-.03,.025,phase / p_count + .009 * b.y);
    vec3 col = mix(c0 * .34, mix(c1,c2,.52 + .42 * b.y),side);
    return vec4(col,fillw(d * .52,.09));
  }`,
});
