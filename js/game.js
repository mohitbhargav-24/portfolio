/**
 * Neon Grid — a 60-second canvas arcade game
 * Collect energy cores, maintain combos, dodge glitches, and survive sector shifts.
 */

(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const board = document.getElementById('game-board');
  const scoreEl = document.getElementById('game-score');
  const comboEl = document.getElementById('game-combo');
  const livesEl = document.getElementById('game-lives');
  const timeEl = document.getElementById('game-time');
  const stageEl = document.getElementById('game-stage');
  const bestEl = document.getElementById('game-best');
  const startBtn = document.getElementById('game-start-btn');
  const overlay = document.getElementById('game-overlay');
  const overlayContent = document.getElementById('game-overlay-content');

  if (!canvas || !board || !scoreEl || !comboEl || !livesEl || !timeEl || !stageEl || !bestEl || !startBtn || !overlay || !overlayContent) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const STORAGE_KEY = 'mb_neon_grid_best_v1';
  const ROUND_SECONDS = 60;
  const keys = new Set();
  let dpr = 1;
  let width = 0;
  let height = 0;
  let rafId = 0;
  let running = false;
  let paused = false;
  let lastTime = 0;
  let elapsed = 0;
  let score = 0;
  let lives = 3;
  let combo = 1;
  let comboTimer = 0;
  let spawnEnergyTimer = 0;
  let spawnGlitchTimer = 0;
  let spawnShieldTimer = 0;
  let shieldTimer = 0;
  let shake = 0;
  let pointerActive = false;
  let entities = [];
  let particles = [];
  let best = loadBest();

  const player = { x: 0, y: 0, r: 12, speed: 260, angle: -Math.PI / 2 };

  bestEl.textContent = String(best);

  function loadBest() {
    try {
      const value = Number.parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10);
      return Number.isFinite(value) ? Math.max(0, value) : 0;
    } catch {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Storage can be unavailable in privacy mode.
    }
  }

  function resize() {
    const rect = board.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!player.x) {
      player.x = width * 0.5;
      player.y = height * 0.58;
    }
  }

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function createEntity(kind) {
    const edge = Math.floor(Math.random() * 4);
    let x = random(24, width - 24);
    let y = random(36, height - 24);
    if (edge === 0) y = -20;
    if (edge === 1) y = height + 20;
    if (edge === 2) x = -20;
    if (edge === 3) x = width + 20;

    const angle = Math.atan2(player.y - y, player.x - x);
    const difficulty = 1 + elapsed / 35;
    const speed = kind === 'glitch' ? random(70, 115) * difficulty : random(30, 65);
    entities.push({
      kind,
      x,
      y,
      r: kind === 'glitch' ? random(10, 14) : kind === 'core' ? 9 : 12,
      vx: kind === 'glitch' ? Math.cos(angle) * speed : 0,
      vy: kind === 'glitch' ? Math.sin(angle) * speed : 0,
      phase: random(0, Math.PI * 2),
      life: kind === 'glitch' ? 8 : 7
    });
  }

  function burst(x, y, color, count = 12) {
    for (let i = 0; i < count; i += 1) {
      const angle = random(0, Math.PI * 2);
      const speed = random(45, 170);
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: random(0.35, 0.8),
        maxLife: 0.8,
        color,
        size: random(1.5, 3.5)
      });
    }
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    comboEl.textContent = `x${combo}`;
    livesEl.textContent = String(lives);
    const left = Math.max(0, ROUND_SECONDS - Math.floor(elapsed));
    timeEl.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    stageEl.textContent = elapsed < 20 ? 'SECTOR 1' : elapsed < 40 ? 'SECTOR 2' : 'SECTOR 3';
  }

  function showOverlay(title, message, buttonLabel, action) {
    overlayContent.innerHTML = '';
    const heading = document.createElement('h3');
    heading.className = 'overlay-title';
    heading.textContent = title;
    const text = document.createElement('p');
    text.className = 'overlay-msg';
    text.textContent = message;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-primary';
    button.textContent = buttonLabel;
    button.addEventListener('click', action);
    overlayContent.append(heading, text, button);
    overlay.classList.remove('is-hidden');
  }

  function endGame() {
    running = false;
    cancelAnimationFrame(rafId);
    if (score > best) {
      best = score;
      saveBest(best);
      bestEl.textContent = String(best);
    }
    startBtn.textContent = 'Play Again';
    const rank = score >= 2500 ? 'NEON LEGEND' : score >= 1500 ? 'GRID HACKER' : score >= 700 ? 'CIRCUIT RUNNER' : 'SYSTEM ROOKIE';
    showOverlay(
      `Run Complete — ${score}`,
      `${rank}. Best score: ${best}.`,
      'Run It Back',
      startGame
    );
  }

  function resetGame() {
    resize();
    elapsed = 0;
    score = 0;
    lives = 3;
    combo = 1;
    comboTimer = 0;
    shieldTimer = 0;
    spawnEnergyTimer = 0;
    spawnGlitchTimer = 0.8;
    spawnShieldTimer = 8;
    shake = 0;
    entities = [];
    particles = [];
    player.x = width * 0.5;
    player.y = height * 0.58;
    updateHud();
  }

  function startGame() {
    cancelAnimationFrame(rafId);
    resetGame();
    running = true;
    paused = false;
    lastTime = performance.now();
    startBtn.textContent = 'Restart';
    overlay.classList.add('is-hidden');
    rafId = requestAnimationFrame(loop);
  }

  function pauseGame() {
    if (!running || paused) return;
    paused = true;
    cancelAnimationFrame(rafId);
    showOverlay('Grid Paused', 'Your run is frozen. Jump back into the sector when ready.', 'Resume', resumeGame);
  }

  function resumeGame() {
    if (!running) return;
    paused = false;
    overlay.classList.add('is-hidden');
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function update(dt) {
    elapsed += dt;
    if (elapsed >= ROUND_SECONDS) {
      updateHud();
      endGame();
      return;
    }

    let dx = 0;
    let dy = 0;
    if (keys.has('w') || keys.has('arrowup')) dy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) dy += 1;
    if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
    if (keys.has('d') || keys.has('arrowright')) dx += 1;
    if (dx || dy) {
      const length = Math.hypot(dx, dy);
      player.x += (dx / length) * player.speed * dt;
      player.y += (dy / length) * player.speed * dt;
      player.angle = Math.atan2(dy, dx);
    }

    if (pointerActive) {
      const px = pointerActive.x;
      const py = pointerActive.y;
      const pdx = px - player.x;
      const pdy = py - player.y;
      const distance = Math.hypot(pdx, pdy);
      if (distance > 8) {
        player.x += (pdx / distance) * player.speed * dt;
        player.y += (pdy / distance) * player.speed * dt;
        player.angle = Math.atan2(pdy, pdx);
      }
    }

    player.x = Math.max(player.r + 6, Math.min(width - player.r - 6, player.x));
    player.y = Math.max(28 + player.r, Math.min(height - player.r - 6, player.y));

    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
    if (shieldTimer > 0) shieldTimer -= dt;

    spawnEnergyTimer -= dt;
    spawnGlitchTimer -= dt;
    spawnShieldTimer -= dt;

    if (spawnEnergyTimer <= 0) {
      createEntity(Math.random() < 0.14 ? 'core' : 'energy');
      spawnEnergyTimer = Math.max(0.24, 0.72 - elapsed * 0.006) * random(0.75, 1.25);
    }
    if (spawnGlitchTimer <= 0) {
      createEntity('glitch');
      spawnGlitchTimer = Math.max(0.38, 1.05 - elapsed * 0.009) * random(0.75, 1.2);
    }
    if (spawnShieldTimer <= 0) {
      createEntity('shield');
      spawnShieldTimer = random(9, 14);
    }

    entities.forEach((entity) => {
      entity.life -= dt;
      entity.phase += dt * 3;
      if (entity.kind === 'glitch') {
        entity.x += entity.vx * dt;
        entity.y += entity.vy * dt;
      } else {
        entity.y += Math.sin(entity.phase) * 18 * dt;
      }

      const distance = Math.hypot(player.x - entity.x, player.y - entity.y);
      if (distance < player.r + entity.r) {
        entity.life = 0;
        if (entity.kind === 'glitch') {
          if (shieldTimer > 0) {
            burst(entity.x, entity.y, '#79cbd0', 18);
            score += 25 * combo;
          } else {
            lives -= 1;
            combo = 1;
            comboTimer = 0;
            shake = 9;
            burst(entity.x, entity.y, '#e5a99c', 22);
            if (lives <= 0) {
              lives = 0;
              updateHud();
              endGame();
              return;
            }
          }
        } else if (entity.kind === 'shield') {
          shieldTimer = 5;
          score += 100 * combo;
          burst(entity.x, entity.y, '#79cbd0', 20);
        } else {
          const base = entity.kind === 'core' ? 90 : 30;
          score += base * combo;
          combo = Math.min(5, combo + (entity.kind === 'core' ? 2 : 1));
          comboTimer = 2.1;
          burst(entity.x, entity.y, entity.kind === 'core' ? '#e1cf78' : '#a7b38c', 14);
        }
      }
    });

    entities = entities.filter((entity) => {
      if (entity.life <= 0) return false;
      return entity.x > -40 && entity.x < width + 40 && entity.y > -40 && entity.y < height + 40;
    });

    particles.forEach((particle) => {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.98;
      particle.vy *= 0.98;
    });
    particles = particles.filter((particle) => particle.life > 0);
    shake *= 0.86;
    updateHud();
  }

  function drawGrid(time) {
    ctx.fillStyle = '#0b1511';
    ctx.fillRect(0, 0, width, height);

    const offset = (time * 18) % 40;
    ctx.strokeStyle = 'rgba(167, 179, 140, 0.09)';
    ctx.lineWidth = 1;
    for (let x = -40 + offset; x < width + 40; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = -40 + offset; y < height + 40; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const gradient = ctx.createRadialGradient(player.x, player.y, 10, player.x, player.y, 140);
    gradient.addColorStop(0, 'rgba(86, 130, 89, 0.16)');
    gradient.addColorStop(1, 'rgba(86, 130, 89, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    if (shieldTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, player.r + 8 + Math.sin(performance.now() * 0.008) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(121, 203, 208, 0.85)';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#79cbd0';
      ctx.shadowBlur = 16;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fillStyle = '#d7dcbf';
    ctx.shadowColor = '#568259';
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.restore();
  }

  function drawEntities(time) {
    entities.forEach((entity) => {
      ctx.save();
      ctx.translate(entity.x, entity.y);
      ctx.rotate(entity.phase);
      if (entity.kind === 'glitch') {
        ctx.fillStyle = '#a95f52';
        ctx.shadowColor = '#e5a99c';
        ctx.shadowBlur = 12;
        ctx.fillRect(-entity.r, -entity.r, entity.r * 2, entity.r * 2);
        ctx.strokeStyle = '#f1cec5';
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.moveTo(0, -5);
        ctx.lineTo(0, 5);
        ctx.stroke();
      } else if (entity.kind === 'shield') {
        ctx.beginPath();
        ctx.moveTo(0, -entity.r);
        ctx.lineTo(entity.r * 0.85, -entity.r * 0.35);
        ctx.lineTo(entity.r * 0.65, entity.r * 0.7);
        ctx.lineTo(0, entity.r);
        ctx.lineTo(-entity.r * 0.65, entity.r * 0.7);
        ctx.lineTo(-entity.r * 0.85, -entity.r * 0.35);
        ctx.closePath();
        ctx.fillStyle = 'rgba(121, 203, 208, 0.72)';
        ctx.shadowColor = '#79cbd0';
        ctx.shadowBlur = 18;
        ctx.fill();
      } else {
        ctx.rotate(-entity.phase * 1.5);
        ctx.beginPath();
        ctx.moveTo(0, -entity.r);
        ctx.lineTo(entity.r * 0.75, 0);
        ctx.lineTo(0, entity.r);
        ctx.lineTo(-entity.r * 0.75, 0);
        ctx.closePath();
        ctx.fillStyle = entity.kind === 'core' ? '#e1cf78' : '#88a870';
        ctx.shadowColor = entity.kind === 'core' ? '#e1cf78' : '#568259';
        ctx.shadowBlur = entity.kind === 'core' ? 22 : 12;
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawParticles() {
    particles.forEach((particle) => {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    });
    ctx.globalAlpha = 1;
  }

  function draw(time) {
    ctx.save();
    if (shake > 0.2) ctx.translate(random(-shake, shake), random(-shake, shake));
    drawGrid(time);
    drawEntities(time);
    drawParticles();
    drawPlayer();
    ctx.restore();
  }

  function loop(time) {
    if (!running || paused) return;
    const dt = Math.min(0.033, (time - lastTime) / 1000 || 0);
    lastTime = time;
    update(dt);
    draw(time / 1000);
    if (running) rafId = requestAnimationFrame(loop);
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  startBtn.addEventListener('click', startGame);
  const initialButton = document.getElementById('overlay-action-btn');
  if (initialButton) initialButton.addEventListener('click', startGame);

  canvas.addEventListener('pointerdown', (event) => {
    if (!running) return;
    pointerActive = pointerPosition(event);
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!running || !event.pointerType) return;
    if (event.pointerType === 'mouse' || pointerActive) pointerActive = pointerPosition(event);
  });
  canvas.addEventListener('pointerup', (event) => {
    pointerActive = false;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
      keys.add(key);
    }
    if (key === 'escape') pauseGame();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseGame();
  });
  window.addEventListener('resize', resize);

  resize();
  updateHud();
})();
