import { EffectCardType, EnumEffectCards, EnumEffectTargetCards, PlayerType, GameType, CountryType } from "../types";
import { EffectCardRegistry } from "./effectCards/EffectCardRegistry";

// Status tracking system for ongoing effects
export enum StatusType {
  COUNTRY_DEBUFFED = "COUNTRY_DEBUFFED",
  PLAYER_WEAKENED = "PLAYER_WEAKENED", 
  ATTACK_BLOCKED = "ATTACK_BLOCKED",
  RULES_MODIFIED = "RULES_MODIFIED",
  EXTRA_DEFENSE = "EXTRA_DEFENSE",
  EXTRA_ATTACK = "EXTRA_ATTACK"
}

interface GameStatus {
  id: string;
  type: StatusType;
  target: string; // country name or player name
  effect: any; // specific effect data
  expiresOnTurn?: number; // turn when effect expires
  expiresOnRound?: number; // round when effect expires
  permanent?: boolean; // never expires unless explicitly removed
}

export class StatusManager {
  private static statuses: Map<string, GameStatus[]> = new Map(); // gameId -> status[]

  static addStatus(gameId: string, status: GameStatus): void {
    if (!this.statuses.has(gameId)) {
      this.statuses.set(gameId, []);
    }
    this.statuses.get(gameId)!.push(status);
  }

  static removeStatus(gameId: string, statusId: string): void {
    const gameStatuses = this.statuses.get(gameId);
    if (gameStatuses) {
      const index = gameStatuses.findIndex(s => s.id === statusId);
      if (index !== -1) {
        gameStatuses.splice(index, 1);
      }
    }
  }

  static getStatusesByTarget(gameId: string, target: string, type?: StatusType): GameStatus[] {
    const gameStatuses = this.statuses.get(gameId) || [];
    return gameStatuses.filter(s => 
      s.target === target && (!type || s.type === type)
    );
  }

  static getAllStatuses(gameId: string): GameStatus[] {
    return this.statuses.get(gameId) || [];
  }

  static clearExpiredStatuses(gameId: string, currentTurn: number, currentRound: number): GameStatus[] {
    const gameStatuses = this.statuses.get(gameId);
    if (!gameStatuses) return [];

    const expired: GameStatus[] = [];
    const remaining: GameStatus[] = [];

    gameStatuses.forEach(status => {
      if (status.permanent) {
        remaining.push(status);
      } else if (status.expiresOnTurn && currentTurn >= status.expiresOnTurn) {
        expired.push(status);
      } else if (status.expiresOnRound && currentRound >= status.expiresOnRound) {
        expired.push(status);
      } else {
        remaining.push(status);
      }
    });

    this.statuses.set(gameId, remaining);
    return expired;
  }

  static isCountryDebuffed(gameId: string, countryName: string): boolean {
    return this.getStatusesByTarget(gameId, countryName, StatusType.COUNTRY_DEBUFFED).length > 0;
  }

  static isPlayerWeakened(gameId: string, playerName: string): boolean {
    return this.getStatusesByTarget(gameId, playerName, StatusType.PLAYER_WEAKENED).length > 0;
  }

  static hasAttackBlock(gameId: string, playerName: string): boolean {
    return this.getStatusesByTarget(gameId, playerName, StatusType.ATTACK_BLOCKED).length > 0;
  }
}

// Export the effect cards metadata for backwards compatibility
export const EFFECT_CARDS: EffectCardType[] = EffectCardRegistry.getAllCardMetadata();

export class EffectCardExecutor {
  static executeCard(game: GameType, player: PlayerType, cardName: string, target?: string): any {
    const card = EffectCardRegistry.getCard(cardName);
    if (!card) {
      throw new Error(`Unknown effect card: ${cardName}`);
    }

    if (!card.canPlay(game, player, target)) {
      throw new Error(`Cannot play ${cardName} at this time`);
    }

    return card.execute(game, player, target);
  }

  static canPlayCard(game: GameType, player: PlayerType, cardName: string, target?: string): boolean {
    const card = EffectCardRegistry.getCard(cardName);
    if (!card) {
      return false;
    }
    return card.canPlay(game, player, target);
  }

  static getCardMetadata(cardName: string): EffectCardType | null {
    const card = EffectCardRegistry.getCard(cardName);
    return card ? card.getMetadata() : null;
  }
}