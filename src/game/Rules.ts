import { Species, Side, PlaceAction, NUM_ROWS } from '../types';
import { Board } from './Board';
import { Player } from './Player';

export interface ValidMove {
  species: Species;
  rowIndex: number;
  side: Side;
  wouldSandwich: boolean;
  sandwichSize: number;
}

export function getValidMoves(player: Player, board: Board): ValidMove[] {
  const moves: ValidMove[] = [];
  const speciesInHand = player.getSpeciesInHand();

  for (const species of speciesInHand) {
    for (let rowIndex = 0; rowIndex < NUM_ROWS; rowIndex++) {
      const row = board.getRow(rowIndex);
      const hasSpeciesInRow = board.hasSpeciesInRow(rowIndex, species);

      // Calculate potential sandwich for each side
      for (const side of ['left', 'right'] as Side[]) {
        let wouldSandwich = false;
        let sandwichSize = 0;

        if (hasSpeciesInRow) {
          // Calculate sandwich size
          sandwichSize = calculateSandwichSize(row, species, side);
          wouldSandwich = sandwichSize > 0;
        }

        moves.push({
          species,
          rowIndex,
          side,
          wouldSandwich,
          sandwichSize,
        });
      }
    }
  }

  return moves;
}

function calculateSandwichSize(
  row: { species: Species }[],
  placedSpecies: Species,
  side: Side
): number {
  if (row.length === 0) return 0;

  // Find indices of the placed species in the row
  const speciesIndices: number[] = [];
  for (let i = 0; i < row.length; i++) {
    if (row[i].species === placedSpecies) {
      speciesIndices.push(i);
    }
  }

  if (speciesIndices.length === 0) return 0;

  if (side === 'left') {
    // Placing on left - cards between left edge and first species card are collected
    const firstIndex = speciesIndices[0];
    return firstIndex;
  } else {
    // Placing on right - cards between last species card and right edge are collected
    const lastIndex = speciesIndices[speciesIndices.length - 1];
    return row.length - 1 - lastIndex;
  }
}

export function isValidPlacement(
  action: PlaceAction,
  player: Player,
  _board: Board
): boolean {
  // Player must have cards of this species
  const cardsOfSpecies = player.getCardsOfSpecies(action.species);
  return cardsOfSpecies.length > 0;
}

export function validateFlockFormation(
  player: Player,
  species: Species,
  size: 'small' | 'large'
): boolean {
  return player.canFormFlock(species, size);
}
