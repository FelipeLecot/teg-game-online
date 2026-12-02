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
    const card = EFFECT_CARDS.find(c => c.name === cardName);
    if (!card) {
      throw new Error(`Unknown effect card: ${cardName}`);
    }

    switch (card.type) {
      case EnumEffectCards.Spy:
        return this.executeSpy(game, player, target);
      
      case EnumEffectCards.Conquer:
        return this.executeInstantConquer(game, player, target);
      
      case EnumEffectCards.Buff:
        return this.executeExtraDice(game, player);
      
      case EnumEffectCards.Debuff:
        return this.executeCountryDebuff(game, player, target);
      
      case EnumEffectCards.Steal:
        return this.executeStealCard(game, player, target);
      
      case EnumEffectCards.ConquerConditional:
        return this.executeConditionalConquer(game, player, target);
      
      case EnumEffectCards.Block:
        return this.executeBlockAttack(game, player);
      
      case EnumEffectCards.GameRule:
        return this.executeChangeRules(game, player);
      
      default:
        throw new Error(`Effect card type ${card.type} not implemented`);
    }
  }

  private static executeSpy(game: GameType, player: PlayerType, targetPlayerName?: string): any {
    if (!targetPlayerName) {
      throw new Error("Spy card requires a target player");
    }
    
    const targetPlayer = game.players.find(p => p.name === targetPlayerName);
    if (!targetPlayer) {
      throw new Error("Target player not found");
    }
    
    if (targetPlayer === player) {
      throw new Error("Cannot spy on yourself");
    }

    return {
      action: "spy_result",
      targetPlayer: targetPlayer.name,
      dicecards: targetPlayer.dicecards,
      effectcards: targetPlayer.effectcards.map(card => card.name)
    };
  }

  private static executeInstantConquer(game: GameType, player: PlayerType, countryName?: string): any {
    if (!countryName) {
      throw new Error("Instant conquer requires a target country");
    }
    
    const country = game.countries.find(c => c.name === countryName);
    if (!country) {
      throw new Error("Target country not found");
    }
    
    if (country.owner === player) {
      throw new Error("You already own this country");
    }
    
    // Check if country is neighbor to any player's country
    const playerCountries = player.countries.map(c => c.name);
    const isNeighbor = playerCountries.some(playerCountry => 
      country.isNeighbor(playerCountry)
    );
    
    if (!isNeighbor) {
      throw new Error("Can only instantly conquer neighboring countries");
    }

    country.changeOwner(player);
    
    return {
      action: "country_conquered",
      country: countryName,
      newOwner: player.name,
      previousOwner: country.owner?.name
    };
  }

  private static executeExtraDice(game: GameType, player: PlayerType): any {
    const extraCards = game.getDiceCard(2);
    player.addDiceCards(extraCards);
    
    return {
      action: "extra_dice_drawn",
      cardsReceived: extraCards.length,
      cardsDiscarded: 0
    };
  }

  private static executeCountryDebuff(game: GameType, player: PlayerType, countryName?: string): any {
    if (!countryName) {
      throw new Error("Country debuff requires a target country");
    }
    
    const country = game.countries.find(c => c.name === countryName);
    if (!country || !country.owner) {
      throw new Error("Target country not found or has no owner");
    }
    
    if (country.owner === player) {
      throw new Error("Cannot debuff your own country");
    }

    // Add debuff status
    const statusId = `debuff_${countryName}_${Date.now()}`;
    StatusManager.addStatus(game.id, {
      id: statusId,
      type: StatusType.COUNTRY_DEBUFFED,
      target: countryName,
      effect: { defenseReduction: 1 },
      expiresOnRound: game.round + 1 // expires after one round
    });

    return {
      action: "country_debuffed",
      country: countryName,
      effect: "defense_reduced",
      statusId: statusId
    };
  }

  private static executeStealCard(game: GameType, player: PlayerType, targetPlayerName?: string): any {
    if (!targetPlayerName) {
      throw new Error("Steal card requires a target player");
    }
    
    const targetPlayer = game.players.find(p => p.name === targetPlayerName);
    if (!targetPlayer) {
      throw new Error("Target player not found");
    }
    
    if (targetPlayer === player) {
      throw new Error("Cannot steal from yourself");
    }

    const totalCards = [...targetPlayer.dicecards, ...targetPlayer.effectcards];
    if (totalCards.length === 0) {
      throw new Error("Target player has no cards to steal");
    }

    const isDiceCard = Math.random() < (targetPlayer.dicecards.length / totalCards.length);
    
    let stolenCard: any;
    let cardType: string;
    
    if (isDiceCard && targetPlayer.dicecards.length > 0) {
      const randomIndex = Math.floor(Math.random() * targetPlayer.dicecards.length);
      stolenCard = targetPlayer.dicecards[randomIndex];
      targetPlayer.dicecards.splice(randomIndex, 1);
      player.addDiceCards([stolenCard]);
      cardType = "dice";
    } else if (targetPlayer.effectcards.length > 0) {
      const randomIndex = Math.floor(Math.random() * targetPlayer.effectcards.length);
      stolenCard = targetPlayer.effectcards[randomIndex];
      targetPlayer.effectcards.splice(randomIndex, 1);
      player.addEffectCard(stolenCard);
      cardType = "effect";
    } else {
      throw new Error("No cards available to steal");
    }

    return {
      action: "card_stolen",
      cardType,
      targetPlayer: targetPlayerName,
      stolenCard: cardType === "dice" ? stolenCard : stolenCard.name
    };
  }

  private static executeConditionalConquer(game: GameType, player: PlayerType, countryName?: string): any {
    if (!countryName) {
      throw new Error("Conditional conquer requires a target country");
    }
    
    const country = game.countries.find(c => c.name === countryName);
    if (!country) {
      throw new Error("Target country not found");
    }
    
    const continent = game.continents.find(cont => cont.name === country.continent);
    if (!continent) {
      throw new Error("Country's continent not found");
    }
    
    if (!player.controlsContinent(continent)) {
      throw new Error("Must control the entire continent to use conditional conquer");
    }

    country.changeOwner(player);
    
    return {
      action: "conditional_conquer",
      country: countryName,
      continent: continent.name,
      newOwner: player.name
    };
  }

  private static executeBlockAttack(game: GameType, player: PlayerType): any {
    // Add block status
    const statusId = `block_${player.name}_${Date.now()}`;
    StatusManager.addStatus(game.id, {
      id: statusId,
      type: StatusType.ATTACK_BLOCKED,
      target: player.name,
      effect: { blocksNext: 1 },
      expiresOnTurn: game.round + 1 // expires after one turn
    });

    return {
      action: "attack_blocked",
      player: player.name,
      statusId: statusId
    };
  }

  private static executeChangeRules(game: GameType, player: PlayerType): any {
    // Add rules modification status
    const statusId = `rules_${player.name}_${Date.now()}`;
    StatusManager.addStatus(game.id, {
      id: statusId,
      type: StatusType.RULES_MODIFIED,
      target: player.name,
      effect: { customRule: "example_rule_modification" },
      expiresOnTurn: game.round + 1 // expires after one turn
    });

    return {
      action: "rules_changed",
      player: player.name,
      effect: "custom_rule_applied",
      statusId: statusId
    };
  }
}
