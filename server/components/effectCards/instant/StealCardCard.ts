import { InstantEffectCard, EffectCardResult } from "../InstantEffectCard";
import { GameType, PlayerType, EnumEffectCards, EnumEffectTargetCards } from "../../../types";

export class StealCardCard extends InstantEffectCard {
  readonly name = "Steal Card";
  readonly description = "Steal a random card from another player";
  readonly type = EnumEffectCards.Steal;
  readonly target = EnumEffectTargetCards.Players;

  protected validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean {
    if (!target) {
      return false; // Steal card requires a target player
    }
    
    const targetPlayer = game.players.find(p => p.name === target);
    if (!targetPlayer) {
      return false; // Target player not found
    }
    
    if (targetPlayer === player) {
      return false; // Cannot steal from yourself
    }

    const totalCards = [...targetPlayer.dicecards, ...targetPlayer.effectcards];
    if (totalCards.length === 0) {
      return false; // Target player has no cards to steal
    }

    return true;
  }

  execute(game: GameType, player: PlayerType, target?: string): EffectCardResult {
    if (!target) {
      throw new Error("Steal card requires a target player");
    }
    
    const targetPlayer = game.players.find(p => p.name === target);
    if (!targetPlayer) {
      throw new Error("Target player not found");
    }

    const totalCards = [...targetPlayer.dicecards, ...targetPlayer.effectcards];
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
      targetPlayer: target,
      stolenCard: cardType === "dice" ? stolenCard : stolenCard.name
    };
  }
}