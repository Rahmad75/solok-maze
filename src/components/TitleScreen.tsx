import React from 'react';
import { ArrowRight, Compass, Layers, Trophy } from 'lucide-react';
import { countTotalStars } from '../services/instantGames';
import { BiomeTheme, DifficultyTier, PlayerProgress } from '../types/game';

interface TitleScreenProps {
  progress: PlayerProgress;
  theme: BiomeTheme;
  onStartLevel: (level: number) => void;
  onOpenLevels: () => void;
}

const QUICK_TIERS: Array<{
  tier: DifficultyTier;
  startLevel: number;
  size: string;
}> = [
  { tier: 'Easy', startLevel: 1, size: '9×9 grid' },
  { tier: 'Medium', startLevel: 401, size: '15×15 grid' },
  { tier: 'Hard', startLevel: 1201, size: '21×21 grid' },
  { tier: 'Expert', startLevel: 2201, size: '27×27 grid' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  progress,
  theme,
  onStartLevel,
  onOpenLevels,
}) => {
  const clearedCount = Object.keys(progress.completedLevels).length;
  const totalStars = countTotalStars(progress);

  return (
    <section className="mx-auto max-w-[1160px] px-4 sm:px-6 py-10 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-8">
          <div>
            <p className="text-sm font-medium text-slate-400">
              Solok Studio · Puzzle Collection
            </p>
            <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
              Navigate 3,000 Hand-Seeded Mazes
            </h1>
            <p className="mt-4 text-base text-slate-300 max-w-xl leading-relaxed">
              Guide your beacon from the start corner to the exit diamond across
              shifting atmospheric biomes. Use arrow keys, WASD, or drag directly
              across corridors to chart the shortest route.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => onStartLevel(progress.currentLevel)}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-base font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  {clearedCount > 0
                    ? `Continue Level ${progress.currentLevel}`
                    : 'Start Game'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={onOpenLevels}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-slate-900/90 border border-white/15 text-slate-100 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Browse All Levels</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10">
            <div>
              <div className="text-xs text-slate-400">Current Level</div>
              <div className="mt-1 text-xl font-semibold text-white font-mono-num">
                {progress.currentLevel} / 3,000
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Levels Cleared</div>
              <div className="mt-1 text-xl font-semibold text-white font-mono-num">
                {clearedCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Stars Earned</div>
              <div className="mt-1 text-xl font-semibold text-amber-400 font-mono-num">
                {totalStars}
              </div>
            </div>
          </div>
        </div>

        {/* Right column: quick difficulty jump & how-to-play */}
        <div className="lg:col-span-5 flex flex-col justify-between p-6 rounded-xl bg-slate-900/80 border border-white/10">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Jump by Difficulty
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Start immediately at any complexity tier.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {QUICK_TIERS.map((item) => (
                <button
                  key={item.tier}
                  onClick={() => onStartLevel(item.startLevel)}
                  className="flex flex-col items-start p-3.5 rounded-lg bg-slate-950/60 border border-white/10 hover:border-amber-400/60 hover:bg-slate-800/70 transition-colors text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-white">
                    {item.tier}
                  </span>
                  <span className="mt-1 text-xs text-slate-400 font-mono-num">
                    Lvl {item.startLevel} · {item.size}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/10 space-y-3 text-sm text-slate-300">
            <div className="flex items-start gap-3">
              <Compass className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
              <span>
                Move with <strong className="text-white">Arrow Keys</strong>,{' '}
                <strong className="text-white">WASD</strong>, swipe, or the
                on-screen directional pad.
              </span>
            </div>
            <div className="flex items-start gap-3">
              <Layers className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <span>
                Background biomes rotate automatically every 5 levels (active:{' '}
                <strong className="text-white">{theme.name}</strong>).
              </span>
            </div>
            <div className="flex items-start gap-3">
              <Trophy className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
              <span>
                Earn up to 3 stars per maze by staying near the optimal step par
                without hints.
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
