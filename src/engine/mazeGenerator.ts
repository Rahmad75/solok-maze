import { CellWalls, Coord, DifficultyTier, MazeData } from '../types/game';

export const MAX_LEVEL = 3000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getLevelConfig(level: number): {
  difficulty: DifficultyTier;
  cols: number;
  rows: number;
} {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, level));

  if (clamped <= 400) {
    // Easy: 9x9 up to 13x13
    const step = Math.floor((clamped - 1) / 135);
    const size = 9 + step * 2;
    return { difficulty: 'Easy', cols: size, rows: size };
  }

  if (clamped <= 1200) {
    // Medium: 15x15 up to 19x19
    const step = Math.floor((clamped - 401) / 270);
    const size = 15 + step * 2;
    return { difficulty: 'Medium', cols: size, rows: size };
  }

  if (clamped <= 2200) {
    // Hard: 21x21 up to 25x25
    const step = Math.floor((clamped - 1201) / 340);
    const size = 21 + step * 2;
    return { difficulty: 'Hard', cols: size, rows: size };
  }

  // Expert: 27x27 up to 31x31
  const step = Math.floor((clamped - 2201) / 270);
  const size = Math.min(31, 27 + step * 2);
  return { difficulty: 'Expert', cols: size, rows: size };
}

export function generateMaze(level: number): MazeData {
  const safeLevel = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  const { difficulty, cols, rows } = getLevelConfig(safeLevel);
  const rand = mulberry32(safeLevel * 7919 + cols * 104729 + 31337);

  const grid: CellWalls[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      top: true,
      right: true,
      bottom: true,
      left: true,
    }))
  );

  const visited: boolean[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(false)
  );

  // Iterative randomized DFS (recursive backtracker)
  const stack: Coord[] = [{ x: 0, y: 0 }];
  visited[0][0] = true;

  const dirs = [
    { dx: 0, dy: -1, wall: 'top' as const, opp: 'bottom' as const },
    { dx: 1, dy: 0, wall: 'right' as const, opp: 'left' as const },
    { dx: 0, dy: 1, wall: 'bottom' as const, opp: 'top' as const },
    { dx: -1, dy: 0, wall: 'left' as const, opp: 'right' as const },
  ];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbors: Array<{
      nx: number;
      ny: number;
      wall: keyof CellWalls;
      opp: keyof CellWalls;
    }> = [];

    for (const d of dirs) {
      const nx = current.x + d.dx;
      const ny = current.y + d.dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited[ny][nx]) {
        neighbors.push({ nx, ny, wall: d.wall, opp: d.opp });
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const chosen = neighbors[Math.floor(rand() * neighbors.length)];
      grid[current.y][current.x][chosen.wall] = false;
      grid[chosen.ny][chosen.nx][chosen.opp] = false;
      visited[chosen.ny][chosen.nx] = true;
      stack.push({ x: chosen.nx, y: chosen.ny });
    }
  }

  // Slight braiding on harder levels to introduce alternate loops
  if (difficulty === 'Hard' || difficulty === 'Expert') {
    const braidChance = difficulty === 'Expert' ? 0.12 : 0.06;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const closedWalls: Array<{
          nx: number;
          ny: number;
          wall: keyof CellWalls;
          opp: keyof CellWalls;
        }> = [];
        for (const d of dirs) {
          const nx = x + d.dx;
          const ny = y + d.dy;
          if (
            nx >= 0 &&
            nx < cols &&
            ny >= 0 &&
            ny < rows &&
            grid[y][x][d.wall]
          ) {
            closedWalls.push({ nx, ny, wall: d.wall, opp: d.opp });
          }
        }
        // Only open dead ends occasionally
        if (closedWalls.length === 3 && rand() < braidChance) {
          const pick = closedWalls[Math.floor(rand() * closedWalls.length)];
          grid[y][x][pick.wall] = false;
          grid[pick.ny][pick.nx][pick.opp] = false;
        }
      }
    }
  }

  // Place start at (0, 0) and find the farthest cell via BFS for the goal
  const start: Coord = { x: 0, y: 0 };
  const dist: number[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(-1)
  );
  const queue: Coord[] = [start];
  dist[0][0] = 0;

  let goal: Coord = { x: cols - 1, y: rows - 1 };
  let maxDist = 0;

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const dCur = dist[cur.y][cur.x];

    if (dCur > maxDist) {
      maxDist = dCur;
      goal = { x: cur.x, y: cur.y };
    }

    const cell = grid[cur.y][cur.x];
    const moves: Array<{ nx: number; ny: number; blocked: boolean }> = [
      { nx: cur.x, ny: cur.y - 1, blocked: cell.top },
      { nx: cur.x + 1, ny: cur.y, blocked: cell.right },
      { nx: cur.x, ny: cur.y + 1, blocked: cell.bottom },
      { nx: cur.x - 1, ny: cur.y, blocked: cell.left },
    ];

    for (const m of moves) {
      if (
        !m.blocked &&
        m.nx >= 0 &&
        m.nx < cols &&
        m.ny >= 0 &&
        m.ny < rows &&
        dist[m.ny][m.nx] === -1
      ) {
        dist[m.ny][m.nx] = dCur + 1;
        queue.push({ x: m.nx, y: m.ny });
      }
    }
  }

  return {
    level: safeLevel,
    cols,
    rows,
    difficulty,
    grid,
    start,
    goal,
    optimalSteps: maxDist,
  };
}

