(() => {
  const W = 900;
  const H = 600;
  const ROWS = 5;
  const COLS = 9;
  const CELL = 90;
  const LEFT = 40;
  const UP = 100;

  const ENTITY = {
    PEASHOOTER: 0,
    ICE_PEASHOOTER: 1,
    SUNFLOWER: 2,
    BULLET: 3,
    ICE_BULLET: 4,
    ZOMBIE: 5,
  };

  const MODES = {
    classic: { label: "经典原版", time: 15, startScore: 0, fireInterval: 2.6, bulletSpeed: 100, addTime: 2 },
    casual: { label: "轻松体验", time: 25, startScore: 100, fireInterval: 3.1, bulletSpeed: 88, addTime: 3 },
    hard: { label: "火力挑战", time: 14, startScore: 0, fireInterval: 1.45, bulletSpeed: 135, addTime: 2 },
  };

  const DEL_SCORE = 100;
  const ADD_SCORE = 100;
  const ZOMBIE_SPEED = 175; // px/sec (faithful to original 8px/50ms = 160px/s, slightly snappier)
  const LANE_COOLDOWN = 0.22;
  const BEST_KEY = "zvp_web_best_score_v1";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const overlay = document.getElementById("overlay");
  const overlayBadge = document.getElementById("overlay-badge");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const loadingBar = document.getElementById("loading-bar");
  const loadingFill = document.getElementById("loading-fill");
  const loadingText = document.getElementById("loading-text");
  const btnStart = document.getElementById("btn-start");
  const btnPause = document.getElementById("btn-pause");
  const btnRestart = document.getElementById("btn-restart");
  const btnSound = document.getElementById("btn-sound");
  const btnEat = document.getElementById("btn-eat");
  const modePicker = document.getElementById("mode-picker");

  const hudTime = document.getElementById("hud-time");
  const hudTimeBar = document.getElementById("hud-time-bar");
  const hudScore = document.getElementById("hud-score");
  const hudBest = document.getElementById("hud-best");
  const statSun = document.getElementById("stat-sun");
  const statPea = document.getElementById("stat-pea");
  const statHit = document.getElementById("stat-hit");

  const assets = {
    bgPlay: null,
    bgIndex: null,
    bullet: null,
    iceBullet: null,
    sunflower: [],
    peashooter: [],
    icepeashooter: [],
    zombie: [],
    sfxEat: null,
    sfxHit: null,
  };

  const state = {
    ready: false,
    mode: "classic",
    running: false,
    paused: false,
    ended: false,
    soundOn: true,
    score: 0,
    bestScore: Number(localStorage.getItem(BEST_KEY) || 0),
    timeLeft: 15,
    maxTime: 15,
    sunEaten: 0,
    peaEaten: 0,
    hitsTaken: 0,
    plants: [],
    bullets: [],
    particles: [],
    popups: [],
    zombie: null,
    fireTimer: 0,
    laneTimer: 0,
    shakeTimer: 0,
    chillTimer: 0,
    hitFlash: 0,
    keys: { left: false, right: false, up: false, down: false },
    lastTs: 0,
  };

  hudBest.textContent = String(state.bestScore);

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function preloadAssets() {
    const tasks = [];
    let loaded = 0;

    const addTask = (src, assign) => {
      tasks.push(
        loadImage(src).then((img) => {
          assign(img);
          loaded += 1;
          const pct = Math.round((loaded / tasks.length) * 100);
          loadingFill.style.width = `${pct}%`;
          loadingText.textContent = `正在加载原版精灵素材… ${pct}%`;
        })
      );
    };

    addTask("./assets/play.jpg", (img) => (assets.bgPlay = img));
    addTask("./assets/index.jpg", (img) => (assets.bgIndex = img));
    addTask("./assets/bullet.png", (img) => (assets.bullet = img));
    addTask("./assets/icebullet.png", (img) => (assets.iceBullet = img));

    for (let i = 0; i < 18; i++) {
      addTask(`./assets/sunflower/SunFlower_${i}.png`, (img) => (assets.sunflower[i] = img));
    }
    for (let i = 0; i < 13; i++) {
      addTask(`./assets/peashooter/Peashooter_${i}.png`, (img) => (assets.peashooter[i] = img));
    }
    for (let i = 0; i < 15; i++) {
      addTask(`./assets/icepeashooter/IcePeashooter_${i}.png`, (img) => (assets.icepeashooter[i] = img));
    }
    for (let i = 0; i < 47; i++) {
      addTask(`./assets/zombie/Zombie-${i}.png`, (img) => (assets.zombie[i] = img));
    }

    assets.sfxEat = new Audio("./assets/eat.wav");
    assets.sfxHit = new Audio("./assets/hit.wav");
    assets.sfxEat.volume = 0.65;
    assets.sfxHit.volume = 0.7;

    await Promise.all(tasks);

    state.ready = true;
    loadingBar.classList.add("done");
    btnStart.disabled = false;
    drawPreview();
  }

  function playSfx(audioObj) {
    if (!state.soundOn || !audioObj) return;
    try {
      const clone = audioObj.cloneNode();
      clone.volume = audioObj.volume;
      clone.play().catch(() => {});
    } catch (_) {}
  }

  function spawnPopup(x, y, text, color) {
    state.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  function spawnBurst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 110;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        r: 3 + Math.random() * 4,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  function initRound() {
    resetPad();
    const cfg = MODES[state.mode];
    state.score = cfg.startScore;
    state.timeLeft = cfg.time;
    state.maxTime = cfg.time;
    state.sunEaten = 0;
    state.peaEaten = 0;
    state.hitsTaken = 0;
    state.plants = [];
    state.bullets = [];
    state.particles = [];
    state.popups = [];
    state.fireTimer = cfg.fireInterval * 0.45;
    state.laneTimer = 0;
    state.shakeTimer = 0;
    state.chillTimer = 0;
    state.hitFlash = 0;
    state.paused = false;
    state.ended = false;

    // Faithful to original initMap(): 5 rows x 2 left columns (10 plants)
    // Ensure a balanced mix with at least 2 shooters & 2 sunflowers
    const types = [];
    for (let i = 0; i < ROWS * 2; i++) {
      types.push(Math.floor(Math.random() * 3));
    }
    if (!types.includes(ENTITY.SUNFLOWER)) types[0] = ENTITY.SUNFLOWER;
    if (!types.includes(ENTITY.PEASHOOTER) && !types.includes(ENTITY.ICE_PEASHOOTER)) {
      types[1] = ENTITY.PEASHOOTER;
      types[2] = ENTITY.ICE_PEASHOOTER;
    }

    let idx = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < 2; c++) {
        const type = types[idx++];
        const frames =
          type === ENTITY.SUNFLOWER
            ? assets.sunflower
            : type === ENTITY.PEASHOOTER
            ? assets.peashooter
            : assets.icepeashooter;
        state.plants.push({
          type,
          row: r,
          col: c,
          x: LEFT + c * CELL,
          y: UP + r * CELL,
          frame: Math.random() * frames.length,
          fps: 14,
          frames,
        });
      }
    }

    state.zombie = {
      row: 2,
      x: LEFT + 8 * CELL,
      y: UP + 2 * CELL,
      frame: 0,
      fps: 20,
      frames: assets.zombie,
    };

    state.running = true;
    btnPause.disabled = false;
    btnPause.textContent = "⏸ 暂停";
    overlay.classList.add("hidden");
    document.querySelector(".shell").classList.remove("asking");
    syncHud();
  }

  function syncHud() {
    hudTime.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
    hudTime.classList.toggle("danger", state.timeLeft <= 4);
    const pct = Math.max(0, Math.min(100, (state.timeLeft / state.maxTime) * 100));
    hudTimeBar.style.width = `${pct}%`;
    hudTimeBar.style.background = state.timeLeft <= 4 ? "#dc2626" : "#16a34a";

    hudScore.textContent = String(state.score);
    hudBest.textContent = String(state.bestScore);
    statSun.textContent = String(state.sunEaten);
    statPea.textContent = String(state.peaEaten);
    statHit.textContent = String(state.hitsTaken);
  }

  function endRound(won, reason) {
    state.running = false;
    state.ended = true;
    btnPause.disabled = true;

    if (won && state.score > state.bestScore) {
      state.bestScore = state.score;
      localStorage.setItem(BEST_KEY, String(state.bestScore));
    }
    syncHud();

    overlayBadge.textContent = won ? "MISSION COMPLETE" : "GAME OVER";
    overlayTitle.textContent = won ? "恭喜突破防线！" : "突围失败";
    overlayDesc.innerHTML = `${reason}<br />本局积分 <b>${state.score}</b> · 剩余时间 <b>${Math.max(0, state.timeLeft).toFixed(1)}s</b> · 吃掉植物 <b>${state.sunEaten + state.peaEaten}</b> 株`;
    btnStart.textContent = "再来一局";
    overlay.classList.remove("hidden");
    document.querySelector(".shell").classList.add("asking");
  }

  function findBlockingPlant() {
    const z = state.zombie;
    if (!z) return null;
    for (const p of state.plants) {
      if (p.row !== z.row) continue;
      const dx = z.x - p.x;
      if (dx >= 0 && dx < 28) return p;
    }
    return null;
  }

  function findEdiblePlant() {
    const z = state.zombie;
    if (!z) return null;
    let best = null;
    let bestDist = Infinity;
    for (const p of state.plants) {
      if (p.row !== z.row) continue;
      const dx = z.x - p.x;
      if (dx >= -18 && dx <= 58 && Math.abs(dx) < bestDist) {
        best = p;
        bestDist = Math.abs(dx);
      }
    }
    return best;
  }

  function tryEatPlant() {
    if (!state.running || state.paused) return;
    const p = findEdiblePlant();
    if (!p) return;

    const cfg = MODES[state.mode];
    state.plants = state.plants.filter((item) => item !== p);
    playSfx(assets.sfxEat);

    if (p.type === ENTITY.SUNFLOWER) {
      state.timeLeft += cfg.addTime;
      if (state.timeLeft > state.maxTime) state.maxTime = state.timeLeft;
      state.sunEaten += 1;
      spawnPopup(p.x + 35, p.y + 10, `+${cfg.addTime}s`, "#facc15");
      spawnBurst(p.x + 45, p.y + 45, "#facc15", 14);
    } else {
      state.score += ADD_SCORE;
      state.peaEaten += 1;
      const burstColor = p.type === ENTITY.ICE_PEASHOOTER ? "#38bdf8" : "#4ade80";
      spawnPopup(p.x + 30, p.y + 10, `+${ADD_SCORE}`, burstColor);
      spawnBurst(p.x + 45, p.y + 45, burstColor, 14);
    }
    syncHud();
  }

  function fireRandomShooter() {
    const shooters = state.plants.filter(
      (p) => p.type === ENTITY.PEASHOOTER || p.type === ENTITY.ICE_PEASHOOTER
    );
    if (shooters.length === 0) return;

    const p = shooters[Math.floor(Math.random() * shooters.length)];
    const isIce = p.type === ENTITY.ICE_PEASHOOTER;
    state.bullets.push({
      type: isIce ? ENTITY.ICE_BULLET : ENTITY.BULLET,
      row: p.row,
      x: p.x + 60,
      y: p.y + 22,
      img: isIce ? assets.iceBullet : assets.bullet,
    });
  }

  function update(dt) {
    if (!state.running || state.paused) return;
    const cfg = MODES[state.mode];
    const z = state.zombie;

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endRound(false, "时间耗尽，僵尸未能穿过草坪。");
      return;
    }

    if (state.laneTimer > 0) state.laneTimer -= dt;
    if (state.shakeTimer > 0) state.shakeTimer -= dt;
    if (state.chillTimer > 0) state.chillTimer -= dt;
    if (state.hitFlash > 0) state.hitFlash -= dt;

    // Lane switching (discrete rows, faithful to C++ upDown)
    if (state.keys.up && state.laneTimer <= 0 && z.row > 0) {
      z.row -= 1;
      z.y = UP + z.row * CELL;
      state.laneTimer = LANE_COOLDOWN;
    } else if (state.keys.down && state.laneTimer <= 0 && z.row < ROWS - 1) {
      z.row += 1;
      z.y = UP + z.row * CELL;
      state.laneTimer = LANE_COOLDOWN;
    }

    // Horizontal movement (chill slows slightly when hit by ice pea)
    const speedFactor = state.chillTimer > 0 ? 0.68 : 1;
    if (state.keys.left) {
      if (!findBlockingPlant()) {
        z.x -= ZOMBIE_SPEED * speedFactor * dt;
        if (z.x <= LEFT - 45) {
          endRound(true, "你成功穿越了植物防线，到达草坪尽头！");
          return;
        }
      }
    }
    if (state.keys.right) {
      z.x = Math.min(LEFT + 8 * CELL, z.x + ZOMBIE_SPEED * speedFactor * dt);
    }

    // Shooter fire loop
    state.fireTimer -= dt;
    if (state.fireTimer <= 0) {
      state.fireTimer = cfg.fireInterval;
      fireRandomShooter();
    }

    // Update bullets & collision
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.x += cfg.bulletSpeed * dt;
      if (b.x > LEFT + COLS * CELL + 30) {
        state.bullets.splice(i, 1);
        continue;
      }

      if (b.row === z.row && b.x >= z.x + 12 && b.x <= z.x + 62) {
        state.bullets.splice(i, 1);
        state.score -= DEL_SCORE;
        state.hitsTaken += 1;
        state.shakeTimer = 0.22;
        state.hitFlash = 0.25;
        if (b.type === ENTITY.ICE_BULLET) {
          state.chillTimer = 1.6;
          spawnBurst(b.x, b.y + 8, "#38bdf8", 12);
        } else {
          spawnBurst(b.x, b.y + 8, "#86efac", 10);
        }
        spawnPopup(z.x + 30, z.y + 8, `-${DEL_SCORE}`, "#f87171");
        playSfx(assets.sfxHit);

        if (state.score < 0) {
          endRound(false, "被豌豆子弹击中，积分跌破 0！");
          return;
        }
      }
    }

    // Animate sprites
    for (const p of state.plants) {
      p.frame = (p.frame + p.fps * dt) % p.frames.length;
    }
    z.frame = (z.frame + z.fps * dt) % z.frames.length;

    // Update particles & popups
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 42 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    syncHud();
  }

  function drawPreview() {
    ctx.clearRect(0, 0, W, H);
    if (assets.bgIndex) {
      ctx.drawImage(assets.bgIndex, 0, 0, W, H);
    } else if (assets.bgPlay) {
      ctx.drawImage(assets.bgPlay, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#14301f";
      ctx.fillRect(0, 0, W, H);
    }
  }

  function render() {
    if (!state.zombie) {
      drawPreview();
      return;
    }

    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = 5 * (state.shakeTimer / 0.22);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    if (assets.bgPlay) {
      ctx.drawImage(assets.bgPlay, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#1c4a27";
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle finish line indicator on the left edge
    ctx.save();
    ctx.fillStyle = "rgba(34, 197, 94, 0.18)";
    ctx.fillRect(0, UP, 28, ROWS * CELL);
    ctx.strokeStyle = "rgba(134, 239, 172, 0.6)";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, UP);
    ctx.lineTo(28, UP + ROWS * CELL);
    ctx.stroke();
    ctx.restore();

    // Highlight active zombie lane subtly
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fillRect(LEFT, UP + state.zombie.row * CELL, COLS * CELL, CELL);

    // Draw plants
    const edible = findEdiblePlant();
    for (const p of state.plants) {
      const img = p.frames[Math.floor(p.frame)];
      if (p === edible) {
        ctx.save();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x + CELL / 2, p.y + CELL / 2, 36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (img) ctx.drawImage(img, p.x, p.y, CELL, CELL);
    }

    // Draw bullets
    for (const b of state.bullets) {
      if (b.img) {
        ctx.drawImage(b.img, b.x, b.y, 28, 28);
      } else {
        ctx.fillStyle = b.type === ENTITY.ICE_BULLET ? "#38bdf8" : "#4ade80";
        ctx.beginPath();
        ctx.arc(b.x + 12, b.y + 12, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw zombie
    const z = state.zombie;
    const zImg = z.frames[Math.floor(z.frame)];
    ctx.save();
    if (state.hitFlash > 0) {
      ctx.filter = "brightness(1.7) saturate(1.8)";
    } else if (state.chillTimer > 0) {
      ctx.filter = "hue-rotate(155deg) brightness(1.15)";
    }
    if (zImg) ctx.drawImage(zImg, z.x, z.y, CELL, CELL);
    ctx.restore();

    // Prompt above edible plant
    if (edible && state.running && !state.paused) {
      ctx.save();
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(edible.x + 14, edible.y - 22, 62, 20);
      ctx.fillStyle = "#fde047";
      ctx.fillText("按 E 吃掉", edible.x + 45, edible.y - 8);
      ctx.restore();
    }

    // Particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score/time popups
    for (const pop of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "800 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(0,0,0,0.65)";
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // Top-in-canvas status pill (matches original style cleanly)
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.beginPath();
    ctx.roundRect(W / 2 - 145, 14, 290, 38, 19);
    ctx.fill();
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = state.timeLeft <= 4 ? "#fca5a5" : "#f8fafc";
    ctx.fillText(`时间 ${Math.max(0, state.timeLeft).toFixed(1)}s   ·   积分 ${state.score}`, W / 2, 39);
    ctx.restore();

    if (state.paused) {
      ctx.fillStyle = "rgba(10, 18, 13, 0.55)";
      ctx.fillRect(0, 0, W, H);
      ctx.font = "800 34px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("已暂停 · 按 P 继续", W / 2, H / 2);
    }

    ctx.restore();
  }

  function loop(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function togglePause() {
    if (!state.running || state.ended) return;
    resetPad();
    state.paused = !state.paused;
    btnPause.textContent = state.paused ? "▶ 继续" : "⏸ 暂停";
  }

  // Events
  modePicker.addEventListener("click", (e) => {
    const btn = e.target.closest(".mode-btn");
    if (!btn) return;
    modePicker.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.mode = btn.dataset.mode;
    const cfg = MODES[state.mode];
    hudTime.textContent = `${cfg.time.toFixed(1)}s`;
    hudScore.textContent = String(cfg.startScore);
  });

  btnStart.addEventListener("click", () => {
    if (!state.ready) return;
    initRound();
  });

  btnRestart.addEventListener("click", () => {
    if (!state.ready) return;
    initRound();
  });

  btnPause.addEventListener("click", togglePause);

  btnSound.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    btnSound.textContent = state.soundOn ? "🔊 音效：开" : "🔇 音效：关";
  });

  // Keep each finger independent so moving and biting can overlap.
  const pad = document.querySelector('.dpad');
  const arrows = [...pad.querySelectorAll('[data-key]')];
  const fingers = new Map();
  function syncPad() {
    const held = new Set(fingers.values());
    for (const button of arrows) {
      const pressed = held.has(button.dataset.key);
      state.keys[button.dataset.key] = pressed;
      button.classList.toggle('held', pressed);
    }
  }
  function track(e) {
    if (!fingers.has(e.pointerId)) return;
    const button = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-key]');
    fingers.set(e.pointerId, button?.dataset.key);
    syncPad();
  }
  pad.onpointerdown = e => {
    if (e.button || !state.running || state.paused) return;
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, null);
    track(e);
  };
  pad.onpointermove = track;
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => {
    if (fingers.delete(e.pointerId)) syncPad();
  };
  btnEat.onpointerdown = e => {
    if (e.button) return;
    btnEat.setPointerCapture(e.pointerId);
    btnEat.classList.add('held');
    tryEatPlant();
  };
  btnEat.onlostpointercapture = () => btnEat.classList.remove('held');
  btnEat.onclick = e => { if (!e.detail) tryEatPlant(); };
  function resetPad() {
    fingers.clear();
    syncPad();
    btnEat.classList.remove('held');
  }
  window.addEventListener('blur', resetPad);
  screen.orientation?.addEventListener('change', resetPad);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.running && !state.paused) togglePause();
  });

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      e.preventDefault();
    }
    if (k === "a" || k === "arrowleft") state.keys.left = true;
    if (k === "d" || k === "arrowright") state.keys.right = true;
    if (k === "w" || k === "arrowup") state.keys.up = true;
    if (k === "s" || k === "arrowdown") state.keys.down = true;
    if (k === "e" || k === " ") tryEatPlant();
    if (k === "p") togglePause();
    if (k === "r" && state.ready && (state.running || state.ended)) initRound();
  });

  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (k === "a" || k === "arrowleft") state.keys.left = false;
    if (k === "d" || k === "arrowright") state.keys.right = false;
    if (k === "w" || k === "arrowup") state.keys.up = false;
    if (k === "s" || k === "arrowdown") state.keys.down = false;
  });

  preloadAssets();
  requestAnimationFrame(loop);
})();
