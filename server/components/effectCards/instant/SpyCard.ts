import { InstantEffectCard, EffectCardResult } from "../InstantEffectCard";
import { GameType, PlayerType, EnumEffectCards, EnumEffectTargetCards } from "../../../types";

export class SpyCard extends InstantEffectCard {
  readonly name = "Spy";
  readonly description = "View another player's hand";
  readonly type = EnumEffectCards.Spy;
  readonly target = EnumEffectTargetCards.Players;

  protected validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean {
    if (!target) {
      return false; // Spy card requires a target player
    }
    
    const targetPlayer = game.players.find(p => p.name === target);
    if (!targetPlayer) {
      return false; // Target player not found
    }
    
    if (targetPlayer === player) {
      return false; // Cannot spy on yourself
    }

    return true;
  }

  execute(game: GameType, player: PlayerType, target?: string): EffectCardResult {
    if (!target) {
      throw new Error("Spy card requires a target player");
    }
    
    const targetPlayer = game.players.find(p => p.name === target);
    if (!targetPlayer) {
      throw new Error("Target player not found");
    }

    return {
      action: "spy_result",
      targetPlayer: targetPlayer.name,
      dicecards: targetPlayer.dicecards,
      effectcards: targetPlayer.effectcards.map(card => card.name)
    };
  }
}