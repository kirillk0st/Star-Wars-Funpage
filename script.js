const classProfiles = {
  assault: { title: "ШТУРМОВИК", description: "Первая линия атаки. Быстрый, универсальный боец, который прокладывает путь отряду и не даёт противнику перегруппироваться.", weapon: "E-11 · ШТУРМОВАЯ ВИНТОВКА", stats: [88, 68, 42] },
  heavy: { title: "ТЯЖЁЛЫЙ", description: "Тяжёлое вооружение и усиленная броня. Удерживай позиции, подавляй вражеские отряды и прикрывай союзников под огнём.", weapon: "FWMB-10K · БЛАСТЕР", stats: [42, 91, 67] },
  officer: { title: "ОФИЦЕР", description: "Тактическая опора отряда. Усиливай союзников, координируй наступление и помогай команде захватить стратегическое преимущество.", weapon: "SE-44C · БЛАСТЕР", stats: [61, 54, 95] },
  specialist: { title: "СПЕЦИАЛИСТ", description: "Точная стрельба и невидимое присутствие. Занимай позицию на дистанции и поражай приоритетные цели одним выверенным выстрелом.", weapon: "A280-CFE · СНАЙПЕРСКИЙ БЛАСТЕР", stats: [70, 86, 48] }
};

document.querySelectorAll(".class-tab").forEach((tab, index) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".class-tab").forEach(item => {
      item.classList.toggle("selected", item === tab);
      item.setAttribute("aria-selected", String(item === tab));
    });
    const profile = classProfiles[tab.dataset.class];
    document.querySelector("#classArt").dataset.class = tab.dataset.class;
    document.querySelector("#classTitle").textContent = profile.title;
    document.querySelector("#classDescription").textContent = profile.description;
    document.querySelector("#classWeapon").textContent = profile.weapon;
    document.querySelector("#classIndex").textContent = String(index + 1).padStart(2, "0");
    document.querySelector("#classArtNumber").textContent = String(index + 1).padStart(2, "0");
    ["mobility", "power", "support"].forEach((stat, statIndex) => {
      document.querySelector(`#${stat}Bar`).style.setProperty("--level", `${profile.stats[statIndex]}%`);
      document.querySelector(`#${stat}Value`).textContent = profile.stats[statIndex];
    });
  });
});

const gameCanvas = document.querySelector("#gameCanvas");
const gameContext = gameCanvas.getContext("2d");
const gameViewport = document.querySelector(".game-viewport");
const gameActionbar = document.querySelector("#gameActionbar");
const conquestGame = document.querySelector("#conquestGame");
const conquestBoard = document.querySelector("#conquestBoard");
const conquestTurn = document.querySelector("#conquestTurn");
const conquestCredits = document.querySelector("#conquestCredits");
const conquestOwned = document.querySelector("#conquestOwned");
const conquestStreak = document.querySelector("#conquestStreak");
const conquestMessage = document.querySelector("#conquestMessage");
const conquestRecruit = document.querySelector("#conquestRecruit");
const conquestPass = document.querySelector("#conquestPass");
const scoreLabel = document.querySelector("#score");
const waveLabel = document.querySelector("#wave");
const accuracyLabel = document.querySelector("#accuracy");
const gameMessage = document.querySelector("#gameMessage");
const crosshair = document.querySelector("#crosshair");
const modeStatus = document.querySelector("#modeStatus");
const scoreTitle = document.querySelector("#scoreLabel");
const waveTitle = document.querySelector("#waveLabel");
const accuracyTitle = document.querySelector("#accuracyLabel");
const controlHint = document.querySelector("#controlHint");
const actionTip = document.querySelector("#actionTip");
const primaryAction = document.querySelector("#primaryAction");
const secondaryAction = document.querySelector("#secondaryAction");
const fortifyAction = document.querySelector("#fortifyAction");
const strategyResources = document.querySelector("#strategyResources");
const creditsValue = document.querySelector("#creditsValue");
const fleetValue = document.querySelector("#fleetValue");
const gameState = {
  mode: "duel", faction: "rebel", map: "ДЖАККУ", score: 0, shots: 0, hits: 0,
  targets: [], bolts: [], beams: [], particles: [], planets: [], keys: {},
  player: { x: 0, y: 0, lives: 3, invulnerableUntil: 0, boostUntil: 0, boostCooldown: 0 },
  duel: { health: 100, enemyHealth: 100, rounds: 0, attackIn: 2800, blockUntil: 0, attackCooldown: 0 },
  ammo: 12, maxAmmo: 12, combo: 0, timeLeft: 45, turns: 10,
  credits: 5, enemyCredits: 5, selectedSource: -1, selectedTarget: -1,
  conquestMessage: "", captureStreak: 0,
  spawnTimer: 0, boltTimer: 0, reloadUntil: 0, reloading: false,
  elapsed: 0, lastTime: 0, hudTimer: 0, started: false, ended: false, planetsWon: false
};
let gameWidth = 0;
let gameHeight = 0;
let cursor = { x: 0, y: 0 };

const mapPalettes = {
  "ДЖАККУ": "assets/mars-surface.jpg",
  "ЭНДОР": "assets/forest-earth.jpg",
  "ХОТ": "assets/antarctica-ice.jpg"
};
const modes = {
  duel: {
    status: "ДУЭЛЬ АКТИВНА", ready: "ДУЭЛЬ ГОТОВА", score: "ПОБЕДЫ", wave: "ЭНЕРГИЯ", accuracy: "СИТХ",
    background: mapPalettes["ДЖАККУ"], targetLimit: 0, objective: "ПАРИРУЙ УДАР, КОГДА КРАСНЫЙ МАРКЕР ДОЙДЁТ ДО НУЛЯ"
  },
  starfighter: {
    status: "ЗВЁЗДНЫЙ БОЙ", ready: "ПИЛОТ ГОТОВ", score: "СБИТО", wave: "ЩИТ", accuracy: "ВРЕМЯ",
    background: "assets/earth-orbit.jpg", targetLimit: 7, objective: "СТРЕЛЯЙ ПО ИСТРЕБИТЕЛЯМ · WASD / СТРЕЛКИ — МАНЁВР"
  },
  blaster: {
    status: "БЛАСТЕРНЫЙ ПОЛИГОН", ready: "ПОЛИГОН ГОТОВ", score: "СЧЁТ", wave: "ЗАРЯДЫ", accuracy: "ВРЕМЯ",
    background: mapPalettes["ДЖАККУ"], targetLimit: 6, objective: "30 СЕКУНД · 12 ЗАРЯДОВ · ПОПАДАНИЯ ПОДРЯД ДАЮТ БОНУС"
  },
  conquest: {
    status: "ГАЛАКТИЧЕСКАЯ КАМПАНИЯ", ready: "ГАЛАКТИЧЕСКАЯ КАМПАНИЯ", score: "СИСТЕМЫ", wave: "ХОД", accuracy: "КРЕДИТЫ",
    background: "assets/earth-orbit.jpg", targetLimit: 0, objective: "НАЖМИ НА ПУЛЬСИРУЮЩУЮ СИСТЕМУ — ФЛОТ АТАКУЕТ АВТОМАТИЧЕСКИ"
  }
};

const planetPositions = [[.14, .3], [.36, .18], [.62, .2], [.86, .43], [.68, .75], [.38, .79], [.13, .61]];
const planetNames = ["ДЖАККУ", "ЭНДОР", "ХОТ", "КОРУСАНТ", "МУСТАФАР", "БЕСПИН", "ТАКОДАНА"];
const planetEdges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [1, 5], [2, 4], [2, 5], [0, 5]];

function showMessage(message, duration = 1100) {
  gameMessage.textContent = message;
  gameMessage.classList.remove("hidden");
  window.clearTimeout(gameMessage.hideTimeout);
  if (duration > 0) gameMessage.hideTimeout = window.setTimeout(() => gameMessage.classList.add("hidden"), duration);
}

function setFactionLabels() {
  const isDuel = gameState.mode === "duel";
  document.querySelectorAll(".faction-button").forEach(button => {
    const rebel = button.dataset.faction === "rebel";
    button.innerHTML = `<span class="faction-emblem">${rebel ? "✦" : "◈"}</span> ${isDuel ? (rebel ? "ДЖЕДАИ" : "СИТХИ") : (rebel ? "ВОССТАНИЕ" : "ИМПЕРИЯ")}`;
  });
}

