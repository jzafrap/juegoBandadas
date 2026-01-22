import {
  Card,
  Species,
  SPECIES_DATA,
  WIN_SPECIES_COUNT,
  WIN_DOUBLE_FLOCK_COUNT,
} from '../types';

export class Player {
  private hand: Card[] = [];
  private collection: Map<Species, number> = new Map();
  public readonly isAI: boolean;
  public readonly name: string;

  constructor(name: string, isAI: boolean = false) {
    this.name = name;
    this.isAI = isAI;
    this.initializeCollection();
  }

  private initializeCollection(): void {
    for (const species of Object.values(Species)) {
      this.collection.set(species, 0);
    }
  }

  getHand(): Card[] {
    return [...this.hand];
  }

  getHandSize(): number {
    return this.hand.length;
  }

  addToHand(cards: Card[]): void {
    this.hand.push(...cards);
  }

  removeFromHand(cards: Card[]): void {
    const cardIds = new Set(cards.map((c) => c.id));
    this.hand = this.hand.filter((card) => !cardIds.has(card.id));
  }

  getCardsOfSpecies(species: Species): Card[] {
    return this.hand.filter((card) => card.species === species);
  }

  getSpeciesInHand(): Species[] {
    const species = new Set<Species>();
    for (const card of this.hand) {
      species.add(card.species);
    }
    return Array.from(species);
  }

  countSpeciesInHand(species: Species): number {
    return this.hand.filter((card) => card.species === species).length;
  }

  hasEmptyHand(): boolean {
    return this.hand.length === 0;
  }

  getCollection(): Map<Species, number> {
    return new Map(this.collection);
  }

  getCollectionCount(species: Species): number {
    return this.collection.get(species) || 0;
  }

  addToCollection(species: Species): void {
    const current = this.collection.get(species) || 0;
    if (current < 2) {
      this.collection.set(species, current + 1);
    }
  }

  canFormFlock(species: Species, size: 'small' | 'large'): boolean {
    const count = this.countSpeciesInHand(species);
    const info = SPECIES_DATA[species];
    const required = size === 'small' ? info.smallFlock : info.largeFlock;
    const collectionCount = this.getCollectionCount(species);

    // Can't add more than 2 of a species to collection
    // Small flock adds 1, large flock adds 2
    const cardsToAdd = size === 'small' ? 1 : 2;
    if (collectionCount + cardsToAdd > 2) {
      return false;
    }

    return count >= required;
  }

  formFlock(species: Species, size: 'small' | 'large'): Card[] {
    if (!this.canFormFlock(species, size)) {
      return [];
    }

    const info = SPECIES_DATA[species];
    const required = size === 'small' ? info.smallFlock : info.largeFlock;

    // Remove required cards from hand
    const speciesCards = this.getCardsOfSpecies(species);
    const discardedCards = speciesCards.slice(0, required);
    this.removeFromHand(discardedCards);

    // Add to collection: small flock = 1, large flock = 2
    const cardsToAdd = size === 'small' ? 1 : 2;
    for (let i = 0; i < cardsToAdd; i++) {
      this.addToCollection(species);
    }

    return discardedCards;
  }

  getFlockableSpecies(): { species: Species; canSmall: boolean; canLarge: boolean }[] {
    const result: { species: Species; canSmall: boolean; canLarge: boolean }[] = [];

    for (const species of this.getSpeciesInHand()) {
      const canSmall = this.canFormFlock(species, 'small');
      const canLarge = this.canFormFlock(species, 'large');

      if (canSmall || canLarge) {
        result.push({ species, canSmall, canLarge });
      }
    }

    return result;
  }

  checkVictory(): boolean {
    // Condition 1: 7 different species in collection
    let speciesCount = 0;
    let doubleFlockCount = 0;

    for (const count of this.collection.values()) {
      if (count > 0) {
        speciesCount++;
      }
      if (count >= 2) {
        doubleFlockCount++;
      }
    }

    if (speciesCount >= WIN_SPECIES_COUNT) {
      return true;
    }

    // Condition 2: 2 species with both small and large flocks (2 cards each)
    if (doubleFlockCount >= WIN_DOUBLE_FLOCK_COUNT) {
      return true;
    }

    return false;
  }

  reset(): void {
    this.hand = [];
    this.initializeCollection();
  }
}
