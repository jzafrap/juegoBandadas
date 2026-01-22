import { Card, Species, SPECIES_DATA, GamePhase } from '../types';
import { Game } from '../game/Game';
import { Player } from '../game/Player';

export class Renderer {
  private game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  render(): void {
    this.renderBoard();
    this.renderPlayerHand();
    this.renderAIHand();
    this.renderPlayerCollection();
    this.renderAICollection();
    this.renderDeckCount();
    this.renderStatus();
    this.updateDropZones();
    this.renderLegend();
  }

  renderBoard(): void {
    const board = this.game.getBoard();
    const rows = board.getAllRows();

    rows.forEach((row, index) => {
      const rowEl = document.querySelector(`.row[data-row="${index}"] .row-cards`);
      if (!rowEl) return;

      rowEl.innerHTML = '';

      row.forEach((card) => {
        const cardEl = this.createCardElement(card);
        rowEl.appendChild(cardEl);
      });
    });
  }

  renderPlayerHand(): void {
    this.renderPlayerHandInternal(false);
  }

  renderPlayerHandAnimated(): void {
    this.renderPlayerHandInternal(true);
  }

  private renderPlayerHandInternal(animated: boolean): void {
    const player = this.game.getHumanPlayer();
    const handEl = document.getElementById('player-hand');
    if (!handEl) return;

    handEl.innerHTML = '';

    // Group cards by species
    const grouped = this.groupCardsBySpecies(player.getHand());
    const state = this.game.getState();

    let groupIndex = 0;
    for (const [species, cards] of grouped) {
      const groupEl = document.createElement('div');
      groupEl.className = 'hand-group';
      groupEl.dataset.species = species;

      if (state.selectedSpecies === species) {
        groupEl.classList.add('selected');
      }

      if (animated) {
        groupEl.style.opacity = '0';
        groupEl.style.transform = 'translateY(20px)';
      }

      const stackEl = document.createElement('div');
      stackEl.className = 'card-stack';

      // Show up to 3 stacked cards
      const displayCount = Math.min(cards.length, 3);
      for (let i = 0; i < displayCount; i++) {
        const cardEl = this.createCardElement(cards[i], true);
        stackEl.appendChild(cardEl);
      }

      groupEl.appendChild(stackEl);

      // Count badge
      if (cards.length > 1) {
        const badge = document.createElement('span');
        badge.className = 'count-badge';
        badge.textContent = `x${cards.length}`;
        groupEl.appendChild(badge);
      }

      handEl.appendChild(groupEl);

      if (animated) {
        const delay = groupIndex * 80;
        setTimeout(() => {
          groupEl.style.transition = 'all 0.3s ease';
          groupEl.style.opacity = '1';
          groupEl.style.transform = 'translateY(0)';
        }, delay);
      }

      groupIndex++;
    }
  }

  renderAIHand(): void {
    const aiPlayer = this.game.getAIPlayer();
    const countEl = document.getElementById('ai-card-count');
    if (countEl) {
      countEl.textContent = aiPlayer.getHandSize().toString();
    }
  }

  renderPlayerCollection(): void {
    const player = this.game.getHumanPlayer();
    this.renderCollection(player, '#player-panel .collection-grid');
  }

  renderAICollection(): void {
    const aiPlayer = this.game.getAIPlayer();
    this.renderCollection(aiPlayer, '#ai-panel .collection-grid');
  }

  private renderCollection(player: Player, selector: string): void {
    const gridEl = document.querySelector(selector);
    if (!gridEl) return;

    gridEl.innerHTML = '';

    const collection = player.getCollection();

    for (const species of Object.values(Species)) {
      const count = collection.get(species) || 0;
      const info = SPECIES_DATA[species];

      const itemEl = document.createElement('div');
      itemEl.className = 'collection-item';
      if (count > 0) {
        itemEl.classList.add('has-cards');
      }

      itemEl.innerHTML = `
        <span class="icon">${info.icon}</span>
        <span class="count">${count}/2</span>
      `;

      gridEl.appendChild(itemEl);
    }
  }

  renderDeckCount(): void {
    const deck = this.game.getDeck();
    const countEl = document.getElementById('deck-count');
    if (countEl) {
      countEl.textContent = deck.size.toString();
    }
    this.renderDeckVisual();
  }

  renderDeckVisual(forceCount?: number): void {
    const deckCardsEl = document.querySelector('.deck-cards');
    if (!deckCardsEl) return;

    deckCardsEl.innerHTML = '';

    const deckSize = forceCount ?? this.game.getDeck().size;
    // Show up to 5 stacked cards based on deck size
    let cardCount: number;
    if (deckSize <= 0) {
      cardCount = 0;
    } else if (deckSize <= 20) {
      cardCount = 1;
    } else if (deckSize <= 40) {
      cardCount = 2;
    } else if (deckSize <= 60) {
      cardCount = 3;
    } else if (deckSize <= 80) {
      cardCount = 4;
    } else {
      cardCount = 5;
    }

    for (let i = 0; i < cardCount; i++) {
      const cardEl = document.createElement('div');
      cardEl.className = 'deck-card';
      deckCardsEl.appendChild(cardEl);
    }
  }

