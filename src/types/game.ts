export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY';

export type ActiveTab = 'play' | 'levels' | 'leaderboard';

export type LeaderboardPeriod = 'daily' | 'weekly' | 'all_time';

export type DifficultyTier = 'Easy' | 'Medium' | 'Hard' | 'Expert';

export interface CellWalls {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

export interface Coord {
  x: number;
  y: number;
}

export interface MazeData {
  level: number;
  cols: number;
  rows: number;
  difficulty: DifficultyTier;
  grid: CellWalls[][];
  start: Coord;
  goal: Coord;
  optimalSteps: number;
}

export interface BiomeTheme {
  id: string;
  name: string;
  subtitle: string;
  backdropStyle: string;
  boardBg: string;
  floorCell: string;
  visitedCell: string;
  wallColor: string;
  playerColor: string;
  playerGlow: string;
  goalColor: string;
  hintColor: string;
  accentHex: string;
}

export interface LevelRecord {
  stars: 1 | 2 | 3;
  bestTimeMs: number;
  bestSteps: number;
}

export interface PlayerProgress {
  playerName: string;
  currentLevel: number;
  highestUnlocked: number;
  totalScore: number;
  weeklyScore: number;
  dailyScore: number;
  weeklyKey: string;
  dailyKey: string;
  streak: number;
  lastPlayedWeeklyRank: number | null;
  soundEnabled: boolean;
  showTrail: boolean;
  completedLevels: Record<number, LevelRecord>;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  levelsCleared: number;
  stars: number;
  isCurrentUser?: boolean;
}