function createPlanets(reset = false) {
  if (reset || gameState.planets.length !== planetPositions.length) {
    const playerPlanets = gameState.faction === "rebel" ? [0, 6] : [3, 4];
    const enemyPlanets = gameState.faction === "rebel" ? [3, 4] : [0, 6];
    gameState.planets = planetPositions.map(([nx, ny], index) => ({
      nx, ny,
      owner: playerPlanets.includes(index) ? gameState.faction : enemyPlanets.includes(index)
        ? (gameState.faction === "rebel" ? "empire" : "rebel")
        : "neutral",
      name: planetNames[index], phase: index * 1.7,
      ships: playerPlanets.includes(index) || enemyPlanets.includes(index) ? 3 : 2,
      fort: 0, capital: index === 0 || index === 3
    }));
  }
  gameState.planets.forEach(planet => {
    planet.x = gameWidth * planet.nx;
    planet.y = gameHeight * planet.ny;
    planet.radius = Math.max(17, Math.min(24, gameWidth * .027));
  });
}

function updateStats() {
  const owned = gameState.planets.filter(planet => planet.owner === gameState.faction).length;
  scoreLabel.textContent = String(gameState.score).padStart(4, "0");
  if (gameState.mode === "duel") {
    waveLabel.innerHTML = `${Math.ceil(gameState.duel.health)}<span>%</span>`;
    accuracyLabel.textContent = `${Math.ceil(gameState.duel.enemyHealth)}%`;
  } else if (gameState.mode === "starfighter") {
    waveLabel.textContent = "◆".repeat(gameState.player.lives) + "◇".repeat(3 - gameState.player.lives);
    accuracyLabel.textContent = `${Math.ceil(gameState.timeLeft)}с`;
  } else if (gameState.mode === "blaster") {
    waveLabel.innerHTML = `${gameState.ammo}<span>/${gameState.maxAmmo}</span>`;
    accuracyLabel.textContent = `${Math.ceil(gameState.timeLeft)}с`;
  } else {
    waveLabel.innerHTML = `${gameState.turns}<span> приказов</span>`;
    accuracyLabel.textContent = `${owned}/7`;
    creditsValue.textContent = gameState.credits;
    fleetValue.textContent = gameState.planets
      .filter(planet => planet.owner === gameState.faction)
      .reduce((total, planet) => total + planet.ships, 0);
  }
}

function restoreModeActions() {
  if (gameState.mode === "duel") {
    primaryAction.innerHTML = "УДАР <kbd>SPACE</kbd>";
    secondaryAction.innerHTML = "БЛОК <kbd>E</kbd>";
  } else if (gameState.mode === "starfighter") {
    primaryAction.innerHTML = "ОГОНЬ <kbd>SPACE</kbd>";
    secondaryAction.innerHTML = "ФОРСАЖ <kbd>SHIFT</kbd>";
  } else if (gameState.mode === "blaster") {
    primaryAction.innerHTML = "ВЫСТРЕЛ <kbd>SPACE</kbd>";
    secondaryAction.innerHTML = "ПЕРЕЗАРЯДКА <kbd>R</kbd>";
  } else {
    primaryAction.innerHTML = "ПРОПУСТИТЬ ХОД <kbd>SPACE</kbd>";
    secondaryAction.innerHTML = "ПОСТРОИТЬ ФЛОТ <kbd>E</kbd>";
    fortifyAction.hidden = false;
  }
  if (gameState.mode !== "conquest") fortifyAction.hidden = true;
}

function setMode(mode) {
  gameState.mode = mode;
  const isConquest = mode === "conquest";
  gameViewport.classList.toggle("conquest-active", isConquest);
  conquestGame.hidden = !isConquest;
  gameActionbar.hidden = isConquest;
  document.querySelectorAll(".mode-card").forEach(card => {
    const selected = card.dataset.mode === mode;
    card.classList.toggle("selected", selected);
    card.setAttribute("aria-pressed", String(selected));
  });
  const settings = modes[mode];
  modeStatus.textContent = settings.status;
  scoreTitle.textContent = settings.score;
  waveTitle.textContent = settings.wave;
  accuracyTitle.textContent = settings.accuracy;
  gameViewport.style.setProperty("--battle-image", `url("${settings.background}")`);
  setFactionLabels();
  if (mode === "duel") {
    actionTip.textContent = "ПАРИРУЙ КРАСНУЮ ВСПЫШКУ, ЧТОБЫ НАНЕСТИ КОНТРАТАКУ";
    controlHint.textContent = "SPACE — УДАР · E — БЛОК";
  } else if (mode === "starfighter") {
    actionTip.textContent = "УВОРАЧИВАЙСЯ ОТ КРАСНЫХ СНАРЯДОВ · МЫШЬ ПЕРЕМЕЩАЕТ ИСТРЕБИТЕЛЬ";
    controlHint.textContent = "WASD / СТРЕЛКИ — ЛЕТАТЬ · SPACE — ОГОНЬ · SHIFT — ФОРСАЖ";
  } else if (mode === "blaster") {
    actionTip.textContent = "НЕ ТРАТЬ ЗАРЯДЫ ЗРЯ: ПЕРЕЗАРЯДКА ЗАНИМАЕТ 1 СЕКУНДУ";
    controlHint.textContent = "КЛИК / SPACE — ОГОНЬ · R — ПЕРЕЗАРЯДКА";
  } else {
    actionTip.textContent = "НАЖМИ ПУЛЬСИРУЮЩУЮ СИСТЕМУ ДЛЯ АВТОМАТИЧЕСКОЙ АТАКИ";
    controlHint.textContent = "КЛИК ПО ПУЛЬСИРУЮЩЕЙ СИСТЕМЕ — АТАКА · E — ПОДКРЕПЛЕНИЕ";
    strategyResources.hidden = false;
  }
  if (mode !== "conquest") strategyResources.hidden = true;
  restoreModeActions();
  resetGame(true);
  resizeGame();
}

function startGame() {
  if (gameState.started || gameState.ended) return;
  gameState.started = true;
  modeStatus.textContent = modes[gameState.mode].status;
  restoreModeActions();
  showMessage(modes[gameState.mode].objective, 1500);
}

function resetGame(showStartMessage = false) {
  gameState.score = 0;
  gameState.shots = 0;
  gameState.hits = 0;
  gameState.targets = [];
  gameState.bolts = [];
  gameState.beams = [];
  gameState.particles = [];
  gameState.spawnTimer = 0;
  gameState.boltTimer = 0;
  gameState.elapsed = 0;
  gameState.hudTimer = 0;
  gameState.started = gameState.mode === "conquest";
  gameState.ended = false;
  gameState.timeLeft = gameState.mode === "blaster" ? 30 : 60;
  gameState.ammo = gameState.maxAmmo;
  gameState.combo = 0;
  gameState.reloading = false;
  gameState.reloadUntil = 0;
  gameState.turns = gameState.mode === "conquest" ? 1 : 10;
  gameState.credits = 5;
  gameState.enemyCredits = 5;
  gameState.selectedSource = -1;
  gameState.selectedTarget = -1;
  gameState.planetsWon = false;
  gameState.captureStreak = 0;
  gameState.conquestMessage = "Нажми на подсвеченную систему, чтобы атаковать. Цель: захватить 5 систем и столицу противника.";
  gameState.player.x = gameWidth * .5;
  gameState.player.y = gameHeight * .82;
  gameState.player.lives = 3;
  gameState.player.invulnerableUntil = 0;
  gameState.player.boostUntil = 0;
  gameState.player.boostCooldown = 0;
  gameState.duel.health = 100;
  gameState.duel.enemyHealth = 100;
  gameState.duel.rounds = 0;
  gameState.duel.attackIn = 2800;
  gameState.duel.blockUntil = 0;
  gameState.duel.attackCooldown = 0;
  createPlanets(true);
  modeStatus.textContent = gameState.mode === "conquest" ? "ГАЛАКТИЧЕСКАЯ КАМПАНИЯ" : modes[gameState.mode].ready;
  primaryAction.innerHTML = "НАЧАТЬ ИГРУ <kbd>SPACE</kbd>";
  secondaryAction.innerHTML = "СТАРТ <kbd>E</kbd>";
  updateStats();
  if (gameState.mode === "conquest") updateConquestBoard();
  if (showStartMessage) showMessage(modes[gameState.mode].objective, 0);
}

