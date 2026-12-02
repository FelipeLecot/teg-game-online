import { BaseEffectCard } from "./BaseEffectCard";

// Instant cards
import { SpyCard } from "./instant/SpyCard";
import { ExtraDiceCard } from "./instant/ExtraDiceCard";
import { StealCardCard } from "./instant/StealCardCard";
import { InstantConquerCard } from "./instant/InstantConquerCard";

// Conditional cards  
import { BlockAttackCard } from "./conditional/BlockAttackCard";
import { ConditionalConquerCard } from "./conditional/ConditionalConquerCard";

export class EffectCardRegistry {
  private static cards: Map<string, () => BaseEffectCard> = new Map();

  static {
    // Register all effect cards
    this.registerCard("Spy", () => new SpyCard());
    this.registerCard("Extra Dice", () => new ExtraDiceCard());
    this.registerCard("Steal Card", () => new StealCardCard());
    this.registerCard("Instant Conquer", () => new InstantConquerCard());
    this.registerCard("Block Attack", () => new BlockAttackCard());
    this.registerCard("Conditional Conquer", () => new ConditionalConquerCard());
  }

  /**
   * Register a new effect card
   */
  static registerCard(name: string, factory: () => BaseEffectCard): void {
    this.cards.set(name, factory);
  }

  /**
   * Get a new instance of an effect card by name
   */
  static getCard(name: string): BaseEffectCard | null {
    const factory = this.cards.get(name);
    return factory ? factory() : null;
  }

  /**
   * Get all registered card names
   */
  static getAllCardNames(): string[] {
    return Array.from(this.cards.keys());
  }

  /**
   * Get metadata for all registered cards
   */
  static getAllCardMetadata() {
    const metadata: any[] = [];
    for (const [name, factory] of this.cards.entries()) {
      const card = factory();
      metadata.push(card.getMetadata());
    }
    return metadata;
  }

  /**
   * Check if a card is registered
   */
  static hasCard(name: string): boolean {
    return this.cards.has(name);
  }
}