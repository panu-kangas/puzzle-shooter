export interface Vec2 {
  x: number;
  y: number;
}

/** A level as stored in `src/levels/*.json`. Coordinates are in grid cells. */
export interface LevelData {
  id: string;
  name: string;
  grid: { cols: number; rows: number };
  start: Vec2;
  exit: Vec2;
  escort: { speed: number; hp: number };
}

export interface Escort {
  pos: Vec2;
  hp: number;
  /** Cells per second. */
  speed: number;
  /** Index of the waypoint the escort is currently heading to. */
  targetIndex: number;
}

export type RunStatus = 'running' | 'won' | 'lost';

export interface World {
  level: LevelData;
  /** Full route: start, the player's waypoints, then the exit. */
  route: Vec2[];
  escort: Escort;
  tick: number;
  status: RunStatus;
}
