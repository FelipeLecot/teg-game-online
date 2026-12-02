import { BaseEffectCard, EffectCardResult } from "./BaseEffectCard";
import { GameType, PlayerType } from "../../types";

/**
 * Base class for effect cards that have timing restrictions and cannot be activated at any time
 */
export abstract class ConditionalEffectCard extends BaseEffectCard {
  /**
   * Conditional cards have specific timing or game state requirements
   */
  canPlay(game: GameType, player: PlayerType, target?: string): boolean {
    // Basic validation - must be player's turn (unless it's a reactive card)
    if (!this.canPlayOnOtherTurns() && game.currentPlayer !== player) {
      return false;
    }

    // Check specific timing conditions
    return this.checkTimingConditions(game, player, target) && 
           this.validateSpecificConditions(game, player, target);
  }

  /**
   * Override this to specify if the card can be played during other players' turns
   * (e.g., defensive cards, reaction cards)
   */
  protected canPlayOnOtherTurns(): boolean {
    return false;
  }

  /**
   * Override this method to define specific timing requirements
   * (e.g., only during attack phase, only when defending, etc.)
   */
  protected abstract checkTimingConditions(game: GameType, player: PlayerType, target?: string): boolean;

  /**
   * Override this method to add specific validation logic for the card
   */
  protected abstract validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean;
}