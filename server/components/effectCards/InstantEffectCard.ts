import { BaseEffectCard, EffectCardResult } from "./BaseEffectCard";
import { GameType, PlayerType } from "../../types";

/**
 * Base class for effect cards that can be activated at any time during a player's turn
 */
export abstract class InstantEffectCard extends BaseEffectCard {
  /**
   * Instant cards can generally be played at any time during a player's turn
   */
  canPlay(game: GameType, player: PlayerType, target?: string): boolean {
    // Basic validation - must be player's turn
    if (game.currentPlayer !== player) {
      return false;
    }

    // Subclasses can override this for additional validation
    return this.validateSpecificConditions(game, player, target);
  }

  /**
   * Override this method to add specific validation logic for the card
   */
  protected abstract validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean;
}