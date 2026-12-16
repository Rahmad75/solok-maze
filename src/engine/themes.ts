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
    playerColor: '#2dd4bf',
    playerGlow: 'rgba(45, 212, 191, 0.45)',
    goalColor: '#fbbf24',
    hintColor: 'rgba(250, 204, 21, 0.55)',
    accentHex: '#38bdf8',
  },
  {
    id: 'paris-eiffel',
    name: 'Paris Eiffel',
    subtitle: 'Evening iron lattice & Champ de Mars lights',
    backdropStyle:
      'radial-gradient(circle at 78% 18%, #1e355e 0%, #0f1b33 55%, #070d1a 100%)',
    boardBg: '#0f1c33',
    floorCell: '#142544',
    visitedCell: 'rgba(251, 191, 36, 0.12)',
    wallColor: '#93c5fd',
    playerColor: '#2dd4bf',
    playerGlow: 'rgba(45, 212, 191, 0.45)',
    goalColor: '#fbbf24',
    hintColor: 'rgba(251, 191, 36, 0.55)',
    accentHex: '#fbbf24',
  },
  {
    id: 'sakura-garden',
    name: 'Sakura Blossom',
    subtitle: 'Moonlit Kyoto blossoms & warm lantern glow',
    backdropStyle:
      'radial-gradient(circle at 22% 18%, #351d3f 0%, #1a1228 55%, #0d0916 100%)',
    boardBg: '#1c1329',
    floorCell: '#251936',
    visitedCell: 'rgba(244, 114, 182, 0.14)',
    wallColor: '#f9a8d4',
    playerColor: '#2dd4bf',
    playerGlow: 'rgba(45, 212, 191, 0.45)',
    goalColor: '#fbbf24',
    hintColor: 'rgba(250, 204, 21, 0.55)',
    accentHex: '#f472b6',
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
    id: 'emerald-sanctuary',
    name: 'Emerald Sanctuary',
    subtitle: 'Bamboo pagoda & golden lantern',
    backdropStyle:
      'radial-gradient(circle at 80% 15%, #14382c 0%, #0c211a 55%, #07130f 100%)',
    boardBg: '#0d221b',
    floorCell: '#122e24',
    visitedCell: 'rgba(52, 211, 153, 0.13)',
    wallColor: '#6ee7b7',
    playerColor: '#2dd4bf',
    playerGlow: 'rgba(45, 212, 191, 0.45)',
    goalColor: '#fbbf24',
    hintColor: 'rgba(251, 191, 36, 0.55)',
    accentHex: '#34d399',
  },
  {
    id: 'alpine-dusk',
    name: 'Alpine Dusk',
    subtitle: 'Frost granite peaks & starlight trail',
    backdropStyle:
      'radial-gradient(circle at 75% 20%, #283142 0%, #161b26 55%, #0d1017 100%)',
    boardBg: '#181e29',
    floorCell: '#202837',
    visitedCell: 'rgba(148, 163, 184, 0.16)',
    wallColor: '#cbd5e1',
    playerColor: '#38bdf8',
    playerGlow: 'rgba(56, 189, 248, 0.45)',
    goalColor: '#fbbf24',
    hintColor: 'rgba(250, 204, 21, 0.55)',
    accentHex: '#38bdf8',
  },
];

export function getThemeForLevel(level: number): BiomeTheme {
  const band = Math.floor((Math.max(1, level) - 1) / 5);
  return BIOME_THEMES[band % BIOME_THEMES.length];
}
