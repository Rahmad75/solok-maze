import React, { useEffect, useRef } from 'react';
import { BiomeTheme, Coord, MazeData } from '../types/game';

export interface BounceSignal {
  id: number;
  dx: number;
  dy: number;
  strength: number;
}

interface BounceParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bornAt: number;
  radius: number;
}

interface MazeCanvasProps {
  maze: MazeData;
  player: Coord;
  visitedSet: Set<string>;
  hintPath: Coord[];
  theme: BiomeTheme;
  showTrail: boolean;
  isPaused: boolean;
  bounceSignal?: BounceSignal | null;
  onStepDirection: (dx: number, dy: number, strength?: number) => void;
}

export const MazeCanvas: React.FC<MazeCanvasProps> = ({
  maze,
  player,
  visitedSet,
  hintPath,
  theme,
  showTrail,
  isPaused,
  bounceSignal,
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
  const prevPlayerRef = useRef<Coord>(player);

  // Jelly stretch direction while moving
  const moveDirRef = useRef<{ dx: number; dy: number; until: number }>({
    dx: 0,
    dy: 0,
    until: 0,
  });

  // Jelly wall-bounce squash/wobble + blue dot trail particles
  const bounceRef = useRef<{
    startTime: number;
    dx: number;
    dy: number;
    strength: number;
  } | null>(null);
  const lastBounceIdRef = useRef<number>(0);
  const particlesRef = useRef<BounceParticle[]>([]);

  // Pointer drag tracking with speed measurement & tap-to-step
  const dragAnchorRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );
  const pointerDownStartRef = useRef<{ x: number; y: number } | null>(null);
  const didDragMoveRef = useRef<boolean>(false);

  useEffect(() => {
    if (prevLevelRef.current !== maze.level) {
      visualPosRef.current = { x: player.x, y: player.y };
      prevLevelRef.current = maze.level;
      particlesRef.current = [];
      bounceRef.current = null;
      moveDirRef.current = { dx: 0, dy: 0, until: 0 };
    } else if (
      prevPlayerRef.current.x !== player.x ||
      prevPlayerRef.current.y !== player.y
    ) {
      moveDirRef.current = {
        dx: Math.sign(player.x - prevPlayerRef.current.x),
        dy: Math.sign(player.y - prevPlayerRef.current.y),
        until: performance.now() + 140,
      };
    }
    prevPlayerRef.current = player;
    targetPosRef.current = { x: player.x, y: player.y };
  }, [maze.level, player]);

  useEffect(() => {
    if (!bounceSignal || bounceSignal.id === lastBounceIdRef.current) return;
    lastBounceIdRef.current = bounceSignal.id;
    const now = performance.now();
    const strength = Math.max(1, Math.min(2.2, bounceSignal.strength));

    bounceRef.current = {
      startTime: now,
      dx: bounceSignal.dx,
      dy: bounceSignal.dy,
      strength,
    };

    // Spawn small blue dot trail particles behind the rebound
    const count = strength > 1.35 ? 7 : 5;
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 0.9;
      const speed = (0.6 + Math.random() * 0.9) * strength;
      particlesRef.current.push({
        x: targetPosRef.current.x + bounceSignal.dx * 0.18,
        y: targetPosRef.current.y + bounceSignal.dy * 0.18,
        vx: -bounceSignal.dx * speed + (bounceSignal.dy !== 0 ? spread : 0),
        vy: -bounceSignal.dy * speed + (bounceSignal.dx !== 0 ? spread : 0),
        bornAt: now,
        radius: 0.08 + Math.random() * 0.06,
      });
    }
  }, [bounceSignal]);

  useEffect(() => {
    let rafId = 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const render = (now: number) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const size = Math.max(240, Math.floor(Math.min(rect.width, rect.height)));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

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
          vis.x += dx * 0.36;
          vis.y += dy * 0.36;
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
        ctx.setLineDash([
          Math.max(3, cellSize * 0.18),
          Math.max(4, cellSize * 0.22),
        ]);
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

      // Mysterious Finish Diamond (with continuous sparkle + "?" bob + proximity glow)
      const goalCx = offsetX + (maze.goal.x + 0.5) * cellSize;
      const goalCy = offsetY + (maze.goal.y + 0.5) * cellSize;
      const goalRadius = Math.max(4, cellSize * 0.34);

      const distToGoal = Math.hypot(maze.goal.x - vis.x, maze.goal.y - vis.y);
      const proximity = Math.max(0, Math.min(1, 1 - distToGoal / 6));
      const pulse = reducedMotion
        ? 0.5
        : 0.5 + 0.5 * Math.sin(now * (0.0045 + proximity * 0.004));

      // Lightweight outer shimmer rings (no shadowBlur!)
      ctx.save();
      const outerAlpha = 0.16 + proximity * 0.28 + pulse * 0.12;
      ctx.fillStyle = `rgba(253, 224, 71, ${outerAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(
        goalCx,
        goalCy,
        goalRadius * (1.28 + pulse * 0.22 + proximity * 0.25),
        0,
        Math.PI * 2
      );
      ctx.fill();

      if (proximity > 0.15) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${(
          0.25 +
          proximity * 0.45
        ).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, cellSize * 0.05);
        ctx.beginPath();
        ctx.arc(
          goalCx,
          goalCy,
          goalRadius * (1.55 + pulse * 0.2),
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      // Diamond core
      ctx.fillStyle = theme.goalColor;
      ctx.beginPath();
      ctx.moveTo(goalCx, goalCy - goalRadius);
      ctx.lineTo(goalCx + goalRadius, goalCy);
      ctx.lineTo(goalCx, goalCy + goalRadius);
      ctx.lineTo(goalCx - goalRadius, goalCy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, cellSize * (0.08 + proximity * 0.04));
      ctx.stroke();

      // Continuous 4-point sparkles around diamond
      const sparkleCount = 4;
      const baseOrbit = goalRadius * (1.22 + proximity * 0.18);
      for (let i = 0; i < sparkleCount; i++) {
        const angle =
          (i * Math.PI * 2) / sparkleCount +
          (reducedMotion ? 0 : now * (0.0016 + proximity * 0.0014));
        const twinkle = reducedMotion
          ? 0.8
          : 0.45 + 0.55 * Math.sin(now * 0.008 + i * 1.7);
        const sx = goalCx + Math.cos(angle) * baseOrbit;
        const sy = goalCy + Math.sin(angle) * baseOrbit;
        const sr = Math.max(1.8, cellSize * (0.075 + proximity * 0.04) * twinkle);

        ctx.fillStyle = `rgba(255, 255, 255, ${(0.45 + twinkle * 0.55).toFixed(
          3
        )})`;
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr);
        ctx.lineTo(sx + sr * 0.35, sy - sr * 0.35);
        ctx.lineTo(sx + sr, sy);
        ctx.lineTo(sx + sr * 0.35, sy + sr * 0.35);
        ctx.lineTo(sx, sy + sr);
        ctx.lineTo(sx - sr * 0.35, sy + sr * 0.35);
        ctx.lineTo(sx - sr, sy);
        ctx.lineTo(sx - sr * 0.35, sy - sr * 0.35);
        ctx.closePath();
        ctx.fill();
      }

      // Floating "?" mark above diamond
      const qBob = reducedMotion ? 0 : Math.sin(now * 0.0045) * cellSize * 0.09;
      const qSize = Math.max(10, Math.round(cellSize * 0.42));
      ctx.font = `700 ${qSize}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const qx = goalCx;
      const qy = Math.max(
        padding * 0.75 + qSize * 0.35,
        goalCy - goalRadius * 1.35 + qBob
      );
      ctx.lineWidth = Math.max(2, qSize * 0.22);
      ctx.strokeStyle = 'rgba(11, 19, 30, 0.9)';
      ctx.strokeText('?', qx, qy);
      ctx.fillStyle = proximity > 0.3 ? '#fef08a' : '#ffffff';
      ctx.fillText('?', qx, qy);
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

      // Blue dot bounce trail particles (fade out in 0.5s)
      if (particlesRef.current.length > 0) {
        const alive: BounceParticle[] = [];
        ctx.save();
        for (const pt of particlesRef.current) {
          const age = now - pt.bornAt;
          if (age < 500) {
            alive.push(pt);
            const t = age / 500;
            const alpha = (1 - t) * 0.9;
            const ptx = offsetX + (pt.x + pt.vx * t * 0.45 + 0.5) * cellSize;
            const pty = offsetY + (pt.y + pt.vy * t * 0.45 + 0.5) * cellSize;
            const ptr = Math.max(1.5, pt.radius * cellSize * (1 - t * 0.4));
            ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(ptx, pty, ptr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
        particlesRef.current = alive;
      }

      // Squishy Jelly Ball with Cartoon Face
      let px = offsetX + (vis.x + 0.5) * cellSize;
      let py = offsetY + (vis.y + 0.5) * cellSize;
      const playerR = Math.max(5, cellSize * 0.34);

      let scaleX = 1;
      let scaleY = 1;
      let lookDx = moveDirRef.current.dx;
      let lookDy = moveDirRef.current.dy;

      // 1) Wall bounce animation (0-150ms squash -> 150-550ms rebound + 2-3 jelly wobbles)
      const bounce = bounceRef.current;
      if (bounce && !reducedMotion) {
        const elapsed = now - bounce.startTime;
        const s = bounce.strength;
        if (elapsed < 150) {
          // Squash flat against the wall
          const p = Math.sin((elapsed / 150) * Math.PI * 0.5);
          const push = p * cellSize * (0.14 * s);
          px += bounce.dx * push;
          py += bounce.dy * push;
          const squashAmt = 0.34 * Math.min(1.3, s);
          if (bounce.dx !== 0) {
            scaleX = 1 - squashAmt * p;
            scaleY = 1 + squashAmt * 0.85 * p;
          } else {
            scaleY = 1 - squashAmt * p;
            scaleX = 1 + squashAmt * 0.85 * p;
          }
          lookDx = bounce.dx;
          lookDy = bounce.dy;
        } else if (elapsed < 600) {
          // Rebound back & wobble 2-3 times like jelly
          const t = (elapsed - 150) / 450; // 0..1
          const rebound = Math.sin(t * Math.PI) * cellSize * (0.18 * s) * (1 - t * 0.5);
          px -= bounce.dx * rebound;
          py -= bounce.dy * rebound;

          const wobble =
            Math.sin(t * Math.PI * 5) * Math.exp(-t * 2.6) * 0.24 * Math.min(1.4, s);
          if (bounce.dx !== 0) {
            scaleX = 1 + wobble;
            scaleY = 1 - wobble * 0.85;
          } else {
            scaleY = 1 + wobble;
            scaleX = 1 - wobble * 0.85;
          }
          lookDx = -bounce.dx;
          lookDy = -bounce.dy;
        } else {
          bounceRef.current = null;
        }
      } else if (!reducedMotion) {
        // 2) Slight stretch in movement direction while gliding
        const distMoving = Math.hypot(target.x - vis.x, target.y - vis.y);
        if (distMoving > 0.04 || now < moveDirRef.current.until) {
          const stretch = Math.min(0.18, Math.max(0.08, distMoving * 0.25));
          if (Math.abs(moveDirRef.current.dx) > 0) {
            scaleX = 1 + stretch;
            scaleY = 1 - stretch * 0.7;
          } else if (Math.abs(moveDirRef.current.dy) > 0) {
            scaleY = 1 + stretch;
            scaleX = 1 - stretch * 0.7;
          }
        }
      }

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(scaleX, scaleY);

      // Jelly body
      ctx.fillStyle = theme.playerColor;
      ctx.beginPath();
      ctx.arc(0, 0, playerR, 0, Math.PI * 2);
      ctx.fill();

      // Glossy top-left jelly highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.ellipse(
        -playerR * 0.28,
        -playerR * 0.32,
        playerR * 0.26,
        playerR * 0.14,
        -0.5,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.4, cellSize * 0.085);
      ctx.beginPath();
      ctx.arc(0, 0, playerR, 0, Math.PI * 2);
      ctx.stroke();

      // Cute wide-eyed cartoon face
      const eyeOffsetX = playerR * 0.32;
      const eyeOffsetY = -playerR * 0.12;
      const eyeR = Math.max(2, playerR * 0.26);
      const pupilR = Math.max(1, eyeR * 0.54);
      const pupilShiftX = lookDx * eyeR * 0.28;
      const pupilShiftY = lookDy * eyeR * 0.28;

      // Left & Right eye whites
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-eyeOffsetX, eyeOffsetY, eyeR, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX, eyeOffsetY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      // Eye outlines
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(0.8, playerR * 0.06);
      ctx.beginPath();
      ctx.arc(-eyeOffsetX, eyeOffsetY, eyeR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeOffsetX, eyeOffsetY, eyeR, 0, Math.PI * 2);
      ctx.stroke();

      // Pupils
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(
        -eyeOffsetX + pupilShiftX,
        eyeOffsetY + pupilShiftY,
        pupilR,
        0,
        Math.PI * 2
      );
      ctx.arc(
        eyeOffsetX + pupilShiftX,
        eyeOffsetY + pupilShiftY,
        pupilR,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Tiny eye shine dots
      ctx.fillStyle = '#ffffff';
      const shineR = Math.max(0.6, pupilR * 0.36);
      ctx.beginPath();
      ctx.arc(
        -eyeOffsetX + pupilShiftX - pupilR * 0.25,
        eyeOffsetY + pupilShiftY - pupilR * 0.25,
        shineR,
        0,
        Math.PI * 2
      );
      ctx.arc(
        eyeOffsetX + pupilShiftX - pupilR * 0.25,
        eyeOffsetY + pupilShiftY - pupilR * 0.25,
        shineR,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Cute small smile
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1, playerR * 0.1);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, playerR * 0.16, playerR * 0.24, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();

      ctx.restore();
      ctx.restore();

      if (!reducedMotion && !isPaused) {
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
  }, [maze, player, visitedSet, hintPath, theme, showTrail, isPaused]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPaused) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const now = performance.now();
    dragAnchorRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: now,
    };
    pointerDownStartRef.current = { x: e.clientX, y: e.clientY };
    didDragMoveRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPaused || !dragAnchorRef.current) return;
    const now = performance.now();
    const dx = e.clientX - dragAnchorRef.current.x;
    const dy = e.clientY - dragAnchorRef.current.y;
    const threshold = 20;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    didDragMoveRef.current = true;
    const dt = Math.max(12, now - dragAnchorRef.current.time);
    const dist = Math.hypot(dx, dy);
    const speed = dist / dt; // px per ms
    const strength = Math.max(1, Math.min(2.1, 0.9 + speed * 0.75));

    if (Math.abs(dx) > Math.abs(dy)) {
      onStepDirection(dx > 0 ? 1 : -1, 0, strength);
    } else {
      onStepDirection(0, dy > 0 ? 1 : -1, strength);
    }
    dragAnchorRef.current = { x: e.clientX, y: e.clientY, time: now };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    // Click / tap-to-step toward clicked cell when not dragged
    if (
      !isPaused &&
      !didDragMoveRef.current &&
      pointerDownStartRef.current &&
      canvasRef.current
    ) {
      const moveDist = Math.hypot(
        e.clientX - pointerDownStartRef.current.x,
        e.clientY - pointerDownStartRef.current.y
      );
      if (moveDist < 10) {
        const rect = canvasRef.current.getBoundingClientRect();
        const size = rect.width;
        const padding = Math.max(10, Math.floor(size * 0.025));
        const innerSize = size - padding * 2;
        const cellSize = innerSize / maze.cols;
        const offsetX = padding;
        const offsetY = padding + (innerSize - cellSize * maze.rows) / 2;

        const clickedCol = Math.floor(
          (e.clientX - rect.left - offsetX) / cellSize
        );
        const clickedRow = Math.floor(
          (e.clientY - rect.top - offsetY) / cellSize
        );
        const dCol = clickedCol - player.x;
        const dRow = clickedRow - player.y;

        if (dCol !== 0 || dRow !== 0) {
          if (Math.abs(dCol) >= Math.abs(dRow)) {
            onStepDirection(Math.sign(dCol), 0, 1);
          } else {
            onStepDirection(0, Math.sign(dRow), 1);
          }
        }
      }
    }

    dragAnchorRef.current = null;
    pointerDownStartRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center w-full aspect-square max-h-[640px] rounded-xl overflow-hidden border border-white/10 select-none touch-none"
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
