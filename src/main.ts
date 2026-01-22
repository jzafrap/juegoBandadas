import { Game, GameEventType } from './game/Game';
import { Renderer } from './ui/Renderer';
import { InputHandler } from './ui/InputHandler';
import { AIPlayer } from './ai/AIPlayer';

class GameApp {
  private game: Game;
  private renderer: Renderer;
  private inputHandler: InputHandler;
  private aiPlayer: AIPlayer;

  constructor() {
    this.game = new Game();
    this.renderer = new Renderer(this.game);
    this.inputHandler = new InputHandler(this.game, this.renderer);
    this.aiPlayer = new AIPlayer(this.game);
  }

  async start(): Promise<void> {
    // Set up event listeners
    this.game.on(this.handleGameEvent.bind(this));

    // Set up input handling
    this.inputHandler.setup();

    // Initialize with animation
    await this.initializeWithAnimation();
  }

  private async initializeWithAnimation(): Promise<void> {
    this.game.initialize();

    // Render static elements first
    this.renderer.renderLegend();
    this.renderer.renderDeckCount();
    this.renderer.renderPlayerCollection();
    this.renderer.renderAICollection();

    // Animate the initial deal
    await this.renderer.animateInitialDeal();

    // Final render to ensure everything is in place
    this.renderer.render();
  }

  private handleGameEvent(event: GameEventType, data?: unknown): void {
    switch (event) {
      case 'stateChange':
        this.renderer.render();
        this.checkAITurn();
        break;

      case 'cardsPlaced':
        // Rendering handled by input handler
        break;

      case 'sandwichCollected':
        // Could add visual feedback here
        break;

      case 'flockFormed':
        this.renderer.render();
        break;

      case 'rowRefilled':
        this.renderer.render();
        break;

      case 'turnEnd':
        this.renderer.hideFlockPanel();
        break;

      case 'gameOver':
        this.handleGameOver(data as { winner: number });
        break;
    }
  }

  private async checkAITurn(): Promise<void> {
    const state = this.game.getState();

    if (state.phase === 'aiTurn') {
      await this.aiPlayer.executeTurn();
      this.renderer.render();
    }
  }

  private async handleGameOver(_data: { winner: number }): Promise<void> {
    const winner = this.game.getWinner();
    const title = winner?.isAI ? 'Derrota' : 'Victoria';
    const message = winner?.isAI
      ? 'La IA ha completado su colección primero.'
      : 'Has completado tu colección primero.';

    await this.renderer.showModal(title, message, 'Jugar de nuevo');

    // Restart game with animation
    await this.initializeWithAnimation();
  }
}

// Start the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new GameApp();
  app.start();
});
