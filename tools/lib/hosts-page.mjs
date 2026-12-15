// The web page case for tools/hosts-check.mjs (--only page): hosts/overlay.ts on a long page with no game loop, as a
// replacement for an overlay that is a child of the element it covers. tools/stage/hosts-page.ts builds the page.
// Each case plays a hit-spark on a magenta marker, then the page (or a box) scrolls while the effect is on screen; the
// effect must stay on the marker. Screenshots are clipped around the case, so only its own marker is in view.
import { PAGE_URL } from './hosts-build.mjs';

const nextFrames = (page, n = 2) => page.evaluate((k) => new Promise((resolve) => {
  let left = k;
  const tick = () => (--left <= 0 ? resolve() : requestAnimationFrame(tick));
  requestAnimationFrame(tick);
}), n);

/** Effect centre minus marker centre, in CSS pixels; the spark's own centre sits within a pixel of where it was played. */
const LIMIT_PX = 3;

export async function pageChecks(context, ref) {
  const page = await context.newPage();
  const messages = [];
  page.on('console', (m) => {
    if (m.type() === 'warning' || m.type() === 'error') messages.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => messages.push(`pageerror: ${e}`));
  await page.goto(PAGE_URL);
  await page.waitForFunction(() => window.__page?.ready === true, null, { timeout: 20000 });
  const call = (name, ...args) => page.evaluate(([n, a]) => window.__page[n](...a), [name, args]);
  await call('mount');
  await nextFrames(page, 3);
  const ratio = await page.evaluate(() => devicePixelRatio);

  /** with/without shots of a clip around a viewport point, measured on the reference page. */
  const look = async (cx, cy, size = 220) => {
    const clip = { x: Math.max(0, cx - size / 2), y: Math.max(0, cy - size / 2), width: size, height: size };
    const shot = async () => (await page.screenshot({ clip, type: 'png' })).toString('base64');
    return { clip, shot };
  };
  const judge = async (name, which, centre, move) => {
    // Played and measured before the move, then measured again after it, with the effect still on screen.
    const rows = [];
    for (const phase of ['before', 'after']) {
      if (phase === 'after') await move();
      const at = await centre();
      const { clip, shot } = await look(at.x, at.y);
      if (phase === 'before') await call('play', which, 0.1);
      const withFx = await shot();
      await call('clear');
      const without = await shot();
      const m = await ref.run('measure', { with: withFx, without });
      const off = m.effect.count > 0 && m.marker.count > 0
        ? Math.hypot(m.effect.cx - m.marker.cx, m.effect.cy - m.marker.cy) / ratio : Infinity;
      rows.push({
        case: name, phase, effectPixels: m.effect.count, markerFound: m.marker.count > 0,
        markerAt: [+(clip.x + m.marker.cx / ratio).toFixed(1), +(clip.y + m.marker.cy / ratio).toFixed(1)],
        offsetPx: +off.toFixed(2), ok: m.effect.count > 50 && m.marker.count > 4 && off <= LIMIT_PX,
      });
      // The effect was cleared for the 'without' shot: play it again (same moment) so it is on screen during the move.
      if (phase === 'before') await call('play', which, 0.1);
    }
    return rows;
  };
  const centreOf = (key) => async () => {
    const r = (await call('rects'))[key].target;
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };

  const rows = [];
  await call('scroll', 0, 1000);
  rows.push(...await judge('canvas in the page flow, page scrolls 150 px', 'flow', centreOf('flow'), () => call('scroll', 0, 1150)));
  await call('scroll', 0, 1500);
  rows.push(...await judge('canvas in a scrolling box (box not positioned), box scrolls 60 px', 'boxed', centreOf('boxed'), () => call('scrollBox', 60)));
  await call('scrollBox', 0);
  await call('scroll', 0, 0);
  rows.push(...await judge('position: fixed canvas, page scrolls 600 px', 'fixed', centreOf('fixed'), () => call('scroll', 0, 600)));
  await call('scroll', 0, 2000);
  const pagePoint = async () => {
    const v = await call('viewport');
    return { x: 380 - v.scrollX, y: 2300 - v.scrollY };
  };
  rows.push(...await judge('mountPageOverlay, effect played in page coordinates, page scrolls 150 px', 'page', pagePoint, () => call('scroll', 0, 2150)));

  // Clipping by a scrolling box: with the canvas half scrolled out of the box, does the overlay stay inside the box?
  await call('scroll', 0, 1500);
  await call('scrollBox', 120);
  await call('play', 'boxed', 0.1);
  const rects = await call('rects');
  const box = await page.evaluate(() => {
    const b = document.querySelector('div[style*="overflow"]').getBoundingClientRect();
    return { x: b.left, y: b.top, width: b.width, height: b.height };
  });
  const above = { x: box.x, y: Math.max(0, box.y - 60), width: box.width, height: 60 };
  const shotAbove = async () => (await page.screenshot({ clip: above, type: 'png' })).toString('base64');
  const withFx = await shotAbove();
  await call('clear');
  const without = await shotAbove();
  const spill = await ref.run('measure', { with: withFx, without });
  const clipping = { boxedOverlay: rects.boxed.overlay, scrollBox: box, effectPixelsAboveTheBox: spill.effect.count, clippedByTheBox: spill.effect.count === 0 };
  await call('scrollBox', 0);

  // Click-through: a synthetic click inside the headless page on the covered canvas and on a button under the page overlay.
  await call('scroll', 0, 1000);
  const flowRect = (await call('rects')).flow.target;
  await page.mouse.click(flowRect.x + 50, flowRect.y + 50);
  await call('scroll', 0, 2100);
  await page.mouse.click(380, 2424 - 2100);
  const clicks = await call('clicks');
  const clickThrough = { ...clicks, ok: clicks.flow === 1 && clicks.button === 1 };

  // Resizing: the covered canvas changes CSS size; the overlay box and buffer must follow on the next frame.
  await call('scroll', 0, 1000);
  await call('resizeFlow', 300, 180);
  const after = (await call('rects')).flow;
  const near = (p, q) => Math.abs(p - q) < 0.05;
  const resize = {
    target: after.target, overlay: after.overlay, buffer: after.buffer,
    ok: near(after.target.x, after.overlay.x) && near(after.target.y, after.overlay.y) && near(after.target.width, after.overlay.width)
      && near(after.target.height, after.overlay.height) && after.buffer[0] === Math.round(300 * Math.min(2, ratio)) && after.buffer[1] === Math.round(180 * Math.min(2, ratio)),
  };
  const all = await call('rects');
  const styles = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, `${v.position}, pointer-events ${v.pointerEvents}`]));
  const gl = await page.evaluate(() => (window.__glContexts ?? []).map((g) => g.getError()).filter((e) => e !== 0));
  await page.close();
  return {
    rows, clipping, clickThrough, resize, styles, messages, glErrors: gl,
    ok: rows.every((r) => r.ok) && clickThrough.ok && resize.ok && messages.length === 0 && gl.length === 0,
  };
}