  getDeckPosition(): { x: number; y: number } {
    const deckEl = document.querySelector('.deck-cards');
    if (!deckEl) return { x: 0, y: 0 };
    const rect = deckEl.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  getPlayerHandPosition(): { x: number; y: number } {
    const handEl = document.getElementById('player-hand');
    if (!handEl) return { x: 0, y: 0 };
    const rect = handEl.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  getAIHandPosition(): { x: number; y: number } {
    const handEl = document.getElementById('ai-hand');
    if (!handEl) return { x: 0, y: 0 };
    const rect = handEl.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  getRowPosition(rowIndex: number): { x: number; y: number } {
    const rowEl = document.querySelector(`.row[data-row="${rowIndex}"] .row-cards`);
    if (!rowEl) return { x: 0, y: 0 };
    const rect = rowEl.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  async animateDealToTarget(
    targetPos: { x: number; y: number },
    cardCount: number,
    delayBetween: number = 80
  ): Promise<void> {
    const deckPos = this.getDeckPosition();

    const promises: Promise<void>[] = [];
    for (let i = 0; i < cardCount; i++) {
      promises.push(
        new Promise((resolve) => {
          setTimeout(() => {
            this.animateFlyingCard(deckPos, targetPos, 300).then(resolve);
          }, i * delayBetween);
        })
      );
    }

    await Promise.all(promises);
  }

  private animateFlyingCard(
    from: { x: number; y: number },
    to: { x: number; y: number },
    duration: number
  ): Promise<void> {
    return new Promise((resolve) => {
      const animationLayer = document.getElementById('animation-layer');
      if (!animationLayer) {
        resolve();
        return;
      }

      const card = document.createElement('div');
      card.className = 'flying-card face-down';
      card.style.left = `${from.x - 22}px`;
      card.style.top = `${from.y - 32}px`;
      card.style.transition = `all ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;

      animationLayer.appendChild(card);

      // Trigger animation on next frame
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          card.style.left = `${to.x - 22}px`;
          card.style.top = `${to.y - 32}px`;
          card.style.transform = 'scale(0.9)';
        });
      });

      setTimeout(() => {
        card.remove();
        resolve();
      }, duration);
    });
  }

  async animateInitialDeal(): Promise<void> {
    const statusEl = document.getElementById('game-status');
    if (statusEl) statusEl.textContent = 'Repartiendo cartas...';

    // Hide hands and board initially
    const playerHand = document.getElementById('player-hand');
    const aiCount = document.getElementById('ai-card-count');
    const board = document.getElementById('board');

    if (playerHand) playerHand.innerHTML = '';
    if (aiCount) aiCount.textContent = '0';
    if (board) {
      const rowCards = board.querySelectorAll('.row-cards');
      rowCards.forEach((rc) => (rc.innerHTML = ''));
    }

    // Animate dealing to player
    await this.animateDealToTarget(this.getPlayerHandPosition(), 8, 60);
    this.renderPlayerHandAnimated();

    // Animate dealing to AI
    await this.animateDealToTarget(this.getAIHandPosition(), 8, 60);
    this.renderAIHand();

    // Animate dealing to each row
    for (let row = 0; row < 4; row++) {
      const cards = this.game.getBoard().getRow(row);
      await this.animateDealToTarget(this.getRowPosition(row), cards.length, 40);

      // Render this row with animation
      const rowEl = document.querySelector(`.row[data-row="${row}"] .row-cards`);
      if (rowEl) {
        rowEl.innerHTML = '';
        cards.forEach((card, i) => {
          const cardEl = this.createCardElement(card);
          cardEl.style.opacity = '0';
          cardEl.style.transform = 'scale(0.5) translateY(-10px)';
          rowEl.appendChild(cardEl);

          setTimeout(() => {
            cardEl.style.transition = 'all 0.25s ease-out';
            cardEl.style.opacity = '1';
            cardEl.style.transform = 'scale(1) translateY(0)';
          }, i * 40);
        });
      }
      await this.delay(150);
    }

    this.renderDeckCount();

    if (statusEl) statusEl.textContent = 'Tu turno: Selecciona una especie de tu mano';
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  renderLegend(): void {
    const gridEl = document.getElementById('legend-grid');
    if (!gridEl || gridEl.children.length > 0) return; // Only render once

    for (const species of Object.values(Species)) {
      const info = SPECIES_DATA[species];

      const itemEl = document.createElement('div');
      itemEl.className = 'legend-item';

      itemEl.innerHTML = `
        <div class="legend-icon" style="background: ${info.color}">${info.icon}</div>
        <div class="legend-info">
          <span class="legend-name">${info.name}</span>
          <div class="legend-flocks">
            <span class="small-flock">P:${info.smallFlock}</span>
            <span class="large-flock">G:${info.largeFlock}</span>
          </div>
        </div>
      `;

      gridEl.appendChild(itemEl);
    }
  }

  renderStatus(): void {
    const statusEl = document.getElementById('game-status');
    if (!statusEl) return;

    const state = this.game.getState();
    let statusText = '';

    switch (state.phase) {
      case 'selectCards':
        statusText = 'Tu turno: Selecciona una especie de tu mano';
        break;
      case 'selectRow':
        statusText = 'Elige una fila y lado para colocar las cartas';
        break;
      case 'formFlock':
        statusText = 'Puedes formar una bandada (opcional)';
        break;
      case 'aiTurn':
        statusText = 'Turno de la IA';
        statusEl.classList.add('ai-thinking');
        break;
      case 'gameOver':
        const winner = this.game.getWinner();
        statusText = winner?.isAI ? 'La IA ha ganado' : 'Has ganado';
        break;
    }

    if (state.phase !== 'aiTurn') {
      statusEl.classList.remove('ai-thinking');
    }

    statusEl.textContent = statusText;
  }

  updateDropZones(): void {
    const state = this.game.getState();
    const dropZones = document.querySelectorAll('.drop-zone');

    dropZones.forEach((zone) => {
      if (state.phase === 'selectRow') {
        zone.classList.add('active');
      } else {
        zone.classList.remove('active');
      }
    });
  }

  showFlockPanel(flockableSpecies: { species: Species; canSmall: boolean; canLarge: boolean }[]): void {
    const actionPanel = document.getElementById('action-panel');
    const flockPanel = document.getElementById('flock-panel');
    const flockInfo = document.getElementById('flock-info');
    const smallBtn = document.getElementById('flock-small') as HTMLButtonElement;
    const largeBtn = document.getElementById('flock-large') as HTMLButtonElement;

    if (!actionPanel || !flockPanel || !flockInfo || !smallBtn || !largeBtn) return;

    // For simplicity, show first available species
    // In a more complex UI, we'd let the user choose which species
    const firstFlockable = flockableSpecies[0];
    const info = SPECIES_DATA[firstFlockable.species];

    flockInfo.innerHTML = `
      ${info.icon} ${info.name}:
      Bandada pequeña (${info.smallFlock} cartas) /
      Bandada grande (${info.largeFlock} cartas)
    `;

    smallBtn.disabled = !firstFlockable.canSmall;
    largeBtn.disabled = !firstFlockable.canLarge;

    smallBtn.dataset.species = firstFlockable.species;
    largeBtn.dataset.species = firstFlockable.species;

    actionPanel.classList.remove('hidden');
    flockPanel.classList.remove('hidden');
  }

  hideFlockPanel(): void {
    const actionPanel = document.getElementById('action-panel');
    const flockPanel = document.getElementById('flock-panel');

    if (actionPanel) actionPanel.classList.add('hidden');
    if (flockPanel) flockPanel.classList.add('hidden');
  }

  showModal(title: string, message: string, buttonText: string = 'Aceptar'): Promise<void> {
    return new Promise((resolve) => {
      const modal = document.getElementById('modal');
      const titleEl = document.getElementById('modal-title');
      const messageEl = document.getElementById('modal-message');
      const buttonEl = document.getElementById('modal-button');

      if (!modal || !titleEl || !messageEl || !buttonEl) {
        resolve();
        return;
      }

      titleEl.textContent = title;
      messageEl.textContent = message;
      buttonEl.textContent = buttonText;

      modal.classList.remove('hidden');

      const handleClick = () => {
        modal.classList.add('hidden');
        buttonEl.removeEventListener('click', handleClick);
        resolve();
      };

      buttonEl.addEventListener('click', handleClick);
    });
  }

  private createCardElement(card: Card, showIcon: boolean = true): HTMLElement {
    const info = SPECIES_DATA[card.species];
    const el = document.createElement('div');
    el.className = `card ${card.species}`;
    el.dataset.cardId = card.id;
    el.dataset.species = card.species;

    if (showIcon) {
      el.textContent = info.icon;
    }

    return el;
  }

  private groupCardsBySpecies(cards: Card[]): Map<Species, Card[]> {
    const grouped = new Map<Species, Card[]>();

    for (const card of cards) {
      const existing = grouped.get(card.species) || [];
      existing.push(card);
      grouped.set(card.species, existing);
    }

    return grouped;
  }

  animateCardsPlaced(rowIndex: number): void {
    const rowEl = document.querySelector(`.row[data-row="${rowIndex}"] .row-cards`);
    if (!rowEl) return;

    const cards = rowEl.querySelectorAll('.card');
    cards.forEach((card, i) => {
      setTimeout(() => {
        card.classList.add('placing');
        setTimeout(() => card.classList.remove('placing'), 300);
      }, i * 50);
    });
  }

  animateSandwich(rowIndex: number): void {
    const rowEl = document.querySelector(`.row[data-row="${rowIndex}"] .row-cards`);
    if (!rowEl) return;

    const cards = rowEl.querySelectorAll('.card');
    cards.forEach((card) => {
      card.classList.add('collecting');
      setTimeout(() => card.classList.remove('collecting'), 300);
    });
  }
}
