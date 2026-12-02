import { InstantEffectCard, EffectCardResult } from "../InstantEffectCard";
import { GameType, PlayerType, EnumEffectCards, EnumEffectTargetCards } from "../../../types";

export class InstantConquerCard extends InstantEffectCard {
  readonly name = "Instant Conquer";
  readonly description = "Instantly conquer a neighboring country";
  readonly type = EnumEffectCards.Conquer;
  readonly target = EnumEffectTargetCards.Countries;

  protected validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean {
    if (!target) {
      return false; // Requires a target country
    }
    
    const country = game.countries.find(c => c.name === target);
    if (!country) {
      return false; // Target country not found
    }
    
    if (country.owner === player) {
      return false; // You already own this country
    }
    
    // Check if country is neighbor to any player's country
    const playerCountries = player.countries.map(c => c.name);
    const isNeighbor = playerCountries.some(playerCountry => 
      country.isNeighbor(playerCountry)
    );
    
    if (!isNeighbor) {
      return false; // Can only instantly conquer neighboring countries
    }

    return true;
  }

  execute(game: GameType, player: PlayerType, target?: string): EffectCardResult {
    if (!target) {
      throw new Error("Instant conquer requires a target country");
    }
    
    const country = game.countries.find(c => c.name === target);
    if (!country) {
      throw new Error("Target country not found");
    }

    const previousOwner = country.owner?.name;
    country.changeOwner(player);
    
    return {
      action: "country_conquered",
      country: target,
      newOwner: player.name,
      previousOwner: previousOwner
    };
  }
}