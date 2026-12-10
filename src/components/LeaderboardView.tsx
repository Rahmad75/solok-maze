import React, { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Check,
  Copy,
  Pencil,
  Play,
  Share2,
} from 'lucide-react';
import {
  buildLeaderboard,
  countTotalStars,
  detectPlatform,
  getPeriodScore,
  getRankDeltaInfo,
  getWeeklyResetCountdown,
  shareViaFBInstant,
} from '../services/instantGames';
import { LeaderboardPeriod, PlayerProgress } from '../types/game';

interface LeaderboardViewProps {
  progress: PlayerProgress;
  isInstantGames: boolean;
  onUpdatePlayerName: (name: string) => void;
  onReclaimRank: () => void;
}

const PERIOD_TABS: Array<{ id: LeaderboardPeriod; label: string }> = [
  { id: 'daily', label: 'Harian' },
  { id: 'weekly', label: 'Mingguan' },
  { id: 'all_time', label: 'All-Time' },
];

const SHARE_BASE_URL = 'https://solok-maze.vercel.app/';

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  progress,
  isInstantGames,
  onUpdatePlayerName,
  onReclaimRank,
}) => {
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(progress.playerName);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  // Real-time tick so rival progression updates live
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 10000);
    return () => window.clearInterval(timer);
  }, []);

  const entries = buildLeaderboard(progress, period, nowMs);
  const weeklyEntries = buildLeaderboard(progress, 'weekly', nowMs);
  const weeklyRankInfo = getRankDeltaInfo(progress, weeklyEntries);

  const userRank = entries.findIndex((e) => e.isCurrentUser) + 1;
  const activeScore = getPeriodScore(progress, period);
  const clearedCount = Object.keys(progress.completedLevels).length;
  const totalStars = countTotalStars(progress);
  const resetCountdown = getWeeklyResetCountdown(nowMs);
  const platform = detectPlatform();

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim().slice(0, 24) || 'You';
    onUpdatePlayerName(cleaned);
    setDraftName(cleaned);
    setEditing(false);
  };

  const shareText = `Skor Season Mingguan saya di Solok Maze: ${progress.weeklyScore.toLocaleString()} (Rank #${weeklyRankInfo.currentRank})! Ayo adu cepat selesaikan labirin:`;
  const telegramShareHref = `https://t.me/share/url?url=${encodeURIComponent(
    SHARE_BASE_URL
  )}&text=${encodeURIComponent(shareText)}`;
  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `${shareText} ${SHARE_BASE_URL}`
  )}`;
  const facebookShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    SHARE_BASE_URL
  )}&quote=${encodeURIComponent(shareText)}`;

  const handleShareClick = async () => {
    if (platform === 'facebook') {
      const ok = await shareViaFBInstant(
        progress.currentLevel,
        progress.weeklyScore,
        weeklyRankInfo.currentRank
      );
      if (ok) return;
    }
    if (platform === 'telegram' && window.Telegram?.WebApp?.openTelegramLink) {
      window.Telegram.WebApp.openTelegramLink(telegramShareHref);
      return;
    }
    setShowShareOptions((prev) => !prev);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${SHARE_BASE_URL}`);
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 2200);
  };

  const periodSubtitle =
    period === 'daily'
      ? 'Reset setiap hari pukul 00:00 WIB'
      : period === 'weekly'
      ? `Season Mingguan · Reset Senin 00:00 WIB (${resetCountdown} lagi)`
      : 'Skor permanen All-Time · Tidak pernah di-reset';

  const periodScoreLabel =
    period === 'daily'
      ? 'Skor Harian'
      : period === 'weekly'
      ? 'Skor Season'
      : 'Skor All-Time';

  return (
    <section className="mx-auto max-w-[960px] px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Leaderboard Live
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            {isInstantGames
              ? 'Peringkat langsung Instant Games · '
              : 'Peringkat real-time Solok Studio · '}
            {periodSubtitle}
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

      {/* 3 Tabs: Harian / Mingguan / All-Time */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div
          role="tablist"
          aria-label="Periode Leaderboard"
          className="inline-flex items-center gap-1 p-1 bg-slate-900/90 border border-white/10 rounded-lg"
        >
          {PERIOD_TABS.map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                onClick={() => setPeriod(tab.id)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-400 font-mono-num">
          All-Time: {progress.totalScore.toLocaleString()} · Streak: {progress.streak}x
        </div>
      </div>

      {/* Live Rank Status Banner + Rebut Rank & Share */}
      <div className="mb-6 p-4 sm:p-5 rounded-xl bg-slate-900/85 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {weeklyRankInfo.direction === 'down' ? (
            <ArrowDownRight className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <ArrowUpRight className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div>
            {weeklyRankInfo.direction === 'down' ? (
              <>
                <p className="text-sm font-semibold text-rose-300">
                  Rank kamu turun {weeklyRankInfo.delta} posisi (#
                  {weeklyRankInfo.previousRank} ke #{weeklyRankInfo.currentRank}
                  )!
                </p>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                  Kamu disalip oleh{' '}
                  <strong className="text-white">
                    {weeklyRankInfo.overtakerName ?? 'pemain lain'}
                  </strong>{' '}
                  di Season Mingguan. Main sekarang untuk merebut kembali rank kamu.
                </p>
              </>
            ) : weeklyRankInfo.direction === 'up' ? (
              <>
                <p className="text-sm font-semibold text-emerald-300">
                  Rank kamu naik {weeklyRankInfo.delta} posisi ke #
                  {weeklyRankInfo.currentRank}!
                </p>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                  {weeklyRankInfo.nextTargetName
                    ? `Butuh ${weeklyRankInfo.pointsToOvertake.toLocaleString()} poin lagi untuk menyalip ${weeklyRankInfo.nextTargetName}.`
                    : 'Kamu memimpin peringkat teratas Season Mingguan!'}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-white">
                  Posisi Season Mingguan kamu: Rank #{weeklyRankInfo.currentRank}
                </p>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                  {weeklyRankInfo.nextTargetName
                    ? `Pemain lain terus menambah poin. Butuh ${weeklyRankInfo.pointsToOvertake.toLocaleString()} poin lagi untuk menyalip ${weeklyRankInfo.nextTargetName}.`
                    : 'Kamu berada di peringkat #1! Pertahankan streak kamu.'}
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={onReclaimRank}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Rebut Rank</span>
          </button>

          <button
            onClick={handleShareClick}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-slate-800 border border-white/10 text-slate-100 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-sky-400" />
            <span>Share</span>
          </button>
        </div>
      </div>

      {showShareOptions && (
        <div className="mb-6 p-3 rounded-xl bg-slate-900/90 border border-white/10 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-300">
            Bagikan peringkat &amp; skor Season kamu:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 text-slate-100 rounded-md hover:bg-slate-700 cursor-pointer"
            >
              {copiedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Link Disalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-300" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
            <a
              href={whatsappShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-md hover:bg-emerald-500"
            >
              WhatsApp
            </a>
            <a
              href={facebookShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium bg-sky-600 text-white rounded-md hover:bg-sky-500"
            >
              Facebook
            </a>
            <a
              href={telegramShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium bg-slate-700 text-white rounded-md hover:bg-slate-600"
            >
              Telegram
            </a>
          </div>
        </div>
      )}

      {/* Player summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-xl bg-slate-900/80 border border-white/10">
          <div className="text-xs text-slate-400">Rank ({PERIOD_TABS.find((t) => t.id === period)?.label})</div>
          <div className="mt-1 text-2xl font-semibold text-white font-mono-num">
            #{userRank}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/80 border border-white/10">
          <div className="text-xs text-slate-400">{periodScoreLabel}</div>
          <div className="mt-1 text-2xl font-semibold text-amber-400 font-mono-num">
            {activeScore.toLocaleString()}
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
                          (Kamu)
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
