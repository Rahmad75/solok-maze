import {
  LeaderboardEntry,
  LeaderboardPeriod,
  PlayerProgress,
} from '../types/game';

const STORAGE_KEY = 'solok_maze_progress_v1';
const FB_LEADERBOARD_NAME = 'solok_maze_global';
const FB_INTERSTITIAL_PLACEMENT_ID = '';
const FB_REWARDED_PLACEMENT_ID = '';
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

interface FBAdInstance {
  loadAsync: () => Promise<void>;
  showAsync: () => Promise<void>;
}

interface FBLeaderboardEntry {
  getScore: () => number;
  getRank: () => number;
  getPlayer: () => {
    getID?: () => string;
    getName?: () => string;
  };
}

interface FBLeaderboard {
  setScoreAsync: (score: number, extraData?: string) => Promise<void>;
  getEntriesAsync: (
    count: number,
    offset: number
  ) => Promise<FBLeaderboardEntry[]>;
}

interface FBInstantPlayer {
  getName?: () => string;
  getID?: () => string;
}

interface FBInstantSDK {
  player?: FBInstantPlayer;
  initializeAsync?: () => Promise<void>;
  startGameAsync?: () => Promise<void>;
  setLoadingProgress?: (progress: number) => void;
  getLeaderboardAsync?: (name: string) => Promise<FBLeaderboard>;
  getInterstitialAdAsync?: (placementId: string) => Promise<FBAdInstance>;
  getRewardedVideoAsync?: (placementId: string) => Promise<FBAdInstance>;
  shareAsync?: (payload: {
    intent: 'INVITE' | 'REQUEST' | 'CHALLENGE' | 'SHARE';
    image?: string;
    text: string;
    data?: Record<string, unknown>;
  }) => Promise<void>;
}

interface TelegramWebApp {
  initData?: string;
  openTelegramLink?: (url: string) => void;
}

interface GDOptions {
  gameId: string;
  onEvent?: (event: { name: string; message?: string; status?: string }) => void;
}

interface GDSDK {
  showAd?: (adType?: 'interstitial' | 'rewarded' | 'display') => Promise<void>;
  preloadAd?: (adType: 'interstitial' | 'rewarded') => Promise<void>;
}

