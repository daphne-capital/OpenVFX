// Runs in headless Chrome for tools/hosts-check.mjs --only page: hosts/overlay.ts on a plain web page with no game
// loop. A long page holds a canvas in the flow, a canvas inside a scrolling box, a position: fixed canvas, and a
// button; magenta markers sit where effects are played, so the checker can see whether the effects stay on them
// while the page scrolls, the box scrolls and elements resize. window.__page drives it.
import type { Handle } from '../../core/types.ts';
import { EFFECTS } from '../../effects/index.ts';
import { mountGameOverlay, mountPageOverlay } from '../../hosts/overlay.ts';
import type { OverlayHost } from '../../hosts/overlay.ts';
import { THEMES } from '../../themes/index.ts';
import { MARKER, PLAIN_BG } from './hosts-proof.ts';

const theme = THEMES.find((t) => t.id === 'neon') ?? THEMES[0];
if (!theme) throw new Error('no theme');
// flow-root keeps the scrolling box's top margin from collapsing through the body, so page coordinates start at 0.
document.body.style.cssText = `margin:0;background:${PLAIN_BG};height:3000px;position:relative;display:flow-root;`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, parent: HTMLElement = document.body): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  e.style.cssText = css;
  parent.appendChild(e);
  return e;
};
/** Fill a canvas and put a 10 x 10 magenta marker at its centre, where that case's effect is played. */
const paint = (c: HTMLCanvasElement, w: number, h: number, colour: string): void => {
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = MARKER;
    ctx.fillRect(w / 2 - 5, h / 2 - 5, 10, 10);
  }
};

// A canvas in the normal flow, far down the page.
const flowWrap = el('div', 'position:absolute;left:100px;top:1200px;');
const flow = el('canvas', 'display:block;width:400px;height:240px;', flowWrap);
paint(flow, 400, 240, '#1d2333');
let flowClicks = 0;
flow.addEventListener('pointerdown', () => { flowClicks += 1; });
// A canvas inside a box that scrolls on its own (the box is not positioned, the hard case for an absolute overlay).
const scroller = el('div', 'position:static;margin:0;width:420px;height:260px;overflow:auto;border:0;');
scroller.style.marginTop = '1700px';
scroller.style.marginLeft = '600px';
const inner = el('div', 'height:900px;padding-top:40px;', scroller);
const boxed = el('canvas', 'display:block;width:300px;height:180px;margin-left:40px;', inner);
paint(boxed, 300, 180, '#23301d');
// A fixed canvas that stays put while the page scrolls.
const fixed = el('canvas', 'position:fixed;left:820px;top:40px;width:360px;height:220px;');
paint(fixed, 360, 220, '#301d2b');
// A button under the full-window page overlay.
const button = el('button', 'position:absolute;left:300px;top:2400px;width:160px;height:48px;');
button.textContent = 'Press';
let buttonClicks = 0;
button.addEventListener('click', () => { buttonClicks += 1; });

// The page overlay's play point, in page coordinates (the body is the containing block and has no margin).
const PAGE_POINT = { x: 380, y: 2300 };
el('div', `position:absolute;left:${PAGE_POINT.x - 5}px;top:${PAGE_POINT.y - 5}px;width:10px;height:10px;background:${MARKER};pointer-events:none;`);

// warm: false: this page compares pictures. With the whole library installed, a warm-up would build hundreds of
// programs in each of its contexts that no picture here uses.
const options = { theme, effects: EFFECTS, seed: 7, flashSafe: true, warm: false };
const hosts: Record<string, OverlayHost> = {};
let handle: Handle | null = null;
const frames = (n = 2): Promise<void> => new Promise((resolve) => {
  let left = n;
  const tick = (): void => (--left <= 0 ? resolve() : void requestAnimationFrame(tick));
  requestAnimationFrame(tick);
});
// Every host draws every frame, as host.start() would; time is moved only by seek().
const loop = (): void => {
  for (const h of Object.values(hosts)) h.render();
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);

/** Mount one host per case. Positions inside `flow`, `boxed` and `fixed` are their own CSS pixels. */
function mount(): void {
  hosts.flow = mountGameOverlay(flow, options);
  hosts.boxed = mountGameOverlay(boxed, options);
  hosts.fixed = mountGameOverlay(fixed, options);
  hosts.page = mountPageOverlay(options);
}

const api = {
  ready: true,
  mount,
  async scroll(x: number, y: number): Promise<void> {
    window.scrollTo(x, y);
    await frames(3);
  },
  async scrollBox(y: number): Promise<void> {
    scroller.scrollTop = y;
    await frames(3);
  },
  /** Play a hit-spark at a case's play point and show it `t` seconds in. Only that case's host has an effect. */
  async play(which: 'flow' | 'boxed' | 'fixed' | 'page', t: number): Promise<void> {
    for (const h of Object.values(hosts)) h.vfx.clear();
    const h = hosts[which];
    if (!h) throw new Error(`no host ${which}`);
    const at = which === 'flow' ? { x: 200, y: 120 } : which === 'boxed' ? { x: 150, y: 90 } : which === 'fixed' ? { x: 180, y: 110 } : PAGE_POINT;
    const base = Math.ceil(h.vfx.time) + 50;
    h.vfx.setTime(base);
    handle = h.vfx.play('impact.hit-spark', { ...at, seed: 1, rotation: 0, scale: 0.6 });
    h.vfx.setTime(base + t);
    await frames(3);
  },
  async clear(): Promise<void> {
    for (const h of Object.values(hosts)) h.vfx.clear();
    handle = null;
    await frames(3);
  },
  async resizeFlow(w: number, h: number): Promise<void> {
    flow.style.width = `${w}px`;
    flow.style.height = `${h}px`;
    await frames(3);
  },
  rects() {
    const r = (e: Element): { x: number; y: number; width: number; height: number } => {
      const b = e.getBoundingClientRect();
      return { x: b.left, y: b.top, width: b.width, height: b.height };
    };
    const out: Record<string, { target: ReturnType<typeof r>; overlay: ReturnType<typeof r>; position: string; pointerEvents: string; buffer: [number, number] }> = {};
    for (const [k, h] of Object.entries(hosts)) {
      out[k] = { target: r(h.target), overlay: r(h.canvas), position: h.canvas.style.position, pointerEvents: h.canvas.style.pointerEvents, buffer: [h.canvas.width, h.canvas.height] };
    }
    return out;
  },
  clicks: () => ({ flow: flowClicks, button: buttonClicks }),
  playing: () => handle !== null,
  viewport: () => ({ width: innerWidth, height: innerHeight, scrollX, scrollY }),
};

declare global {
  interface Window { __page?: typeof api }
}
window.__page = api;
