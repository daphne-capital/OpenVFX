// Shapes for ambient.markets: a candlestick that hangs on a cord, and the brass bracket it hangs from.
// Both work in the quad's own units (SIZE is its half-width and half-height in units, y up), so the effect can say
// "a body 0.5 wide" instead of fractions of the quad. Neither reads T or SEED: the effect animates them from curves.
import { defineShape } from '../core/define.ts';

/**
 * A candlestick on a cord: a rectangular body with a wick above and below it, hung from a point `top` units above the
 * quad's centre. Colours: c0 the bearish colour (shown dark), c1 the bullish colour, c2 the hot highlight. `mood` slides
 * the body from the dark bearish colour (0) to the lit bullish one (1).
 */
export const hangingCandle = defineShape({
  name: 'hanging-candle',
  about:
    'A candlestick on a cord, in units: body width bw and height bh hanging `hang` below the pivot at y = top, ' +
    'with an upper wick wu and a lower wick wd. mood 0 is c0 darkened, 1 is c1 lit with a c2 highlight.',
  params: { top: 1.5, hang: 1.2, bw: 0.5, bh: 1, wu: 0.2, wd: 0.3, mood: 0, cord: 0.03, wick: 0.05, shine: 1 },
  glsl: `
float candleSeg(vec2 p, float y0, float y1) {
  vec2 a = vec2(0.0, y0);
  vec2 b = vec2(0.0, y1);
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  // One screen pixel (one art pixel in pixel themes), in units: no line is drawn thinner than that.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv))) * SIZE.x;
  float k = 1.0 / SIZE.x;
  float m = clamp(p_mood, 0.0, 1.0);
  float yTop = p_top - p_hang;
  float yMid = yTop - p_bh * 0.5;
  float yBot = yTop - p_bh;

  vec2 bq = abs(q - vec2(0.0, yMid)) - vec2(p_bw * 0.5, p_bh * 0.5) + 0.05;
  float dBody = (length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - 0.05) * k;
  float ww = max(p_wick, 0.8 * px);
  float cw = max(p_cord, 0.75 * px);
  float dWu = (candleSeg(q, yTop, yTop + p_wu) - ww) * k;
  float dWd = (candleSeg(q, yBot - p_wd, yBot) - ww) * k;
  float dCord = (candleSeg(q, yTop + p_wu, p_top) - cw) * k;
  float dWick = min(dWu, dWd);

  // Dark red warms a little, darkens through the change, then comes up green: mixing the two straight would pass through mud.
  vec3 dim = c0 * (0.42 + 0.3 * min(m / 0.35, 1.0));
  float sw = smoothstep(0.3, 0.62, m);
  vec3 lit = c1 * (0.6 + 0.4 * m);
  vec3 body = mix(dim, lit, sw) * (1.0 - 0.4 * sin(3.14159 * sw));
  // A lit core down the middle of the body, and a bright edge on its upper left, both only once it glows.
  float mid = 1.0 - smoothstep(0.0, p_bw * 0.5, abs(q.x));
  body = mix(body, c2, p_shine * m * (0.5 * mid * mid + 0.22 * smoothstep(0.25, 0.5, (-q.x + q.y - yMid) / max(p_bw, 0.1) * 0.4 + 0.5)));
  vec3 wickRgb = mix(mix(dim, lit, sw), c2, 0.35 + 0.35 * m);
  vec3 cordRgb = mix(c2, INK, 0.45) * 0.8;

  float aBody = fill(dBody);
  float aWick = fill(dWick);
  float aCord = fill(dCord);
  vec3 rgb = inked(body, dBody);
  float a = aBody;
  if (aWick > a * 0.999 && dWick < dBody) { rgb = wickRgb; }
  a = max(a, aWick);
  if (aCord > a * 0.999 && dCord < min(dBody, dWick)) { rgb = cordRgb; }
  a = max(a, aCord);
  return vec4(rgb, a);
}`,
});

/**
 * A brass wall bracket: a horizontal arm ending in a knob at x = 0, a wall plate at x = -len and a diagonal brace. The
 * quad's centre is the pivot, so the cord hangs from (0, -0.02). c0 brass, c1 its highlight, c2 deeper shade.
 */
export const brassArm = defineShape({
  name: 'brass-arm',
  about: 'A wall bracket in units: arm of length len ending in a knob at the quad centre, with a plate and a brace. c0 brass, c1 highlight, c2 shade.',
  params: { len: 1.2, bar: 0.07, plate: 0.45, shine: 1, drop: 0.18 },
  glsl: `
float armSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  // The quad is centred half way along the arm and drop below it: measure from the pivot, the knob.
  vec2 q = uv * SIZE - vec2(p_len * 0.5, p_drop);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv))) * SIZE.x;
  float k = 1.0 / SIZE.x;
  float bw = max(p_bar, 0.9 * px);
  float bar = (armSeg(q, vec2(-p_len, 0.0), vec2(0.0, 0.0)) - bw) * k;
  float knob = (length(q - vec2(0.0, 0.0)) - bw * 1.9) * k;
  vec2 pq = abs(q - vec2(-p_len, -p_plate * 0.35)) - vec2(bw * 0.9, p_plate * 0.5);
  float plate = (length(max(pq, 0.0)) + min(max(pq.x, pq.y), 0.0)) * k;
  float brace = (armSeg(q, vec2(-p_len * 0.7, -bw), vec2(-p_len, -p_plate * 0.6)) - bw * 0.55) * k;
  float ring = (abs(length(q - vec2(0.0, -bw * 1.9)) - bw * 1.3) - bw * 0.4) * k;
  float d = min(min(bar, knob), min(min(plate, brace), ring));
  vec3 rgb = mix(c0, c0 * 0.5, smoothstep(bw * 0.2, -bw * 1.2, q.y));
  // A line of light along the top of the bar and a bright spot on the knob.
  float hi = smoothstep(bw * 0.5, bw * 0.1, abs(q.y - bw * 0.4)) * step(-p_len, q.x) * step(q.x, 0.0) * 0.7
    + (1.0 - smoothstep(0.0, bw * 1.0, length(q - vec2(-bw * 0.5, bw * 0.6)))) * 0.8;
  rgb = mix(rgb, c1, clamp(hi * p_shine, 0.0, 1.0));
  return vec4(inked(rgb, d), fill(d));
}`,
});
