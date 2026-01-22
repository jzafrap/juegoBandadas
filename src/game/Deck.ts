import { Card, Species, SPECIES_DATA } from '../types';
import { createCard, resetCardCounter } from './Card';

export class Deck {
  private cards: Card[] = [];

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    resetCardCounter();
    this.cards = [];

    for (const species of Object.values(Species)) {
      const info = SPECIES_DATA[species];
      for (let i = 0; i < info.totalCards; i++) {
        this.cards.push(createCard(species));
      }
    }

    this.shuffle();
  }

  shuffle(): void {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  draw(count: number = 1): Card[] {
    const drawn: Card[] = [];
    for (let i = 0; i < count && this.cards.length > 0; i++) {
      drawn.push(this.cards.pop()!);
    }
    return drawn;
  }

  addToBottom(cards: Card[]): void {
    this.cards.unshift(...cards);
  }

  get size(): number {
    return this.cards.length;
  }

  isEmpty(): boolean {
    return this.cards.length === 0;
  }

  reset(): void {
    this.initialize();
  }
}
