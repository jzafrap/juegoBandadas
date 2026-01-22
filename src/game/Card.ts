import { Card, Species, SPECIES_DATA } from '../types';

let cardIdCounter = 0;

export function createCard(species: Species): Card {
  return {
    species,
    id: `card-${species}-${cardIdCounter++}`,
  };
}

export function getSpeciesInfo(species: Species) {
  return SPECIES_DATA[species];
}

export function resetCardCounter(): void {
  cardIdCounter = 0;
}
