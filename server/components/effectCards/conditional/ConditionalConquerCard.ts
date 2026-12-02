import { ConditionalEffectCard, EffectCardResult } from "../ConditionalEffectCard";
import { GameType, PlayerType, EnumEffectCards, EnumEffectTargetCards } from "../../../types";

export class ConditionalConquerCard extends ConditionalEffectCard {
  readonly name = "Conditional Conquer";
  readonly description = "Conquer a country if you control its continent";
  readonly type = EnumEffectCards.ConquerConditional;
  readonly target = EnumEffectTargetCards.Countries;

  protected checkTimingConditions(game: GameType, player: PlayerType, target?: string): boolean {
    // Can only be played during player's turn, not during combat
    return game.currentAction === undefined;
  }

  protected validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean {
    if (!target) {
      return false; // Requires a target country
    }
    
    const country = game.countries.find(c => c.name === target);
    if (!country) {
      return false; // Target country not found
    }
    
    const continent = game.continents.find(cont => cont.name === country.continent);
    if (!continent) {
      return false; // Country's continent not found
    }
    
    if (!player.controlsContinent(continent)) {
      return false; // Must control the entire continent
    }

    return true;
  }

  execute(game: GameType, player: PlayerType, target?: string): EffectCardResult {
    if (!target) {
      throw new Error("Conditional conquer requires a target country");
    }
    
    const country = game.countries.find(c => c.name === target);
    if (!country) {
      throw new Error("Target country not found");
    }
    
    const continent = game.continents.find(cont => cont.name === country.continent);
    if (!continent) {
      throw new Error("Country's continent not found");
    }

    country.changeOwner(player);
    
    return {
      action: "conditional_conquer",
      country: target,
      continent: continent.name,
      newOwner: player.name
    };
  }
}