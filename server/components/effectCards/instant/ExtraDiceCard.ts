import { InstantEffectCard, EffectCardResult } from "../InstantEffectCard";
import { GameType, PlayerType, EnumEffectCards, EnumEffectTargetCards } from "../../../types";

export class ExtraDiceCard extends InstantEffectCard {
  readonly name = "Extra Dice";
  readonly description = "Draw 2 additional dice cards";
  readonly type = EnumEffectCards.Buff;
  readonly target = EnumEffectTargetCards.Players;

  protected validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean {
    // Extra dice card doesn't need additional validation beyond base class
    return true;
  }

  execute(game: GameType, player: PlayerType, target?: string): EffectCardResult {
    const extraCards = game.getDiceCard(2);
    player.addDiceCards(extraCards);
    
    return {
      action: "extra_dice_drawn",
      cardsReceived: extraCards.length,
      cardsDiscarded: 0
    };
  }
}