import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LeaderboardView } from './components/LeaderboardView';
import { LevelSelectView } from './components/LevelSelectView';
import { MazeCanvas } from './components/MazeCanvas';
import { TitleScreen } from './components/TitleScreen';
import {
  calculateLevelScore,
  calculateStars,
  findShortestPath,
  generateMaze,
  MAX_LEVEL,
} from './engine/mazeGenerator';
import { getThemeForLevel } from './engine/themes';
import {
  initInstantBridge,
  loadProgress,
  saveProgress,
} from './services/instantGames';
import { soundManager } from './services/sound';
import { ActiveTab, Coord, GameState, PlayerProgress } from './types/game';

function formatTimer(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [isInstantGames, setIsInstantGames] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('play');
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');

  // Active maze run state
  const [activeLevel, setActiveLevel] = useState<number>(
    () => loadProgress().currentLevel
  );
  const maze = useMemo(() => generateMaze(activeLevel), [activeLevel]);
  const theme = useMemo(() => getThemeForLevel(activeLevel), [activeLevel]);

  const [player, setPlayer] = useState<Coord>(maze.start);
  const [visitedSet, setVisitedSet] = useState<Set<string>>(
    () => new Set([`${maze.start.x},${maze.start.y}`])
  );
  const [steps, setSteps] = useState<number>(0);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [hintPath, setHintPath] = useState<Coord[]>([]);
  const [roundResult, setRoundResult] = useState<{
    stars: 1 | 2 | 3;
    pointsEarned: number;
    timeMs: number;
    steps: number;
  } | null>(null);

  const hintTimeoutRef = useRef<number | null>(null);

  // Initialize Instant Games bridge & sound preference
  useEffect(() => {
    let mounted = true;
    initInstantBridge().then((bridge) => {
      if (!mounted) return;
      setIsInstantGames(bridge.isInstantGames);
      if (bridge.fbPlayerName) {
        setProgress((prev) => {
          if (prev.playerName !== 'You') return prev;
          const updated = { ...prev, playerName: bridge.fbPlayerName! };
          saveProgress(updated);
          return updated;
        });
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    soundManager.setEnabled(progress.soundEnabled);
  }, [progress.soundEnabled]);

  // Timer loop while playing
  useEffect(() => {
    if (activeTab !== 'play' || gameState !== 'PLAYING') return;
    const interval = window.setInterval(() => {
      setElapsedMs((prev) => prev + 250);
    }, 250);
    return () => window.clearInterval(interval);
  }, [activeTab, gameState]);

  const startOrResetLevel = useCallback((levelNum: number) => {
    const safeLvl = Math.max(1, Math.min(MAX_LEVEL, levelNum));
    const nextMaze = generateMaze(safeLvl);

    if (hintTimeoutRef.current) {
      window.clearTimeout(hintTimeoutRef.current);
      hintTimeoutRef.current = null;
    }

    setActiveLevel(safeLvl);
    setPlayer(nextMaze.start);
    setVisitedSet(new Set([`${nextMaze.start.x},${nextMaze.start.y}`]));
    setSteps(0);
    setElapsedMs(0);
    setHintsUsed(0);
    setHintPath([]);
    setRoundResult(null);
    setActiveTab('play');
    setGameState('PLAYING');

    setProgress((prev) => {
      const updated = {
        ...prev,
        currentLevel: safeLvl,
        highestUnlocked: Math.max(prev.highestUnlocked, safeLvl),
      };
      saveProgress(updated);
      return updated;
    });
  }, []);

  const handleCompleteLevel = useCallback(
    (finalSteps: number, finalTimeMs: number, usedHints: number) => {
      soundManager.playVictory();
      const stars = calculateStars(finalSteps, maze.optimalSteps, usedHints);
      const pointsEarned = calculateLevelScore(
        maze.level,
        maze.difficulty,
        stars,
        finalTimeMs
      );

      setRoundResult({
        stars,
        pointsEarned,
        timeMs: finalTimeMs,
        steps: finalSteps,
      });
      setGameState('ROUND_SUMMARY');

      setProgress((prev) => {
        const existing = prev.completedLevels[maze.level];
        const nextStars = existing
          ? (Math.max(existing.stars, stars) as 1 | 2 | 3)
          : stars;
        const nextBestTime = existing
          ? Math.min(existing.bestTimeMs, finalTimeMs)
          : finalTimeMs;
        const nextBestSteps = existing
          ? Math.min(existing.bestSteps, finalSteps)
          : finalSteps;

        // Only award full score on first clear, or small improvement bonus
        const scoreDelta = existing
          ? Math.max(0, (stars - existing.stars) * 75)
          : pointsEarned;

        const nextUnlocked = Math.min(
          MAX_LEVEL,
          Math.max(prev.highestUnlocked, maze.level + 1)
        );

        const updated: PlayerProgress = {
          ...prev,
          currentLevel: Math.min(MAX_LEVEL, maze.level + 1),
          highestUnlocked: nextUnlocked,
          totalScore: prev.totalScore + scoreDelta,
          completedLevels: {
            ...prev.completedLevels,
            [maze.level]: {
              stars: nextStars,
              bestTimeMs: nextBestTime,
              bestSteps: nextBestSteps,
            },
          },
        };
        saveProgress(updated);
        return updated;
      });
    },
    [maze]
  );

  const attemptMove = useCallback(
    (dx: number, dy: number) => {
      if (activeTab !== 'play' || gameState !== 'PLAYING') return;

      const cell = maze.grid[player.y][player.x];
      const blocked =
        (dy === -1 && cell.top) ||
        (dx === 1 && cell.right) ||
        (dy === 1 && cell.bottom) ||
        (dx === -1 && cell.left);

      if (blocked) {
        soundManager.playBump();
        return;
      }

      const nx = player.x + dx;
      const ny = player.y + dy;
      if (nx < 0 || nx >= maze.cols || ny < 0 || ny >= maze.rows) return;

      const nextSteps = steps + 1;
      setPlayer({ x: nx, y: ny });
      setSteps(nextSteps);
      setVisitedSet((prev) => {
        const copy = new Set(prev);
        copy.add(`${nx},${ny}`);
        return copy;
      });
      setHintPath([]);
      soundManager.playStep();

      if (nx === maze.goal.x && ny === maze.goal.y) {
        handleCompleteLevel(nextSteps, elapsedMs, hintsUsed);
      }
    },
    [
      activeTab,
      gameState,
      maze,
      player,
      steps,
      elapsedMs,
      hintsUsed,
      handleCompleteLevel,
    ]
  );

  const triggerHint = useCallback(() => {
    if (activeTab !== 'play' || gameState !== 'PLAYING') return;
    const fullPath = findShortestPath(maze, player, maze.goal);
    if (fullPath.length > 1) {
      setHintPath(fullPath.slice(0, 9));
      setHintsUsed((h) => h + 1);
      soundManager.playHint();
      if (hintTimeoutRef.current) {
        window.clearTimeout(hintTimeoutRef.current);
      }
      hintTimeoutRef.current = window.setTimeout(() => {
        setHintPath([]);
      }, 2800);
    }
  }, [activeTab, gameState, maze, player]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (activeTab !== 'play') return;

      if (gameState === 'PLAYING') {
        switch (e.key) {
          case 'ArrowUp':
          case 'w':
          case 'W':
            e.preventDefault();
            attemptMove(0, -1);
            break;
          case 'ArrowRight':
          case 'd':
          case 'D':
            e.preventDefault();
            attemptMove(1, 0);
            break;
          case 'ArrowDown':
          case 's':
          case 'S':
            e.preventDefault();
            attemptMove(0, 1);
            break;
          case 'ArrowLeft':
          case 'a':
          case 'A':
            e.preventDefault();
            attemptMove(-1, 0);
            break;
          case 'h':
          case 'H':
            e.preventDefault();
            triggerHint();
            break;
          case 'r':
          case 'R':
            e.preventDefault();
            startOrResetLevel(activeLevel);
            break;
          case 'Escape':
          case 'p':
          case 'P':
            e.preventDefault();
            setGameState('PAUSED');
            break;
        }
      } else if (gameState === 'PAUSED' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        setGameState('PLAYING');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    gameState,
    attemptMove,
    triggerHint,
    startOrResetLevel,
    activeLevel,
  ]);

  const toggleSound = () => {
    setProgress((prev) => {
      const updated = { ...prev, soundEnabled: !prev.soundEnabled };
      saveProgress(updated);
      return updated;
    });
  };

  const toggleTrail = () => {
    setProgress((prev) => {
      const updated = { ...prev, showTrail: !prev.showTrail };
      saveProgress(updated);
      return updated;
    });
  };

  const handleUpdatePlayerName = (name: string) => {
    setProgress((prev) => {
      const updated = { ...prev, playerName: name };
      saveProgress(updated);
      return updated;
    });
  };

  const handlePrimaryHeaderCta = () => {
    if (activeTab !== 'play' || gameState === 'TITLE_MENU') {
      startOrResetLevel(progress.currentLevel);
    } else if (gameState === 'PLAYING') {
      setGameState('PAUSED');
    } else if (gameState === 'PAUSED') {
      setGameState('PLAYING');
    } else {
      startOrResetLevel(Math.min(MAX_LEVEL, activeLevel + 1));
    }
  };

  const headerCtaLabel =
    activeTab !== 'play' || gameState === 'TITLE_MENU'
      ? `Play Level ${progress.currentLevel}`
      : gameState === 'PLAYING'
      ? 'Pause'
      : gameState === 'PAUSED'
      ? 'Resume'
      : 'Next Level';

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 transition-colors duration-500"
      style={{ background: theme.backdropStyle }}
    >
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-white/10 bg-slate-950/45 backdrop-blur-md">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            onClick={() => {
              setActiveTab('play');
              setGameState('TITLE_MENU');
            }}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Solok Maze
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 text-sm font-medium"
          >
            <button
              onClick={() => setActiveTab('play')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'play'
                  ? 'text-white underline underline-offset-8 decoration-amber-400 decoration-2'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Play
            </button>
            <button
              onClick={() => setActiveTab('levels')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'levels'
                  ? 'text-white underline underline-offset-8 decoration-amber-400 decoration-2'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Levels
            </button>
            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'leaderboard'
                  ? 'text-white underline underline-offset-8 decoration-amber-400 decoration-2'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Leaderboard
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              onClick={handlePrimaryHeaderCta}
              className="px-4 py-2 text-xs sm:text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {headerCtaLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'levels' && (
          <LevelSelectView
            progress={progress}
            onSelectLevel={(lvl) => startOrResetLevel(lvl)}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            progress={progress}
            isInstantGames={isInstantGames}
            onUpdatePlayerName={handleUpdatePlayerName}
          />
        )}

        {activeTab === 'play' && gameState === 'TITLE_MENU' && (
          <TitleScreen
            progress={progress}
            theme={theme}
            onStartLevel={(lvl) => startOrResetLevel(lvl)}
            onOpenLevels={() => setActiveTab('levels')}
          />
        )}

        {activeTab === 'play' && gameState !== 'TITLE_MENU' && (
          <section className="mx-auto max-w-[1160px] px-4 sm:px-6 py-6 lg:py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Dominant Anchor: Maze Canvas */}
              <div className="lg:col-span-7 flex flex-col items-center">
                <div className="relative w-full max-w-[640px]">
                  <MazeCanvas
                    maze={maze}
                    player={player}
                    visitedSet={visitedSet}
                    hintPath={hintPath}
                    theme={theme}
                    showTrail={progress.showTrail}
                    isPaused={gameState !== 'PLAYING'}
                    onStepDirection={attemptMove}
                  />

                  {/* Pause Overlay */}
                  {gameState === 'PAUSED' && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-slate-950/80 backdrop-blur-sm p-6">
                      <div className="w-full max-w-xs p-6 rounded-xl bg-slate-900 border border-white/15 text-center shadow-2xl">
                        <h2 className="text-xl font-semibold text-white">
                          Game Paused
                        </h2>
                        <p className="mt-1 text-sm text-slate-400 font-mono-num">
                          Level {maze.level} · {formatTimer(elapsedMs)}
                        </p>
                        <div className="mt-6 flex flex-col gap-2.5">
                          <button
                            onClick={() => setGameState('PLAYING')}
                            className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer"
                          >
                            <Play className="w-4 h-4" />
                            <span>Resume</span>
                          </button>
                          <button
                            onClick={() => startOrResetLevel(maze.level)}
                            className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-medium bg-slate-800 text-slate-100 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>Restart Level</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Round Summary Modal */}
                  {gameState === 'ROUND_SUMMARY' && roundResult && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-slate-950/85 backdrop-blur-sm p-4">
                      <div className="w-full max-w-sm p-6 rounded-xl bg-slate-900 border border-white/15 text-center shadow-2xl">
                        <p className="text-xs font-medium text-emerald-400">
                          Level {maze.level} Complete
                        </p>
                        <h2 className="mt-1 text-2xl font-bold text-white">
                          Maze Cleared
                        </h2>

                        <div
                          className="mt-4 flex items-center justify-center gap-2"
                          aria-label={`${roundResult.stars} out of 3 stars`}
                        >
                          {[1, 2, 3].map((idx) => (
                            <Star
                              key={idx}
                              className={`w-7 h-7 ${
                                idx <= roundResult.stars
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-700'
                              }`}
                            />
                          ))}
                        </div>

                        <div className="mt-5 grid grid-cols-3 gap-3 py-3.5 border-y border-white/10 text-center">
                          <div>
                            <div className="text-xs text-slate-400">Time</div>
                            <div className="mt-0.5 text-sm font-semibold text-white font-mono-num">
                              {formatTimer(roundResult.timeMs)}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-400">Steps</div>
                            <div className="mt-0.5 text-sm font-semibold text-white font-mono-num">
                              {roundResult.steps}/{maze.optimalSteps}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-400">Score</div>
                            <div className="mt-0.5 text-sm font-semibold text-amber-400 font-mono-num">
                              +{roundResult.pointsEarned}
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 flex items-center gap-3">
                          <button
                            onClick={() => startOrResetLevel(maze.level)}
                            className="flex-1 px-4 py-2.5 text-sm font-medium bg-slate-800 text-slate-100 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Play Again
                          </button>
                          <button
                            onClick={() =>
                              startOrResetLevel(
                                Math.min(MAX_LEVEL, maze.level + 1)
                              )
                            }
                            className="flex-1 px-4 py-2.5 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Next Level
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Side HUD & Controls */}
              <aside className="lg:col-span-5 flex flex-col gap-5">
                {/* Level & Biome Info */}
                <div className="p-5 rounded-xl bg-slate-900/80 border border-white/10">
                  <div className="flex items-baseline justify-between gap-4">
                    <h1 className="text-2xl font-bold text-white font-mono-num">
                      Level {maze.level}
                    </h1>
                    <span className="text-xs text-slate-400 font-mono-num">
                      {maze.difficulty} · {maze.cols}×{maze.rows}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-400">
                    {theme.name} — {theme.subtitle}
                  </p>

                  {/* Live HUD Meters */}
                  <div className="mt-5 grid grid-cols-3 gap-3 pt-4 border-t border-white/10">
                    <div>
                      <div className="text-xs text-slate-400">Time</div>
                      <div className="mt-1 text-lg font-semibold text-white font-mono-num">
                        {formatTimer(elapsedMs)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Steps</div>
                      <div className="mt-1 text-lg font-semibold text-white font-mono-num">
                        {steps}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Par</div>
                      <div className="mt-1 text-lg font-semibold text-emerald-400 font-mono-num">
                        {maze.optimalSteps}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="p-5 rounded-xl bg-slate-900/80 border border-white/10">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={triggerHint}
                      disabled={gameState !== 'PLAYING'}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-800 text-slate-100 rounded-lg hover:bg-slate-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Lightbulb className="w-4 h-4 text-amber-400" />
                      <span>Hint ({hintsUsed})</span>
                    </button>

                    <button
                      onClick={() => startOrResetLevel(maze.level)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-800 text-slate-100 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-slate-300" />
                      <span>Reset</span>
                    </button>

                    <button
                      onClick={toggleSound}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-800 text-slate-100 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {progress.soundEnabled ? (
                        <>
                          <Volume2 className="w-4 h-4 text-emerald-400" />
                          <span>Sound On</span>
                        </>
                      ) : (
                        <>
                          <VolumeX className="w-4 h-4 text-slate-400" />
                          <span>Sound Off</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={toggleTrail}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-slate-800 text-slate-100 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {progress.showTrail ? (
                        <>
                          <Eye className="w-4 h-4 text-sky-400" />
                          <span>Trail On</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-4 h-4 text-slate-400" />
                          <span>Trail Off</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Directional Pad for mouse/touch */}
                  <div className="mt-5 pt-5 border-t border-white/10 flex flex-col items-center">
                    <div className="grid grid-cols-3 gap-2 w-44">
                      <div />
                      <button
                        onClick={() => attemptMove(0, -1)}
                        aria-label="Move Up"
                        className="flex items-center justify-center h-11 rounded-lg bg-slate-800 border border-white/10 hover:bg-slate-700 active:scale-95 transition-transform cursor-pointer"
                      >
                        <ArrowUp className="w-5 h-5" />
                      </button>
                      <div />
                      <button
                        onClick={() => attemptMove(-1, 0)}
                        aria-label="Move Left"
                        className="flex items-center justify-center h-11 rounded-lg bg-slate-800 border border-white/10 hover:bg-slate-700 active:scale-95 transition-transform cursor-pointer"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() =>
                          setGameState((s) =>
                            s === 'PLAYING' ? 'PAUSED' : 'PLAYING'
                          )
                        }
                        aria-label={gameState === 'PLAYING' ? 'Pause' : 'Play'}
                        className="flex items-center justify-center h-11 rounded-lg bg-slate-950/70 border border-white/10 hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        {gameState === 'PLAYING' ? (
                          <Pause className="w-4 h-4 text-slate-300" />
                        ) : (
                          <Play className="w-4 h-4 text-amber-400" />
                        )}
                      </button>
                      <button
                        onClick={() => attemptMove(1, 0)}
                        aria-label="Move Right"
                        className="flex items-center justify-center h-11 rounded-lg bg-slate-800 border border-white/10 hover:bg-slate-700 active:scale-95 transition-transform cursor-pointer"
                      >
                        <ArrowRight className="w-5 h-5" />
                      </button>
                      <div />
                      <button
                        onClick={() => attemptMove(0, 1)}
                        aria-label="Move Down"
                        className="flex items-center justify-center h-11 rounded-lg bg-slate-800 border border-white/10 hover:bg-slate-700 active:scale-95 transition-transform cursor-pointer"
                      >
                        <ArrowDown className="w-5 h-5" />
                      </button>
                      <div />
                    </div>
                    <p className="mt-3 text-xs text-slate-400 text-center">
                      Drag on board, use Arrow Keys / WASD, or tap D-pad
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/10 py-4 px-4 sm:px-6 text-center text-xs text-slate-500">
        Solok Maze · Solok Studio
      </footer>
    </div>
  );
}

export default App;
