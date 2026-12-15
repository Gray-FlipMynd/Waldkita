import { isWalkable } from './mapData';

export interface GridPoint {
  x: number;
  y: number;
}

const STEP = 12;
const DIRS: readonly [number, number][] = [
  [STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP],
  [STEP, STEP], [STEP, -STEP], [-STEP, STEP], [-STEP, -STEP]
];

/**
 * Fast 8-directional BFS pathfinder on a 12px grid.
 * If the clicked spot is inside an obstacle, snaps gracefully to the closest walkable point!
 */
export function findPath(
  fromX: number,
  fromY: number,
  targetX: number,
  targetY: number,
  hasPicnicTable: boolean
): GridPoint[] {
  const sx = Math.round(fromX / STEP) * STEP;
  const sy = Math.round(fromY / STEP) * STEP;

  interface Node { x: number; y: number; prev: Node | null }
  const startNode: Node = { x: sx, y: sy, prev: null };
  const queue: Node[] = [startNode];
  const seen = new Set<number>([sx * 2048 + sy]);

  let best = startNode;
  let bestDistSq = (sx - targetX) ** 2 + (sy - targetY) ** 2;

  for (let head = 0; head < queue.length && head < 18000; head++) {
    const cur = queue[head];
    const dSq = (cur.x - targetX) ** 2 + (cur.y - targetY) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = cur;
    }
    if (dSq <= STEP * STEP) break;

    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = nx * 2048 + ny;
      if (seen.has(key)) continue;
      if (!isWalkable(nx, ny, hasPicnicTable)) continue;
      // Prevent diagonal corner clipping
      if (dx !== 0 && dy !== 0) {
        if (!isWalkable(cur.x + dx, cur.y, hasPicnicTable) || !isWalkable(cur.x, cur.y + dy, hasPicnicTable)) {
          continue;
        }
      }
      seen.add(key);
      queue.push({ x: nx, y: ny, prev: cur });
    }
  }

  const out: GridPoint[] = [];
  let p: Node | null = best;
  while (p && p.prev) {
    out.push({ x: p.x, y: p.y });
    p = p.prev;
  }
  return out; // Stack order: pop() yields next waypoint
}
