import { Species, Side, SPECIES_DATA } from '../types';
import { Game } from '../game/Game';
import { Board } from '../game/Board';
import { Player } from '../game/Player';
import { getValidMoves, ValidMove } from '../game/Rules';

interface ScoredMove extends ValidMove {
  score: number;
}

export class AIPlayer {
  private game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  async executeTurn(): Promise<void> {
    // Add delay for better UX
    await this.delay(800);

    const aiPlayer = this.game.getAIPlayer();
    const board = this.game.getBoard();

    // Get all valid moves
    const validMoves = getValidMoves(aiPlayer, board);

    if (validMoves.length === 0) {
      // No valid moves - shouldn't happen if hand is not empty
      this.game.aiTurnComplete();
      return;
    }

    // Score and choose best move
    const scoredMoves = this.scoreMoves(validMoves, aiPlayer, board);
    const bestMove = this.selectBestMove(scoredMoves);

    // Execute the move
    this.game.executeAIMove(bestMove.species, bestMove.rowIndex, bestMove.side);

    await this.delay(500);

    // Handle flock formation
    await this.handleFlockFormation();

    // Complete turn
    this.game.aiTurnComplete();
  }

  private scoreMoves(
    moves: ValidMove[],
    player: Player,
    board: Board
  ): ScoredMove[] {
    return moves.map((move) => ({
      ...move,
      score: this.evaluateMove(move, player, board),
    }));
  }

  private evaluateMove(
    move: ValidMove,
    player: Player,
    _board: Board
  ): number {
    let score = 0;

    // Base score from sandwich size
    if (move.wouldSandwich) {
      score += move.sandwichSize * 10;
    }

    // Bonus for species we're collecting
    const collectionCount = player.getCollectionCount(move.species);
    if (collectionCount === 1) {
      // We need one more of this species for double flock
      score += 15;
    }

    // Check if this move could lead to forming a flock
    const cardsInHand = player.countSpeciesInHand(move.species);
    const info = SPECIES_DATA[move.species];

    // After placing all cards, we'd have sandwichSize cards if there's a sandwich
    const potentialHandCount = move.wouldSandwich ? move.sandwichSize : 0;

    if (
      potentialHandCount >= info.smallFlock &&
      collectionCount < 2
    ) {
      score += 25; // Can form a small flock
    }
    if (
      potentialHandCount >= info.largeFlock &&
      collectionCount < 2
    ) {
      score += 35; // Can form a large flock
    }

    // Slight preference for rows with fewer cards (keep board manageable)
    // This is removed as we don't have easy access to row length here

    // Small random factor to prevent predictable play
    score += Math.random() * 3;

    // Penalize wasting many cards without benefit
    if (!move.wouldSandwich && cardsInHand > 3) {
      score -= 5;
    }

    return score;
  }

  private selectBestMove(moves: ScoredMove[]): ScoredMove {
    // Sort by score descending
    moves.sort((a, b) => b.score - a.score);

    // Sometimes pick second best for variety (20% chance)
    if (moves.length > 1 && Math.random() < 0.2) {
      return moves[1];
    }

    return moves[0];
  }

  private async handleFlockFormation(): Promise<void> {
    const aiPlayer = this.game.getAIPlayer();

    // Keep forming flocks while possible and beneficial
    let iterations = 0;
    const maxIterations = 10; // Safety limit

    while (iterations < maxIterations) {
      iterations++;

      const flockable = aiPlayer.getFlockableSpecies();

      if (flockable.length === 0) {
        break;
      }

      // Decide whether to form a flock
      const bestFlock = this.chooseBestFlock(flockable, aiPlayer);

      if (bestFlock) {
        await this.delay(600);
        this.game.executeAIFlock(bestFlock.species, bestFlock.size);
      } else {
        // Skip flock formation
        this.game.skipAIFlock();
        break;
      }
    }
  }

  private chooseBestFlock(
    flockable: { species: Species; canSmall: boolean; canLarge: boolean }[],
    player: Player
  ): { species: Species; size: 'small' | 'large' } | null {
    let bestChoice: { species: Species; size: 'small' | 'large'; score: number } | null = null;

    for (const option of flockable) {
      const collectionCount = player.getCollectionCount(option.species);
      const info = SPECIES_DATA[option.species];
      const cardsInHand = player.countSpeciesInHand(option.species);

      // Prefer large flock if we don't have any of this species yet
      if (option.canLarge && collectionCount === 0) {
        const score = 100 - info.largeFlock; // Prefer easier large flocks
        if (!bestChoice || score > bestChoice.score) {
          bestChoice = { species: option.species, size: 'large', score };
        }
      }

      // Prefer small flock if we already have one
      if (option.canSmall && collectionCount === 1) {
        const score = 150 - info.smallFlock; // High priority for completing doubles
        if (!bestChoice || score > bestChoice.score) {
          bestChoice = { species: option.species, size: 'small', score };
        }
      }

      // If we can do large and have 0, prefer that to diversify
      if (option.canLarge && collectionCount === 0) {
        const score = 80 - info.largeFlock;
        if (!bestChoice || score > bestChoice.score) {
          bestChoice = { species: option.species, size: 'large', score };
        }
      }

      // Otherwise, prefer small flock to conserve cards
      if (option.canSmall && collectionCount === 0) {
        // Only do small if we have many extra cards
        const extraCards = cardsInHand - info.smallFlock;
        if (extraCards >= 2) {
          const score = 50 + extraCards;
          if (!bestChoice || score > bestChoice.score) {
            bestChoice = { species: option.species, size: 'small', score };
          }
        }
      }
    }

    return bestChoice;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
