export enum Species {
  Flamingo = 'flamingo',
  Owl = 'owl',
  Toucan = 'toucan',
  Duck = 'duck',
  Parrot = 'parrot',
  Crow = 'crow',
  Magpie = 'magpie',
  Sparrow = 'sparrow',
}

export interface SpeciesInfo {
  name: string;
  totalCards: number;
  smallFlock: number;
  largeFlock: number;
  color: string;
  icon: string;
}

export const SPECIES_DATA: Record<Species, SpeciesInfo> = {
  [Species.Flamingo]: {
    name: 'Flamingo',
    totalCards: 7,
    smallFlock: 3,
    largeFlock: 4,
    color: '#FF69B4',
    icon: '🦩',
  },
  [Species.Owl]: {
    name: 'Búho',
    totalCards: 10,
    smallFlock: 3,
    largeFlock: 5,
    color: '#8B4513',
    icon: '🦉',
  },
  [Species.Toucan]: {
    name: 'Tucán',
    totalCards: 10,
    smallFlock: 3,
    largeFlock: 5,
    color: '#FF8C00',
    icon: '🐦',
  },
  [Species.Duck]: {
    name: 'Pato',
    totalCards: 13,
    smallFlock: 4,
    largeFlock: 6,
    color: '#32CD32',
    icon: '🦆',
  },
  [Species.Parrot]: {
    name: 'Loro',
    totalCards: 13,
    smallFlock: 4,
    largeFlock: 6,
    color: '#FF0000',
    icon: '🦜',
  },
  [Species.Crow]: {
    name: 'Cuervo',
    totalCards: 17,
    smallFlock: 5,
    largeFlock: 7,
    color: '#2F2F2F',
    icon: '🦅',
  },
  [Species.Magpie]: {
    name: 'Urraca',
    totalCards: 20,
    smallFlock: 6,
    largeFlock: 8,
    color: '#4169E1',
    icon: '🐤',
  },
  [Species.Sparrow]: {
    name: 'Gorrión',
    totalCards: 20,
    smallFlock: 6,
    largeFlock: 8,
    color: '#D2691E',
    icon: '🐥',
  },
};

export interface Card {
  species: Species;
  id: string;
}

export type Side = 'left' | 'right';

export interface PlaceAction {
  species: Species;
  rowIndex: number;
  side: Side;
}

export interface FlockAction {
  species: Species;
  size: 'small' | 'large';
}

export type GamePhase =
  | 'selectCards'
  | 'selectRow'
  | 'formFlock'
  | 'aiTurn'
  | 'gameOver';

export interface GameState {
  phase: GamePhase;
  currentPlayerIndex: number;
  selectedSpecies: Species | null;
  winner: number | null;
}

export const INITIAL_HAND_SIZE = 8;
export const INITIAL_ROW_CARDS = 3;
export const NUM_ROWS = 4;
export const TOTAL_SPECIES = 8;
export const WIN_SPECIES_COUNT = 7;
export const WIN_DOUBLE_FLOCK_COUNT = 2;
