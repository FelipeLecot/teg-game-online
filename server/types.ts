export enum EnumGameStates {
  Waiting = 'waiting',
  Started = 'started',
  Ended = 'ended'
}

export enum EnumObjectiveType {
  Player = 'player',
  Continent = 'continent',
  Country = 'country'
}

export enum EnumEffectCards {
  Spy = 'spy',
  Conquer = 'conquer',
  Buff = 'buff',
  Debuff = 'debuff',
  Steal = 'steal',
  ConquerConditional = 'conquer_conditional',
  Block = 'block',
  GameRule = 'gamerule'
}

export enum EnumEffectTargetCards {
  Players = 'players',
  Countries = 'countries'
}

export type ActionType = {
  type: string;
  attacker: PlayerType;
  defender: PlayerType;
  attackingCountry: CountryType;
  defensiveCountry: CountryType;
  attackCard: number[];
  defenseCard?: number[];
  status: 'pending' | 'success' | 'failed';
  result?: 'attacker_wins' | 'defender_wins';
}

export type BufferTypes = {
  type: string;
  value: number
}

export type DebufferTypes = {
  type: string;
  value: number
}

export type PlayerStatus = {
  name: string;
  dicecards: number;
  effectcards: number;
  countries: string[];
  buff: BufferTypes[];
  debuff: DebufferTypes[];
}

export interface GameType {
  id: string;
  state: EnumGameStates;
  owner: PlayerType;
  currentPlayer: PlayerType;
  round: number;
  players: PlayerType[];
  gameConfig: GameConfigType[];
  countries: CountryType[];
  continents: ContinentType[];
  centralDeck: number[][];
  usedCards: number[][];
  effectCardDeck: EffectCardType[];
  objectives: ObjectiveType[];
  
  currentAction?: ActionType;
  specialCardQueue: SpecialCardQueueItem[];
  
  getDiceCard: (count?: number) => number[][];
  setDefense: (player: PlayerType, diceCard: number[]) => void;
  attackConclude: () => ActionType;
  setAttack: (attacker: PlayerType, defender: PlayerType, attackingCountry: CountryType, defensiveCountry: CountryType, diceCard: number[]) => void;
  playEffectCard: (player: PlayerType, cardName: string) => void;
  isPlayerTurn: (player: PlayerType) => boolean;
  advanceTurn: () => PlayerType;
  checkWinConditions: () => PlayerType | null;
  startGame: () => void;
  addNewPlayer: (name: string, socketId: string) => PlayerType;
}

export interface GameConfigType {
  type: string;
  value: string | number | boolean;
}

export interface ObjectiveType {
  description: string;
  players: number;
  objetiveConditions: ObjectiveConditionType[]
}

export interface ObjectiveConditionType {
  type: EnumObjectiveType;
  amount: number;
  target: string;
}

export interface PlayerType {
  name: string;
  socketId: string;
  dicecards: number[][];
  effectcards: EffectCardType[];
  countries: CountryType[];
  objective: ObjectiveType;
  color: string;
  
  getStatus: () => PlayerStatus;
  hasEffectCard: (card: string) => boolean;
  hasDiceCard: (card: number[]) => boolean;
  addDiceCards: (cards: number[][]) => void;
  removeDiceCard: (card: number[]) => boolean;
  addEffectCard: (card: EffectCardType) => void;
  removeEffectCard: (cardName: string) => boolean;
  getCountriesByContinent: (continent: string) => CountryType[];
  controlsContinent: (continent: ContinentType) => boolean;
}

export interface EffectCardType {
  name: string;
  description: string;
  type: EnumEffectCards;
  target: EnumEffectTargetCards;
}

export interface CountryType {
  name: string;
  neighbors: string[];
  continent: string;
  owner?: PlayerType;
  isNeighbor: (country: string) => boolean;
  changeOwner: (newOwner: PlayerType) => void;
}

export interface ContinentType {
  countries: string[];
  reward: number;
  name: string;
  color: string;
}

export interface SpecialCardQueueItem {
  player: PlayerType;
  cardName: string;
  priority: number;
  canInterrupt: boolean;
}

export interface DiceCardType {
  values: number[];
  id: string;
  used: boolean;
}