document.querySelectorAll(".mode-card").forEach(card => {
  card.addEventListener("click", () => setMode(card.dataset.mode));
});

document.querySelectorAll(".map-card").forEach(card => {
  card.addEventListener("click", () => {
    document.querySelectorAll(".map-card").forEach(item => item.classList.toggle("selected", item === card));
    document.querySelector("#mapName").textContent = card.dataset.map;
    gameState.map = card.dataset.map;
    if (gameState.mode === "duel" || gameState.mode === "blaster") {
      gameViewport.style.setProperty("--battle-image", `url("${mapPalettes[gameState.map]}")`);
    }
    if (gameState.mode === "conquest") showMessage(`${gameState.map} — ПОЛЕ КАМПАНИИ`);
  });
});

function resizeGame() {
  const rect = gameViewport.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  gameWidth = rect.width;
  gameHeight = rect.height;
  gameCanvas.width = Math.round(gameWidth * scale);
  gameCanvas.height = Math.round(gameHeight * scale);
  gameContext.setTransform(scale, 0, 0, scale, 0, 0);
  gameState.player.x = Math.min(gameWidth - 30, Math.max(30, gameState.player.x || gameWidth / 2));
  gameState.player.y = Math.min(gameHeight - 28, Math.max(gameHeight * .62, gameState.player.y || gameHeight * .82));
  createPlanets();
}

function spawnTarget() {
  const isFighter = gameState.mode === "starfighter";
  const size = isFighter ? 17 + Math.random() * 10 : 18 + Math.random() * 9;
  gameState.targets.push({
    x: gameWidth * (.1 + Math.random() * .8),
    y: isFighter ? -size : gameHeight * (.25 + Math.random() * .47),
    size, phase: Math.random() * Math.PI * 2,
    vx: (Math.random() - .5) * (isFighter ? 95 : 135),
    vy: isFighter ? 55 + Math.random() * 65 : (Math.random() - .5) * 55,
    kind: isFighter ? "fighter" : "droid",
    born: gameState.elapsed
  });
}

function drawDroid(ctx, size) {
  ctx.fillStyle = "rgba(17,18,17,.94)";
  ctx.strokeStyle = "rgba(224,220,204,.65)";
  ctx.lineWidth = 1.2;
  ctx.fillRect(-size * .65, -size * .4, size * 1.3, size * .68);
  ctx.fillRect(-size * .25, -size * .7, size * .5, size * .34);
  ctx.fillRect(-size * .43, size * .25, size * .16, size * .8);
  ctx.fillRect(size * .27, size * .25, size * .16, size * .8);
  ctx.strokeRect(-size * .65, -size * .4, size * 1.3, size * .68);
  ctx.fillStyle = gameState.faction === "empire" ? "#ff4436" : "#62b9ff";
  ctx.shadowBlur = 10;
  ctx.shadowColor = ctx.fillStyle;
  ctx.fillRect(-3, -size * .58, 6, 3);
  ctx.shadowBlur = 0;
}

