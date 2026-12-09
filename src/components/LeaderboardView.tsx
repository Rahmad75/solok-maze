import React, { useState } from 'react';
import { Award, Check, Pencil } from 'lucide-react';
import { buildLeaderboard, countTotalStars } from '../services/instantGames';
import { PlayerProgress } from '../types/game';

interface LeaderboardViewProps {
  progress: PlayerProgress;
  isInstantGames: boolean;
  onUpdatePlayerName: (name: string) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  progress,
  isInstantGames,
  onUpdatePlayerName,
}) => {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(progress.playerName);

  const entries = buildLeaderboard(progress);
  const userRank = entries.findIndex((e) => e.isCurrentUser) + 1;
  const clearedCount = Object.keys(progress.completedLevels).length;
  const totalStars = countTotalStars(progress);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim().slice(0, 24) || 'You';
    onUpdatePlayerName(cleaned);
    setDraftName(cleaned);
    setEditing(false);
  };

  return (
    <section className="mx-auto max-w-[960px] px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Leaderboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            {isInstantGames
              ? 'Connected to Instant Games player standings.'
              : 'Local player standings persisted on this device.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {editing ? (
            <form onSubmit={handleSaveName} className="flex items-center gap-2">
              <label htmlFor="player-name-input" className="sr-only">
                Player display name
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={24}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                autoFocus
                className="w-40 px-3 py-1.5 text-sm bg-slate-900 border border-amber-400/70 rounded-lg text-slate-100 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save</span>
              </button>
            </form>
          ) : (
            <button
              onClick={() => {
                setDraftName(progress.playerName);
                setEditing(true);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-slate-900 border border-white/10 rounded-lg text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-slate-400" />
              <span>Name: {progress.playerName}</span>
            </button>
          )}
        </div>
      </div>

      {/* Player summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="p-4 rounded-xl bg-slate-900/80 border border-white/10">
          <div className="text-xs text-slate-400">Current Rank</div>
          <div className="mt-1 text-2xl font-semibold text-white font-mono-num">
            #{userRank}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/80 border border-white/10">
          <div className="text-xs text-slate-400">Total Score</div>
          <div className="mt-1 text-2xl font-semibold text-amber-400 font-mono-num">
            {progress.totalScore.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/80 border border-white/10">
          <div className="text-xs text-slate-400">Levels Cleared</div>
          <div className="mt-1 text-2xl font-semibold text-white font-mono-num">
            {clearedCount}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/80 border border-white/10">
          <div className="text-xs text-slate-400">Total Stars</div>
          <div className="mt-1 text-2xl font-semibold text-white font-mono-num">
            {totalStars}
          </div>
        </div>
      </div>

      {/* Standings table */}
      <div className="rounded-xl border border-white/10 bg-slate-900/75 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                <th className="py-3.5 px-4 w-16">Rank</th>
                <th className="py-3.5 px-4">Player</th>
                <th className="py-3.5 px-4 text-right">Levels</th>
                <th className="py-3.5 px-4 text-right">Stars</th>
                <th className="py-3.5 px-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                return (
                  <tr
                    key={entry.id}
                    className={
                      entry.isCurrentUser
                        ? 'bg-amber-500/10 text-white font-medium'
                        : 'text-slate-300 hover:bg-white/[0.02]'
                    }
                  >
                    <td className="py-3.5 px-4 font-mono-num">
                      <span className="inline-flex items-center gap-1.5">
                        {rank <= 3 && (
                          <Award
                            className={`w-4 h-4 ${
                              rank === 1
                                ? 'text-amber-400'
                                : rank === 2
                                ? 'text-slate-300'
                                : 'text-amber-600'
                            }`}
                          />
                        )}
                        <span>{rank}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span>{entry.name}</span>
                      {entry.isCurrentUser && (
                        <span className="ml-2 text-xs text-amber-400">
                          (You)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num">
                      {entry.levelsCleared}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num">
                      {entry.stars}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-white">
                      {entry.score.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
