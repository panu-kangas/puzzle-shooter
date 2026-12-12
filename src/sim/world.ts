import type { LevelData, Vec2, World } from './types';

/** The simulation always advances in fixed steps, so runs are identical every time. */
export const TICKS_PER_SECOND = 60;
export const FIXED_DT = 1 / TICKS_PER_SECOND;

export function createWorld(level: LevelData, waypoints: Vec2[]): World {
  const route = [level.start, ...waypoints, level.exit].map((p) => ({ ...p }));
  return {
    level,
    route,
    escort: {
      pos: { ...level.start },
      hp: level.escort.hp,
      speed: level.escort.speed,
      targetIndex: 1,
    },
    tick: 0,
    status: 'running',
  };
}

/** Advance the world by exactly one fixed tick. Mutates and returns `world`. */
export function step(world: World): World {
  if (world.status !== 'running') return world;
  world.tick += 1;

  const { escort, route } = world;
  let budget = escort.speed * FIXED_DT;

  while (budget > 0) {
    const target = route[escort.targetIndex];
    if (!target) break;
    const dx = target.x - escort.pos.x;
    const dy = target.y - escort.pos.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= budget) {
      escort.pos = { ...target };
      budget -= dist;
      escort.targetIndex += 1;
    } else {
      escort.pos = { x: escort.pos.x + (dx / dist) * budget, y: escort.pos.y + (dy / dist) * budget };
      budget = 0;
    }
  }

  if (escort.targetIndex >= route.length) world.status = 'won';
  else if (escort.hp <= 0) world.status = 'lost';
  return world;
}
