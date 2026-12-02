import type { GameConfig, PlayerColor } from './types.ts';

export const DEFAULT_CONFIG: GameConfig = {
  maxPlayers: 6,
  startingDiceCards: 5,
  startingEffectCards: 0,
  handLimit: 15,
  eliminationObjective: true,
  pregamePhase: false,
  mapMode: 'standard',
  effectCardsForConquest: 1,
  effectCardsPerContinent: 1,
};

export const PLAYER_COLORS: PlayerColor[] = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
  'orange',
];

export const COLOR_NAMES: Record<PlayerColor, { en: string; es: string }> = {
  red: { en: 'Red', es: 'Rojo' },
  blue: { en: 'Blue', es: 'Azul' },
  green: { en: 'Green', es: 'Verde' },
  yellow: { en: 'Yellow', es: 'Amarillo' },
  purple: { en: 'Purple', es: 'Violeta' },
  orange: { en: 'Orange', es: 'Naranja' },
};

export const MIN_PLAYERS = 2;

const clampInt = (value: unknown, min: number, max: number, fallback: number): number => {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(parsed)));
};

export function normalizeConfig(partial: Partial<GameConfig> | undefined): GameConfig {
  const input = partial ?? {};
  return {
    maxPlayers: clampInt(input.maxPlayers, MIN_PLAYERS, 6, DEFAULT_CONFIG.maxPlayers),
    startingDiceCards: clampInt(input.startingDiceCards, 0, 56, DEFAULT_CONFIG.startingDiceCards),
    startingEffectCards: clampInt(input.startingEffectCards, 0, 10, DEFAULT_CONFIG.startingEffectCards),
    handLimit: clampInt(input.handLimit, 5, 30, DEFAULT_CONFIG.handLimit),
    eliminationObjective:
      typeof input.eliminationObjective === 'boolean'
        ? input.eliminationObjective
        : DEFAULT_CONFIG.eliminationObjective,
    pregamePhase:
      typeof input.pregamePhase === 'boolean' ? input.pregamePhase : DEFAULT_CONFIG.pregamePhase,
    mapMode: input.mapMode === 'random' ? 'random' : 'standard',
    randomSeed:
      typeof input.randomSeed === 'string' && input.randomSeed.trim().length > 0
        ? input.randomSeed.trim().slice(0, 64)
        : undefined,
    effectCardsForConquest: clampInt(
      input.effectCardsForConquest,
      0,
      3,
      DEFAULT_CONFIG.effectCardsForConquest,
    ),
    effectCardsPerContinent: clampInt(
      input.effectCardsPerContinent,
      0,
      3,
      DEFAULT_CONFIG.effectCardsPerContinent,
    ),
  };
}
