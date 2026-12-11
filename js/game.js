/**
 * Bug Catcher — Interactive Mini-Game (Play Zone)
 * Features:
 * - 30-second timed round with accelerating spawn rate
 * - Bug (+1), Golden Bug (+5), Semicolon or Coffee hazard (-2)
 * - Pointer events + touch-action: manipulation for crisp mobile/desktop play
 * - Best score persisted safely via localStorage inside try/catch
 * - Automatically pauses when browser tab becomes hidden
 */

(() => {
  'use strict';

  const GAME_DURATION = 30; // seconds
  const STORAGE_KEY = 'mb_bug_catcher_best_v1';
  const TARGET_SIZE = 52; // px (meets >= 44px touch target guideline)
  const BOARD_PADDING = 10;

  const board = document.getElementById('game-board');
  const scoreEl = document.getElementById('game-score');
  const timerEl = document.getElementById('game-timer');
  const bestEl = document.getElementById('game-best');
  const startBtn = document.getElementById('game-start-btn');
  const overlay = document.getElementById('game-overlay');
  const overlayContent = document.getElementById('game-overlay-content');

  if (!board || !scoreEl || !timerEl || !bestEl || !startBtn || !overlay || !overlayContent) {
    return;
  }

  // Game state
  let score = 0;
  let timeLeft = GAME_DURATION;
  let bestScore = loadBestScore();
  let isRunning = false;
  let isPaused = false;
  let spawnTimeoutId = null;
  let tickIntervalId = null;
  const activeTargets = new Set();

  bestEl.textContent = String(bestScore);

  /**
   * Read best score safely from localStorage.
   */
  function loadBestScore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? Number.parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Persist best score safely in localStorage.
   */
  function saveBestScore(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }

  /**
   * Pick a funny developer-style rank for the final score.
   */
  function getRankMessage(finalScore) {
    if (finalScore <= 4) {
      return { rank: 'Console.log Apprentice', note: 'Every great engineer starts with one caught bug.' };
    }
    if (finalScore <= 14) {
      return { rank: 'Syntax Survivor', note: 'Solid reflexes! You dodged the tricky semicolons.' };
    }
    if (finalScore <= 26) {
      return { rank: 'Stack Overflow Tactician', note: 'Clean debugging speed under production pressure!' };
    }
    if (finalScore <= 39) {
      return { rank: 'Senior Debugger!', note: 'Production is safe in your hands.' };
    }
    return { rank: '10x Bug Whisperer', note: 'Bugs flee before your cursor even arrives!' };
  }

  /**
   * Remove all currently active targets from the board.
   */
  function clearActiveTargets() {
    activeTargets.forEach((entry) => {
      clearTimeout(entry.despawnTimer);
      if (entry.el.parentNode === board) {
        entry.el.remove();
      }
    });
    activeTargets.clear();
  }

  /**
   * Update HUD display values.
   */
  function updateHud() {
    scoreEl.textContent = String(score);
    timerEl.textContent = `${timeLeft}s`;
    bestEl.textContent = String(bestScore);
  }

  /**
   * Show floating +1 / +5 / -2 feedback where a target was tapped.
   */
  function showFloatingDelta(x, y, delta) {
    const badge = document.createElement('span');
    badge.className = `score-float${delta < 0 ? ' is-neg' : ''}`;
    badge.textContent = delta > 0 ? `+${delta}` : String(delta);
    badge.style.left = `${x + 14}px`;
    badge.style.top = `${Math.max(4, y - 6)}px`;
    board.appendChild(badge);
    setTimeout(() => badge.remove(), 620);
  }

  /**
   * Compute a random position inside the board that avoids overlapping active targets.
   */
  function findSpawnPosition() {
    const maxW = Math.max(TARGET_SIZE + BOARD_PADDING * 2, board.clientWidth);
    const maxH = Math.max(TARGET_SIZE + BOARD_PADDING * 2, board.clientHeight);
    const availW = maxW - TARGET_SIZE - BOARD_PADDING * 2;
    const availH = maxH - TARGET_SIZE - BOARD_PADDING * 2;

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const x = BOARD_PADDING + Math.random() * Math.max(1, availW);
      const y = BOARD_PADDING + Math.random() * Math.max(1, availH);

      let overlaps = false;
      activeTargets.forEach((item) => {
        if (Math.abs(item.x - x) < TARGET_SIZE && Math.abs(item.y - y) < TARGET_SIZE) {
          overlaps = true;
        }
      });

      if (!overlaps) return { x, y };
    }

    return {
      x: BOARD_PADDING + Math.random() * Math.max(1, availW),
      y: BOARD_PADDING + Math.random() * Math.max(1, availH)
    };
  }

  /**
   * Choose target variant: regular bug (+1), golden bug (+5), or hazard (-2).
   */
  function chooseVariant() {
    const roll = Math.random();
    if (roll < 0.15) {
      return {
        kind: 'golden',
        points: 5,
        className: 'bug-target is-golden',
        label: 'Golden bug, worth 5 points',
        html:
          '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/></svg>'
      };
    }
    if (roll < 0.34) {
      const isCoffee = Math.random() < 0.5;
      return {
        kind: 'hazard',
        points: -2,
        className: 'bug-target is-hazard',
        label: isCoffee ? 'Coffee cup hazard, minus 2 points' : 'Semicolon hazard, minus 2 points',
        html: isCoffee ? '<span aria-hidden="true">☕</span>' : '<span aria-hidden="true">;</span>'
      };
    }
    return {
      kind: 'bug',
      points: 1,
      className: 'bug-target',
      label: 'Bug, worth 1 point',
      html: '<span aria-hidden="true">🐞</span>'
    };
  }

  /**
   * Spawn one target onto the board and schedule its removal.
   */
  function spawnTarget() {
    if (!isRunning || isPaused) return;

    const variant = chooseVariant();
    const { x, y } = findSpawnPosition();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = variant.className;
    btn.setAttribute('aria-label', variant.label);
    btn.innerHTML = variant.html;
    btn.style.left = `${Math.round(x)}px`;
    btn.style.top = `${Math.round(y)}px`;

    // Progress factor (0 -> 1) makes targets disappear faster as time runs down
    const progress = (GAME_DURATION - timeLeft) / GAME_DURATION;
    const lifetime = Math.round(1450 - progress * 550);

    const entry = { el: btn, x, y, despawnTimer: null, handled: false };

    const handleCatch = (event) => {
      event.preventDefault();
      if (!isRunning || isPaused || entry.handled) return;
      entry.handled = true;

      clearTimeout(entry.despawnTimer);
      activeTargets.delete(entry);
      btn.remove();

      score = Math.max(0, score + variant.points);
      if (score > bestScore) {
        bestScore = score;
        saveBestScore(bestScore);
      }
      updateHud();
      showFloatingDelta(x, y, variant.points);
    };

    // Pointerdown gives instant zero-delay response for both touch and mouse
    btn.addEventListener('pointerdown', handleCatch);
    btn.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        handleCatch(event);
      }
    });

    entry.despawnTimer = setTimeout(() => {
      if (entry.handled) return;
      activeTargets.delete(entry);
      btn.classList.add('is-leaving');
      setTimeout(() => {
        if (btn.parentNode === board) btn.remove();
      }, 160);
    }, lifetime);

    activeTargets.add(entry);
    board.appendChild(btn);
  }

  /**
   * Schedule the next spawn with speed ramping up over the 30s round.
   */
  function scheduleNextSpawn() {
    if (!isRunning || isPaused) return;
    const progress = (GAME_DURATION - timeLeft) / GAME_DURATION;
    const delay = Math.round(880 - progress * 460); // 880ms -> 420ms

    spawnTimeoutId = setTimeout(() => {
      spawnTarget();
      scheduleNextSpawn();
    }, delay);
  }

  /**
   * Render overlay contents safely and bind action button.
   */
  function showOverlay({ title, msg, rank = '', buttonLabel, onAction }) {
    overlayContent.innerHTML = '';

    if (rank) {
      const rankBadge = document.createElement('span');
      rankBadge.className = 'overlay-rank';
      rankBadge.textContent = rank;
      overlayContent.appendChild(rankBadge);
    }

    const heading = document.createElement('h3');
    heading.className = 'overlay-title';
    heading.textContent = title;

    const text = document.createElement('p');
    text.className = 'overlay-msg';
    text.textContent = msg;

    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'btn btn-primary';
    actionBtn.textContent = buttonLabel;
    actionBtn.addEventListener('click', onAction);

    overlayContent.append(heading, text, actionBtn);
    overlay.classList.remove('is-hidden');
  }

  /**
   * End the current round and show final rank screen.
   */
  function endGame() {
    isRunning = false;
    isPaused = false;
    clearTimeout(spawnTimeoutId);
    clearInterval(tickIntervalId);
    clearActiveTargets();

    startBtn.textContent = 'Play Again';
    const { rank, note } = getRankMessage(score);

    showOverlay({
      title: `Time's Up! Final Score: ${score}`,
      msg: `${note} Best Score: ${bestScore}.`,
      rank,
      buttonLabel: 'Play again',
      onAction: startGame
    });
  }

  /**
   * Pause the running game (e.g., when tab loses focus).
   */
  function pauseGame() {
    if (!isRunning || isPaused) return;
    isPaused = true;
    clearTimeout(spawnTimeoutId);
    clearInterval(tickIntervalId);
    clearActiveTargets();

    showOverlay({
      title: 'Game Paused',
      msg: `Time remaining: ${timeLeft}s — Ready when you are!`,
      buttonLabel: 'Resume Game',
      onAction: resumeGame
    });
  }

  /**
   * Resume from pause.
   */
  function resumeGame() {
    if (!isRunning || !isPaused) return;
    isPaused = false;
    overlay.classList.add('is-hidden');
    startTicker();
    spawnTarget();
    scheduleNextSpawn();
  }

  /**
   * Start 1-second countdown interval.
   */
  function startTicker() {
    clearInterval(tickIntervalId);
    tickIntervalId = setInterval(() => {
      if (!isRunning || isPaused) return;
      timeLeft -= 1;
      updateHud();
      if (timeLeft <= 0) {
        endGame();
      }
    }, 1000);
  }

  /**
   * Start or restart a 30-second round.
   */
  function startGame() {
    clearTimeout(spawnTimeoutId);
    clearInterval(tickIntervalId);
    clearActiveTargets();

    score = 0;
    timeLeft = GAME_DURATION;
    isRunning = true;
    isPaused = false;
    startBtn.textContent = 'Restart';
    updateHud();
    overlay.classList.add('is-hidden');

    startTicker();
    spawnTarget();
    scheduleNextSpawn();
  }

  // Bind start buttons
  startBtn.addEventListener('click', startGame);
  const initialOverlayBtn = document.getElementById('overlay-action-btn');
  if (initialOverlayBtn) {
    initialOverlayBtn.addEventListener('click', startGame);
  }

  // Pause automatically when tab is hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && isRunning && !isPaused) {
      pauseGame();
    }
  });
})();
