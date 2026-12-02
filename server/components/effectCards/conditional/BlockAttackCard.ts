import { ConditionalEffectCard, EffectCardResult } from "../ConditionalEffectCard";
import { GameType, PlayerType, EnumEffectCards, EnumEffectTargetCards } from "../../../types";

export class BlockAttackCard extends ConditionalEffectCard {
  readonly name = "Block Attack";
  readonly description = "Block an incoming attack";
  readonly type = EnumEffectCards.Block;
  readonly target = EnumEffectTargetCards.Players;

  protected canPlayOnOtherTurns(): boolean {
    return true; // Can be played as a reaction during other players' turns
  }

  protected checkTimingConditions(game: GameType, player: PlayerType, target?: string): boolean {
    // Can be played when there's an active attack or during defensive phase
    return game.currentAction !== undefined || game.currentPlayer !== player;
  }

  protected validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean {
    // Block attack doesn't need additional validation
    return true;
  }

  execute(game: GameType, player: PlayerType, target?: string): EffectCardResult {
    // Import StatusManager here to avoid circular dependency
    const { StatusManager, StatusType } = require("../../EffectCards");
    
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
}