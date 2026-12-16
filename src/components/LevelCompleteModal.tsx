import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Copy,
  Gift,
  Share2,
  Star,
  Tv,
} from 'lucide-react';
import {
  buildLeaderboard,
  detectPlatform,
  loadFastLeaderboard,
  preloadGDRewarded,
  shareViaFBInstant,
  tryNativeFBInterstitial,
  tryNativeFBRewarded,
  tryNativeGDInterstitial,
  tryNativeGDRewarded,
} from '../services/instantGames';
import { LeaderboardEntry, PlayerProgress } from '../types/game';

interface LevelCompleteModalProps {
  level: number;
  stars: 1 | 2 | 3;
  levelPoints: number;
  streakBonus: number;
  pointsEarned: number;
  timeFormatted: string;
  steps: number;
  optimalSteps: number;
  progress: PlayerProgress;
  shouldShowInterstitial: boolean;
  onClaimBonusX2: () => void;
  onAdvanceNext: () => void;
}

const SHARE_BASE_URL = 'https://solok-maze.vercel.app/';

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  level,
  stars,
  levelPoints,
  streakBonus,
  pointsEarned,
  timeFormatted,
  steps,
  optimalSteps,
  progress,
  shouldShowInterstitial,
  onClaimBonusX2,
  onAdvanceNext,
}) => {
  const [loadingLb, setLoadingLb] = useState(true);
  const [topEntries, setTopEntries] = useState<LeaderboardEntry[]>(() =>
    buildLeaderboard(progress, 'weekly').slice(0, 5)
  );
  const [myRank, setMyRank] = useState<number>(() => {
    const all = buildLeaderboard(progress, 'weekly');
    return Math.max(1, all.findIndex((e) => e.isCurrentUser) + 1);
  });

  const [bonusClaimed, setBonusClaimed] = useState(false);
  const [adModal, setAdModal] = useState<
    null | { type: 'interstitial' | 'rewarded'; secondsLeft: number }
  >(null);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const platform = detectPlatform();

  // Fast Season Mingguan leaderboard load (max 2 seconds)
  useEffect(() => {
    let active = true;
    setLoadingLb(true);
    if (platform === 'gamedistribution') {
      preloadGDRewarded();
    }
    const guardTimer = window.setTimeout(() => {
      if (active) setLoadingLb(false);
    }, 2000);

    loadFastLeaderboard(progress, 'weekly').then(({ entries, myRank: rank }) => {
      if (!active) return;
      window.clearTimeout(guardTimer);
      setTopEntries(entries.slice(0, 5));
      setMyRank(rank);
      setLoadingLb(false);
    });

    return () => {
      active = false;
      window.clearTimeout(guardTimer);
    };
  }, [progress, platform]);

  // Ad countdown ticker for fallback Interstitial / Rewarded UI
  useEffect(() => {
    if (!adModal || adModal.secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setAdModal((prev) =>
        prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : null
      );
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [adModal]);

  // Auto-advance when fallback Interstitial hits 0
  useEffect(() => {
    if (adModal?.type === 'interstitial' && adModal.secondsLeft === 0) {
      setAdModal(null);
      onAdvanceNext();
    }
  }, [adModal, onAdvanceNext]);

  const handleLanjutClick = async () => {
    if (!shouldShowInterstitial) {
      onAdvanceNext();
      return;
    }

    if (platform === 'facebook') {
      const shownNative = await tryNativeFBInterstitial();
      if (shownNative) {
        onAdvanceNext();
        return;
      }
    }

    if (platform === 'gamedistribution') {
      const shownNative = await tryNativeGDInterstitial();
      if (shownNative) {
        onAdvanceNext();
        return;
      }
    }

    setAdModal({ type: 'interstitial', secondsLeft: 3 });
  };

  const handleBonusClick = async () => {
    if (bonusClaimed) return;

    if (platform === 'facebook') {
      const shownNative = await tryNativeFBRewarded();
      if (shownNative) {
        setBonusClaimed(true);
        onClaimBonusX2();
        return;
      }
    }

    if (platform === 'gamedistribution') {
      const status = await tryNativeGDRewarded();
      if (status === 'completed') {
        setBonusClaimed(true);
        onClaimBonusX2();
        return;
      }
      if (status === 'cancelled') {
        return;
      }
    }

    setAdModal({ type: 'rewarded', secondsLeft: 5 });
  };

  const handleCompleteRewarded = () => {
    if (adModal?.type !== 'rewarded' || adModal.secondsLeft > 0) return;
    setAdModal(null);
    setBonusClaimed(true);
    onClaimBonusX2();
  };

  const shareText = `Aku baru menyelesaikan Level ${level} di Solok Maze dengan skor Season ${progress.weeklyScore.toLocaleString()} (Rank #${myRank})! Ayo coba kalahin skorku:`;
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
      const shared = await shareViaFBInstant(
        level,
        progress.weeklyScore,
        myRank
      );
      if (shared) return;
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
      // Ignore clipboard errors
    }
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-4 overflow-y-auto">
      <div className="w-full max-w-md my-auto p-5 sm:p-6 rounded-xl bg-slate-900 border border-white/15 text-center">
        <p className="text-xs font-medium text-emerald-400">
          Level {level} Selesai · Streak {progress.streak}x
        </p>
        <h2 className="mt-1 text-xl sm:text-2xl font-bold text-white">
          Leaderboard Season
        </h2>

        {/* Stars */}
        <div
          className="mt-2.5 flex items-center justify-center gap-1.5"
          aria-label={`${stars} dari 3 bintang`}
        >
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              className={`w-6 h-6 ${
                idx <= stars
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Formula breakdown */}
        <p className="mt-2 text-[11px] text-slate-400 font-mono-num">
          Poin Level ({levelPoints}) + Streak ({streakBonus})
          {bonusClaimed ? ` × 2 = +${pointsEarned * 2}` : ` = +${pointsEarned}`}
        </p>

        {/* My Score, My Time, My Rank */}
        <div className="mt-3 grid grid-cols-3 gap-2.5 py-3 border-y border-white/10 text-center">
          <div>
            <div className="text-[11px] text-slate-400">Skor Saya</div>
            <div className="mt-0.5 text-sm font-semibold text-amber-400 font-mono-num">
              {progress.weeklyScore.toLocaleString()}
            </div>
            <div className="text-[11px] text-emerald-400 font-mono-num">
              +{bonusClaimed ? pointsEarned * 2 : pointsEarned}
              {bonusClaimed ? ' (x2)' : ''}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Waktu Saya</div>
            <div className="mt-0.5 text-sm font-semibold text-white font-mono-num">
              {timeFormatted}
            </div>
            <div className="text-[11px] text-slate-400 font-mono-num">
              {steps}/{optimalSteps} step
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Rank Saya</div>
            <div className="mt-0.5 text-sm font-semibold text-white font-mono-num">
              #{myRank}
            </div>
            <div className="text-[11px] text-slate-400">Mingguan</div>
          </div>
        </div>

        {/* Top 5 Leaderboard */}
        <div className="mt-4 text-left">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-medium text-slate-200">
              Top 5 Season Mingguan (Lokal + Global)
            </span>
            {loadingLb && <span className="text-amber-400">Memuat...</span>}
          </div>

          <div className="rounded-lg border border-white/10 bg-slate-950/60 divide-y divide-white/5 overflow-hidden">
            {topEntries.map((entry, idx) => {
              const rank = idx + 1;
              return (
                <div
                  key={`${entry.id}-${idx}`}
                  className={`flex items-center justify-between px-3 py-2 text-xs ${
                    entry.isCurrentUser
                      ? 'bg-amber-500/15 text-white font-semibold'
                      : 'text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 font-mono-num text-slate-400 shrink-0 inline-flex items-center gap-1">
                      {rank === 1 ? (
                        <Award className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <span>#{rank}</span>
                      )}
                    </span>
                    <span className="truncate">
                      {entry.name}
                      {entry.isCurrentUser ? ' (Kamu)' : ''}
                    </span>
                  </div>
                  <span className="font-mono-num text-white shrink-0 ml-2">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3 Action Buttons: Lanjut, Bonus x2, Share */}
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            onClick={handleLanjutClick}
            className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Lanjut ke Level Berikutnya</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleBonusClick}
              disabled={bonusClaimed}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                bonusClaimed
                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-default'
                  : 'bg-slate-800 border border-white/10 text-slate-100 hover:bg-slate-700 cursor-pointer'
              }`}
            >
              <Gift className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{bonusClaimed ? 'Bonus x2 Diklaim' : 'Bonus Poin x2'}</span>
            </button>

            <button
              onClick={handleShareClick}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-medium bg-slate-800 border border-white/10 text-slate-100 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Pamerin Skor</span>
            </button>
          </div>
        </div>

        {/* Web / Fallback Share Options */}
        {showShareOptions && (
          <div className="mt-3 p-3 rounded-lg bg-slate-950/80 border border-white/10 flex flex-wrap items-center justify-center gap-2">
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
        )}
      </div>

      {/* Interstitial / Rewarded Ad Overlay (Fallback for Web / Non-FB placement) */}
      {adModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-4">
          <div className="w-full max-w-sm p-6 rounded-xl bg-slate-900 border border-white/15 text-center">
            <div className="mx-auto w-10 h-10 rounded-full bg-amber-500/15 flex items-center justify-center mb-3">
              <Tv className="w-5 h-5 text-amber-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">
              {adModal.type === 'interstitial'
                ? 'Iklan Interstitial'
                : 'Iklan Rewarded (Bonus x2)'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-400">
              {adModal.type === 'interstitial'
                ? 'Menyiapkan level berikutnya...'
                : 'Tonton sampai selesai untuk menggandakan poin level ini.'}
            </p>

            <div className="mt-5 py-3 px-4 rounded-lg bg-slate-950/70 border border-white/10 font-mono-num text-xl font-bold text-amber-400">
              {adModal.secondsLeft > 0 ? `${adModal.secondsLeft}d` : 'Selesai'}
            </div>

            {adModal.type === 'rewarded' && (
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  onClick={() => setAdModal(null)}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  onClick={handleCompleteRewarded}
                  disabled={adModal.secondsLeft > 0}
                  className="flex-1 px-4 py-2 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                >
                  Klaim x2
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
