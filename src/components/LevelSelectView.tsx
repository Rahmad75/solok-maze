import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { getLevelConfig, MAX_LEVEL } from '../engine/mazeGenerator';
import { getThemeForLevel } from '../engine/themes';
import { DifficultyTier, PlayerProgress } from '../types/game';

interface LevelSelectViewProps {
  progress: PlayerProgress;
  onSelectLevel: (level: number) => void;
}

const TIER_RANGES: Record<
  DifficultyTier,
  { start: number; end: number; grid: string }
> = {
  Easy: { start: 1, end: 400, grid: '9×9 – 13×13' },
  Medium: { start: 401, end: 1200, grid: '15×15 – 19×19' },
  Hard: { start: 1201, end: 2200, grid: '21×21 – 25×25' },
  Expert: { start: 2201, end: MAX_LEVEL, grid: '27×27 – 31×31' },
};

const PAGE_SIZE = 40;

export const LevelSelectView: React.FC<LevelSelectViewProps> = ({
  progress,
  onSelectLevel,
}) => {
  const initialTier = getLevelConfig(progress.currentLevel).difficulty;
  const [selectedTier, setSelectedTier] = useState<DifficultyTier>(initialTier);
  const [page, setPage] = useState<number>(() => {
    const tierStart = TIER_RANGES[initialTier].start;
    return Math.floor(Math.max(0, progress.currentLevel - tierStart) / PAGE_SIZE);
  });
  const [jumpInput, setJumpInput] = useState<string>('');

  const range = TIER_RANGES[selectedTier];
  const totalInTier = range.end - range.start + 1;
  const totalPages = Math.ceil(totalInTier / PAGE_SIZE);

  const levels = useMemo(() => {
    const startLvl = range.start + page * PAGE_SIZE;
    const endLvl = Math.min(range.end, startLvl + PAGE_SIZE - 1);
    const list: number[] = [];
    for (let i = startLvl; i <= endLvl; i++) {
      list.push(i);
    }
    return list;
  }, [range.start, range.end, page]);

  const handleTierChange = (tier: DifficultyTier) => {
    setSelectedTier(tier);
    setPage(0);
  };

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(jumpInput, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= MAX_LEVEL) {
      onSelectLevel(parsed);
    }
  };

  return (
    <section className="mx-auto max-w-[1160px] px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Select a Level
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            3,000 deterministic mazes across four difficulty tiers with rotating biome palettes.
          </p>
        </div>

        <form onSubmit={handleJump} className="flex items-center gap-2 shrink-0">
          <label htmlFor="jump-level-input" className="sr-only">
            Jump to level number
          </label>
          <input
            id="jump-level-input"
            type="number"
            min={1}
            max={MAX_LEVEL}
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            placeholder="Level 1 – 3000"
            className="w-36 px-3 py-2 text-sm bg-slate-900/90 border border-slate-700/80 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 font-mono-num"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Go
          </button>
        </form>
      </div>

      {/* Tier segmented tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div
          role="tablist"
          aria-label="Difficulty tiers"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-900/90 border border-white/10 rounded-lg"
        >
          {(Object.keys(TIER_RANGES) as DifficultyTier[]).map((tier) => {
            const active = selectedTier === tier;
            return (
              <button
                key={tier}
                role="tab"
                aria-selected={active}
                onClick={() => handleTierChange(tier)}
                className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tier}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono-num">
          <span>
            Levels {range.start}–{range.end}
          </span>
          <span aria-hidden="true">·</span>
          <span>Grid {range.grid}</span>
        </div>
      </div>

      {/* Level grid */}
      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-3 my-6">
        {levels.map((lvl) => {
          const record = progress.completedLevels[lvl];
          const isCurrent = progress.currentLevel === lvl;
          const biome = getThemeForLevel(lvl);

          return (
            <button
              key={lvl}
              onClick={() => onSelectLevel(lvl)}
              className={`group relative flex flex-col items-center justify-between p-3 min-h-[76px] rounded-lg border text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer ${
                isCurrent
                  ? 'bg-slate-800/95 border-amber-400/80 text-white'
                  : record
                  ? 'bg-slate-900/90 border-emerald-500/40 text-slate-100 hover:border-emerald-400/70'
                  : 'bg-slate-900/60 border-white/10 text-slate-300 hover:border-white/25 hover:bg-slate-800/70'
              }`}
            >
              <span
                className="w-full h-1 rounded-full mb-1.5 opacity-80"
                style={{ backgroundColor: biome.accentHex }}
                aria-hidden="true"
              />
              <span className="font-mono-num text-sm font-semibold">
                {lvl}
              </span>
              <div className="flex items-center gap-0.5 mt-1.5 h-3.5">
                {[1, 2, 3].map((starIdx) => {
                  const filled = record && record.stars >= starIdx;
                  return (
                    <Star
                      key={starIdx}
                      className={`w-3 h-3 ${
                        filled
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-700'
                      }`}
                    />
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between pt-4 border-t border-white/10">
        <p className="text-xs text-slate-400 font-mono-num">
          Page {page + 1} of {totalPages}
        </p>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-slate-900 border border-white/10 rounded-lg text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-slate-900 border border-white/10 rounded-lg text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
