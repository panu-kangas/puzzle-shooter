import Phaser from 'phaser';
import level01 from '../levels/level-01.json';
import type { LevelData, Vec2, World } from '../sim/types';
import { FIXED_DT, createWorld, step } from '../sim/world';

export const CELL = 80;
/** Never simulate more than this many ticks per frame (avoids a catch-up spiral after a stall). */
const MAX_TICKS_PER_FRAME = 5;

/**
 * Draws the simulation. All game rules live in `src/sim`; this scene only turns
 * sim state into pixels and drives the fixed-timestep loop.
 */
export class GameScene extends Phaser.Scene {
  private level: LevelData = level01;
  private world!: World;
  private accumulator = 0;
  private escort!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('game');
  }

  create() {
    // Placeholder route until the planning phase exists.
    const demoWaypoints: Vec2[] = [
      { x: 4, y: 1 },
      { x: 8, y: 7 },
      { x: 11, y: 2 },
    ];
    this.world = createWorld(this.level, demoWaypoints);

    this.drawGrid();
    this.drawRoute(this.world.route);
    this.drawMarker(this.level.start, 0x3fb950);
    this.drawMarker(this.level.exit, 0xf0b429);

    this.escort = this.add.rectangle(0, 0, CELL * 0.6, CELL * 0.4, 0x58a6ff);
    this.syncEscort();

    this.add
      .text(this.scale.width - 12, this.scale.height - 10, `build ${__BUILD_ID__}`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        color: '#6e7681',
      })
      .setOrigin(1, 1);

    window.__PUZZLE_SHOOTER__ = { ready: true };
  }

  update(_time: number, deltaMs: number) {
    this.accumulator += deltaMs / 1000;
    let ticks = 0;
    while (this.accumulator >= FIXED_DT && ticks < MAX_TICKS_PER_FRAME) {
      step(this.world);
      this.accumulator -= FIXED_DT;
      ticks++;
    }
    if (ticks === MAX_TICKS_PER_FRAME) this.accumulator = 0;

    this.syncEscort();

    // Demo only: loop the run so there is always something moving on screen.
    if (this.world.status !== 'running') {
      this.world = createWorld(this.level, this.world.route.slice(1, -1));
    }
  }

  private syncEscort() {
    const { x, y } = toPixels(this.world.escort.pos);
    this.escort.setPosition(x, y);
  }

  private drawGrid() {
    const g = this.add.graphics();
    g.lineStyle(1, 0x30363d, 1);
    const { cols, rows } = this.level.grid;
    for (let c = 0; c <= cols; c++) g.lineBetween(c * CELL, 0, c * CELL, rows * CELL);
    for (let r = 0; r <= rows; r++) g.lineBetween(0, r * CELL, cols * CELL, r * CELL);
  }

  private drawRoute(route: Vec2[]) {
    const g = this.add.graphics();
    g.lineStyle(4, 0x58a6ff, 0.35);
    const points = route.map(toPixels);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
  }

  private drawMarker(cell: Vec2, color: number) {
    const { x, y } = toPixels(cell);
    this.add.circle(x, y, CELL * 0.3, color, 0.8);
  }
}

/** Grid cell coordinates → pixel coordinates of the cell's centre. */
function toPixels(p: Vec2): Vec2 {
  return { x: (p.x + 0.5) * CELL, y: (p.y + 0.5) * CELL };
}
