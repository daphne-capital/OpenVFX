// Phaser Arena: a small top-down Phaser game (Phaser 4; the same file also builds against Phaser 3) using OpenVFX
// through hosts/phaser.ts. The camera follows the player and zooms; effects are played in world coordinates.
//   arrows or WASD move · Space slash · click shoot · E blow up a crate · L lightning · R rain on/off
//   H heal on/off · hold G charge · T scene change · mouse wheel zoom
import * as Phaser from 'phaser';
import { BINDINGS } from '../../events/bindings.ts';
import { EFFECTS } from '../../effects/index.ts';
import type { Vfx } from '../../core/player.ts';
import type { Handle, HostCallbacks } from '../../core/types.ts';
import { mountPhaser } from '../../hosts/phaser.ts';
import type { PhaserHost } from '../../hosts/phaser.ts';
import { createSynth } from '../../hosts/sound.ts';
import { MARKER, PLAIN_BG, installProof, readSettings, recordCallbacks } from '../../tools/stage/hosts-proof.ts';
import type { Point } from '../../tools/stage/hosts-proof.ts';

const settings = readSettings({ width: 960, height: 540 });
const proof = settings.proof;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = document.getElementById('stage') as HTMLDivElement;
if (proof) {
  stage.style.width = `${settings.width}px`;
  stage.style.height = `${settings.height}px`;
}
const WORLD = { w: 1600, h: 1200 };
const colour = (hex: string): number => Number.parseInt(hex.slice(1), 16);

const synth = createSynth();
let fx: PhaserHost | null = null;
let arena: Arena | null = null;

class Arena extends Phaser.Scene {
  player!: Phaser.GameObjects.Rectangle;
  enemies: Phaser.GameObjects.Arc[] = [];
  coins: Phaser.GameObjects.Arc[] = [];
  crates: Phaser.GameObjects.Rectangle[] = [];
  world: { setVisible(value: boolean): unknown }[] = [];
  hud!: Phaser.GameObjects.Text;
  marker: Phaser.GameObjects.Rectangle | null = null;
  keys = new Set<string>();
  score = 0;
  frozenUntil = 0;
  night = false;
  rain: Handle | null = null;
  heal: Handle | null = null;
  charge: Handle | null = null;
  pointer: Point | null = null;

  constructor() {
    super('arena');
  }

  create(): void {
    arena = this;
    const floor = this.add.graphics();
    for (let y = 0; y < WORLD.h; y += 80) {
      for (let x = 0; x < WORLD.w; x += 80) {
        floor.fillStyle((x + y) % 160 === 0 ? 0x2a3245 : 0x263044, 1);
        floor.fillRect(x, y, 80, 80);
      }
    }
    this.world.push(floor);
    for (const [x, y, s] of [[420, 360, 140], [900, 640, 90], [1250, 300, 110], [600, 900, 100]] as const) {
      const crate = this.add.rectangle(x, y, s, s, 0x8a5a2b).setStrokeStyle(6, 0x5b3a1a);
      this.crates.push(crate);
      this.world.push(crate);
    }
    for (const [x, y] of [[700, 380], [1100, 820], [1400, 500], [350, 760]] as const) {
      const enemy = this.add.circle(x, y, 26, 0xc4473a);
      enemy.setData('home', x);
      enemy.setData('dir', 1);
      this.enemies.push(enemy);
      this.world.push(enemy);
    }
    for (let i = 0; i < 8; i += 1) {
      const coin = this.add.circle(260 + i * 160, 220 + (i % 3) * 300, 11, 0xf4c542);
      this.coins.push(coin);
      this.world.push(coin);
    }
    this.player = this.add.rectangle(240, 300, 36, 52, 0x4a8fe0);
    this.world.push(this.player);
    this.hud = this.add.text(16, 12, 'Score 0', { fontFamily: 'system-ui, sans-serif', fontSize: '18px', color: '#e8ecf4' }).setScrollFactor(0);
    this.world.push(this.hud);

    const cam = this.cameras.main;
    if (!proof) {
      cam.setBounds(0, 0, WORLD.w, WORLD.h);
      cam.startFollow(this.player, false, 0.15, 0.15);
    }
    if (settings.mount) this.mountEffects();
    this.bindInput();
    if (proof) this.setScene(settings.scene);
  }

