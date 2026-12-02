import { GameType, PlayerType, EnumEffectCards, EnumEffectTargetCards } from "../../types";

export interface EffectCardResult {
  action: string;
  [key: string]: any;
}

export abstract class BaseEffectCard {
  abstract readonly name: string;
  abstract readonly description: string;
  abstract readonly type: EnumEffectCards;
  abstract readonly target: EnumEffectTargetCards;

  /**
   * Validates if the card can be played by the player in the current game state
   */
  abstract canPlay(game: GameType, player: PlayerType, target?: string): boolean;

  /**
   * Executes the effect card
   */
  abstract execute(game: GameType, player: PlayerType, target?: string): EffectCardResult;

  /**
   * Gets the card metadata for client display
   */
  getMetadata() {
    return {
      name: this.name,
      description: this.description,
      type: this.type,
      target: this.target
    };
  }
}