function drawFighter(ctx, size, time, phase) {
  ctx.save();
  ctx.rotate(Math.sin(time * .001 + phase) * .12);
  ctx.fillStyle = "rgba(17,22,32,.96)";
  ctx.strokeStyle = "rgba(207,225,249,.8)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(size * 1.2, 0);
  ctx.lineTo(size * .18, -size * .28);
  ctx.lineTo(-size * .9, -size * .9);
  ctx.lineTo(-size * .55, -size * .16);
  ctx.lineTo(-size * .72, 0);
  ctx.lineTo(-size * .55, size * .16);
  ctx.lineTo(-size * .9, size * .9);
  ctx.lineTo(size * .18, size * .28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ff695e";
  ctx.shadowBlur = 12;
  ctx.shadowColor = "#ff483a";
  ctx.fillRect(-size, -size * .45, 4, 3);
  ctx.fillRect(-size, size * .34, 4, 3);
  ctx.restore();
  ctx.shadowBlur = 0;
}

function drawDuelist(ctx, size, saberColor, time, attacking) {
  const bob = Math.sin(time * .004 + size) * 2;
  ctx.save();
  ctx.fillStyle = "rgba(12,15,23,.94)";
  ctx.strokeStyle = "rgba(238,240,245,.78)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -size * .55 + bob, size * .2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-size * .3, -size * .32 + bob, size * .6, size * .78);
  ctx.fillRect(-size * .52, size * .36 + bob, size * .23, size * .55);
  ctx.fillRect(size * .27, size * .36 + bob, size * .23, size * .55);
  ctx.strokeRect(-size * .3, -size * .32 + bob, size * .6, size * .78);
  ctx.strokeStyle = saberColor;
  ctx.shadowBlur = attacking ? 25 : 15;
  ctx.shadowColor = saberColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(size * .3, -size * .1 + bob);
  ctx.lineTo(attacking ? -size * .8 : size * .95, attacking ? size * .2 : -size * .85 + bob);
  ctx.stroke();
  ctx.restore();
}

function drawTarget(target, time) {
  const ctx = gameContext;
  ctx.save();
  ctx.translate(target.x + Math.sin(time * .002 + target.phase) * 4, target.y);
  if (target.kind === "fighter") drawFighter(ctx, target.size, time, target.phase);
  else drawDroid(ctx, target.size);
  ctx.restore();
}

function drawStars(time) {
  const ctx = gameContext;
  ctx.fillStyle = "rgba(220,232,255,.62)";
  for (let i = 0; i < 48; i++) {
    const x = (i * 137.5 + time * (.002 + (i % 4) * .001)) % gameWidth;
    const y = (i * 71.3) % gameHeight;
    ctx.globalAlpha = .25 + ((i * 13) % 70) / 100;
    ctx.fillRect(x, y, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }
  ctx.globalAlpha = 1;
}

function drawHealthBar(x, y, width, value, color) {
  const ctx = gameContext;
  ctx.fillStyle = "rgba(3,6,12,.8)";
  ctx.fillRect(x - width / 2, y, width, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x - width / 2, y, width * Math.max(0, value) / 100, 6);
  ctx.strokeStyle = "rgba(255,255,255,.65)";
  ctx.strokeRect(x - width / 2, y, width, 6);
}

function drawDuel(time) {
  const ctx = gameContext;
  const heroX = gameWidth * .28;
  const foeX = gameWidth * .72;
  const groundY = gameHeight * .77;
  const attackWarning = gameState.duel.attackIn <= 850;
  const heroSaber = gameState.faction === "empire" ? "#ff554d" : "#57bfff";
  const foeSaber = gameState.faction === "empire" ? "#57bfff" : "#ff554d";
  ctx.fillStyle = "rgba(4,8,14,.2)";
  ctx.fillRect(0, groundY, gameWidth, gameHeight - groundY);
  ctx.strokeStyle = "rgba(223,231,245,.25)";
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(gameWidth, groundY);
  ctx.stroke();
  ctx.save();
  ctx.translate(heroX, groundY - 43);
  drawDuelist(ctx, Math.min(62, gameWidth * .06), heroSaber, time, gameState.duel.blockUntil > time);
  ctx.restore();
  ctx.save();
  ctx.translate(foeX, groundY - 43);
  if (attackWarning) {
    ctx.fillStyle = `rgba(255,55,48,${.12 + Math.sin(time * .025) * .08})`;
    ctx.beginPath();
    ctx.arc(0, -15, 58, 0, Math.PI * 2);
    ctx.fill();
  }
  drawDuelist(ctx, Math.min(62, gameWidth * .06), foeSaber, time, attackWarning);
  ctx.restore();
  drawHealthBar(heroX, groundY - 132, 82, gameState.duel.health, heroSaber);
  drawHealthBar(foeX, groundY - 132, 82, gameState.duel.enemyHealth, foeSaber);
  ctx.fillStyle = "rgba(255,255,255,.86)";
  ctx.font = "600 9px Barlow, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(gameState.faction === "empire" ? "СИТХ" : "ДЖЕДАЙ", heroX, groundY + 18);
  ctx.fillText(gameState.faction === "empire" ? "ДЖЕДАЙ" : "СИТХ", foeX, groundY + 18);
  if (attackWarning) {
    ctx.font = "700 10px Barlow, Arial, sans-serif";
    ctx.fillStyle = "#ff756c";
    ctx.fillText("БЛОКИРУЙ!", foeX, groundY - 145);
  }
}

function drawPlayerShip(time) {
  const ctx = gameContext;
  const x = gameState.player.x;
  const y = gameState.player.y;
  const boosting = gameState.player.boostUntil > time;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = boosting ? "rgba(121,205,255,.34)" : "rgba(90,160,255,.18)";
  ctx.beginPath();
  ctx.moveTo(-13, 14);
  ctx.lineTo(0, boosting ? 42 : 30);
  ctx.lineTo(13, 14);
  ctx.fill();
  ctx.fillStyle = "#cdd9e9";
  ctx.strokeStyle = "#f4f7ff";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(8, 10);
  ctx.lineTo(30, 22);
  ctx.lineTo(8, 18);
  ctx.lineTo(0, 28);
  ctx.lineTo(-8, 18);
  ctx.lineTo(-30, 22);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (gameState.player.invulnerableUntil > time && Math.floor(time / 100) % 2 === 0) {
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(104,199,255,.8)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawPlanets(time) {
  const ctx = gameContext;
  const colors = { rebel: "#65c9ff", empire: "#ff665f", neutral: "#d9c696" };
  planetEdges.forEach(([a, b]) => {
    const first = gameState.planets[a];
    const second = gameState.planets[b];
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(second.x, second.y);
    ctx.strokeStyle = first.owner === second.owner && first.owner !== "neutral"
      ? `${colors[first.owner]}99`
      : "rgba(221,231,250,.24)";
    ctx.lineWidth = first.owner === second.owner ? 2 : 1;
    ctx.setLineDash(first.owner === second.owner ? [] : [5, 6]);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  gameState.planets.forEach((planet, index) => {
    const pulse = 1 + Math.sin(time * .003 + planet.phase) * .08;
    const radius = planet.radius * pulse;
    const reachable = adjacentPlanets(index, gameState.faction);
    if (gameState.selectedSource === index) {
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, radius + 17 + Math.sin(time * .008) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = "#fff2be";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (reachable && planet.owner !== gameState.faction) {
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, radius + 14 + Math.sin(time * .006) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,.8)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, radius + 8, 0, Math.PI * 2);
    ctx.fillStyle = `${colors[planet.owner]}20`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = colors[planet.owner];
    ctx.globalAlpha = .85;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = planet.capital ? "#fff0b3" : "rgba(238,243,255,.9)";
    ctx.lineWidth = planet.capital ? 2 : 1;
    ctx.stroke();
    ctx.fillStyle = "rgba(7,11,20,.75)";
    ctx.beginPath();
    ctx.arc(planet.x - radius * .25, planet.y - radius * .22, radius * .55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.95)";
    ctx.font = "700 10px Barlow, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(planet.ships), planet.x, planet.y + 4);
    if (planet.fort) {
      ctx.fillStyle = "#fff0b3";
      ctx.font = "600 7px Barlow, Arial, sans-serif";
      ctx.fillText(`▲${planet.fort}`, planet.x, planet.y - radius - 5);
    }
    ctx.font = "600 8px Barlow, Arial, sans-serif";
    ctx.fillStyle = planet.capital ? "#fff0b3" : "rgba(255,255,255,.95)";
    ctx.fillText(`${planet.capital ? "★ " : ""}${planet.name}`, planet.x, planet.y + radius + 18);
  });
}

function finishDuelRound() {
  gameState.duel.rounds++;
  gameState.score += 500;
  gameState.duel.enemyHealth = 100;
  gameState.duel.health = Math.min(100, gameState.duel.health + 20);
  gameState.duel.attackIn = Math.max(1550, 2800 - gameState.duel.rounds * 180);
  showMessage(`СИТХ ПОВЕРЖЕН! РАУНД ${gameState.duel.rounds}  +500`, 1400);
}

function finishGame(won, message) {
  if (gameState.ended) return;
  gameState.ended = true;
  gameState.planetsWon = won;
  modeStatus.textContent = won ? "МИССИЯ ВЫПОЛНЕНА" : "МИССИЯ ПРОВАЛЕНА";
  primaryAction.innerHTML = "ИГРАТЬ СНОВА <kbd>SPACE</kbd>";
  secondaryAction.innerHTML = "НОВЫЙ РАУНД <kbd>E</kbd>";
  showMessage(message, 0);
}

function hurtPlayer(amount) {
  if (gameState.ended) return;
  gameState.duel.health = Math.max(0, gameState.duel.health - amount);
  if (gameState.duel.health === 0) finishGame(false, "ТЫ ПОВЕРЖЕН. НАЖМИ «НАЧАТЬ ЗАНОВО» И ВОЗЬМИ РЕВАНШ.");
}

function performDuelAttack() {
  const now = performance.now();
  if (gameState.ended || now < gameState.duel.attackCooldown) return;
  gameState.duel.attackCooldown = now + 520;
  gameState.shots++;
  if (gameState.duel.attackIn <= 850) {
    gameState.duel.enemyHealth = Math.max(0, gameState.duel.enemyHealth - 32);
    gameState.hits++;
    gameState.score += 150;
    gameState.duel.attackIn = 1450;
    gameState.particles.push({ x: gameWidth * .54, y: gameHeight * .6, born: now });
    showMessage("ИДЕАЛЬНОЕ ПАРИРОВАНИЕ! КОНТРАТАКА  +150");
  } else {
    gameState.duel.enemyHealth = Math.max(0, gameState.duel.enemyHealth - 12);
    gameState.duel.health = Math.max(0, gameState.duel.health - 8);
    gameState.hits++;
    gameState.score += 35;
    showMessage("УДАР ОТБИТ! ЖДИ КРАСНУЮ ВСПЫШКУ И ПАРИРУЙ");
  }
  if (gameState.duel.enemyHealth === 0) {
    finishDuelRound();
  }
  if (gameState.duel.health === 0) finishGame(false, "ТЫ ПОВЕРЖЕН. НАЖМИ «НАЧАТЬ ЗАНОВО» И ВОЗЬМИ РЕВАНШ.");
  updateStats();
}

function blockDuelAttack() {
  if (gameState.ended) return;
  const now = performance.now();
  gameState.duel.blockUntil = now + 650;
  if (gameState.duel.attackIn <= 850) {
    gameState.duel.enemyHealth = Math.max(0, gameState.duel.enemyHealth - 25);
    gameState.duel.attackIn = 1450;
    gameState.score += 100;
    gameState.hits++;
    gameState.particles.push({ x: gameWidth * .55, y: gameHeight * .6, born: now });
    showMessage("ОТЛИЧНАЯ ЗАЩИТА! СИТХ ОТКРЫТ ДЛЯ КОНТРАТАКИ  +100");
    if (gameState.duel.enemyHealth === 0) finishDuelRound();
  } else {
    showMessage("БЛОК! ДЕРЖИ ПОЗИЦИЮ ДО УДАРА");
  }
  updateStats();
}

function fireAt(x, y) {
  if (gameState.ended) {
    resetGame(false);
    startGame();
    return;
  }
  if (!gameState.started) {
    startGame();
    return;
  }
  if (gameState.mode === "duel") {
    performDuelAttack();
    return;
  }
  if (gameState.mode === "conquest") {
    capturePlanet(x, y);
    return;
  }
  if (gameState.mode === "blaster" && (gameState.ammo <= 0 || gameState.reloading)) {
    showMessage(gameState.reloading ? "ПЕРЕЗАРЯДКА..." : "ПАТРОНЫ ЗАКОНЧИЛИСЬ — НАЖМИ R");
    return;
  }
  if (gameState.mode === "blaster") gameState.ammo--;
  gameState.shots++;
  gameState.beams.push({ x, y, born: performance.now(), kind: gameState.mode });
  const hitIndex = gameState.targets.findIndex(target => Math.hypot(target.x - x, target.y - y) < target.size + 18);
  if (hitIndex !== -1) {
    const [target] = gameState.targets.splice(hitIndex, 1);
    gameState.hits++;
    const points = gameState.mode === "starfighter" ? 150 : 100 + Math.min(gameState.combo * 25, 200);
    gameState.score += points;
    gameState.combo++;
    gameState.particles.push({ x: target.x, y: target.y, born: performance.now() });
    showMessage(gameState.mode === "blaster"
      ? `ПОПАДАНИЕ! СЕРИЯ ×${gameState.combo}  +${points}`
      : `ИСТРЕБИТЕЛЬ СБИТ  +${points}`);
    hitFlash.classList.remove("active");
    void hitFlash.offsetWidth;
    hitFlash.classList.add("active");
  } else {
    if (gameState.mode === "blaster") gameState.combo = 0;
    showMessage(gameState.mode === "blaster" ? "ПРОМАХ! СЕРИЯ СБРОШЕНА" : "ПРОМАХ — ЦЕЛЬ УХОДИТ В ПИКЕ", 650);
  }
  updateStats();
}

function startReload() {
  if (gameState.mode !== "blaster" || gameState.ended || gameState.reloading || gameState.ammo === gameState.maxAmmo) return;
  gameState.reloading = true;
  gameState.reloadUntil = performance.now() + 1000;
  showMessage("ПЕРЕЗАРЯДКА — НЕ УПУСТИ ЦЕЛИ", 0);
}

function boost() {
  if (gameState.mode !== "starfighter" || gameState.ended || performance.now() < gameState.player.boostCooldown) return;
  gameState.player.boostUntil = performance.now() + 800;
  gameState.player.boostCooldown = performance.now() + 3200;
  gameState.player.invulnerableUntil = Math.max(gameState.player.invulnerableUntil, performance.now() + 800);
  showMessage("ФОРСАЖ! СНАРЯДЫ НЕ СТРАШНЫ", 800);
}

function adjacentPlanets(index, owner) {
  return planetEdges.some(([a, b]) => (a === index && gameState.planets[b].owner === owner) ||
    (b === index && gameState.planets[a].owner === owner));
}

function areConnected(first, second) {
  return planetEdges.some(([a, b]) => (a === first && b === second) || (a === second && b === first));
}

function enemyCapitalIndex() {
  return gameState.faction === "rebel" ? 3 : 0;
}

function checkConquestVictory() {
  const owned = gameState.planets.filter(planet => planet.owner === gameState.faction).length;
  if (owned >= 5 && gameState.planets[enemyCapitalIndex()].owner === gameState.faction) {
    finishGame(true, "ПОБЕДА! СТОЛИЦА ЗАХВАЧЕНА, ПЯТЬ СИСТЕМ ПОД ТВОИМ КОНТРОЛЕМ.");
    return true;
  }
  return false;
}

function updateConquestBoard() {
  if (gameState.mode !== "conquest") return;
  const enemy = gameState.faction === "rebel" ? "empire" : "rebel";
  const owned = gameState.planets.filter(planet => planet.owner === gameState.faction).length;
  const factionNames = { rebel: "ВОССТАНИЕ", empire: "ИМПЕРИЯ", neutral: "НЕЙТРАЛЬНО" };
  conquestTurn.textContent = gameState.turns;
  conquestCredits.textContent = gameState.credits;
  conquestOwned.textContent = `${owned}/7`;
  conquestStreak.textContent = gameState.captureStreak;
  conquestMessage.textContent = gameState.conquestMessage;
  conquestBoard.innerHTML = gameState.planets.map((planet, index) => {
    const neighbors = planetEdges
      .filter(([first, second]) => first === index || second === index)
      .map(([first, second]) => gameState.planets[first === index ? second : first].name)
      .join(" · ");
    const targetable = planet.owner !== gameState.faction && strongestCampaignSource(index) >= 0;
    const ownerClass = planet.owner === gameState.faction ? "is-player"
      : planet.owner === enemy ? "is-enemy" : "is-neutral";
    const ownerLabel = planet.owner === gameState.faction ? `ТВОЯ · ${factionNames[planet.owner]}`
      : planet.owner === enemy ? `ВРАГ · ${factionNames[planet.owner]}` : factionNames[planet.owner];
    const capital = planet.capital ? " ★ СТОЛИЦА" : "";
    return `<button type="button" class="conquest-node ${ownerClass}${targetable ? " is-targetable" : ""}" data-planet="${index}" ${gameState.ended ? "disabled" : ""}>
      <span class="conquest-node-top"><b>${planet.name}</b><i>${ownerLabel}${capital}</i></span>
      <span class="conquest-node-fleet">ФЛОТ <strong>${planet.ships}</strong></span>
      <span class="conquest-node-routes">СОСЕДИ: ${neighbors}</span>
      ${targetable ? "<span class=\"conquest-node-action\">↗ НАЖМИ — АТАКА</span>" : ""}
    </button>`;
  }).join("");
  conquestRecruit.disabled = gameState.ended || gameState.credits < 2;
  conquestPass.disabled = gameState.ended;
}

function strongestCampaignSource(targetIndex) {
  let bestIndex = -1;
  gameState.planets.forEach((planet, sourceIndex) => {
    if (planet.owner !== gameState.faction || planet.ships < 2 ||
        !areConnected(sourceIndex, targetIndex)) return;
    if (bestIndex < 0 || planet.ships > gameState.planets[bestIndex].ships) bestIndex = sourceIndex;
  });
  return bestIndex;
}

function selectConquestPlanet(index) {
  if (gameState.ended) return;
  const planet = gameState.planets[index];
  if (planet.owner === gameState.faction) {
    gameState.conquestMessage = `${planet.name} — твоя система. Нажми на подсвеченную соседнюю планету, чтобы атаковать.`;
    updateConquestBoard();
    return;
  }
  const sourceIndex = strongestCampaignSource(index);
  if (sourceIndex < 0) {
    const adjacentOwned = planetEdges.some(([first, second]) => {
      const neighborIndex = first === index ? second : second === index ? first : -1;
      return neighborIndex >= 0 && gameState.planets[neighborIndex].owner === gameState.faction;
    });
    gameState.conquestMessage = adjacentOwned
      ? `Рядом с ${planet.name} нет флота. Нажми «Подкрепление», чтобы усилить передовую.`
      : `${planet.name} пока недоступна: сначала захвати соседнюю систему.`;
    updateConquestBoard();
    return;
  }
  const result = resolveCampaignBattle(sourceIndex, index, gameState.faction);
  let message;
  if (result.won) {
    gameState.captureStreak++;
    const bonus = gameState.captureStreak % 3 === 0;
    if (bonus) gameState.credits += 2;
    message = `Захват! ${planet.name} теперь твоя (${result.attackPower} : ${result.defensePower}). Серия: ${gameState.captureStreak}${bonus ? " · +2 бонусных кредита!" : ""}.`;
  } else {
    gameState.captureStreak = 0;
    message = `Флот отбит у ${planet.name} (${result.attackPower} : ${result.defensePower}). Подкрепи слабую систему и попробуй снова.`;
  }
  finishConquestAction(message);
}

function resolveCampaignBattle(sourceIndex, targetIndex, attacker) {
  const source = gameState.planets[sourceIndex];
  const target = gameState.planets[targetIndex];
  const attackPower = source.ships - 1 + 1 + Math.floor(Math.random() * 3);
  const defensePower = target.ships + (target.capital ? 2 : 0) + Math.floor(Math.random() * 2);
  const won = attackPower >= defensePower;
  if (won) {
    target.owner = attacker;
    target.ships = Math.max(1, attackPower - defensePower + 1);
    target.fort = 0;
    source.ships = 1;
  } else {
    source.ships = Math.max(1, source.ships - 1);
    target.ships = Math.max(1, target.ships - 1);
  }
  return { won, attackPower, defensePower };
}

function enemyConquestTurn() {
  const enemy = gameState.faction === "rebel" ? "empire" : "rebel";
  const attacks = [];
  gameState.planets.forEach((source, sourceIndex) => {
    if (source.owner !== enemy || source.ships < 2) return;
    gameState.planets.forEach((target, targetIndex) => {
      if (target.owner === enemy || !areConnected(sourceIndex, targetIndex)) return;
      const value = source.ships - target.ships - (target.capital ? 2 : 0) +
        (target.owner === "neutral" ? 2 : 0) + Math.random();
      if (value >= 0) attacks.push({ sourceIndex, targetIndex, value });
    });
  });
  attacks.sort((first, second) => second.value - first.value);
  if (attacks.length) {
    const { sourceIndex, targetIndex } = attacks[0];
    const source = gameState.planets[sourceIndex];
    const target = gameState.planets[targetIndex];
    const result = resolveCampaignBattle(sourceIndex, targetIndex, enemy);
    return result.won
      ? `Противник захватил ${target.name} у системы ${source.name} (${result.attackPower} : ${result.defensePower}).`
      : `Система ${target.name} отбила атаку противника (${result.attackPower} : ${result.defensePower}).`;
  }
  const frontier = gameState.planets.filter(planet => planet.owner === enemy)
    .sort((first, second) => first.ships - second.ships)[0];
  if (frontier) {
    frontier.ships++;
    return `Противник усилил флот на планете ${frontier.name}.`;
  }
  return "Противник перегруппировывает силы.";
}

function finishConquestAction(message) {
  gameState.selectedSource = -1;
  gameState.selectedTarget = -1;
  gameState.turns++;
  gameState.credits += gameState.planets.filter(planet => planet.owner === gameState.faction).length;
  let response = "";
  if (!checkConquestVictory()) {
    response = enemyConquestTurn();
    if (!gameState.planets.some(planet => planet.owner === gameState.faction)) {
      finishGame(false, "ПОТЕРЯНЫ ВСЕ СИСТЕМЫ. НАЧНИ НОВУЮ КАМПАНИЮ И ПОПРОБУЙ СНОВА.");
    } else {
      checkConquestVictory();
    }
  }
  gameState.conquestMessage = [message, response].filter(Boolean).join(" ");
  updateStats();
  updateConquestBoard();
}

function recruitConquestFleet() {
  if (gameState.ended) return;
  if (gameState.credits < 2) {
    gameState.conquestMessage = "Нужно 2 кредита. Доход поступит после следующего хода.";
    updateConquestBoard();
    return;
  }
  const enemy = gameState.faction === "rebel" ? "empire" : "rebel";
  const owned = gameState.planets
    .map((planet, index) => ({ planet, index }))
    .filter(({ planet }) => planet.owner === gameState.faction);
  if (!owned.length) return;
  const frontLine = owned.filter(({ index }) => adjacentPlanets(index, enemy));
  const { planet } = (frontLine.length ? frontLine : owned)
    .sort((first, second) => first.planet.ships - second.planet.ships)[0];
  gameState.credits -= 2;
  planet.ships += 2;
  finishConquestAction(`Подкрепление прибыло на слабый участок — ${planet.name}: +2 корабля.`);
}

function passConquestTurn() {
  if (gameState.ended) return;
  finishConquestAction("Ты передал ход и получил доход с подконтрольных систем.");
}

conquestBoard.addEventListener("click", event => {
  const node = event.target.closest("[data-planet]");
  if (node) selectConquestPlanet(Number(node.dataset.planet));
});
conquestRecruit.addEventListener("click", recruitConquestFleet);
conquestPass.addEventListener("click", passConquestTurn);

function resolveFleetBattle(sourceIndex, targetIndex, attacker) {
  const source = gameState.planets[sourceIndex];
  const target = gameState.planets[targetIndex];
  const fleetSize = source.ships - 1;
  const attackRoll = fleetSize + 1 + Math.floor(Math.random() * 6) + (source.capital ? 1 : 0);
  const defenseRoll = target.ships + target.fort + 1 + Math.floor(Math.random() * 6) + (target.capital ? 2 : 0);
  if (attackRoll > defenseRoll) {
    target.owner = attacker;
    target.ships = Math.max(1, attackRoll - defenseRoll);
    target.fort = 0;
    source.ships = 1;
    return { won: true, attackRoll, defenseRoll };
  }
  target.ships = Math.max(1, target.ships - Math.max(1, attackRoll - defenseRoll + 1));
  source.ships = Math.max(1, source.ships - Math.max(1, Math.ceil(fleetSize / 2)));
  return { won: false, attackRoll, defenseRoll };
}

function finishPlayerAction() {
  gameState.turns--;
  gameState.selectedSource = -1;
  const owned = gameState.planets.filter(planet => planet.owner === gameState.faction).length;
  gameState.credits += owned;
  if (!checkConquestVictory()) enemyTurn();
  updateStats();
  if (!gameState.ended && !gameState.planets.some(planet => planet.owner === gameState.faction)) {
    finishGame(false, "ПОСЛЕДНЯЯ ПЛАНЕТА ПОТЕРЯНА. КАМПАНИЯ ПРОВАЛЕНА.");
  }
  if (!gameState.ended && gameState.turns <= 0) {
    finishGame(false, "ПРИКАЗЫ ЗАКОНЧИЛИСЬ. НЕ ХВАТИЛО СИЛ УДЕРЖАТЬ ГАЛАКТИКУ.");
  }
}

function capturePlanet(x, y) {
  const planet = gameState.planets.find(item => Math.hypot(item.x - x, item.y - y) < item.radius + 15);
  if (!planet) return;
  const targetIndex = gameState.planets.indexOf(planet);
  if (planet.owner === gameState.faction) {
    gameState.selectedSource = gameState.selectedSource === targetIndex ? -1 : targetIndex;
    showMessage(gameState.selectedSource === -1
      ? "ФЛОТ ОТОЗВАН"
      : `${planet.name}: ФЛОТ ${planet.ships} · ВЫБЕРИ СОСЕДНЮЮ ВРАЖЕСКУЮ СИСТЕМУ`);
    return;
  }
  if (gameState.selectedSource < 0) {
    showMessage("СНАЧАЛА ВЫБЕРИ СВОЮ ПЛАНЕТУ — ОТКУДА ОТПРАВИТЬ ФЛОТ");
    return;
  }
  if (!areConnected(gameState.selectedSource, targetIndex)) {
    showMessage("НЕТ ГИПЕРПУТИ! АТАКОВАТЬ МОЖНО ТОЛЬКО СОСЕДНЮЮ СИСТЕМУ");
    return;
  }
  const source = gameState.planets[gameState.selectedSource];
  if (source.ships < 2) {
    showMessage(`${source.name}: НУЖЕН ФЛОТ. ВЫБЕРИ ПЛАНЕТУ И НАЖМИ «ПОСТРОИТЬ ФЛОТ»`);
    return;
  }
  const result = resolveFleetBattle(gameState.selectedSource, targetIndex, gameState.faction);
  gameState.score += result.won ? 300 : 75;
  gameState.particles.push({ x: planet.x, y: planet.y, born: performance.now() });
  showMessage(result.won
    ? `ПОБЕДА В БОЮ ЗА ${planet.name}! ${result.attackRoll} : ${result.defenseRoll} · +300`
    : `ФЛОТ ОТБРОШЕН У ${planet.name}: ${result.attackRoll} : ${result.defenseRoll}`);
  finishPlayerAction();
}

function buildFleet() {
  if (gameState.selectedSource < 0) {
    showMessage("СНАЧАЛА ВЫБЕРИ СВОЮ ПЛАНЕТУ ДЛЯ ПОПОЛНЕНИЯ ФЛОТА");
    return;
  }
  if (gameState.credits < 2) {
    showMessage("НЕ ХВАТАЕТ КРЕДИТОВ — ЗАХВАТИ ЕЩЁ ОДНУ СИСТЕМУ");
    return;
  }
  const planet = gameState.planets[gameState.selectedSource];
  gameState.credits -= 2;
  planet.ships += 2;
  showMessage(`${planet.name}: К ФЛОТУ ПРИСОЕДИНИЛИСЬ 2 ИСТРЕБИТЕЛЯ`);
  finishPlayerAction();
}

function fortifyPlanet() {
  if (gameState.mode !== "conquest" || !gameState.started || gameState.ended) return;
  if (gameState.selectedSource < 0) {
    showMessage("ВЫБЕРИ СВОЮ ПЛАНЕТУ, КОТОРУЮ НУЖНО УКРЕПИТЬ");
    return;
  }
  if (gameState.credits < 2) {
    showMessage("НЕ ХВАТАЕТ 2 КРЕДИТОВ НА ОБОРОНУ");
    return;
  }
  const planet = gameState.planets[gameState.selectedSource];
  if (planet.fort >= 2) {
    showMessage(`${planet.name} УЖЕ МАКСИМАЛЬНО УКРЕПЛЕНА`);
    return;
  }
  gameState.credits -= 2;
  planet.fort++;
  showMessage(`${planet.name}: ОБОРОНА УСИЛЕНА. ВРАГУ БУДЕТ СЛОЖНЕЕ ЕЁ ЗАХВАТИТЬ`);
  finishPlayerAction();
}

function enemyTurn() {
  const enemy = gameState.faction === "rebel" ? "empire" : "rebel";
  const enemyPlanets = gameState.planets.filter(planet => planet.owner === enemy);
  gameState.enemyCredits += enemyPlanets.length;
  const possibleAttacks = [];
  gameState.planets.forEach((source, sourceIndex) => {
    if (source.owner !== enemy || source.ships < 2) return;
    gameState.planets.forEach((target, targetIndex) => {
      if (target.owner === enemy || !areConnected(sourceIndex, targetIndex)) return;
      const priority = target.capital && target.owner === gameState.faction ? 100
        : target.owner === "neutral" ? 45 : 35;
      possibleAttacks.push({
        sourceIndex, targetIndex,
        value: priority + source.ships - target.ships - target.fort + Math.random() * 12
      });
    });
  });
  possibleAttacks.sort((a, b) => b.value - a.value);
  if (possibleAttacks.length) {
    const { sourceIndex, targetIndex } = possibleAttacks[0];
    const target = gameState.planets[targetIndex];
    const result = resolveFleetBattle(sourceIndex, targetIndex, enemy);
    showMessage(result.won
      ? `РАЗВЕДДРОИДЫ: ПРОТИВНИК ЗАХВАТИЛ ${target.name} (${result.attackRoll} : ${result.defenseRoll})`
      : `ОБОРОНА УДЕРЖАЛА ${target.name}! ВРАЖЕСКИЙ ФЛОТ ОТБРОШЕН`, 1400);
    return;
  }
  if (gameState.enemyCredits >= 2 && enemyPlanets.length) {
    const planet = enemyPlanets.reduce((weakest, item) => item.ships < weakest.ships ? item : weakest);
    planet.ships += 2;
    gameState.enemyCredits -= 2;
    showMessage(`ПЕРЕХВАТ: ВРАГ УКРЕПИЛ ФЛОТ НА ${planet.name}`, 1200);
  } else {
    showMessage("РАЗВЕДКА ЗАВЕРШЕНА — ВРАЖЕСКИЕ ФЛОТЫ ПЕРЕГРУППИРУЮТСЯ", 1000);
  }
}

function skipTurn() {
  if (gameState.mode !== "conquest" || gameState.ended) return;
  showMessage("ТЫ ПРОПУСТИЛ ПРИКАЗ. ПРОТИВНИК ПЕРЕХОДИТ В НАСТУПЛЕНИЕ");
  finishPlayerAction();
}

function performPrimaryAction() {
  if (gameState.ended) {
    resetGame(false);
    startGame();
    return;
  }
  if (!gameState.started) {
    startGame();
    return;
  }
  if (gameState.mode === "duel") performDuelAttack();
  else if (gameState.mode === "starfighter") shootNearestTarget();
  else if (gameState.mode === "blaster") fireAt(cursor.x || gameWidth / 2, cursor.y || gameHeight / 2);
  else skipTurn();
}

function shootNearestTarget() {
  if (!gameState.targets.length) {
    showMessage("НЕТ ЦЕЛЕЙ В ЗОНЕ — СМОТРИ ВВЕРХ");
    return;
  }
  const target = gameState.targets.reduce((nearest, item) =>
    Math.hypot(item.x - gameState.player.x, item.y - gameState.player.y) <
    Math.hypot(nearest.x - gameState.player.x, nearest.y - gameState.player.y) ? item : nearest
  );
  fireAt(target.x, target.y);
}

function performSecondaryAction() {
  if (gameState.ended) {
    resetGame(false);
    startGame();
    return;
  }
  if (!gameState.started) {
    startGame();
    return;
  }
  if (gameState.mode === "duel") blockDuelAttack();
  else if (gameState.mode === "starfighter") boost();
  else if (gameState.mode === "blaster") startReload();
  else buildFleet();
}

function performFortifyAction() {
  if (gameState.ended) {
    resetGame(false);
    startGame();
    return;
  }
  if (!gameState.started) {
    startGame();
    return;
  }
  fortifyPlanet();
}

primaryAction.addEventListener("click", performPrimaryAction);
secondaryAction.addEventListener("click", performSecondaryAction);
fortifyAction.addEventListener("click", performFortifyAction);
document.querySelector("#resetGame").addEventListener("click", () => resetGame(true));

document.querySelectorAll(".faction-button").forEach(button => {
  button.addEventListener("click", () => {
    gameState.faction = button.dataset.faction;
    document.querySelectorAll(".faction-button").forEach(item => {
      const selected = item === button;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    setFactionLabels();
    resetGame(true);
  });
});

function updateTargets(delta) {
  const seconds = delta / 1000;
  gameState.targets.forEach(target => {
    target.x += target.vx * seconds;
    target.y += target.vy * seconds;
    if (target.x < target.size || target.x > gameWidth - target.size) target.vx *= -1;
  });
  const remaining = [];
  gameState.targets.forEach(target => {
    if (gameState.mode === "starfighter" && target.y > gameHeight + target.size) {
      gameState.player.lives = Math.max(0, gameState.player.lives - 1);
      showMessage("ВРАЖЕСКИЙ ИСТРЕБИТЕЛЬ ПРОРВАЛСЯ! ЩИТ -1");
    } else if (gameState.mode === "blaster" && gameState.elapsed - target.born > 4.2) {
      gameState.combo = 0;
    } else {
      remaining.push(target);
    }
  });
  gameState.targets = remaining;
  if (gameState.mode === "starfighter") {
    const moving = ["arrowleft", "a"].some(key => gameState.keys[key]) ? -1 : ["arrowright", "d"].some(key => gameState.keys[key]) ? 1 : 0;
    const vertical = ["arrowup", "w"].some(key => gameState.keys[key]) ? -1 : ["arrowdown", "s"].some(key => gameState.keys[key]) ? 1 : 0;
    const boostFactor = gameState.player.boostUntil > performance.now() ? 2.2 : 1;
    gameState.player.x = Math.max(28, Math.min(gameWidth - 28, gameState.player.x + moving * 260 * boostFactor * seconds));
    gameState.player.y = Math.max(gameHeight * .6, Math.min(gameHeight - 28, gameState.player.y + vertical * 220 * boostFactor * seconds));
    gameState.boltTimer += delta;
    if (gameState.boltTimer > 1050 && gameState.targets.length) {
      const target = gameState.targets[Math.floor(Math.random() * gameState.targets.length)];
      const dx = gameState.player.x - target.x;
      const dy = gameState.player.y - target.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      gameState.bolts.push({ x: target.x, y: target.y, vx: dx / length * 185, vy: dy / length * 185 });
      gameState.boltTimer = 0;
    }
    gameState.bolts.forEach(bolt => { bolt.x += bolt.vx * seconds; bolt.y += bolt.vy * seconds; });
    gameState.bolts = gameState.bolts.filter(bolt => {
      const hit = Math.hypot(bolt.x - gameState.player.x, bolt.y - gameState.player.y) < 22 &&
        performance.now() > gameState.player.invulnerableUntil;
      if (hit) {
        gameState.player.lives = Math.max(0, gameState.player.lives - 1);
        gameState.player.invulnerableUntil = performance.now() + 1100;
        showMessage(`ПОПАДАНИЕ! ЩИТЫ ИСТРЕБИТЕЛЯ: ${gameState.player.lives}`);
        return false;
      }
      return bolt.x > -10 && bolt.x < gameWidth + 10 && bolt.y > -10 && bolt.y < gameHeight + 10;
    });
    if (!gameState.player.lives) finishGame(false, `ИСТРЕБИТЕЛЬ ПОТЕРЯН. ТЫ СБИЛ ${Math.floor(gameState.score / 150)} ВРАГОВ.`);
  }
}

function updateDuel(delta) {
  if (gameState.ended) return;
  const previous = gameState.duel.attackIn;
  gameState.duel.attackIn -= delta;
  if (previous > 850 && gameState.duel.attackIn <= 850) showMessage("СИТХ ЗАНОСИТ МЕЧ! ЖМИ E ИЛИ «БЛОК»");
  if (gameState.duel.attackIn <= 0) {
    if (gameState.duel.blockUntil > performance.now()) {
      gameState.duel.enemyHealth = Math.max(0, gameState.duel.enemyHealth - 28);
      gameState.score += 125;
      gameState.hits++;
      gameState.particles.push({ x: gameWidth * .52, y: gameHeight * .62, born: performance.now() });
      showMessage("ИДЕАЛЬНОЕ ПАРИРОВАНИЕ! СИТХ ОШЕЛОМЛЁН  +125");
      if (gameState.duel.enemyHealth === 0) finishDuelRound();
    } else {
      hurtPlayer(26);
      if (!gameState.ended) showMessage("УДАР СИТХА! БЛОКИРУЙ КРАСНУЮ ВСПЫШКУ");
    }
    gameState.duel.attackIn = Math.max(1500, 2900 - gameState.duel.rounds * 180);
  }
}

function updateGame(delta, time) {
  if (!gameState.started || gameState.ended) return;
  gameState.elapsed += delta / 1000;
  if (gameState.mode === "duel") {
    updateDuel(delta);
  } else if (gameState.mode === "starfighter" || gameState.mode === "blaster") {
    gameState.timeLeft = Math.max(0, gameState.timeLeft - delta / 1000);
    const interval = gameState.mode === "starfighter" ? 820 : Math.max(520, 1050 - gameState.combo * 45);
    if (gameState.targets.length < modes[gameState.mode].targetLimit && gameState.spawnTimer >= interval) {
      spawnTarget();
      gameState.spawnTimer = 0;
    }
    updateTargets(delta);
    if (gameState.mode === "blaster" && gameState.reloading && time >= gameState.reloadUntil) {
      gameState.ammo = gameState.maxAmmo;
      gameState.reloading = false;
      showMessage("ПЕРЕЗАРЯЖЕНО — ЦЕЛЬСЯ ТОЧНЕЕ");
    }
    if (gameState.timeLeft <= 0) {
      finishGame(gameState.mode === "blaster" ? gameState.score >= 1200 : gameState.player.lives > 0,
        gameState.mode === "blaster"
          ? `ТРЕНИРОВКА ОКОНЧЕНА — ${gameState.score} ОЧКОВ, СЕРИЯ ×${gameState.combo}`
          : `БАЗА ЗАЩИЩЕНА! СБИТО ИСТРЕБИТЕЛЕЙ: ${Math.floor(gameState.score / 150)}`);
    }
  }
}

function drawGame(time = 0) {
  if (!gameWidth || !gameHeight) return;
  const delta = Math.min(time - (gameState.lastTime || time), 40);
  gameState.lastTime = time;
  gameState.spawnTimer += delta;
  updateGame(delta, time);
  const ctx = gameContext;
  ctx.clearRect(0, 0, gameWidth, gameHeight);
  if (gameState.mode === "starfighter" || gameState.mode === "conquest") drawStars(time);
  if (gameState.mode === "conquest") drawPlanets(time);
  if (gameState.mode === "duel") drawDuel(time);
  gameState.targets.forEach(target => drawTarget(target, time));
  gameState.bolts.forEach(bolt => {
    ctx.strokeStyle = "#ff5b50";
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#ff372d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bolt.x, bolt.y);
    ctx.lineTo(bolt.x - bolt.vx * .08, bolt.y - bolt.vy * .08);
    ctx.stroke();
    ctx.shadowBlur = 0;
  });
  if (gameState.mode === "starfighter") drawPlayerShip(time);
  gameState.beams = gameState.beams.filter(beam => time - beam.born < 190);
  gameState.beams.forEach(beam => {
    const fade = 1 - (time - beam.born) / 190;
    ctx.strokeStyle = gameState.faction === "empire" ? `rgba(255,65,48,${fade})` : `rgba(91,177,255,${fade})`;
    ctx.shadowBlur = 12;
    ctx.shadowColor = gameState.faction === "empire" ? "#ff4738" : "#5bb1ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gameState.mode === "starfighter" ? gameState.player.x : gameWidth / 2, gameState.mode === "starfighter" ? gameState.player.y : gameHeight * 1.06);
    ctx.lineTo(beam.x, beam.y);
    ctx.stroke();
    ctx.shadowBlur = 0;
  });
  gameState.particles = gameState.particles.filter(particle => time - particle.born < 420);
  gameState.particles.forEach(particle => {
    const fade = 1 - (time - particle.born) / 420;
    ctx.fillStyle = `rgba(255,${150 + Math.floor(fade * 70)},95,${fade})`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, Math.max(1, 4 * fade), 0, Math.PI * 2);
    ctx.fill();
  });
  gameState.hudTimer += delta;
  if (gameState.hudTimer > 150) {
    updateStats();
    gameState.hudTimer = 0;
  }
  requestAnimationFrame(drawGame);
}

gameCanvas.addEventListener("pointerdown", event => {
  const rect = gameCanvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * gameWidth / rect.width;
  const y = (event.clientY - rect.top) * gameHeight / rect.height;
  if (gameState.mode === "starfighter") {
    gameState.player.x = Math.max(30, Math.min(gameWidth - 30, x));
    gameState.player.y = Math.max(gameHeight * .62, Math.min(gameHeight - 30, y));
  }
  cursor = { x, y };
  fireAt(x, y);
});
gameViewport.addEventListener("pointermove", event => {
  const rect = gameViewport.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  cursor = { x, y };
  crosshair.style.left = `${x}px`;
  crosshair.style.top = `${y}px`;
  crosshair.classList.add("visible");
  if (gameState.mode === "starfighter" && event.pointerType === "mouse") {
    gameState.player.x = Math.max(30, Math.min(gameWidth - 30, x));
    gameState.player.y = Math.max(gameHeight * .62, Math.min(gameHeight - 30, y));
  }
});
gameViewport.addEventListener("pointerleave", () => crosshair.classList.remove("visible"));

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();
  gameState.keys[key] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  if (event.repeat) return;
  if (key === " " || key === "spacebar") {
    if (gameState.mode === "conquest") passConquestTurn();
    else performPrimaryAction();
  } else if (key === "e") {
    if (gameState.mode === "conquest") recruitConquestFleet();
    else performSecondaryAction();
  }
  else if (key === "r") startReload();
});
document.addEventListener("keyup", event => { gameState.keys[event.key.toLowerCase()] = false; });
window.addEventListener("blur", () => { gameState.keys = {}; });

document.querySelectorAll(".faction-button").forEach(button => {
  button.addEventListener("click", () => {
    gameState.faction = button.dataset.faction;
    document.querySelectorAll(".faction-button").forEach(item => {
      const selected = item === button;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    setFactionLabels();
    resetGame(true);
  });
});

window.addEventListener("resize", resizeGame);
resizeGame();
setMode("duel");
requestAnimationFrame(drawGame);

const menuButton = document.querySelector(".menu-button");
const mainNav = document.querySelector("#mainNav");
menuButton.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Открыть меню");
}));

const navSections = [...document.querySelectorAll("main section[id]")];
const navObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    mainNav.querySelectorAll("a").forEach(link => {
      link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
    });
  });
}, { rootMargin: "-35% 0px -55%" });
navSections.forEach(section => navObserver.observe(section));
