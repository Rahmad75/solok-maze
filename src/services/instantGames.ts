import { LeaderboardEntry, PlayerProgress } from '../types/game';

const STORAGE_KEY = 'solok_maze_progress_v1';
const FB_LEADERBOARD_NAME = 'solok_maze_global';
const FB_INTERSTITIAL_PLACEMENT_ID = '';
const FB_REWARDED_PLACEMENT_ID = '';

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
  getEntriesAsync: (count: number, offset: number) => Promise<FBLeaderboardEntry[]>;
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

declare global {
  interface Window {
    FBInstant?: FBInstantSDK;
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export type PlatformKind = 'facebook' | 'telegram' | 'web';

const DEFAULT_PROGRESS: PlayerProgress = {
  playerName: 'You',
  currentLevel: 1,
  highestUnlocked: 1,
  totalScore: 0,
  soundEnabled: true,
  showTrail: true,
  completedLevels: {},
};

const SEEDED_RIVALS: LeaderboardEntry[] = [
  { id: 'r1', name: 'Nadia Kartika', score: 24850, levelsCleared: 68, stars: 192 },
  { id: 'r2', name: 'Farhan Rizky', score: 19420, levelsCleared: 54, stars: 151 },
  { id: 'r3', name: 'Mei-Ling Tan', score: 15180, levelsCleared: 42, stars: 118 },
  { id: 'r4', name: 'Lucas Meyer', score: 11340, levelsCleared: 33, stars: 89 },
  { id: 'r5', name: 'Sari Dewi', score: 7850, levelsCleared: 24, stars: 65 },
  { id: 'r6', name: 'Jonas Lindqvist', score: 4920, levelsCleared: 16, stars: 43 },
  { id: 'r7', name: 'Amina Hassan', score: 2150, levelsCleared: 8, stars: 21 },
  { id: 'r8', name: 'Riko Pratama', score: 890, levelsCleared: 3, stars: 8 },
];

export function detectPlatform(): PlatformKind {
  if (typeof window === 'undefined') return 'web';
  if (window.FBInstant && window.location.protocol !== 'file:') {
    return 'facebook';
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
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedLevels: parsed.completedLevels ?? {},
    };
  } catch {
    return DEFAULT_PROGRESS;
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

export function buildLeaderboard(progress: PlayerProgress): LeaderboardEntry[] {
  const clearedCount = Object.keys(progress.completedLevels).length;
  const totalStars = countTotalStars(progress);

  const userEntry: LeaderboardEntry = {
    id: 'local-player',
    name: progress.playerName.trim() || 'You',
    score: progress.totalScore,
    levelsCleared: clearedCount,
    stars: totalStars,
    isCurrentUser: true,
  };

  return [...SEEDED_RIVALS, userEntry].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.levelsCleared - a.levelsCleared;
  });
}

/**
 * Loads leaderboard standings in <= 2 seconds.
 * Attempts Facebook Instant Games leaderboard when active, then merges/falls back to local standings.
 */
export async function loadFastLeaderboard(
  progress: PlayerProgress
): Promise<{ entries: LeaderboardEntry[]; myRank: number }> {
  const localSorted = buildLeaderboard(progress);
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
    const fbPromise = (async () => {
      const lb = await fb.getLeaderboardAsync!(FB_LEADERBOARD_NAME);
      try {
        await lb.setScoreAsync(progress.totalScore);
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
  totalScore: number
): Promise<boolean> {
  try {
    const fb = window.FBInstant;
    if (!fb?.shareAsync) return false;
    await fb.shareAsync({
      intent: 'SHARE',
      text: `Aku baru menyelesaikan Level ${level} di Solok Maze dengan skor ${totalScore.toLocaleString()}! Bisa kalahin skorku?`,
      data: { level, totalScore },
    });
    return true;
  } catch {
    return false;
  }
}
