import { BiomeTheme } from '../types/game';

export const BIOME_THEMES: BiomeTheme[] = [
  {
    id: 'midnight-tide',
    name: 'Midnight Tide',
    subtitle: 'Deep harbor stone & amber beacon',
    backdropStyle:
      'radial-gradient(circle at 20% 15%, #132c4e 0%, #0a1628 55%, #060d18 100%)',
    boardBg: '#0c1b30',
    floorCell: '#10233d',
    visitedCell: 'rgba(56, 189, 248, 0.12)',
    wallColor: '#7dd3fc',
    playerColor: '#f59e0b',
    playerGlow: 'rgba(245, 158, 11, 0.45)',
    goalColor: '#10b981',
    hintColor: 'rgba(250, 204, 21, 0.55)',
    accentHex: '#f59e0b',
  },
  {
    id: 'emerald-sanctuary',
    name: 'Emerald Sanctuary',
    subtitle: 'Mossy courtyard & golden lantern',
    backdropStyle:
      'radial-gradient(circle at 80% 15%, #14382c 0%, #0c211a 55%, #07130f 100%)',
    boardBg: '#0d221b',
    floorCell: '#122e24',
    visitedCell: 'rgba(52, 211, 153, 0.13)',
    wallColor: '#6ee7b7',
    playerColor: '#fbbf24',
    playerGlow: 'rgba(251, 191, 36, 0.45)',
    goalColor: '#f43f5e',
    hintColor: 'rgba(251, 191, 36, 0.55)',
    accentHex: '#34d399',
  },
  {
    id: 'sandstone-ruins',
    name: 'Sandstone Ruins',
    subtitle: 'Sunbaked labyrinth & turquoise gate',
    backdropStyle:
      'radial-gradient(circle at 25% 20%, #3d2b1c 0%, #211710 55%, #120c08 100%)',
    boardBg: '#231912',
    floorCell: '#2d2017',
    visitedCell: 'rgba(251, 146, 60, 0.14)',
    wallColor: '#fdba74',
    playerColor: '#2dd4bf',
    playerGlow: 'rgba(45, 212, 191, 0.45)',
    goalColor: '#fbbf24',
    hintColor: 'rgba(45, 212, 191, 0.55)',
    accentHex: '#fb923c',
  },
  {
    id: 'alpine-dusk',
    name: 'Alpine Dusk',
    subtitle: 'Frost granite & crimson flare',
    backdropStyle:
      'radial-gradient(circle at 75% 20%, #283142 0%, #161b26 55%, #0d1017 100%)',
    boardBg: '#181e29',
    floorCell: '#202837',
    visitedCell: 'rgba(148, 163, 184, 0.16)',
    wallColor: '#cbd5e1',
    playerColor: '#38bdf8',
    playerGlow: 'rgba(56, 189, 248, 0.45)',
    goalColor: '#10b981',
    hintColor: 'rgba(250, 204, 21, 0.55)',
    accentHex: '#38bdf8',
  },
  {
    id: 'volcanic-basalt',
    name: 'Volcanic Basalt',
    subtitle: 'Obsidian corridors & ember core',
    backdropStyle:
      'radial-gradient(circle at 30% 10%, #3a1f1d 0%, #1c1313 55%, #100b0b 100%)',
    boardBg: '#1c1515',
    floorCell: '#261c1c',
    visitedCell: 'rgba(248, 113, 113, 0.14)',
    wallColor: '#fca5a5',
    playerColor: '#fbbf24',
    playerGlow: 'rgba(251, 191, 36, 0.45)',
    goalColor: '#22d3ee',
    hintColor: 'rgba(251, 191, 36, 0.55)',
    accentHex: '#f87171',
  },
  {
    id: 'twilight-meadow',
    name: 'Twilight Meadow',
    subtitle: 'Violet slate & mint compass',
    backdropStyle:
      'radial-gradient(circle at 70% 15%, #2b2345 0%, #171326 55%, #0d0b17 100%)',
    boardBg: '#191529',
    floorCell: '#221d38',
    visitedCell: 'rgba(192, 132, 252, 0.14)',
    wallColor: '#d8b4fe',
    playerColor: '#34d399',
    playerGlow: 'rgba(52, 211, 153, 0.45)',
    goalColor: '#fbbf24',
    hintColor: 'rgba(52, 211, 153, 0.55)',
    accentHex: '#c084fc',
  },
];

export function getThemeForLevel(level: number): BiomeTheme {
  const band = Math.floor((Math.max(1, level) - 1) / 5);
  return BIOME_THEMES[band % BIOME_THEMES.length];
}
