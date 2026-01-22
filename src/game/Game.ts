import {
  Card,
  Species,
  Side,
  GamePhase,
  GameState,
  INITIAL_HAND_SIZE,
  INITIAL_ROW_CARDS,
  NUM_ROWS,
} from '../types';
import { Board, SandwichResult } from './Board';
import { Deck } from './Deck';
import { Player } from './Player';

export interface TurnResult {
  placedCards: Card[];
  sandwichResult: SandwichResult;
  drawnCards: Card[];
  flockFormed: boolean;
  flockSpecies?: Species;
  flockSize?: 'small' | 'large';
  discardedCards: Card[];
  rowsRefilled: number[];
}

export type GameEventType =
  | 'stateChange'
  | 'cardsPlaced'
  | 'sandwichCollected'
  | 'flockFormed'
  | 'cardsDrawn'
  | 'rowRefilled'
  | 'turnEnd'
  | 'gameOver';

export type GameEventCallback = (event: GameEventType, data?: unknown) => void;

export class Game {
  private board: Board;
  private deck: Deck;
  private players: Player[];
  private state: GameState;
  private eventListeners: GameEventCallback[] = [];
  private lastTurnResult: TurnResult | null = null;

  constructor() {
    this.board = new Board();
    this.deck = new Deck();
    this.players = [new Player('Jugador', false), new Player('IA', true)];
    this.state = {
      phase: 'selectCards',
      currentPlayerIndex: 0,
      selectedSpecies: null,
      winner: null,
    };
  }

  initialize(): void {
    this.board.reset();
    this.deck.reset();

    for (const player of this.players) {
      player.reset();
    }

    this.state = {
      phase: 'selectCards',
      currentPlayerIndex: 0,
      selectedSpecies: null,
      winner: null,
    };

    // Deal initial hands
    for (const player of this.players) {
      const cards = this.deck.draw(INITIAL_HAND_SIZE);
      player.addToHand(cards);
    }

    // Set up initial board rows
    for (let i = 0; i < NUM_ROWS; i++) {
      const cards = this.deck.draw(INITIAL_ROW_CARDS);
      this.board.initializeRow(i, cards);
    }

    // Ensure each row has at least 2 different species
    this.ensureRowDiversity();

    this.emit('stateChange', this.getState());
  }

  on(callback: GameEventCallback): void {
    this.eventListeners.push(callback);
  }

  off(callback: GameEventCallback): void {
    this.eventListeners = this.eventListeners.filter((cb) => cb !== callback);
  }

  private emit(event: GameEventType, data?: unknown): void {
    for (const callback of this.eventListeners) {
      callback(event, data);
    }
  }

  getState(): GameState {
    return { ...this.state };
  }

  getBoard(): Board {
    return this.board;
  }

  getDeck(): Deck {
    return this.deck;
  }

  getPlayers(): Player[] {
    return this.players;
  }

  getCurrentPlayer(): Player {
    return this.players[this.state.currentPlayerIndex];
  }

  getHumanPlayer(): Player {
    return this.players.find((p) => !p.isAI)!;
  }

  getAIPlayer(): Player {
    return this.players.find((p) => p.isAI)!;
  }

  getLastTurnResult(): TurnResult | null {
    return this.lastTurnResult;
  }

  selectSpecies(species: Species): boolean {
    if (this.state.phase !== 'selectCards') {
      return false;
    }

    const player = this.getCurrentPlayer();
    if (player.countSpeciesInHand(species) === 0) {
      return false;
    }

    this.state.selectedSpecies = species;
    this.state.phase = 'selectRow';
    this.emit('stateChange', this.getState());
    return true;
  }

  cancelSelection(): void {
    if (this.state.phase === 'selectRow') {
      this.state.selectedSpecies = null;
      this.state.phase = 'selectCards';
      this.emit('stateChange', this.getState());
    }
  }