export function findShortestPath(
  maze: MazeData,
  from: Coord,
  to: Coord
): Coord[] {
  const { cols, rows, grid } = maze;
  const parent: Array<Array<Coord | null>> = Array.from({ length: rows }, () =>
    Array(cols).fill(null)
  );
  const visited: boolean[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(false)
  );

  const queue: Coord[] = [from];
  visited[from.y][from.x] = true;

  let head = 0;
  let found = false;

  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.x === to.x && cur.y === to.y) {
      found = true;
      break;
    }

    const cell = grid[cur.y][cur.x];
    const neighbors: Array<{ nx: number; ny: number; blocked: boolean }> = [
      { nx: cur.x, ny: cur.y - 1, blocked: cell.top },
      { nx: cur.x + 1, ny: cur.y, blocked: cell.right },
      { nx: cur.x, ny: cur.y + 1, blocked: cell.bottom },
      { nx: cur.x - 1, ny: cur.y, blocked: cell.left },
    ];

    for (const n of neighbors) {
      if (
        !n.blocked &&
        n.nx >= 0 &&
        n.nx < cols &&
        n.ny >= 0 &&
        n.ny < rows &&
        !visited[n.ny][n.nx]
      ) {
        visited[n.ny][n.nx] = true;
        parent[n.ny][n.nx] = cur;
        queue.push({ x: n.nx, y: n.ny });
      }
    }
  }

  if (!found) return [];

  const path: Coord[] = [];
  let trace: Coord | null = to;
  while (trace) {
    path.push(trace);
    if (trace.x === from.x && trace.y === from.y) break;
    trace = parent[trace.y][trace.x];
  }
  return path.reverse();
}

export function calculateStars(
  steps: number,
  optimalSteps: number,
  hintsUsed: number
): 1 | 2 | 3 {
  if (hintsUsed > 1) return 1;
  const ratio = steps / Math.max(1, optimalSteps);
  if (hintsUsed === 0 && ratio <= 1.25) return 3;
  if (ratio <= 1.65) return 2;
  return 1;
}

export function calculateLevelScore(
  level: number,
  difficulty: DifficultyTier,
  stars: 1 | 2 | 3,
  timeMs: number
): number {
  const baseByTier: Record<DifficultyTier, number> = {
    Easy: 100,
    Medium: 220,
    Hard: 400,
    Expert: 650,
  };
  const base = baseByTier[difficulty];
  const starBonus = stars * 75;
  const speedSeconds = Math.max(1, Math.floor(timeMs / 1000));
  const speedBonus = Math.max(0, 150 - speedSeconds * 2);
  const levelBonus = Math.min(200, Math.floor(level / 10));
  return base + starBonus + speedBonus + levelBonus;
}

export function calculateStreakBonus(streak: number): number {
  if (streak <= 1) return 0;
  return Math.min(10, streak - 1) * 25;
}
