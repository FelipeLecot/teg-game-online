# Effect Cards System

This directory contains the new class-based effect card system, designed to be modular and easily extensible.

## Structure

```
effectCards/
├── BaseEffectCard.ts          # Abstract base class for all effect cards
├── InstantEffectCard.ts       # Base class for cards that can be played anytime
├── ConditionalEffectCard.ts   # Base class for timing-restricted cards  
├── EffectCardRegistry.ts      # Registry for managing all cards
├── instant/                   # Instant effect cards
│   ├── SpyCard.ts
│   ├── ExtraDiceCard.ts
│   ├── StealCardCard.ts
│   └── InstantConquerCard.ts
└── conditional/               # Conditional effect cards
    ├── BlockAttackCard.ts
    └── ConditionalConquerCard.ts
```

## Card Types

### Instant Effect Cards (`InstantEffectCard`)
- Can be played at any time during the player's turn
- Examples: Spy, Extra Dice, Steal Card, Instant Conquer

### Conditional Effect Cards (`ConditionalEffectCard`)
- Have timing restrictions or special conditions
- Can be reactive (playable during other players' turns)
- Examples: Block Attack, Conditional Conquer

## Adding New Effect Cards

### 1. Create the Card Class

For **instant cards**, extend `InstantEffectCard`:

```typescript
import { InstantEffectCard, EffectCardResult } from "../InstantEffectCard";
import { GameType, PlayerType, EnumEffectCards, EnumEffectTargetCards } from "../../../types";

export class YourNewCard extends InstantEffectCard {
  readonly name = "Your Card Name";
  readonly description = "Description of what the card does";
  readonly type = EnumEffectCards.YourType;
  readonly target = EnumEffectTargetCards.YourTarget;

  protected validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean {
    // Add your validation logic here
    return true;
  }

  execute(game: GameType, player: PlayerType, target?: string): EffectCardResult {
    // Add your card effect logic here
    return {
      action: "your_action",
      // ... other result properties
    };
  }
}
```

For **conditional cards**, extend `ConditionalEffectCard`:

```typescript
import { ConditionalEffectCard, EffectCardResult } from "../ConditionalEffectCard";

export class YourConditionalCard extends ConditionalEffectCard {
  // ... similar structure ...

  protected canPlayOnOtherTurns(): boolean {
    return false; // Set to true for reactive cards
  }

  protected checkTimingConditions(game: GameType, player: PlayerType, target?: string): boolean {
    // Define when this card can be played
    return true;
  }

  protected validateSpecificConditions(game: GameType, player: PlayerType, target?: string): boolean {
    // Additional validation beyond timing
    return true;
  }
}
```

### 2. Register the Card

Add your new card to `EffectCardRegistry.ts`:

```typescript
import { YourNewCard } from "./instant/YourNewCard"; // or "./conditional/YourNewCard"

static {
  // ... existing registrations ...
  this.registerCard("Your Card Name", () => new YourNewCard());
}
```

### 3. Update Types (if needed)

If you need new enum values, add them to `types.ts`:

```typescript
export enum EnumEffectCards {
  // ... existing values ...
  YourNewType = 'your_new_type'
}
```

## Benefits of This System

1. **Modularity**: Each card is its own class with encapsulated logic
2. **Type Safety**: Full TypeScript support with proper inheritance
3. **Easy Extension**: Just create a new class and register it
4. **Validation**: Built-in `canPlay()` method for timing and condition checks
5. **Backwards Compatibility**: Existing code continues to work via `EFFECT_CARDS` export
6. **Separation of Concerns**: Clear distinction between instant and conditional cards

## Testing Your Cards

You can test individual cards easily:

```typescript
const card = EffectCardRegistry.getCard("Your Card Name");
if (card && card.canPlay(game, player, target)) {
  const result = card.execute(game, player, target);
  console.log(result);
}
```

## Migration from Old System

The old array-based system in `EffectCards.ts` has been replaced, but the `EFFECT_CARDS` export is maintained for backwards compatibility. The `EffectCardExecutor.executeCard()` method now uses the registry system internally.