  placeCards(rowIndex: number, side: Side): TurnResult | null {
    if (this.state.phase !== 'selectRow' || this.state.selectedSpecies === null) {
      return null;
    }

    const player = this.getCurrentPlayer();
    const species = this.state.selectedSpecies;
    const cards = player.getCardsOfSpecies(species);

    if (cards.length === 0) {
      return null;
    }

    // Remove cards from hand
    player.removeFromHand(cards);

    // Place cards on board
    const sandwichResult = this.board.placeCards(rowIndex, side, cards);

    // Add collected cards to hand
    if (sandwichResult.collectedCards.length > 0) {
      player.addToHand(sandwichResult.collectedCards);
      this.emit('sandwichCollected', {
        cards: sandwichResult.collectedCards,
        rowIndex,
      });
    }

    this.emit('cardsPlaced', { cards, rowIndex, side });

    // Refill empty rows
    const rowsRefilled: number[] = [];
    for (let i = 0; i < NUM_ROWS; i++) {
      if (this.board.isRowEmpty(i) && !this.deck.isEmpty()) {
        const newCards = this.deck.draw(INITIAL_ROW_CARDS);
        this.board.initializeRow(i, newCards);
        rowsRefilled.push(i);
        this.emit('rowRefilled', { rowIndex: i, cards: newCards });
      }
    }

    // Ensure each row has at least 2 different species
    this.ensureRowDiversity();

    // Draw cards if hand is empty
    let drawnCards: Card[] = [];
    if (player.hasEmptyHand() && !this.deck.isEmpty()) {
      drawnCards = this.deck.draw(INITIAL_HAND_SIZE);
      player.addToHand(drawnCards);
      this.emit('cardsDrawn', { cards: drawnCards });
    }

    // Create turn result
    const turnResult: TurnResult = {
      placedCards: cards,
      sandwichResult,
      drawnCards,
      flockFormed: false,
      discardedCards: [],
      rowsRefilled,
    };

    this.lastTurnResult = turnResult;

    // Check for flock formation opportunity
    const flockableSpecies = player.getFlockableSpecies();
    if (flockableSpecies.length > 0) {
      this.state.phase = 'formFlock';
      this.state.selectedSpecies = null;
      this.emit('stateChange', this.getState());
    } else {
      this.endTurn();
    }

    return turnResult;
  }

  formFlock(species: Species, size: 'small' | 'large'): boolean {
    if (this.state.phase !== 'formFlock') {
      return false;
    }

    const player = this.getCurrentPlayer();
    const discardedCards = player.formFlock(species, size);

    if (discardedCards.length === 0) {
      return false;
    }

    // Add discarded cards to bottom of deck
    this.deck.addToBottom(discardedCards);

    if (this.lastTurnResult) {
      this.lastTurnResult.flockFormed = true;
      this.lastTurnResult.flockSpecies = species;
      this.lastTurnResult.flockSize = size;
      this.lastTurnResult.discardedCards = discardedCards;
    }

    this.emit('flockFormed', { species, size, discardedCards });

    // Check for victory
    if (player.checkVictory()) {
      this.state.phase = 'gameOver';
      this.state.winner = this.state.currentPlayerIndex;
      this.emit('gameOver', { winner: this.state.currentPlayerIndex });
      return true;
    }

    // Check if can form another flock
    const flockableSpecies = player.getFlockableSpecies();
    if (flockableSpecies.length > 0) {
      this.emit('stateChange', this.getState());
    } else {
      this.endTurn();
    }

    return true;
  }

  skipFlock(): void {
    if (this.state.phase === 'formFlock') {
      this.endTurn();
    }
  }

  private endTurn(): void {
    this.emit('turnEnd', { playerIndex: this.state.currentPlayerIndex });

    // Switch to next player
    this.state.currentPlayerIndex = (this.state.currentPlayerIndex + 1) % 2;
    this.state.selectedSpecies = null;

    const nextPlayer = this.getCurrentPlayer();

    if (nextPlayer.isAI) {
      this.state.phase = 'aiTurn';
    } else {
      this.state.phase = 'selectCards';
    }

    this.emit('stateChange', this.getState());
  }

  // Called by AI after it finishes its turn
  aiTurnComplete(): void {
    if (this.state.phase !== 'aiTurn') {
      return;
    }

    // Check victory after AI forms flock
    const aiPlayer = this.getAIPlayer();
    if (aiPlayer.checkVictory()) {
      this.state.phase = 'gameOver';
      this.state.winner = this.state.currentPlayerIndex;
      this.emit('gameOver', { winner: this.state.currentPlayerIndex });
      return;
    }

    this.state.phase = 'selectCards';
    this.state.currentPlayerIndex = 0;
    this.emit('stateChange', this.getState());
  }

  // For AI to execute moves directly
  executeAIMove(
    species: Species,
    rowIndex: number,
    side: Side
  ): TurnResult | null {
    if (this.state.phase !== 'aiTurn') {
      return null;
    }

    this.state.selectedSpecies = species;
    this.state.phase = 'selectRow';

    return this.placeCards(rowIndex, side);
  }

  executeAIFlock(species: Species, size: 'small' | 'large'): boolean {
    return this.formFlock(species, size);
  }

  skipAIFlock(): void {
    this.skipFlock();
  }

  isGameOver(): boolean {
    return this.state.phase === 'gameOver';
  }

  getWinner(): Player | null {
    if (this.state.winner === null) {
      return null;
    }
    return this.players[this.state.winner];
  }

  private ensureRowDiversity(): void {
    // Check each row and add cards until there are at least 2 different species
    for (let i = 0; i < NUM_ROWS; i++) {
      while (
        this.board.countSpeciesInRow(i) < 2 &&
        !this.board.isRowEmpty(i) &&
        !this.deck.isEmpty()
      ) {
        const [card] = this.deck.draw(1);
        if (card) {
          this.board.addCardToRight(i, card);
        } else {
          break;
        }
      }
    }
  }
}
