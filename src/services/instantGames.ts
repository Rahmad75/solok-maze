import { LeaderboardEntry, PlayerProgress } from '../types/game';

const STORAGE_KEY = 'solok_maze_progress_v1';

interface FBInstantPlayer {
  getName?: () => string;
  getID?: () => string;
}

interface FBInstantSDK {
  player?: FBInstantPlayer;
  initializeAsync?: () => Promise<void>;
  startGameAsync?: () => Promise<void>;
  setLoadingProgress?: (progress: number) => void;
}

declare global {
  interface Window {
    FBInstant?: FBInstantSDK;
  }
}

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

export async function initInstantBridge(): Promise<{
  isInstantGames: boolean;
  fbPlayerName: string | null;
}> {
  if (typeof window === 'undefined' || !window.FBInstant) {
    return { isInstantGames: false, fbPlayerName: null };
  }

  // Outside an embedded Instant Games frame, skip blocking on initializeAsync
  const isEmbedded = window.self !== window.top;
  if (!isEmbedded) {
    return { isInstantGames: false, fbPlayerName: null };
  }

  try {
    const fb = window.FBInstant;
    if (fb.initializeAsync) {
      await Promise.race([
        fb.initializeAsync(),
        new Promise<void>((_, reject) =>
          window.setTimeout(() => reject(new Error('FBInstant init timeout')), 2500)
        ),
      ]);
    }
    fb.setLoadingProgress?.(100);
    if (fb.startGameAsync) {
      await Promise.race([
        fb.startGameAsync(),
        new Promise<void>((_, reject) =>
          window.setTimeout(() => reject(new Error('FBInstant start timeout')), 2500)
        ),
      ]);
    }
    const name = fb.player?.getName?.() ?? null;
    return { isInstantGames: true, fbPlayerName: name };
  } catch {
    return { isInstantGames: false, fbPlayerName: null };
  }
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
