// Pages for tools/hosts-check.mjs: a game in proof mode (window.__proof) and the reference page (window.__ref).
// Every screenshot is of what the compositor shows: the game canvas with the overlay on top, exactly as a player sees it.
import { REFERENCE_URL, pageUrl, serve } from './hosts-build.mjs';

/** Wrap getContext before any page script runs, so every WebGL context the page makes can be asked for errors. */
const GL_HOOK = () => {
  const original = HTMLCanvasElement.prototype.getContext;
  const list = [];
  Object.defineProperty(window, '__glContexts', { value: list });
  HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
    const ctx = original.call(this, type, ...rest);
    if (ctx && /webgl/.test(String(type)) && !list.includes(ctx)) list.push(ctx);
    return ctx;
  };
};

/** A headless context with the pages served and the WebGL hook installed. */
export async function newContext(browser, { deviceScaleFactor = 1, reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor, reducedMotion });
  await serve(context);
  await context.addInitScript(GL_HOOK);
  return context;
}

/** Collect every warning, error and uncaught exception a page prints. */
function listen(page, into) {
  page.on('console', (m) => {
    if (m.type() === 'warning' || m.type() === 'error') into.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => into.push(`pageerror: ${e}`));
}

const nextFrames = (page, n = 2) => page.evaluate((k) => new Promise((resolve) => {
  let left = k;
  const tick = () => (--left <= 0 ? resolve() : requestAnimationFrame(tick));
  requestAnimationFrame(tick);
}), n);

export class Game {
  constructor(page, target, messages) {
    this.page = page;
    this.target = target;
    this.messages = messages;
  }

  static async open(context, target, query) {
    const page = await context.newPage();
    const messages = [];
    listen(page, messages);
    await page.goto(pageUrl(target, { proof: 1, w: 600, h: 400, ...query }));
    await page.waitForFunction(() => window.__proof?.ready === true, null, { timeout: 20000 });
    await nextFrames(page, 3);
    return new Game(page, target, messages);
  }

  /** Call window.__proof[name](...args) in the page and wait for it. */
  call(name, ...args) {
    return this.page.evaluate(([n, a]) => window.__proof[n](...a), [name, args]);
  }

  async rect() {
    return (await this.call('rects')).canvas;
  }

  /** PNG (base64) of the game view as composited on screen. */
  async shot() {
    const r = await this.rect();
    await nextFrames(this.page, 1);
    const buf = await this.page.screenshot({ clip: { x: r.x, y: r.y, width: r.width, height: r.height }, type: 'png' });
    return buf.toString('base64');
  }

  /** gl.getError() for every live WebGL context the page created; contexts lost on purpose are counted apart. */
  glErrors() {
    return this.page.evaluate(() => {
      const out = { errors: [], contexts: 0, lost: 0 };
      for (const gl of window.__glContexts ?? []) {
        if (gl.isContextLost()) {
          out.lost += 1;
          continue;
        }
        out.contexts += 1;
        const e = gl.getError();
        // Say whose context it was: OpenVFX's overlay canvas is marked, everything else belongs to the game or engine.
        const owner = gl.canvas?.dataset?.openvfx ? 'overlay' : 'game';
        if (e !== 0) out.errors.push(e);
        if (e !== 0) (out.where ??= []).push(`${e} on the ${owner} context (antialias ${gl.getContextAttributes()?.antialias})`);
      }
      return out;
    });
  }

  close() {
    return this.page.close();
  }
}

export class Reference {
  constructor(page, messages) {
    this.page = page;
    this.messages = messages;
    this.cache = new Map();
  }

  static async open(context) {
    const page = await context.newPage();
    const messages = [];
    listen(page, messages);
    await page.goto(REFERENCE_URL);
    await page.waitForFunction(() => window.__ref !== undefined, null, { timeout: 20000 });
    return new Reference(page, messages);
  }

  /** PNG (base64) of the reference host drawing `spec`, cached: every host compares with the same picture. */
  async shot(spec) {
    const key = JSON.stringify(spec);
    const hit = this.cache.get(key);
    if (hit) return hit;
    const r = await this.page.evaluate((s) => window.__ref.render(s), spec);
    await nextFrames(this.page, 2);
    const buf = await this.page.screenshot({ clip: { x: r.x, y: r.y, width: r.width, height: r.height }, type: 'png' });
    const b64 = buf.toString('base64');
    this.cache.set(key, b64);
    return b64;
  }

  run(name, arg) {
    return this.page.evaluate(([n, a]) => window.__ref[n](a), [name, arg]);
  }
}