  mountEffects(): void {
    const scene = this;
    const gameOn: HostCallbacks = {
      ...synth.callbacks,
      // Camera feel goes to the game's own camera; the overlay reads that camera, so effects shake with the world.
      feel: (e) => {
        if (!reduced && e.shake > 0) scene.cameras.main.shake(100 + 300 * e.shake, 0.012 * e.shake);
        if (e.hitstop > 0) scene.frozenUntil = Math.max(scene.frozenUntil, scene.time.now + e.hitstop);
      },
      signal: (e) => {
        if (e.name === 'covered') {
          scene.night = !scene.night;
          scene.cameras.main.setBackgroundColor(scene.night ? '#141a3a' : PLAIN_BG);
        }
      },
    };
    fx = mountPhaser(this.game, {
      camera: () => this.cameras.main,
      theme: settings.theme, effects: EFFECTS, events: BINDINGS, unit: 48, groundSquash: 1, reducedMotion: reduced, seed: 7,
      on: proof ? recordCallbacks(gameOn, () => fx?.vfx ?? null) : gameOn,
    });
    // Proof mode drives the effects clock itself.
    if (proof) fx.paused = true;
  }

  cue(event: string, o: Parameters<Vfx['cue']>[1]): Handle | null {
    return fx?.vfx.cue(event, o) ?? null;
  }

  bindInput(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      void synth.resume();
      this.pointer = { x: p.worldX, y: p.worldY };
      if (proof) return;
      const target = { x: p.worldX, y: p.worldY };
      this.cue('attack.shoot', { x: this.player.x, y: this.player.y, target: [target.x, target.y] });
      this.time.delayedCall(250, () => {
        this.cue('bullet.impact', { x: target.x, y: target.y });
        const hit = this.enemies.find((e) => e.active && Phaser.Math.Distance.Between(e.x, e.y, target.x, target.y) < 40);
        if (hit) this.kill(hit, 'death.enemy');
      });
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      if (proof) return;
      const cam = this.cameras.main;
      cam.setZoom(Phaser.Math.Clamp(cam.zoom * (dy < 0 ? 1.1 : 1 / 1.1), 0.6, 2));
    });
    const keyboard = this.input.keyboard;
    keyboard?.on('keydown', (e: KeyboardEvent) => {
      void synth.resume();
      if (proof || e.repeat) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      const p = this.player;
      if (k === ' ') {
        this.cue('attack.slash', { x: p.x + 30, y: p.y });
        for (const en of this.enemies) if (en.active && Phaser.Math.Distance.Between(en.x, en.y, p.x + 30, p.y) < 80) this.kill(en, 'hit.heavy');
      } else if (k === 'e') {
        const crate = this.closest(this.crates);
        if (crate) {
          this.cue('barrel.explode', { x: crate.x, y: crate.y });
          crate.destroy();
        }
      } else if (k === 'l') {
        const en = this.closest(this.enemies);
        if (en) {
          this.cue('strike.lightning', { x: en.x, y: en.y + 20 });
          this.kill(en, null);
        }
      } else if (k === 'r') {
        if (this.rain) { this.rain.stop(); this.rain = null; } else this.rain = this.cue('weather.rain', { x: p.x, y: p.y });
      } else if (k === 'h') {
        if (this.heal) { this.heal.stop(); this.heal = null; } else this.heal = fx?.vfx.play('heal.aura', { x: p.x, y: p.y + 26 }) ?? null;
      } else if (k === 'g' && !this.charge) {
        this.charge = this.cue('charge.gather', { x: p.x, y: p.y });
      } else if (k === 't') {
        const cam = this.cameras.main;
        this.cue('scene.change', { x: cam.midPoint.x, y: cam.midPoint.y });
      }
    });
    keyboard?.on('keyup', (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
      if (k === 'g' && this.charge) {
        this.charge.stop();
        this.charge = null;
      }
    });
  }

  closest<T extends Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject>(list: T[]): T | null {
    let best: T | null = null;
    let d = Infinity;
    for (const t of list) {
      const dist = Phaser.Math.Distance.Between(t.x, t.y, this.player.x, this.player.y);
      if (t.active && dist < d) {
        best = t;
        d = dist;
      }
    }
    return best;
  }

  kill(enemy: Phaser.GameObjects.Arc, event: string | null): void {
    if (event) this.cue(event, { x: enemy.x, y: enemy.y });
    enemy.destroy();
  }

  setScene(mode: 'plain' | 'sprites'): void {
    for (const o of this.world) o.setVisible(mode === 'sprites');
  }

  override update(time: number, delta: number): void {
    if (proof) return;
    // Hit-stop holds the game and its effects for a few frames.
    const frozen = time < this.frozenUntil;
    if (fx) fx.paused = frozen;
    if (frozen) return;
    const dt = delta / 1000;
    const k = this.keys;
    const dx = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
    const dy = (k.has('arrowdown') || k.has('s') ? 1 : 0) - (k.has('arrowup') || k.has('w') ? 1 : 0);
    const p = this.player;
    p.x = Phaser.Math.Clamp(p.x + dx * 260 * dt, 20, WORLD.w - 20);
    p.y = Phaser.Math.Clamp(p.y + dy * 260 * dt, 20, WORLD.h - 20);
    for (const en of this.enemies) {
      if (!en.active) continue;
      en.x += Number(en.getData('dir')) * 60 * dt;
      if (Math.abs(en.x - Number(en.getData('home'))) > 80) en.setData('dir', -Number(en.getData('dir')));
    }
    for (const coin of this.coins) {
      if (coin.active && Phaser.Math.Distance.Between(coin.x, coin.y, p.x, p.y) < 36) {
        this.score += 10;
        this.hud.setText(`Score ${this.score}`);
        this.cue('pickup.coin', { x: coin.x, y: coin.y, text: '+10' });
        coin.destroy();
      }
    }
    this.heal?.moveTo(p.x, p.y + 26);
    this.charge?.moveTo(p.x, p.y);
    this.rain?.moveTo(p.x, p.y);
  }
}

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: stage,
  width: settings.width,
  height: settings.height,
  backgroundColor: PLAIN_BG,
  banner: false,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: Arena,
});

