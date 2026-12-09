import React, { useEffect, useRef } from 'react';
import { BiomeTheme, Coord, MazeData } from '../types/game';

interface MazeCanvasProps {
  maze: MazeData;
  player: Coord;
  visitedSet: Set<string>;
  hintPath: Coord[];
  theme: BiomeTheme;
  showTrail: boolean;
  isPaused: boolean;
  onStepDirection: (dx: number, dy: number) => void;
}

export const MazeCanvas: React.FC<MazeCanvasProps> = ({
  maze,
  player,
  visitedSet,
  hintPath,
  theme,
  showTrail,
  isPaused,
  onStepDirection,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Smooth visual position for player interpolation
  const visualPosRef = useRef<{ x: number; y: number }>({
    x: player.x,
    y: player.y,
  });
  const targetPosRef = useRef<{ x: number; y: number }>({
    x: player.x,
    y: player.y,
  });
  const prevLevelRef = useRef<number>(maze.level);

  // Pointer drag tracking
  const dragAnchorRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (prevLevelRef.current !== maze.level) {
      visualPosRef.current = { x: player.x, y: player.y };
      prevLevelRef.current = maze.level;
    }
    targetPosRef.current = { x: player.x, y: player.y };
  }, [maze.level, player.x, player.y]);

  useEffect(() => {
    let rafId = 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const render = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const size = Math.max(240, Math.floor(Math.min(rect.width, rect.height)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
        canvas.style.width = `${size}px`;
        canvas.style.height = `${size}px`;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Interpolate visual position
      const target = targetPosRef.current;
      const vis = visualPosRef.current;
      if (reducedMotion) {
        vis.x = target.x;
        vis.y = target.y;
      } else {
        const dx = target.x - vis.x;
        const dy = target.y - vis.y;
        if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
          vis.x = target.x;
          vis.y = target.y;
        } else {
          vis.x += dx * 0.38;
          vis.y += dy * 0.38;
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const padding = Math.max(10, Math.floor(size * 0.025));
      const innerSize = size - padding * 2;
      const cellSize = innerSize / maze.cols;
      const offsetX = padding;
      const offsetY = padding + (innerSize - cellSize * maze.rows) / 2;

      // Board background
      ctx.fillStyle = theme.boardBg;
      ctx.fillRect(0, 0, size, size);

      // Floor cells & visited trail
      for (let y = 0; y < maze.rows; y++) {
        for (let x = 0; x < maze.cols; x++) {
          const cx = offsetX + x * cellSize;
          const cy = offsetY + y * cellSize;
          ctx.fillStyle = theme.floorCell;
          ctx.fillRect(cx, cy, cellSize + 0.5, cellSize + 0.5);

          if (showTrail && visitedSet.has(`${x},${y}`)) {
            ctx.fillStyle = theme.visitedCell;
            ctx.fillRect(cx, cy, cellSize + 0.5, cellSize + 0.5);
          }
        }
      }

      // Hint path
      if (hintPath.length > 1) {
        ctx.save();
        ctx.strokeStyle = theme.hintColor;
        ctx.lineWidth = Math.max(2, cellSize * 0.22);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.setLineDash([Math.max(3, cellSize * 0.18), Math.max(4, cellSize * 0.22)]);
        ctx.beginPath();
        hintPath.forEach((pt, idx) => {
          const px = offsetX + (pt.x + 0.5) * cellSize;
          const py = offsetY + (pt.y + 0.5) * cellSize;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Start marker
      const startCx = offsetX + (maze.start.x + 0.5) * cellSize;
      const startCy = offsetY + (maze.start.y + 0.5) * cellSize;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.arc(startCx, startCy, cellSize * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Goal beacon (diamond + inner ring for non-hue-only clarity)
      const goalCx = offsetX + (maze.goal.x + 0.5) * cellSize;
      const goalCy = offsetY + (maze.goal.y + 0.5) * cellSize;
      const goalRadius = Math.max(4, cellSize * 0.34);

      ctx.save();
      ctx.fillStyle = theme.goalColor;
      ctx.beginPath();
      ctx.moveTo(goalCx, goalCy - goalRadius);
      ctx.lineTo(goalCx + goalRadius, goalCy);
      ctx.lineTo(goalCx, goalCy + goalRadius);
      ctx.lineTo(goalCx - goalRadius, goalCy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, cellSize * 0.08);
      ctx.stroke();
      ctx.restore();

      // Maze walls
      const wallWidth = Math.max(1.5, Math.min(4, cellSize * 0.12));
      ctx.strokeStyle = theme.wallColor;
      ctx.lineWidth = wallWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();

      for (let y = 0; y < maze.rows; y++) {
        for (let x = 0; x < maze.cols; x++) {
          const cell = maze.grid[y][x];
          const x1 = offsetX + x * cellSize;
          const y1 = offsetY + y * cellSize;
          const x2 = x1 + cellSize;
          const y2 = y1 + cellSize;

          if (cell.top) {
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y1);
          }
          if (cell.left) {
            ctx.moveTo(x1, y1);
            ctx.lineTo(x1, y2);
          }
          if (x === maze.cols - 1 && cell.right) {
            ctx.moveTo(x2, y1);
            ctx.lineTo(x2, y2);
          }
          if (y === maze.rows - 1 && cell.bottom) {
            ctx.moveTo(x1, y2);
            ctx.lineTo(x2, y2);
          }
        }
      }
      ctx.stroke();

      // Player token
      const px = offsetX + (vis.x + 0.5) * cellSize;
      const py = offsetY + (vis.y + 0.5) * cellSize;
      const playerR = Math.max(4, cellSize * 0.32);

      ctx.save();
      ctx.shadowColor = theme.playerGlow;
      ctx.shadowBlur = 12;
      ctx.fillStyle = theme.playerColor;
      ctx.beginPath();
      ctx.arc(px, py, playerR, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, cellSize * 0.09);
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      if (vis.x !== target.x || vis.y !== target.y) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(render);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [maze, player, visitedSet, hintPath, theme, showTrail]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPaused) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragAnchorRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPaused || !dragAnchorRef.current) return;
    const dx = e.clientX - dragAnchorRef.current.x;
    const dy = e.clientY - dragAnchorRef.current.y;
    const threshold = 20;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      onStepDirection(dx > 0 ? 1 : -1, 0);
    } else {
      onStepDirection(0, dy > 0 ? 1 : -1);
    }
    dragAnchorRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragAnchorRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center w-full aspect-square max-h-[640px] rounded-xl overflow-hidden border border-white/10 shadow-2xl select-none touch-none"
      style={{ backgroundColor: theme.boardBg }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label={`Maze puzzle grid for level ${maze.level}`}
        className="block cursor-grab active:cursor-grabbing"
      />
    </div>
  );
};
