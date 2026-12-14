// Pixi Garden: a small top-down PixiJS 8 game using OpenVFX through hosts/pixi.ts. A `world` container is the
// camera (scroll, zoom and shake); effects are played in that container's coordinates, the same as its sprites.
//   arrows or WASD move · Space slash · click shoot · E blow up a crate · L lightning · R rain on/off
//   H heal on/off · hold G charge · T scene change · mouse wheel zoom
import { Application, Container, Graphics, Text, VERSION } from 'pixi.js';
import { BINDINGS } from '../../events/bindings.ts';
import { EFFECTS } from '../../effects/index.ts';
import type { Vfx } from '../../core/player.ts';
import type { Handle, HostCallbacks } from '../../core/types.ts';
import { mountPixi } from '../../hosts/pixi.ts';
import type { PixiHost } from '../../hosts/pixi.ts';
import { createSynth } from '../../hosts/sound.ts';
import { MARKER, PLAIN_BG, installProof, readSettings, recordCallbacks } from '../../tools/stage/hosts-proof.ts';
import type { Point } from '../../tools/stage/hosts-proof.ts';

const settings = readSettings({ width: 960, height: 540 });
const proof = settings.proof;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WORLD = { w: 1600, h: 1200 };
const NIGHT = '#141a3a';

async function main(): Promise<void> {
  const stage = document.getElementById('stage') as HTMLDivElement;
  const app = new Application();
  await app.init({
    width: settings.width, height: settings.height, background: PLAIN_BG, antialias: true, preference: 'webgl',
    resolution: Math.min(2, devicePixelRatio || 1), autoDensity: true,
  });
  stage.appendChild(app.canvas);

  // ---------------------------------------------------------------- the world
  const world = new Container();
  app.stage.addChild(world);
  const floor = new Graphics();
  for (let y = 0; y < WORLD.h; y += 80) for (let x = 0; x < WORLD.w; x += 80) floor.rect(x, y, 80, 80).fill((x + y) % 160 === 0 ? 0x2a3245 : 0x263044);
  world.addChild(floor);
  const crates = [[420, 360, 140], [900, 640, 90], [1250, 300, 110], [600, 900, 100]].map(([x = 0, y = 0, s = 0]) => {
    const g = new Graphics().rect(-s / 2, -s / 2, s, s).fill(0x8a5a2b).stroke({ width: 6, color: 0x5b3a1a, alignment: 1 });
    g.position.set(x, y);
    world.addChild(g);
    return g;
  });
  const enemies = [[700, 380], [1100, 820], [1400, 500], [350, 760]].map(([x = 0, y = 0]) => {
    const g = new Graphics().circle(0, 0, 26).fill(0xc4473a);
    g.position.set(x, y);
    world.addChild(g);
    return { g, home: x, dir: 1 };
  });
  const coins = Array.from({ length: 8 }, (_, i) => {
    const g = new Graphics().circle(0, 0, 11).fill(0xf4c542);
    g.position.set(260 + i * 160, 220 + (i % 3) * 300);
    world.addChild(g);
    return g;
  });
  const player = new Graphics().roundRect(-18, -26, 36, 52, 10).fill(0x4a8fe0);
  player.position.set(240, 300);
  world.addChild(player);
  const marker = new Graphics().rect(-5, -5, 10, 10).fill(MARKER);
  marker.visible = false;
  world.addChild(marker);
  const hud = new Text({ text: 'Score 0', style: { fill: '#e8ecf4', fontSize: 18, fontFamily: 'system-ui, sans-serif' } });
  hud.position.set(16, 12);
  app.stage.addChild(hud);
  let score = 0;

  // The camera, in Phaser's convention: scroll is the world point at the top-left at zoom 1; zoom is about the centre.
  const cam = { x: 0, y: 0, zoom: 1, rotation: 0 };
  let trauma = 0;
  let clock = 0;
  let frozenUntil = 0;
  const placeCamera = (): void => {
    const w = app.screen.width;
    const h = app.screen.height;
    const k = trauma * trauma * 12;
    world.position.set(w / 2 + (k > 0.05 ? Math.sin(clock * 83) * k : 0), h / 2 + (k > 0.05 ? Math.cos(clock * 97) * k : 0));
    world.scale.set(cam.zoom);
    world.rotation = cam.rotation;
    world.pivot.set(cam.x + w / 2, cam.y + h / 2);
  };

  // ---------------------------------------------------------------- OpenVFX
  const synth = createSynth();
  const gameOn: HostCallbacks = {
    ...synth.callbacks,
    // Camera feel goes to the game's own camera (the world container), which the overlay follows.
    feel: (e) => {
      if (!reduced) trauma = Math.min(1, trauma + e.shake);
      frozenUntil = Math.max(frozenUntil, clock + e.hitstop / 1000);
    },
    signal: (e) => {
      if (e.name === 'covered') app.renderer.background.color = app.renderer.background.color.toHex() === NIGHT ? PLAIN_BG : NIGHT;
    },
  };
  let fx: PixiHost | null = null;
  if (settings.mount) {
    fx = mountPixi(app, {
      world: () => world, theme: settings.theme, effects: EFFECTS, events: BINDINGS, unit: 48, groundSquash: 0.7,
      reducedMotion: reduced, seed: 7, on: proof ? recordCallbacks(gameOn, () => fx?.vfx ?? null) : gameOn,
    });
    // Proof mode drives the effects clock itself.
    if (proof) fx.paused = true;
  }
  const cue = (event: string, o: Parameters<Vfx['cue']>[1]): Handle | null => fx?.vfx.cue(event, o) ?? null;
  let rain: Handle | null = null;
  let heal: Handle | null = null;
  let charge: Handle | null = null;
  const timers: { at: number; run: () => void }[] = [];

  // ---------------------------------------------------------------- input
  const keys = new Set<string>();
  let pointer: Point | null = null;
  const toWorld = (sx: number, sy: number): Point => {
    // CSS pixels of the canvas to PixiJS screen pixels, then through the camera.
    const k = app.screen.width / Math.max(1, app.canvas.clientWidth);
    const p = world.toLocal({ x: sx * k, y: sy * k });
    return { x: p.x, y: p.y };
  };
  const closest = <T extends { position: { x: number; y: number }; destroyed: boolean }>(list: T[]): T | null =>
    list.filter((t) => !t.destroyed).reduce<T | null>((best, t) =>
      (!best || Math.hypot(t.position.x - player.x, t.position.y - player.y) < Math.hypot(best.position.x - player.x, best.position.y - player.y) ? t : best), null);
  app.stage.eventMode = 'static';
  app.stage.hitArea = app.screen;
  app.stage.on('pointerdown', (e) => {
    void synth.resume();
    const p = world.toLocal(e.global);
    pointer = { x: p.x, y: p.y };
    if (proof) return;
    const target = { x: p.x, y: p.y };
    cue('attack.shoot', { x: player.x, y: player.y, target: [target.x, target.y] });
    timers.push({
      at: clock + 0.25,
      run: () => {
        cue('bullet.impact', target);
        const hit = enemies.find((en) => !en.g.destroyed && Math.hypot(en.g.x - target.x, en.g.y - target.y) < 40);
        if (hit) {
          cue('death.enemy', { x: hit.g.x, y: hit.g.y });
          hit.g.destroy();
        }
      },
    });
  });
  app.canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!proof) cam.zoom = Math.min(2, Math.max(0.6, cam.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
  }, { passive: false });
  addEventListener('keydown', (e) => {
    void synth.resume();
    if (proof || e.repeat) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === ' ') {
      cue('attack.slash', { x: player.x + 30, y: player.y });
      for (const en of enemies) {
        if (!en.g.destroyed && Math.hypot(en.g.x - player.x - 30, en.g.y - player.y) < 80) {
          cue('hit.heavy', { x: en.g.x, y: en.g.y });
          en.g.destroy();
        }
      }
    } else if (k === 'e') {
      const crate = closest(crates);
      if (crate) {
        cue('barrel.explode', { x: crate.x, y: crate.y });
        crate.destroy();
      }
    } else if (k === 'l') {
      const en = closest(enemies.map((x) => x.g));
      if (en) {
        cue('strike.lightning', { x: en.x, y: en.y + 20 });
        en.destroy();
      }
    } else if (k === 'r') {
      if (rain) { rain.stop(); rain = null; } else rain = cue('weather.rain', { x: player.x, y: player.y });
    } else if (k === 'h') {
      if (heal) { heal.stop(); heal = null; } else heal = fx?.vfx.play('heal.aura', { x: player.x, y: player.y + 26 }) ?? null;
    } else if (k === 'g' && !charge) {
      charge = cue('charge.gather', { x: player.x, y: player.y });
    } else if (k === 't') {
      const mid = toWorld(app.canvas.clientWidth / 2, app.canvas.clientHeight / 2);
      cue('scene.change', mid);
    }
  });
  addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    keys.delete(k);
    if (k === 'g' && charge) {
      charge.stop();
      charge = null;
    }
  });

  // ---------------------------------------------------------------- simulation
  app.ticker.add((ticker) => {
    const dt = Math.min(0.05, ticker.deltaMS / 1000);
    if (!proof) {
      clock += dt;
      trauma = Math.max(0, trauma - dt * 1.6);
      // Hit-stop holds the game and its effects for a few frames.
      const frozen = clock < frozenUntil;
      if (fx) fx.paused = frozen;
      if (!frozen) {
        const dx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
        const dy = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0);
        player.x = Math.min(WORLD.w - 20, Math.max(20, player.x + dx * 260 * dt));
        player.y = Math.min(WORLD.h - 20, Math.max(20, player.y + dy * 260 * dt));
        for (const en of enemies) {
          if (en.g.destroyed) continue;
          en.g.x += en.dir * 60 * dt;
          if (Math.abs(en.g.x - en.home) > 80) en.dir = -en.dir;
        }
        for (const coin of coins) {
          if (!coin.destroyed && Math.hypot(coin.x - player.x, coin.y - player.y) < 36) {
            score += 10;
            hud.text = `Score ${score}`;
            cue('pickup.coin', { x: coin.x, y: coin.y, text: '+10' });
            coin.destroy();
          }
        }
        for (let i = timers.length - 1; i >= 0; i -= 1) {
          const timer = timers[i];
          if (timer && clock >= timer.at) {
            timers.splice(i, 1);
            timer.run();
          }
        }
        heal?.moveTo(player.x, player.y + 26);
        charge?.moveTo(player.x, player.y);
        rain?.moveTo(player.x, player.y);
        const w = app.screen.width;
        const h = app.screen.height;
        cam.x = Math.min(WORLD.w - w / cam.zoom, Math.max(0, player.x - w / 2));
        cam.y = Math.min(WORLD.h - h / cam.zoom, Math.max(0, player.y - h / 2));
      }
    }
    placeCamera();
  });

  // ---------------------------------------------------------------- proof mode (tools/hosts-check.mjs)
  if (!proof) return;
  const sprites = [floor, ...crates, ...enemies.map((e) => e.g), ...coins, player, hud];
  const setScene = (mode: 'plain' | 'sprites'): void => {
    for (const s of sprites) s.visible = mode === 'sprites';
  };
  setScene(settings.scene);
  installProof({
    host: 'pixi',
    engine: `pixi.js ${VERSION} (${app.renderer.name})`,
    options: { unit: 48, yDown: true, groundSquash: 0.7 },
    reduced,
    vfx: () => fx?.vfx ?? null,
    scene: setScene,
    world: toWorld,
    camera: (c) => { cam.x = c.x; cam.y = c.y; cam.zoom = c.zoom; cam.rotation = c.rotation ?? 0; },
    resize: (w, h, css = 1) => {
      app.renderer.resize(w, h);
      app.stage.hitArea = app.screen;
      // A canvas stretched by CSS alone: PixiJS keeps its screen size, the overlay follows the CSS box.
      app.canvas.style.width = `${w * css}px`;
      app.canvas.style.height = `${h * css}px`;
    },
    marker: (at) => {
      marker.visible = at !== null;
      if (at) marker.position.set(at.x, at.y);
    },
    block: () => ({ x: crates[0]?.x ?? 0, y: crates[0]?.y ?? 0 }),
    showBlock: (visible) => {
      const crate = crates[0];
      if (crate) crate.visible = visible;
    },
    feel: () => ({ shake: trauma * trauma * 12, hitstop: frozenUntil > 0 }),
    resetFeel: () => {
      trauma = 0;
      frozenUntil = 0;
      app.renderer.background.color = PLAIN_BG;
    },
    voices: () => synth.playing,
    canvas: () => app.canvas,
    overlay: () => fx?.canvas ?? null,
    lastPointer: () => pointer,
  });
}

void main();