// ---------------------------------------------------------------- proof mode (tools/hosts-check.mjs)
if (proof) {
  // Game pixels per CSS pixel of the canvas: 1 unless the scale manager stretched it.
  const ratio = (): number => game.scale.width / Math.max(1, game.canvas.clientWidth);
  const ready = (): Arena => {
    if (!arena) throw new Error('scene not created yet');
    return arena;
  };
  const wait = (): void => {
    if (!arena) {
      requestAnimationFrame(wait);
      return;
    }
    installProof({
      host: 'phaser',
      engine: `phaser ${Phaser.VERSION}`,
      options: { unit: 48, yDown: true, groundSquash: 1 },
      reduced,
      vfx: () => fx?.vfx ?? null,
      scene: (mode) => ready().setScene(mode),
      world: (sx, sy) => {
        const p = ready().cameras.main.getWorldPoint(sx * ratio(), sy * ratio());
        return { x: p.x, y: p.y };
      },
      camera: (c) => ready().cameras.main.setScroll(c.x, c.y).setZoom(c.zoom).setRotation(c.rotation ?? 0),
      resize: (w, h, css = 1) => {
        stage.style.width = `${w * css}px`;
        stage.style.height = `${h * css}px`;
        // Scale.FIT measures the parent only every half second; measure it now so the new box is fitted at once.
        game.scale.getParentBounds();
        // setGameSize, not resize: under Scale.FIT, resize() keeps the old aspect ratio and stretches the canvas.
        game.scale.setGameSize(w, h);
      },
      marker: (at) => {
        const scene = ready();
        scene.marker?.destroy();
        scene.marker = at ? scene.add.rectangle(at.x, at.y, 10, 10, colour(MARKER)) : null;
      },
      block: () => {
        const crate = ready().crates[0];
        return { x: crate?.x ?? 0, y: crate?.y ?? 0 };
      },
      showBlock: (visible) => {
        ready().crates[0]?.setVisible(visible);
      },
      feel: () => {
        const scene = ready();
        const shake = scene.cameras.main.shakeEffect;
        return { shake: shake.isRunning ? shake.intensity.x * scene.cameras.main.width : 0, hitstop: scene.frozenUntil > 0 };
      },
      resetFeel: () => {
        const scene = ready();
        scene.cameras.main.resetFX();
        scene.frozenUntil = 0;
        scene.night = false;
        scene.cameras.main.setBackgroundColor(PLAIN_BG);
      },
      voices: () => synth.playing,
      canvas: () => game.canvas,
      overlay: () => fx?.canvas ?? null,
      lastPointer: () => ready().pointer,
    });
  };
  wait();
}
