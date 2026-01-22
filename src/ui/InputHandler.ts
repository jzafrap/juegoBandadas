import { Species, Side } from '../types';
import { Game } from '../game/Game';
import { Renderer } from './Renderer';

export class InputHandler {
  private game: Game;
  private renderer: Renderer;

  constructor(game: Game, renderer: Renderer) {
    this.game = game;
    this.renderer = renderer;
  }

  setup(): void {
    this.setupHandClickHandlers();
    this.setupDropZoneHandlers();
    this.setupFlockPanelHandlers();
    this.setupKeyboardHandlers();
  }

  private setupHandClickHandlers(): void {
    const handEl = document.getElementById('player-hand');
    if (!handEl) return;

    handEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const groupEl = target.closest('.hand-group') as HTMLElement;

      if (!groupEl) return;

      const species = groupEl.dataset.species as Species;
      if (!species) return;

      const state = this.game.getState();

      if (state.phase === 'selectCards') {
        this.game.selectSpecies(species);
        this.renderer.render();
      } else if (state.phase === 'selectRow' && state.selectedSpecies === species) {
        // Clicking same species cancels selection
        this.game.cancelSelection();
        this.renderer.render();
      }
    });
  }

  private setupDropZoneHandlers(): void {
    const dropZones = document.querySelectorAll('.drop-zone');

    dropZones.forEach((zone) => {
      zone.addEventListener('click', (e) => {
        const state = this.game.getState();
        if (state.phase !== 'selectRow') return;

        const target = e.currentTarget as HTMLElement;
        const rowEl = target.closest('.row') as HTMLElement;
        if (!rowEl) return;

        const rowIndex = parseInt(rowEl.dataset.row || '0', 10);
        const side = target.dataset.side as Side;

        const result = this.game.placeCards(rowIndex, side);

        if (result) {
          this.renderer.render();
          this.renderer.animateCardsPlaced(rowIndex);

          if (result.sandwichResult.didSandwich) {
            this.renderer.animateSandwich(rowIndex);
          }

          // Check if flock panel should be shown
          this.checkFlockPanel();
        }
      });
    });
  }

  private setupFlockPanelHandlers(): void {
    const smallBtn = document.getElementById('flock-small');
    const largeBtn = document.getElementById('flock-large');
    const skipBtn = document.getElementById('flock-skip');

    if (smallBtn) {
      smallBtn.addEventListener('click', () => {
        const species = (smallBtn as HTMLElement).dataset.species as Species;
        if (species) {
          this.game.formFlock(species, 'small');
          this.renderer.hideFlockPanel();
          this.renderer.render();
          this.checkFlockPanel();
        }
      });
    }

    if (largeBtn) {
      largeBtn.addEventListener('click', () => {
        const species = (largeBtn as HTMLElement).dataset.species as Species;
        if (species) {
          this.game.formFlock(species, 'large');
          this.renderer.hideFlockPanel();
          this.renderer.render();
          this.checkFlockPanel();
        }
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        this.game.skipFlock();
        this.renderer.hideFlockPanel();
        this.renderer.render();
      });
    }
  }

  private setupKeyboardHandlers(): void {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const state = this.game.getState();
        if (state.phase === 'selectRow') {
          this.game.cancelSelection();
          this.renderer.render();
        } else if (state.phase === 'formFlock') {
          this.game.skipFlock();
          this.renderer.hideFlockPanel();
          this.renderer.render();
        }
      }
    });
  }

  private checkFlockPanel(): void {
    const state = this.game.getState();

    if (state.phase === 'formFlock') {
      const player = this.game.getCurrentPlayer();
      const flockable = player.getFlockableSpecies();

      if (flockable.length > 0) {
        this.renderer.showFlockPanel(flockable);
      }
    }
  }
}
