import { describe, expect, it } from 'vitest';
import level01 from '../levels/level-01.json';
import type { LevelData } from './types';
import { TICKS_PER_SECOND, createWorld, step } from './world';

const level: LevelData = {
  id: 'test',
  name: 'Test',
  grid: { cols: 10, rows: 10 },
  start: { x: 0, y: 0 },
  exit: { x: 4, y: 0 },
  escort: { speed: 2, hp: 100 },
};

function runTicks(world: ReturnType<typeof createWorld>, ticks: number) {
  for (let i = 0; i < ticks; i++) step(world);
  return world;
}

describe('escort route following', () => {
  it('moves toward the exit at its speed', () => {
    const world = runTicks(createWorld(level, []), TICKS_PER_SECOND);
    expect(world.escort.pos.x).toBeCloseTo(2);
    expect(world.escort.pos.y).toBeCloseTo(0);
    expect(world.status).toBe('running');
  });

  it('visits waypoints in order and wins at the exit', () => {
    const world = createWorld(level, [{ x: 0, y: 2 }]);
    runTicks(world, TICKS_PER_SECOND); // 2 cells: exactly at the waypoint
    expect(world.escort.pos.x).toBeCloseTo(0);
    expect(world.escort.pos.y).toBeCloseTo(2);

    runTicks(world, 10 * TICKS_PER_SECOND);
    expect(world.status).toBe('won');
    expect(world.escort.pos).toEqual(level.exit);
  });

  it('stops advancing once the run is over', () => {
    const world = runTicks(createWorld(level, []), 10 * TICKS_PER_SECOND);
    const tick = world.tick;
    step(world);
    expect(world.tick).toBe(tick);
  });

  it('is deterministic', () => {
    const a = runTicks(createWorld(level, [{ x: 3, y: 5 }]), 123);
    const b = runTicks(createWorld(level, [{ x: 3, y: 5 }]), 123);
    expect(a).toEqual(b);
  });

  it('can complete the bundled first level', () => {
    const world = runTicks(createWorld(level01, []), 60 * TICKS_PER_SECOND);
    expect(world.status).toBe('won');
  });
});
