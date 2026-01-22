import { Card, Species, Side, NUM_ROWS } from '../types';

export interface SandwichResult {
  collectedCards: Card[];
  didSandwich: boolean;
}

export class Board {
  private rows: Card[][] = [];

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    this.rows = [];
    for (let i = 0; i < NUM_ROWS; i++) {
      this.rows.push([]);
    }
  }

  getRow(index: number): Card[] {
    return [...this.rows[index]];
  }

  getAllRows(): Card[][] {
    return this.rows.map((row) => [...row]);
  }

  initializeRow(rowIndex: number, cards: Card[]): void {
    this.rows[rowIndex] = [...cards];
  }

  placeCards(rowIndex: number, side: Side, cards: Card[]): SandwichResult {
    if (cards.length === 0) {
      return { collectedCards: [], didSandwich: false };
    }

    const species = cards[0].species;
    const row = this.rows[rowIndex];

    // Find if this species exists in the row
    const existingIndex = row.findIndex((card) => card.species === species);

    if (existingIndex === -1) {
      // No existing cards of this species - just add to the side
      if (side === 'left') {
        this.rows[rowIndex] = [...cards, ...row];
      } else {
        this.rows[rowIndex] = [...row, ...cards];
      }
      return { collectedCards: [], didSandwich: false };
    }

    // Sandwich! Collect cards between the placed cards and existing same species
    const collectedCards: Card[] = [];

    if (side === 'left') {
      // Cards placed on left, find rightmost existing card of same species
      let lastIndex = existingIndex;
      for (let i = existingIndex; i < row.length; i++) {
        if (row[i].species === species) {
          lastIndex = i;
        } else {
          break;
        }
      }
      // Collect all cards between position 0 and the existing species (exclusive)
      for (let i = 0; i < existingIndex; i++) {
        collectedCards.push(row[i]);
      }
      // New row: placed cards + existing species cards + remaining cards
      const existingSpeciesCards = row.slice(existingIndex, lastIndex + 1);
      const remainingCards = row.slice(lastIndex + 1);
      this.rows[rowIndex] = [...cards, ...existingSpeciesCards, ...remainingCards];
    } else {
      // Cards placed on right, find leftmost existing card of same species
      let firstIndex = existingIndex;
      for (let i = row.length - 1; i >= 0; i--) {
        if (row[i].species === species) {
          firstIndex = i;
        } else if (i < firstIndex) {
          break;
        }
      }
      // Find the end of the consecutive species cards
      let lastIndex = firstIndex;
      for (let i = firstIndex; i < row.length; i++) {
        if (row[i].species === species) {
          lastIndex = i;
        } else {
          break;
        }
      }
      // Collect all cards after the existing species
      for (let i = lastIndex + 1; i < row.length; i++) {
        collectedCards.push(row[i]);
      }
      // New row: cards before + existing species cards + placed cards
      const cardsBefore = row.slice(0, firstIndex);
      const existingSpeciesCards = row.slice(firstIndex, lastIndex + 1);
      this.rows[rowIndex] = [...cardsBefore, ...existingSpeciesCards, ...cards];
    }

    // Remove collected cards from the row (they're already removed by reconstruction)
    return { collectedCards, didSandwich: collectedCards.length > 0 };
  }

  isRowEmpty(rowIndex: number): boolean {
    return this.rows[rowIndex].length === 0;
  }

  getEmptyRowIndices(): number[] {
    return this.rows
      .map((row, index) => (row.length === 0 ? index : -1))
      .filter((index) => index !== -1);
  }

  clearRow(rowIndex: number): Card[] {
    const cards = [...this.rows[rowIndex]];
    this.rows[rowIndex] = [];
    return cards;
  }

  getSpeciesInRow(rowIndex: number): Species[] {
    const species = new Set<Species>();
    for (const card of this.rows[rowIndex]) {
      species.add(card.species);
    }
    return Array.from(species);
  }

  hasSpeciesInRow(rowIndex: number, species: Species): boolean {
    return this.rows[rowIndex].some((card) => card.species === species);
  }

  addCardToRight(rowIndex: number, card: Card): void {
    this.rows[rowIndex].push(card);
  }

  countSpeciesInRow(rowIndex: number): number {
    const species = new Set<Species>();
    for (const c of this.rows[rowIndex]) {
      species.add(c.species);
    }
    return species.size;
  }

  reset(): void {
    this.initialize();
  }
}
