export type Language = 'en' | 'es';

export type MapMode = 'standard' | 'random';

export type GamePhase = 'lobby' | 'pregame' | 'turn' | 'defense' | 'discard' | 'ended';

export type PlayerColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange';

export type LocalizedText = {
  en: string;
  es: string;
};

export interface CountryDef {
  id: string;
  name: LocalizedText;
  continentId: string;
  neighbors: string[];
}

export interface ContinentDef {
  id: string;
  name: LocalizedText;
  bonus: number;
  color: string;
  countries: string[];
}

export interface MapDef {
  id: string;
  mode: MapMode;
  seed?: string;
  countries: CountryDef[];
  continents: ContinentDef[];
}

export type DiceCard = number[];

export type EffectCardKind =
  | 'spy'
  | 'steal'
  | 'extra-dice'
  | 'instant-conquer'
  | 'block-attack'
  | 'conditional-conquer'
  | 'salvage'
  | 'sabotage'
  | 'rally'
  | 'fortify'
  | 'sabotage-country'
  | 'weaken-player'
  | 'truce';

export interface EffectCardDef {
  kind: EffectCardKind;
  name: LocalizedText;
  description: LocalizedText;
  /** When the card may be played. */
  timing: 'anytime' | 'battle' | 'own-turn';
  /** What the player must pick when playing the card. */
  target: 'none' | 'player' | 'country' | 'continent';
}

export interface EffectCardInstance {
  id: string;
  kind: EffectCardKind;
}

export type ObjectiveCondition =
  | { type: 'countries'; continentId: string; count: number }
  | { type: 'any'; count: number }
  | { type: 'cluster'; count: number }
  | { type: 'destroy'; targetPlayerId: string };

export type ObjectiveKind = 'occupy' | 'destroy' | 'common';

export interface Objective {
  id: string;
  kind: ObjectiveKind;
  title: LocalizedText;
  description: LocalizedText;
  conditions: ObjectiveCondition[];
}

export interface GameConfig {
  maxPlayers: number;
  startingDiceCards: number;
  startingEffectCards: number;
  handLimit: number;
  eliminationObjective: boolean;
  pregamePhase: boolean;
  mapMode: MapMode;
  randomSeed?: string;
  effectCardsForConquest: number;
  effectCardsPerContinent: number;
}

export interface PlayerState {
  id: string;
  name: string;
  color: PlayerColor;
  socketId: string;
  connected: boolean;
  eliminated: boolean;
  countries: string[];
  diceCards: DiceCard[];
  effectCards: EffectCardInstance[];
  objective: Objective;
  conqueredThisRound: number;
  isHost: boolean;
}

export type AttackStatus = 'awaiting-defense' | 'resolved' | 'blocked';

export interface PendingAttack {
  attackerId: string;
  defenderId: string;
  fromCountryId: string;
  toCountryId: string;
  attackCard: DiceCard;
  defenseCard?: DiceCard;
  defenseSource?: 'own' | 'random' | 'block';
  status: AttackStatus;
}

export interface AttackResult {
  attackerId: string;
  defenderId: string;
  fromCountryId: string;
  toCountryId: string;
  attackCard: DiceCard;
  defenseCard?: DiceCard;
  attackEffectiveCard?: DiceCard;
  defenseEffectiveCard?: DiceCard;
  attackModifierValue?: number;
  defenseModifierValue?: number;
  defenseSource?: 'own' | 'random' | 'block';
  attackerWinsSlots: number;
  defenderWinsSlots: number;
  conquered: boolean;
  blocked: boolean;
}

export type ModifierScope = 'attack' | 'defense' | 'all';

export type ModifierExpiry = 'turn' | 'round';

export interface Modifier {
  id: string;
  sourcePlayerId: string;
  targetType: 'player' | 'country';
  targetId: string;
  scope: ModifierScope;
  value: number;
  expires: ModifierExpiry;
  /** Player whose turn it was when the modifier was created. */
  turnPlayerId: string;
  label: LocalizedText;
}

export interface GameLogEntry {
  id: string;
  at: number;
  type:
    | 'game-started'
    | 'turn-started'
    | 'attack'
    | 'defense'
    | 'conquest'
    | 'attack-blocked'
    | 'effect'
    | 'cards-drawn'
    | 'discard'
    | 'eliminated'
    | 'round-ended'
    | 'game-ended';
  message: LocalizedText;
  playerId?: string;
}

export interface PublicPlayer {
  id: string;
  name: string;
  color: PlayerColor;
  connected: boolean;
  eliminated: boolean;
  countryCount: number;
  diceCount: number;
  effectCount: number;
  isHost: boolean;
  isCurrent: boolean;
  conqueredThisRound: number;
}

export interface SelfPlayer {
  id: string;
  name: string;
  color: PlayerColor;
  isHost: boolean;
  eliminated: boolean;
  objective: Objective;
  diceCards: DiceCard[];
  effectCards: EffectCardInstance[];
  countries: string[];
}

export interface ClientGameState {
  code: string;
  phase: GamePhase;
  round: number;
  config: GameConfig;
  mapMode: MapMode;
  you: SelfPlayer | null;
  players: PublicPlayer[];
  countries: CountryDef[];
  continents: ContinentDef[];
  /** countryId -> playerId */
  owners: Record<string, string>;
  modifiers: Modifier[];
  truceRound?: number;
  turnOrder: string[];
  currentPlayerId?: string;
  pregamePlayerIds?: string[];
  pendingAttack?: PendingAttack;
  pendingDiscard?: {
    playerIds: string[];
    excessByPlayer: Record<string, number>;
  };
  lastAttack?: AttackResult;
  winnerId?: string;
  revealedObjectives?: Record<string, Objective>;
  log: GameLogEntry[];
}

export interface CreateGamePayload {
  name: string;
  config?: Partial<GameConfig>;
}

export interface JoinGamePayload {
  code: string;
  name: string;
}

export interface ResumeGamePayload {
  code: string;
  token: string;
}

export interface SessionInfo {
  code: string;
  playerId: string;
  token: string;
  state: ClientGameState;
}

export interface AttackPayload {
  fromCountryId: string;
  toCountryId: string;
  card: DiceCard;
}

export type DefenseChoice =
  | { type: 'random' }
  | { type: 'own'; card: DiceCard }
  | { type: 'block'; cardId: string };

export interface DefendPayload {
  choice: DefenseChoice;
}

export interface PlayEffectPayload {
  cardId: string;
  target?: string;
}

export interface DiscardPayload {
  dice: DiceCard[];
  effects: string[];
}

export interface EffectResultEvent {
  kind: EffectCardKind;
  targetPlayerId?: string;
  targetCountryId?: string;
  diceCards?: DiceCard[];
  effectCards?: EffectCardInstance[];
  stolen?:
    | { type: 'dice'; card: DiceCard }
    | { type: 'effect'; card: EffectCardInstance };
  discarded?:
    | { type: 'dice'; card: DiceCard }
    | { type: 'effect'; card: EffectCardInstance };
  recovered?:
    | { type: 'dice'; card: DiceCard }
    | { type: 'effect'; card: EffectCardInstance };
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type Ack<T = unknown> = (result: Result<T>) => void;