declare global {
  interface Window {
    FBInstant?: FBInstantSDK;
    GD_OPTIONS?: GDOptions;
    gdsdk?: GDSDK;
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export type PlatformKind = 'facebook' | 'gamedistribution' | 'telegram' | 'web';

export function getWibDayKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs + WIB_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getWibWeekKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs + WIB_OFFSET_MS);
  const dayOfWeek = d.getUTCDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mondayMs = d.getTime() + diffToMonday * 24 * 60 * 60 * 1000;
  const mon = new Date(mondayMs);
  const y = mon.getUTCFullYear();
  const m = String(mon.getUTCMonth() + 1).padStart(2, '0');
  const day = String(mon.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getWibElapsedMinutes(nowMs: number = Date.now()): {
  minutesToday: number;
  minutesThisWeek: number;
} {
  const d = new Date(nowMs + WIB_OFFSET_MS);
  const minutesToday = d.getUTCHours() * 60 + d.getUTCMinutes();
  const dayOfWeek = d.getUTCDay();
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const minutesThisWeek = daysSinceMonday * 24 * 60 + minutesToday;
  return { minutesToday, minutesThisWeek };
}

export function getWeeklyResetCountdown(nowMs: number = Date.now()): string {
  const d = new Date(nowMs + WIB_OFFSET_MS);
  const dayOfWeek = d.getUTCDay();
  const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
  const nextMondayWib = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate() + daysUntilMonday,
    0,
    0,
    0
  );
  const diffMs = Math.max(0, nextMondayWib - d.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `${days}h ${hours}j ${mins}m`;
  return `${hours}j ${mins}m`;
}

function createDefaultProgress(nowMs: number = Date.now()): PlayerProgress {
  return {
    playerName: 'You',
    currentLevel: 1,
    highestUnlocked: 1,
    totalScore: 0,
    weeklyScore: 0,
    dailyScore: 0,
    weeklyKey: getWibWeekKey(nowMs),
    dailyKey: getWibDayKey(nowMs),
    streak: 0,
    lastPlayedWeeklyRank: null,
    soundEnabled: true,
    showTrail: true,
    completedLevels: {},
  };
}

interface RivalSeed {
  id: string;
  name: string;
  allTimeBase: number;
  weeklyBase: number;
  dailyBase: number;
  ratePerMinute: number;
  levelsCleared: number;
  stars: number;
}

const RIVAL_SEEDS: RivalSeed[] = [
  {
    id: 'r1',
    name: 'Nadia Kartika',
    allTimeBase: 24850,
    weeklyBase: 2100,
    dailyBase: 420,
    ratePerMinute: 1.45,
    levelsCleared: 68,
    stars: 192,
  },
  {
    id: 'r2',
    name: 'Farhan Rizky',
    allTimeBase: 19420,
    weeklyBase: 1650,
    dailyBase: 340,
    ratePerMinute: 1.2,
    levelsCleared: 54,
    stars: 151,
  },
  {
    id: 'r3',
    name: 'Mei-Ling Tan',
    allTimeBase: 15180,
    weeklyBase: 1320,
    dailyBase: 260,
    ratePerMinute: 0.98,
    levelsCleared: 42,
    stars: 118,
  },
  {
    id: 'r4',
    name: 'Lucas Meyer',
    allTimeBase: 11340,
    weeklyBase: 980,
    dailyBase: 190,
    ratePerMinute: 0.82,
    levelsCleared: 33,
    stars: 89,
  },
  {
    id: 'r5',
    name: 'Sari Dewi',
    allTimeBase: 7850,
    weeklyBase: 640,
    dailyBase: 130,
    ratePerMinute: 0.65,
    levelsCleared: 24,
    stars: 65,
  },
  {
    id: 'r6',
    name: 'Jonas Lindqvist',
    allTimeBase: 4920,
    weeklyBase: 410,
    dailyBase: 85,
    ratePerMinute: 0.48,
    levelsCleared: 16,
    stars: 43,
  },
  {
    id: 'r7',
    name: 'Amina Hassan',
    allTimeBase: 2150,
    weeklyBase: 210,
    dailyBase: 40,
    ratePerMinute: 0.34,
    levelsCleared: 8,
    stars: 21,
  },
  {
    id: 'r8',
    name: 'Riko Pratama',
    allTimeBase: 890,
    weeklyBase: 90,
    dailyBase: 15,
    ratePerMinute: 0.22,
    levelsCleared: 3,
    stars: 8,
  },
];

export function normalizeSeasonProgress(
  progress: PlayerProgress,
  nowMs: number = Date.now()
): PlayerProgress {
  const curDay = getWibDayKey(nowMs);
  const curWeek = getWibWeekKey(nowMs);

  let changed = false;
  let next = progress;

  if (progress.dailyKey !== curDay) {
    next = {
      ...next,
      dailyScore: 0,
      dailyKey: curDay,
    };
    changed = true;
  }

  // Only reset Season Mingguan (never delete totalScore / All-Time)
  if (progress.weeklyKey !== curWeek) {
    next = {
      ...next,
      weeklyScore: 0,
      weeklyKey: curWeek,
      lastPlayedWeeklyRank: null,
    };
    changed = true;
  }

  return changed ? next : progress;
}

export function detectPlatform(): PlatformKind {
  if (typeof window === 'undefined') return 'web';
  if (window.FBInstant && window.location.protocol !== 'file:') {
    return 'facebook';
  }
  if (window.GD_OPTIONS || window.gdsdk) {
    return 'gamedistribution';
  }
  if (window.Telegram?.WebApp?.initData) {
    return 'telegram';
  }
  return 'web';
}

export function initInstantBridge(
  onPlayerName?: (name: string) => void
): boolean {
  let hasSdk = false;
  try {
    if (typeof window !== 'undefined' && window.FBInstant) {
      hasSdk = true;
      const fb = window.FBInstant;
      if (fb.initializeAsync) {
        fb.initializeAsync()
          .then(function () {
            try {
              fb.setLoadingProgress?.(100);
              fb.startGameAsync?.()
                ?.then(function () {
                  try {
                    const el = document.getElementById('loading');
                    if (el) el.style.display = 'none';
                    const name = fb.player?.getName?.();
                    if (name && onPlayerName) onPlayerName(name);
                  } catch {
                    // Ignore player read errors
                  }
                })
                .catch(function () {});
            } catch {
              // Ignore startGameAsync errors
            }
          })
          .catch(function () {});
      }
    }
  } catch {
    // Ignore FBInstant errors so game starts directly
  }
  return hasSdk;
}

export function loadProgress(): PlayerProgress {
  const defaults = createDefaultProgress();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const merged: PlayerProgress = {
      ...defaults,
      ...parsed,
      completedLevels: parsed.completedLevels ?? {},
    };
    const normalized = normalizeSeasonProgress(merged);
    if (normalized !== merged) {
      saveProgress(normalized);
    }
    return normalized;
  } catch {
    return defaults;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function countTotalStars(progress: PlayerProgress): number {
  return Object.values(progress.completedLevels).reduce(
    (sum, rec) => sum + rec.stars,
    0
  );
}

export function getPeriodScore(
  progress: PlayerProgress,
  period: LeaderboardPeriod
): number {
  if (period === 'daily') return progress.dailyScore;
  if (period === 'weekly') return progress.weeklyScore;
  return progress.totalScore;
}

export function buildLeaderboard(
  progress: PlayerProgress,
  period: LeaderboardPeriod = 'weekly',
  nowMs: number = Date.now()
): LeaderboardEntry[] {
  const safeProgress = normalizeSeasonProgress(progress, nowMs);
  const clearedCount = Object.keys(safeProgress.completedLevels).length;
  const totalStars = countTotalStars(safeProgress);
  const { minutesToday, minutesThisWeek } = getWibElapsedMinutes(nowMs);

  const rivals: LeaderboardEntry[] = RIVAL_SEEDS.map((r) => {
    let score = 0;
    if (period === 'daily') {
      score = Math.floor(r.dailyBase + minutesToday * r.ratePerMinute);
    } else if (period === 'weekly') {
      score = Math.floor(r.weeklyBase + minutesThisWeek * r.ratePerMinute);
    } else {
      score = Math.floor(r.allTimeBase + minutesThisWeek * r.ratePerMinute);
    }
    return {
      id: r.id,
      name: r.name,
      score,
      levelsCleared: r.levelsCleared,
      stars: r.stars,
    };
  });

  const userEntry: LeaderboardEntry = {
    id: 'local-player',
    name: safeProgress.playerName.trim() || 'You',
    score: getPeriodScore(safeProgress, period),
    levelsCleared: clearedCount,
    stars: totalStars,
    isCurrentUser: true,
  };

  return [...rivals, userEntry].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.levelsCleared - a.levelsCleared;
  });
}

export interface RankDeltaInfo {
  currentRank: number;
  previousRank: number | null;
  delta: number;
  direction: 'up' | 'down' | 'same';
  overtakerName: string | null;
  nextTargetName: string | null;
  pointsToOvertake: number;
}

export function getRankDeltaInfo(
  progress: PlayerProgress,
  entries: LeaderboardEntry[]
): RankDeltaInfo {
  const idx = entries.findIndex((e) => e.isCurrentUser);
  const currentRank = idx >= 0 ? idx + 1 : entries.length;
  const previousRank = progress.lastPlayedWeeklyRank;

  let direction: 'up' | 'down' | 'same' = 'same';
  let delta = 0;
  if (previousRank !== null) {
    if (currentRank > previousRank) {
      direction = 'down';
      delta = currentRank - previousRank;
    } else if (currentRank < previousRank) {
      direction = 'up';
      delta = previousRank - currentRank;
    }
  }

  const entryAbove = idx > 0 ? entries[idx - 1] : null;
  const userScore = idx >= 0 ? entries[idx].score : 0;
  const overtakerName = direction === 'down' && entryAbove ? entryAbove.name : null;
  const nextTargetName = entryAbove ? entryAbove.name : null;
  const pointsToOvertake = entryAbove
    ? Math.max(1, entryAbove.score - userScore + 1)
    : 0;

  return {
    currentRank,
    previousRank,
    delta,
    direction,
    overtakerName,
    nextTargetName,
    pointsToOvertake,
  };
}

/**
 * Loads leaderboard standings in <= 2 seconds.
 * Defaults to Season Mingguan ('weekly') real-time standings.
 */
export async function loadFastLeaderboard(
  progress: PlayerProgress,
  period: LeaderboardPeriod = 'weekly'
): Promise<{ entries: LeaderboardEntry[]; myRank: number }> {
  const localSorted = buildLeaderboard(progress, period);
  const localRank = localSorted.findIndex((e) => e.isCurrentUser) + 1;

  if (
    typeof window === 'undefined' ||
    !window.FBInstant?.getLeaderboardAsync ||
    window.location.protocol === 'file:'
  ) {
    return { entries: localSorted, myRank: localRank };
  }

  try {
    const fb = window.FBInstant;
    const boardName = `${FB_LEADERBOARD_NAME}_${period}`;
    const fbPromise = (async () => {
      const lb = await fb.getLeaderboardAsync!(boardName);
      try {
        await lb.setScoreAsync(getPeriodScore(progress, period));
      } catch {
        // Non-fatal score write failure
      }
      const fbEntries = await lb.getEntriesAsync(5, 0);
      if (!fbEntries || fbEntries.length === 0) {
        return { entries: localSorted, myRank: localRank };
      }

      const myId = fb.player?.getID?.();
      const mapped: LeaderboardEntry[] = fbEntries.map((entry, idx) => {
        const p = entry.getPlayer();
        const pid = p.getID?.() ?? `fb-${idx}`;
        const isMe = Boolean(myId && pid === myId);
        return {
          id: pid,
          name: p.getName?.() || (isMe ? progress.playerName : 'Player'),
          score: entry.getScore(),
          levelsCleared: isMe ? Object.keys(progress.completedLevels).length : 0,
          stars: isMe ? countTotalStars(progress) : 0,
          isCurrentUser: isMe,
        };
      });

      const foundRank = mapped.findIndex((e) => e.isCurrentUser);
      return {
        entries: mapped,
        myRank: foundRank >= 0 ? foundRank + 1 : localRank,
      };
    })();

    const timeoutPromise = new Promise<{
      entries: LeaderboardEntry[];
      myRank: number;
    }>((resolve) => {
      window.setTimeout(() => {
        resolve({ entries: localSorted, myRank: localRank });
      }, 1800);
    });

    return await Promise.race([fbPromise, timeoutPromise]);
  } catch {
    return { entries: localSorted, myRank: localRank };
  }
}

export async function tryNativeFBInterstitial(): Promise<boolean> {
  try {
    const fb = window.FBInstant;
    if (!fb?.getInterstitialAdAsync || !FB_INTERSTITIAL_PLACEMENT_ID) {
      return false;
    }
    const ad = await fb.getInterstitialAdAsync(FB_INTERSTITIAL_PLACEMENT_ID);
    await ad.loadAsync();
    await ad.showAsync();
    return true;
  } catch {
    return false;
  }
}

export async function tryNativeFBRewarded(): Promise<boolean> {
  try {
    const fb = window.FBInstant;
    if (!fb?.getRewardedVideoAsync || !FB_REWARDED_PLACEMENT_ID) {
      return false;
    }
    const ad = await fb.getRewardedVideoAsync(FB_REWARDED_PLACEMENT_ID);
    await ad.loadAsync();
    await ad.showAsync();
    return true;
  } catch {
    return false;
  }
}

export async function shareViaFBInstant(
  level: number,
  score: number,
  rank?: number
): Promise<boolean> {
  try {
    const fb = window.FBInstant;
    if (!fb?.shareAsync) return false;
    const rankLabel = rank ? ` (Rank #${rank})` : '';
    await fb.shareAsync({
      intent: 'SHARE',
      text: `Aku baru mencapai Level ${level} di Solok Maze dengan skor ${score.toLocaleString()}${rankLabel}! Bisa kalahin skorku?`,
      data: { level, score, rank },
    });
    return true;
  } catch {
    return false;
  }
}

export function preloadGDRewarded(): void {
  try {
    if (typeof window !== 'undefined' && typeof window.gdsdk?.preloadAd === 'function') {
      window.gdsdk.preloadAd('rewarded').catch(() => {});
    }
  } catch {
    // Ignore preload errors
  }
}

export async function tryNativeGDInterstitial(): Promise<boolean> {
  try {
    if (typeof window === 'undefined' || typeof window.gdsdk?.showAd !== 'function') {
      return false;
    }
    await window.gdsdk.showAd('interstitial');
    return true;
  } catch {
    return false;
  }
}

export async function tryNativeGDRewarded(): Promise<
  'completed' | 'cancelled' | 'unavailable'
> {
  if (typeof window === 'undefined' || typeof window.gdsdk?.showAd !== 'function') {
    return 'unavailable';
  }

  let rewardGranted = false;
  const onRewardComplete = () => {
    rewardGranted = true;
  };
  window.addEventListener('gd-rewarded-complete', onRewardComplete);

  try {
    await window.gdsdk.showAd('rewarded');
    return rewardGranted ? 'completed' : 'cancelled';
  } catch {
    return rewardGranted ? 'completed' : 'unavailable';
  } finally {
    window.removeEventListener('gd-rewarded-complete', onRewardComplete);
  }
}
