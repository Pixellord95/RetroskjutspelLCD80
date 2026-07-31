(() => {
  "use strict";

  const NS = window.LCDDefender || {};
  const MAPS = NS.Maps;
  const ENEMY_DB = NS.Enemies;
  const UPGRADE_DB = NS.Upgrades;
  const SANDBOX_DB = NS.Sandbox;

  // ========================================================================
  // CONFIG
  // ========================================================================
  const PLAYER_RADIUS = 9;
  const BULLET_RADIUS = 3;
  const UPGRADE_EVERY_N_ROUNDS = 1;
  const MAP_ROTATE_ROUND_INTERVAL = 10;
  const BETWEEN_ROUNDS_MS = 2000;
  const MAP_TRANSITION_MS = 1800;
  const MIN_COOLDOWN_MS = 55;
  const WEAPON_SWITCH_COOLDOWN_MS = 220;
  const MAX_PELLETS = 12;
  const MULTISHOT_SPREAD_PER_PELLET = 0.05;
  const CHAIN_RADIUS = 34;
  const CHAIN_DAMAGE = 25;
  const CHAIN_MAX_DEPTH = 10;
  const BULLET_STORM_BURST_COUNT = 12;
  const BULLET_STORM_THRESHOLDS = { 1: 15, 2: 10, 3: 7 };
  const EXPLOSIVE_LEVELS = {
    1: { damagePct: 0.35, radius: 26 },
    2: { damagePct: 0.5, radius: 38 },
    3: { damagePct: 0.7, radius: 50 },
  };
  const FRAGMENT_COUNT_RANGE = [2, 4];
  const FRAGMENT_DAMAGE_PCT = 0.3;
  const FRAGMENT_RADIUS = 20;
  const FREEZE_SLOW_FACTOR = 0.7;
  const DRONE_BASE_DAMAGE = 15;
  const DRONE_DAMAGE_PER_LEVEL = 10;
  const DRONE_FIRE_INTERVAL_MS = 1000;
  const DRONE_BULLET_SPEED = 500;
  const SHIELD_PER_LEVEL = 20;
  const VAMPIRE_HEAL_PER_LEVEL = 3;
  const REGEN_INTERVAL_MS = 3000;
  const REGEN_HP_PER_LEVEL_MULT = 1.4;
  const PIERCE_PER_LEVEL_GLOBAL = 3;
  const SECOND_CHANCE_HP_FRACTION = 0.5;
  const FROST_NOVA_EVERY_N_KILLS = 10;
  const FROST_NOVA_RADIUS = 90;
  const FORTRESS_STILL_MS = 1250;
  const FORTRESS_ARMOR_BONUS = 4;
  const GUN_RUNNER_METER_MAX = 3000;
  const GUN_RUNNER_BOOST_MS = 3000;
  const GUN_RUNNER_COOLDOWN_MULT = 0.6;

  const MAX_ENEMIES = 42;
  const MAX_BULLETS = 160;
  // Visual-only caps; lowered on touch devices by applyTouchControlsMode().
  // Gameplay balance (HP/damage/spawns/coins) never reads these.
  let MAX_PARTICLES = 220;
  const MAX_EFFECTS = 60;
  let MAX_DAMAGE_NUMBERS = 40;
  const MAX_PATHFINDS_PER_FRAME = 3;
  const PATH_RECALC_MS = 450;
  const GRID_CELL = 44;
  const DIRECT_STEER_RANGE = 260;
  const OBSTACLE_INDEX_CELL = 220;
  // Movement substep size for collision resolution. Must stay below the
  // 16-unit wall thickness so a single large step (e.g. a charging Warden
  // at high delta) can never land past a wall without an intermediate
  // sample landing inside it -- see moveWithCollision().
  const COLLISION_SUBSTEP = 12;
  const MIN_SPAWN_DISTANCE_PLAYER = 260;

  // ---- Sandbox mode ----
  const SANDBOX_MIN_SPAWN_DIST = 300;
  const SANDBOX_CULL_DIST = 2600;
  const SANDBOX_SPAWN_CLEAR_RADIUS = 350;
  const SANDBOX_BOSS_ROUND_INTERVAL = 5;
  const BUILD_GRID = 40;
  const HARVEST_RANGE = 60;
  const BLOCK_PICKUP_COOLDOWN_MS = 250;
  const TOOL_ORDER = ["none", "pickaxe", "axe", "stonePickaxe"];

  const WEAPONS = {
    pistol: { label: "Pistol", damage: 30, cooldownMs: 280, bulletSpeed: 520, pellets: 1, spread: 0, pierce: 0 },
    smg: { label: "SMG", damage: 12, cooldownMs: 90, bulletSpeed: 540, pellets: 1, spread: 0.08, pierce: 0 },
    shotgun: { label: "Shotgun", damage: 12, cooldownMs: 650, bulletSpeed: 450, pellets: 5, spread: 0.36, pierce: 0 },
    rifle: { label: "Rifle", damage: 60, cooldownMs: 700, bulletSpeed: 700, pellets: 1, spread: 0, pierce: 2 },
  };
  // Per-weapon draw geometry (local space, muzzle end at x = barrelStart +
  // barrelLen) and recoil kick, keyed the same as WEAPONS.
  const WEAPON_VISUALS = {
    pistol: { barrelStart: 2, barrelLen: 12, barrelW: 3, gripLen: 5, recoil: 3 },
    smg: { barrelStart: 2, barrelLen: 10, barrelW: 3.4, gripLen: 6, magLen: 7, recoil: 1.5 },
    shotgun: { barrelStart: 2, barrelLen: 18, barrelW: 4.4, gripLen: 5, recoil: 6 },
    rifle: { barrelStart: 2, barrelLen: 22, barrelW: 2.8, gripLen: 6, stockLen: 6, sight: true, recoil: 5 },
  };
  const WEAPON_ORDER = ["pistol", "smg", "shotgun", "rifle"];
  const WEAPON_KEYS = { Digit1: "pistol", Digit2: "smg", Digit3: "shotgun", Digit4: "rifle" };
  const WEAPON_EVOLUTION_NAMES = { pistol: "Triple Shot", smg: "Stabilization", shotgun: "Heavy Buckshot", rifle: "Rail Slug" };

  const PLAYER_BASE = { maxHp: 100, moveSpeed: 145, armor: 0, contactInvulnerabilityMs: 650 };

  const MUTED_KEY = "lcd-defender-muted";
  const HIGH_SCORE_KEY = "lcd-defender-highscore";
  const BEST_ROUND_KEY = "lcd-defender-best-round";
  const SANDBOX_BEST_KILLS_KEY = "lcd-defender-sandbox-best-kills";
  const SANDBOX_BEST_TIME_KEY = "lcd-defender-sandbox-best-time";
  const LAST_MAP_KEY = "lcd-defender-last-map";
  const GAME_MODE_KEY = "lcd-defender-game-mode";
  const DMG_NUMBERS_KEY = "lcd-defender-dmgnumbers";

  const MOVE_KEY_MAP = {
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  };
  const SCROLL_CODES = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"]);

  // ========================================================================
  // DOM REFERENCES
  // ========================================================================
  const gameShell = document.getElementById("game-shell");
  const viewportEl = document.getElementById("viewport");
  const canvas = document.getElementById("game-canvas");
  const ctx2d = canvas.getContext("2d");
  const minimapCanvas = document.getElementById("minimap-canvas");
  const minimapCtx = minimapCanvas.getContext("2d");
  const srStatus = document.getElementById("sr-status");

  const hpValueEl = document.getElementById("hp-value");
  const hpShieldValueEl = document.getElementById("hp-shield-value");
  const hpBarFillEl = document.getElementById("hp-bar-fill");
  const roundValueEl = document.getElementById("round-value");
  const scoreValueEl = document.getElementById("score-value");
  const weaponValueEl = document.getElementById("weapon-value");
  const enemiesLeftValueEl = document.getElementById("enemies-left-value");
  const buildArchetypeValueEl = document.getElementById("build-archetype-value");

  const bossBarEl = document.getElementById("boss-bar");
  const bossBarLabelEl = document.getElementById("boss-bar-label");
  const bossBarFillEl = document.getElementById("boss-bar-fill");

  const roundBanner = document.getElementById("round-banner");
  const roundBannerTextEl = document.getElementById("round-banner-text");
  const mapBanner = document.getElementById("map-banner");
  const mapBannerTextEl = document.getElementById("map-banner-text");

  const overlayStart = document.getElementById("overlay-start");
  const modeSelectEl = document.getElementById("mode-select");
  const mapSelectEl = document.getElementById("map-select");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayUpgrade = document.getElementById("overlay-upgrade");
  const upgradeRoundNumEl = document.getElementById("upgrade-round-num");
  const upgradeChoicesEl = document.getElementById("upgrade-choices");
  const btnReroll = document.getElementById("btn-reroll");
  const overlayGameOver = document.getElementById("overlay-gameover");
  const finalScoreEl = document.getElementById("final-score");
  const finalRoundEl = document.getElementById("final-round");
  const finalUpgradesEl = document.getElementById("final-upgrades");
  const finalKillsEl = document.getElementById("final-kills");
  const finalCoinsEl = document.getElementById("final-coins");
  const finalSandboxRecordsEl = document.getElementById("final-sandbox-records");
  const newRecordEl = document.getElementById("new-record");
  const overlayConfirmQuit = document.getElementById("overlay-confirm-quit");
  const quickCraftEl = document.getElementById("quick-craft");
  const craftRecipesEl = document.getElementById("craft-recipes");
  const craftWoodEl = document.getElementById("craft-wood");
  const craftStoneEl = document.getElementById("craft-stone");
  const craftMineralEl = document.getElementById("craft-mineral");
  const overlayShop = document.getElementById("overlay-shop");
  const shopOffersEl = document.getElementById("shop-offers");
  const shopCoinsEl = document.getElementById("shop-coins");
  const btnShopHeal = document.getElementById("btn-shop-heal");
  const btnShopShield = document.getElementById("btn-shop-shield");
  const btnShopReroll = document.getElementById("btn-shop-reroll");
  const btnShopNextRound = document.getElementById("btn-shop-next-round");
  const btnShopClose = document.getElementById("btn-shop-close");

  const btnStart = document.getElementById("btn-start");
  const btnResume = document.getElementById("btn-resume");
  const btnRestart = document.getElementById("btn-restart");
  const btnPause = document.getElementById("btn-pause");
  const btnQuitPause = document.getElementById("btn-quit-pause");
  const btnQuitGameOver = document.getElementById("btn-quit-gameover");
  const btnConfirmQuit = document.getElementById("btn-confirm-quit");
  const btnCancelQuit = document.getElementById("btn-cancel-quit");
  const btnMute = document.getElementById("btn-mute");
  const muteIcon = document.getElementById("mute-icon");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const btnTogglePanel = document.getElementById("btn-toggle-panel");
  const btnCollapsePanel = document.getElementById("btn-collapse-panel");
  const btnToggleMinimap = document.getElementById("btn-toggle-minimap");
  const btnToggleDmgNum = document.getElementById("btn-toggle-dmgnum");
  const dpad = document.getElementById("dpad");
  const joyMoveEl = document.getElementById("joy-move");
  const joyMoveThumb = document.getElementById("joy-move-thumb");
  const joyAimEl = document.getElementById("joy-aim");
  const joyAimThumb = document.getElementById("joy-aim-thumb");
  const btnBuildToggle = document.getElementById("btn-build-toggle");
  const btnCraftToggle = document.getElementById("btn-craft-toggle");
  const btnShopToggle = document.getElementById("btn-shop-toggle");
  const btnAgera = document.getElementById("btn-agera");
  const btnTouchBuild = document.getElementById("btn-touch-build");
  const btnToolCycle = document.getElementById("btn-tool-cycle");
  const btnCraftClose = document.getElementById("btn-craft-close");
  const coinsValueEl = document.getElementById("coins-value");
  const controlsLegendEl = document.getElementById("controls-legend");
  const btnControlsToggle = document.getElementById("btn-controls-toggle");
  const harvestProgressEl = document.getElementById("harvest-progress");
  const harvestProgressFillEl = document.getElementById("harvest-progress-fill");
  const panelSandboxEl = document.getElementById("panel-sandbox");
  const panelSandboxWoodEl = document.getElementById("panel-sandbox-wood");
  const panelSandboxStoneEl = document.getElementById("panel-sandbox-stone");
  const panelSandboxMineralEl = document.getElementById("panel-sandbox-mineral");
  const panelSandboxToolEl = document.getElementById("panel-sandbox-tool");
  const hotbarSlotsEl = document.getElementById("hotbar-slots");
  const hotbarMaterialsEl = document.getElementById("hotbar-materials");
  const buildHintEl = document.getElementById("build-hint");
  const buildPanel = document.getElementById("build-panel");

  const panelHpEl = document.getElementById("panel-hp");
  const panelSpeedEl = document.getElementById("panel-speed");
  const panelArmorEl = document.getElementById("panel-armor");
  const panelRoundEl = document.getElementById("panel-round");
  const panelScoreEl = document.getElementById("panel-score");
  const panelWeaponNameEl = document.getElementById("panel-weapon-name");
  const panelWeaponLevelEl = document.getElementById("panel-weapon-level");
  const panelWeaponDamageEl = document.getElementById("panel-weapon-damage");
  const panelWeaponFireRateEl = document.getElementById("panel-weapon-firerate");
  const panelWeaponBulletSpeedEl = document.getElementById("panel-weapon-bulletspeed");
  const panelWeaponPelletsEl = document.getElementById("panel-weapon-pellets");
  const panelWeaponSpreadEl = document.getElementById("panel-weapon-spread");
  const panelWeaponPierceEl = document.getElementById("panel-weapon-pierce");
  const panelBuildSummaryEl = document.getElementById("panel-build-summary");
  const weaponListEl = document.getElementById("weapon-list");
  const upgradeHistoryEl = document.getElementById("upgrade-history");
  const upgradeHistoryEmptyEl = document.getElementById("upgrade-history-empty");

  const buildRows = {
    damage: [document.getElementById("row-build-damage"), document.getElementById("panel-build-damage")],
    firerate: [document.getElementById("row-build-firerate"), document.getElementById("panel-build-firerate")],
    crit: [document.getElementById("row-build-crit"), document.getElementById("panel-build-crit")],
    multishot: [document.getElementById("row-build-multishot"), document.getElementById("panel-build-multishot")],
    explosive: [document.getElementById("row-build-explosive"), document.getElementById("panel-build-explosive")],
    freeze: [document.getElementById("row-build-freeze"), document.getElementById("panel-build-freeze")],
    ricochet: [document.getElementById("row-build-ricochet"), document.getElementById("panel-build-ricochet")],
    regen: [document.getElementById("row-build-regen"), document.getElementById("panel-build-regen")],
    vampire: [document.getElementById("row-build-vampire"), document.getElementById("panel-build-vampire")],
    shield: [document.getElementById("row-build-shield"), document.getElementById("panel-build-shield")],
    drone: [document.getElementById("row-build-drone"), document.getElementById("panel-build-drone")],
    secondchance: [document.getElementById("row-build-secondchance"), document.getElementById("panel-build-secondchance")],
    synergy: [document.getElementById("row-build-synergy"), document.getElementById("panel-build-synergy")],
  };

  // ========================================================================
  // STATE
  // ========================================================================
  /** @type {"start"|"playing"|"paused"|"betweenRounds"|"upgrading"|"mapTransition"|"gameover"} */
  let state = "start";
  // True while the "Quit the current game?" confirmation is open on top of
  // the pause overlay -- gates global shortcuts so nothing behind it fires.
  let confirmingQuit = false;
  let stateBeforePause = "playing";
  let lastTime = 0;
  let now = 0;
  let dpr = 1;
  let viewportW = 0, viewportH = 0;
  let reduceMotionOverride = null; // null = follow OS; kept for potential future toggle

  let currentMap = null;
  let obstacles = [];
  let obstacleSpatialIndex = new Map();
  let nextObstacleId = 1;
  let selectedMapChoice = "depot";

  const camera = { x: 0, y: 0 };
  let cameraShake = { x: 0, y: 0, mag: 0, until: 0 };

  let player = null;
  const moveInput = { up: false, down: false, left: false, right: false };
  let precisionAim = false;
  let firing = false;
  let mouseClientX = 0, mouseClientY = 0;
  let mouseWorldX = 0, mouseWorldY = 0;
  // "mouse" or "joystick" -- whichever last actively drove aiming keeps
  // control of player.aimAngle until the other input method is used again.
  let aimInputMethod = "mouse";
  let joyMoveX = 0, joyMoveY = 0;
  let joyAimAngle = 0;
  let playerVelX = 0, playerVelY = 0;
  let leftStickPointerId = null, rightStickPointerId = null;
  // True when the device has a coarse pointer or a real touch input has been
  // observed -- drives touch-only layout/CSS and asset-cost caps. Screen
  // width alone never gates this (a hybrid laptop keeps mouse+keyboard live
  // alongside touch). See applyTouchControlsMode() near BOOT.
  let touchControlsActive = false;

  // ---- Sandbox mode state ----
  /** @type {"waves"|"sandbox"} */
  let gameMode = "waves";
  // Single source of truth for sandbox UI: inventory.tools/blocks decide
  // what's unlocked/owned, activeTool/selectedBlockType/buildMode decide
  // what's currently equipped/selected. Hotbar, quick-craft and the side
  // panel only render this -- see refreshSandboxUI().
  let inventory = freshSandboxInventory();
  let activeTool = "none";
  let buildMode = false;
  let selectedBlockType = null;
  let harvestTarget = null;
  let harvestProgressMs = 0;
  let harvestHeld = false;
  let craftingOpen = false; // quick-craft panel visibility -- non-modal, never freezes the world
  let sandboxElapsedMs = 0; // only advances during "combat" (see updateSandboxDirector)
  let sandboxSpawnTimer = 1200;
  let sandboxRespawnQueue = []; // { key, x, y, atMs }
  let nextSandboxObstacleId = -1; // negative ids so they never collide with map obstacle ids
  let sandboxCoins = 0;
  // Single sandbox round state instead of several overlapping flags.
  /** @type {"combat"|"roundIntro"|"roundOutro"|"shop"} */
  let sandboxPhase = "combat";
  let sandboxPhaseTimerMs = 0;
  let sandboxBossRoundActive = false;
  let sandboxRoundTarget = 0;
  let sandboxConcurrentCap = 0;
  let sandboxSpawned = 0;
  let sandboxKilled = 0; // this round's kill count, resets each round (round-target tracking)
  let sandboxTotalKilled = 0; // whole-run kill count for the game-over summary, never resets mid-run
  let sandboxTotalCoinsEarned = 0; // gross coins earned this run (kills + round bonuses), ignores spending
  let sandboxRoundBonus = 0;
  let sandboxShopBetweenRounds = true;
  let sandboxShopOffers = [];
  let sandboxShopUsedHeal = false;
  let sandboxShopUsedShield = false;
  let sandboxShopRerollUsed = false;
  let campfireHealAccumulatorMs = 0;

  let bullets = [];
  let enemyBullets = [];
  let enemies = [];
  let particles = [];
  let effects = [];
  let damageNumbers = [];
  let drones = [];
  let boss = null;
  let nextEnemyId = 1;
  let nextGroupId = 1;
  // Telegraphed ground danger zones shared by Grenadier/Storm Mage/
  // Burrower/Storm Queen/Void Reaper -- warns for `warningMs`, then ticks
  // damage on an interval (never every frame) until it expires.
  let groundHazards = [];
  let nextHazardId = 1;
  const MAX_GROUND_HAZARDS = 16;
  // Recent enemy death spots, bounded, consumed by the Necromancer.
  let recentDeaths = [];
  const MAX_RECENT_DEATHS = 12;
  const MAX_RECENT_DEATH_AGE_MS = 8000;

  let round = 1;
  let score = 0;
  let bossRoundActive = false;
  let roundBudget = 0;
  let budgetSpent = 0;
  let enemiesSpawnedThisRound = 0;
  let spawnBurstRemaining = 0;
  let spawnTimer = 0;
  let spawnPauseMs = 0;
  const spawnCountThisRound = {};
  let betweenRoundsRemainingMs = 0;
  let mapTransitionRemainingMs = 0;
  let pendingNextRound = 1;
  let pendingMapId = null;
  let pendingMapSwitch = null;
  let pendingUpgradeChoices = [];
  let pendingUpgradeRound = 1;
  let lastDraftIds = [];
  let rerollUsedThisUpgrade = false;

  let currentWeaponKey = "pistol";
  let unlockedWeapons = new Set(["pistol"]);
  let weaponFireState = {};
  let weaponEvolutions = { pistol: false, smg: false, shotgun: false, rifle: false };
  let playerUpgrades = { maxHpLevel: 0, moveSpeedLevel: 0, armorLevel: 0 };
  let globalUpgrades = createGlobalUpgrades();
  let buildTagCounts = {};
  let totalShotsFired = 0;
  let killsSinceFrostNova = 0;
  let regenTimer = 0;
  let fortressStillTimer = 0;
  let fortressActive = false;
  let gunRunnerMeter = 0;
  let gunRunnerBoostUntil = 0;
  let upgradeHistory = [];
  let nextWeaponSwitchAllowedAt = 0;
  let weaponButtons = {};
  let muzzleFlash = null;
  let playerRecoil = 0;
  let playerDeathAnim = 0;

  let panelCollapsed = false;
  let minimapVisible = true;
  let showDamageNumbers = localStorage.getItem(DMG_NUMBERS_KEY) !== "false";

  // Navigation grid (rebuilt per map load).
  let navGrid = null; // { cols, rows, cell, blocked: Uint8Array, originX, originY }
  let navComponentsDirty = false;

  function storedNonNegativeNumber(key) {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }
  let highScore = storedNonNegativeNumber(HIGH_SCORE_KEY);
  let bestRound = storedNonNegativeNumber(BEST_ROUND_KEY);
  let sandboxBestKills = storedNonNegativeNumber(SANDBOX_BEST_KILLS_KEY);
  let sandboxBestTimeMs = storedNonNegativeNumber(SANDBOX_BEST_TIME_KEY);

  function createGlobalUpgrades() {
    return {
      heavyRoundsLevel: 0, quickTriggerLevel: 0, projectileSpeedLevel: 0, pierceLevel: 0,
      multishotLevel: 0, explosiveLevel: 0, critLevel: 0, freezeLevel: 0, vampireLevel: 0,
      regenLevel: 0, shieldLevel: 0, ricochetLevel: 0, droneLevel: 0, bulletStormLevel: 0,
      chainReactionTaken: false, executionerTaken: false, overdriveTaken: false,
      secondChanceTaken: false, secondChanceAvailable: false,
      fragmentationTaken: false, frostNovaTaken: false, fortressTaken: false,
      gunRunnerTaken: false, droneCommanderTaken: false,
    };
  }

  // ========================================================================
  // AUDIO
  // ========================================================================
  let audioCtx = null;
  let muted = localStorage.getItem(MUTED_KEY) === "true";

  function ensureAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }
  function beep(freq, duration, type, volume) {
    if (muted || !audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || "square";
    osc.frequency.value = freq;
    const t0 = audioCtx.currentTime;
    gain.gain.setValueAtTime(volume || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + duration);
  }
  function updateMuteUI() {
    muteIcon.textContent = muted ? "✕" : "♪";
    btnMute.setAttribute("aria-pressed", String(muted));
    btnMute.setAttribute("aria-label", muted ? "Unmute audio" : "Mute audio");
  }
  const playShoot = () => beep(760, 0.035, "square", 0.05);
  const playEnemyShoot = () => beep(300, 0.05, "sawtooth", 0.06);
  const playEnemyDeath = () => beep(260, 0.12, "sawtooth", 0.09);
  const playPlayerHurt = () => beep(140, 0.18, "sawtooth", 0.14);
  const playStartSound = () => beep(660, 0.1, "square", 0.12);
  const playUpgradeSound = () => beep(880, 0.15, "triangle", 0.13);
  const playGameOverSound = () => beep(180, 0.5, "sawtooth", 0.13);
  const playRoundClearSound = () => beep(520, 0.09, "triangle", 0.1);
  const playCritSound = () => beep(1200, 0.06, "square", 0.08);
  const playExplosionSound = () => beep(120, 0.15, "sawtooth", 0.1);
  const playChargeSound = () => beep(90, 0.3, "sawtooth", 0.11);
  const playBossSound = () => beep(70, 0.4, "sawtooth", 0.14);
  const playObstacleBreak = () => beep(200, 0.1, "square", 0.08);

  // ========================================================================
  // HELPERS
  // ========================================================================
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function distance(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
  function distanceSquared(x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    return dx * dx + dy * dy;
  }
  function segmentPointDistanceSquared(x1, y1, x2, y2, px, py) {
    const dx = x2 - x1, dy = y2 - y1;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared === 0) return distanceSquared(x1, y1, px, py);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lengthSquared, 0, 1);
    return distanceSquared(x1 + dx * t, y1 + dy * t, px, py);
  }
  function segmentAABBHit(x1, y1, x2, y2, ob, padding) {
    const minX = ob.x - padding, maxX = ob.x + ob.width + padding;
    const minY = ob.y - padding, maxY = ob.y + ob.height + padding;
    const dx = x2 - x1, dy = y2 - y1;
    let tMin = 0, tMax = 1, normalX = 0, normalY = 0;

    for (const axis of [
      { start: x1, delta: dx, min: minX, max: maxX, nx: -1, ny: 0 },
      { start: y1, delta: dy, min: minY, max: maxY, nx: 0, ny: -1 },
    ]) {
      if (Math.abs(axis.delta) < 0.000001) {
        if (axis.start < axis.min || axis.start > axis.max) return null;
        continue;
      }
      let near = (axis.min - axis.start) / axis.delta;
      let far = (axis.max - axis.start) / axis.delta;
      let nx = axis.nx, ny = axis.ny;
      if (near > far) {
        [near, far] = [far, near];
        nx = -nx; ny = -ny;
      }
      if (near > tMin) {
        tMin = near;
        normalX = nx; normalY = ny;
      }
      tMax = Math.min(tMax, far);
      if (tMin > tMax) return null;
    }
    if (tMin < 0 || tMin > 1) return null;
    return { t: tMin, normalX, normalY };
  }
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function fillRoundedRect(x, y, w, h, r) {
    ctx2d.beginPath();
    ctx2d.moveTo(x + r, y);
    ctx2d.arcTo(x + w, y, x + w, y + h, r);
    ctx2d.arcTo(x + w, y + h, x, y + h, r);
    ctx2d.arcTo(x, y + h, x, y, r);
    ctx2d.arcTo(x, y, x + w, y, r);
    ctx2d.closePath();
    ctx2d.fill();
  }
  function announce(message) { srStatus.textContent = message; }
  function underMaxLevel(level, maxLevel) { return maxLevel === null || level < maxLevel; }
  function randRange(a, b) { return a + Math.random() * (b - a); }
  function pickRandom(list) { return list[Math.floor(Math.random() * list.length)]; }

  function circleIntersectsAABB(cx, cy, radius, ob) {
    const closestX = clamp(cx, ob.x, ob.x + ob.width);
    const closestY = clamp(cy, ob.y, ob.y + ob.height);
    const dx = cx - closestX, dy = cy - closestY;
    return dx * dx + dy * dy < radius * radius;
  }
  // ========================================================================
  // CAMERA (world <-> screen)
  // ========================================================================
  function worldToScreen(wx, wy) {
    return { x: wx - camera.x + cameraShake.x, y: wy - camera.y + cameraShake.y };
  }
  function screenToWorld(sx, sy) {
    return { x: sx + camera.x, y: sy + camera.y };
  }
  function updateCamera(delta) {
    if (!currentMap) return;
    const maxX = Math.max(0, currentMap.worldW - viewportW);
    const maxY = Math.max(0, currentMap.worldH - viewportH);
    const targetX = clamp(player.x - viewportW / 2, 0, maxX);
    const targetY = clamp(player.y - viewportH / 2, 0, maxY);
    const followT = 1 - Math.pow(0.0025, delta / 1000);
    camera.x += (targetX - camera.x) * followT;
    camera.y += (targetY - camera.y) * followT;

    if (now < cameraShake.until) {
      const remaining = (cameraShake.until - now) / cameraShake.decayMs;
      const mag = cameraShake.mag * Math.max(0, remaining);
      cameraShake.x = (Math.random() * 2 - 1) * mag;
      cameraShake.y = (Math.random() * 2 - 1) * mag;
    } else {
      cameraShake.x = 0;
      cameraShake.y = 0;
    }
  }
  function triggerShake(mag, durationMs) {
    if (prefersReducedMotion()) return;
    const cappedMag = Math.min(mag, 10);
    cameraShake = { x: 0, y: 0, mag: cappedMag, until: now + durationMs, decayMs: durationMs };
  }

  // ========================================================================
  // CANVAS SIZING
  // ========================================================================
  function resizeCanvas() {
    const rawDpr = window.devicePixelRatio || 1;
    // Only visual cost is capped on touch -- gameplay balance (HP/damage/
    // spawns/rewards) never changes with input method or screen size.
    dpr = touchControlsActive ? Math.min(rawDpr, 2) : rawDpr;
    const cssW = canvas.clientWidth, cssH = canvas.clientHeight;
    if (cssW === 0 || cssH === 0) return;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx2d.imageSmoothingEnabled = false;
    viewportW = cssW;
    viewportH = cssH;
    updateMouseWorldPosition();
  }
  const resizeObserver = new ResizeObserver(resizeCanvas);
  resizeObserver.observe(canvas);
  window.addEventListener("resize", resizeCanvas);

  // ========================================================================
  // MAP / OBSTACLES
  // ========================================================================
  function loadMap(mapId) {
    const id = mapId === "random" ? pickRandom(MAPS.list) : mapId;
    const def = MAPS[id] || MAPS.depot;
    currentMap = def;
    obstacles = def.obstacles.map((o) => ({
      id: nextObstacleId++,
      x: o.x, y: o.y, width: o.width, height: o.height,
      type: o.type, destructible: o.destructible,
      hp: o.destructible ? o.hp : Infinity,
      maxHp: o.destructible ? o.maxHp : Infinity,
    }));
    rebuildObstacleSpatialIndex();
    buildNavGrid();
    return def;
  }

  function rebuildObstacleSpatialIndex() {
    obstacleSpatialIndex = new Map();
    for (const obstacle of obstacles) {
      const minX = Math.floor(obstacle.x / OBSTACLE_INDEX_CELL);
      const maxX = Math.floor((obstacle.x + obstacle.width) / OBSTACLE_INDEX_CELL);
      const minY = Math.floor(obstacle.y / OBSTACLE_INDEX_CELL);
      const maxY = Math.floor((obstacle.y + obstacle.height) / OBSTACLE_INDEX_CELL);
      for (let gy = minY; gy <= maxY; gy++) {
        for (let gx = minX; gx <= maxX; gx++) {
          const key = `${gx},${gy}`;
          if (!obstacleSpatialIndex.has(key)) obstacleSpatialIndex.set(key, []);
          obstacleSpatialIndex.get(key).push(obstacle);
        }
      }
    }
  }

  function obstaclesNear(x, y, radius) {
    const pad = radius + GRID_CELL;
    const minX = Math.floor((x - pad) / OBSTACLE_INDEX_CELL);
    const maxX = Math.floor((x + pad) / OBSTACLE_INDEX_CELL);
    const minY = Math.floor((y - pad) / OBSTACLE_INDEX_CELL);
    const maxY = Math.floor((y + pad) / OBSTACLE_INDEX_CELL);
    const seen = new Set();
    const result = [];
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const bucket = obstacleSpatialIndex.get(`${gx},${gy}`);
        if (!bucket) continue;
        for (const obstacle of bucket) {
          if (seen.has(obstacle.id)) continue;
          seen.add(obstacle.id);
          if (obstacle.x - pad < x && obstacle.x + obstacle.width + pad > x && obstacle.y - pad < y && obstacle.y + obstacle.height + pad > y) result.push(obstacle);
        }
      }
    }
    return result;
  }
  // Rect variant of obstaclesNear -- used for screen-bounds render culling
  // instead of scanning the whole obstacle list every frame.
  function obstaclesInRect(x0, y0, x1, y1) {
    const minX = Math.floor(x0 / OBSTACLE_INDEX_CELL), maxX = Math.floor(x1 / OBSTACLE_INDEX_CELL);
    const minY = Math.floor(y0 / OBSTACLE_INDEX_CELL), maxY = Math.floor(y1 / OBSTACLE_INDEX_CELL);
    const seen = new Set();
    const result = [];
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const bucket = obstacleSpatialIndex.get(`${gx},${gy}`);
        if (!bucket) continue;
        for (const o of bucket) {
          if (seen.has(o.id)) continue;
          seen.add(o.id);
          if (o.x < x1 && o.x + o.width > x0 && o.y < y1 && o.y + o.height > y0) result.push(o);
        }
      }
    }
    return result;
  }
  function blocksNear(x, y, radius) { return obstaclesNear(x, y, radius).filter((o) => o.kind === "block"); }

  function collidesWithObstacles(x, y, radius, includeDestructible) {
    for (const o of obstaclesNear(x, y, radius)) {
      if (!includeDestructible && o.destructible) continue;
      if (circleIntersectsAABB(x, y, radius, o)) return o;
    }
    return null;
  }

  // Axis-separated "slide" movement: try X then Y independently so entities
  // never get stuck inside a wall after collision resolution. Large moves
  // (fast entities at high delta) are split into COLLISION_SUBSTEP-sized
  // steps so the wall is always sampled instead of only the end position,
  // which previously let fast movers tunnel straight through 16-unit walls.
  function moveWithCollision(entity, dx, dy, radius) {
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / COLLISION_SUBSTEP));
    const stepDx = dx / steps, stepDy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (stepDx !== 0) {
        const nx = entity.x + stepDx;
        if (!collidesWithObstacles(nx, entity.y, radius, true)) entity.x = nx;
      }
      if (stepDy !== 0) {
        const ny = entity.y + stepDy;
        if (!collidesWithObstacles(entity.x, ny, radius, true)) entity.y = ny;
      }
    }
    if (currentMap) {
      entity.x = clamp(entity.x, radius, currentMap.worldW - radius);
      entity.y = clamp(entity.y, radius, currentMap.worldH - radius);
    }
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    const near = obstaclesNear((x1 + x2) / 2, (y1 + y2) / 2, distance(x1, y1, x2, y2) / 2 + 40);
    for (const o of near) {
      if (segmentAABBHit(x1, y1, x2, y2, o, 0)) return false;
    }
    return true;
  }

  function damageObstacle(ob, amount) {
    if (!ob.destructible) return;
    ob.hp -= amount;
    if (ob.hp <= 0) destroyObstacle(ob);
  }

  function destroyObstacle(ob) {
    obstacles = obstacles.filter((o) => o.id !== ob.id);
    rebuildObstacleSpatialIndex();
    spawnDustBurst(ob.x + ob.width / 2, ob.y + ob.height / 2);
    playObstacleBreak();
    markGridRectWalkable(ob.x, ob.y, ob.width, ob.height);
    invalidatePathsNear(ob.x + ob.width / 2, ob.y + ob.height / 2, Math.max(ob.width, ob.height) + 80);
  }

  // ========================================================================
  // NAVIGATION GRID + A*
  // ========================================================================
  function buildNavGrid() {
    const cols = Math.ceil(currentMap.worldW / GRID_CELL);
    const rows = Math.ceil(currentMap.worldH / GRID_CELL);
    const blocked = new Uint8Array(cols * rows);
    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const cx = gx * GRID_CELL + GRID_CELL / 2;
        const cy = gy * GRID_CELL + GRID_CELL / 2;
        let isBlocked = false;
        for (const o of obstacles) {
          if (circleIntersectsAABB(cx, cy, GRID_CELL * 0.4, o)) { isBlocked = true; break; }
        }
        blocked[gy * cols + gx] = isBlocked ? 1 : 0;
      }
    }
    navGrid = { cols, rows, blocked, componentId: new Int32Array(cols * rows).fill(-1) };
    labelNavComponents();
    navComponentsDirty = false;
  }
  // Component relabeling (a full flood-fill) is deferred after dirty-rect
  // blocked-flag updates so rapid-fire resource/block changes in the same
  // frame don't each pay for it -- call before anything reads componentId.
  function ensureNavComponentsFresh() {
    if (navComponentsDirty && navGrid) { labelNavComponents(); navComponentsDirty = false; }
  }

  // Flood-fills navGrid.componentId so cells that A* can actually reach from
  // one another share an id -- uses the same corner-cut rule as findPath so
  // "same component" always means "findPath can route between them".
  function labelNavComponents() {
    const { cols, rows, blocked, componentId } = navGrid;
    componentId.fill(-1);
    const isFree = (gx, gy) => gx >= 0 && gy >= 0 && gx < cols && gy < rows && blocked[gy * cols + gx] === 0;
    let nextComponent = 0;
    const stack = [];
    for (let idx = 0; idx < cols * rows; idx++) {
      if (blocked[idx] || componentId[idx] !== -1) continue;
      componentId[idx] = nextComponent;
      stack.length = 0;
      stack.push(idx);
      while (stack.length) {
        const key = stack.pop();
        const gx = key % cols, gy = (key / cols) | 0;
        for (const off of NEIGHBOR_OFFSETS) {
          const nx = gx + off.dx, ny = gy + off.dy;
          if (!isFree(nx, ny)) continue;
          if (off.cost > 1 && (!isFree(gx + off.dx, gy) || !isFree(gx, gy + off.dy))) continue;
          const nKey = ny * cols + nx;
          if (componentId[nKey] !== -1) continue;
          componentId[nKey] = nextComponent;
          stack.push(nKey);
        }
      }
      nextComponent++;
    }
  }

  function gridIndex(gx, gy) { return gy * navGrid.cols + gx; }
  function worldToGrid(x, y) { return { gx: clamp(Math.floor(x / GRID_CELL), 0, navGrid.cols - 1), gy: clamp(Math.floor(y / GRID_CELL), 0, navGrid.rows - 1) }; }
  function gridToWorldCenter(gx, gy) { return { x: gx * GRID_CELL + GRID_CELL / 2, y: gy * GRID_CELL + GRID_CELL / 2 }; }
  function isWalkable(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= navGrid.cols || gy >= navGrid.rows) return false;
    return navGrid.blocked[gridIndex(gx, gy)] === 0;
  }
  function componentAt(gx, gy) {
    if (!navGrid || gx < 0 || gy < 0 || gx >= navGrid.cols || gy >= navGrid.rows) return -1;
    return navGrid.componentId[gridIndex(gx, gy)];
  }
  // Searches a small ring around a blocked grid cell for the nearest
  // walkable one -- used when a real-space point (e.g. the player's exact
  // position) is collision-free but its coarse grid cell reads blocked.
  function nearestWalkableCell(gx, gy, maxRadius) {
    if (isWalkable(gx, gy)) return { gx, gy };
    for (let r = 1; r <= maxRadius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (isWalkable(gx + dx, gy + dy)) return { gx: gx + dx, gy: gy + dy };
        }
      }
    }
    return null;
  }
  function markGridRectWalkable(x, y, w, h) {
    if (!navGrid) return;
    const min = worldToGrid(x - GRID_CELL, y - GRID_CELL);
    const max = worldToGrid(x + w + GRID_CELL, y + h + GRID_CELL);
    // Only test obstacles actually near this rect (spatial index), not the
    // whole obstacle list, for every cell in the dirty rect.
    const nearby = obstaclesNear(x + w / 2, y + h / 2, Math.hypot(w, h) / 2 + GRID_CELL * 2);
    for (let gy = min.gy; gy <= max.gy; gy++) {
      for (let gx = min.gx; gx <= max.gx; gx++) {
        const cx = gx * GRID_CELL + GRID_CELL / 2;
        const cy = gy * GRID_CELL + GRID_CELL / 2;
        let stillBlocked = false;
        for (const o of nearby) {
          if (circleIntersectsAABB(cx, cy, GRID_CELL * 0.4, o)) { stillBlocked = true; break; }
        }
        navGrid.blocked[gridIndex(gx, gy)] = stillBlocked ? 1 : 0;
      }
    }
    // Adding/removing an obstacle can split or merge components -- deferred,
    // see ensureNavComponentsFresh().
    navComponentsDirty = true;
  }

  const NEIGHBOR_OFFSETS = [
    { dx: 1, dy: 0, cost: 1 }, { dx: -1, dy: 0, cost: 1 }, { dx: 0, dy: 1, cost: 1 }, { dx: 0, dy: -1, cost: 1 },
    { dx: 1, dy: 1, cost: Math.SQRT2 }, { dx: -1, dy: 1, cost: Math.SQRT2 }, { dx: 1, dy: -1, cost: Math.SQRT2 }, { dx: -1, dy: -1, cost: Math.SQRT2 },
  ];

  function findPath(sx, sy, tx, ty) {
    const start = worldToGrid(sx, sy);
    let goal = worldToGrid(tx, ty);
    if (!isWalkable(goal.gx, goal.gy)) {
      const alt = nearestWalkableCell(goal.gx, goal.gy, 3);
      if (!alt) return null;
      goal = alt;
    }
    if (!isWalkable(start.gx, start.gy)) return null;

    const startKey = gridIndex(start.gx, start.gy);
    const goalKey = gridIndex(goal.gx, goal.gy);
    if (startKey === goalKey) return [{ x: tx, y: ty }];

    const open = new Map();
    const gScore = new Map([[startKey, 0]]);
    const fScore = new Map([[startKey, heuristic(start, goal)]]);
    const cameFrom = new Map();
    open.set(startKey, start);

    let iterations = 0;
    const maxIterations = 1200;
    while (open.size > 0 && iterations < maxIterations) {
      iterations++;
      let currentKey = null, currentNode = null, bestF = Infinity;
      open.forEach((node, key) => {
        const f = fScore.get(key) ?? Infinity;
        if (f < bestF) { bestF = f; currentKey = key; currentNode = node; }
      });
      if (currentKey === goalKey) return reconstructPath(cameFrom, currentKey, navGrid.cols);
      open.delete(currentKey);

      for (const off of NEIGHBOR_OFFSETS) {
        const nx = currentNode.gx + off.dx, ny = currentNode.gy + off.dy;
        if (!isWalkable(nx, ny)) continue;
        if (off.cost > 1 && (!isWalkable(currentNode.gx + off.dx, currentNode.gy) || !isWalkable(currentNode.gx, currentNode.gy + off.dy))) continue;
        const neighborKey = gridIndex(nx, ny);
        const tentativeG = (gScore.get(currentKey) ?? Infinity) + off.cost;
        if (tentativeG < (gScore.get(neighborKey) ?? Infinity)) {
          cameFrom.set(neighborKey, currentKey);
          gScore.set(neighborKey, tentativeG);
          fScore.set(neighborKey, tentativeG + heuristic({ gx: nx, gy: ny }, goal));
          open.set(neighborKey, { gx: nx, gy: ny });
        }
      }
    }
    return null;
  }
  function heuristic(a, b) { return Math.hypot(a.gx - b.gx, a.gy - b.gy); }
  function reconstructPath(cameFrom, endKey, cols) {
    const path = [];
    let key = endKey;
    while (key !== undefined) {
      const gy = Math.floor(key / cols), gx = key % cols;
      path.unshift(gridToWorldCenter(gx, gy));
      key = cameFrom.get(key);
    }
    return path;
  }

  let pathfindsThisFrame = 0;
  function requestPath(enemy) {
    if (pathfindsThisFrame >= MAX_PATHFINDS_PER_FRAME) {
      // Budget exhausted this frame -- stagger the retry a little instead
      // of every leftover enemy re-requesting on the very next frame.
      enemy.nextPathRecalc = now + 60 + Math.random() * 120;
      return;
    }
    pathfindsThisFrame++;
    enemy.path = findPath(enemy.x, enemy.y, player.x, player.y);
    enemy.pathIndex = 0;
    enemy.nextPathRecalc = now + PATH_RECALC_MS + Math.random() * 150;
  }
  function invalidatePathsNear(x, y, radius) {
    enemies.forEach((e) => {
      if (distance(e.x, e.y, x, y) < radius) e.nextPathRecalc = 0;
    });
  }

  // ========================================================================
  // DERIVED PLAYER / WEAPON STATS
  // ========================================================================
  function effectiveMoveSpeed() {
    const raw = PLAYER_BASE.moveSpeed * (1 + 0.15 * playerUpgrades.moveSpeedLevel);
    return clamp(raw, 0, PLAYER_BASE.moveSpeed * 2);
  }
  function effectiveArmor() {
    let a = PLAYER_BASE.armor + 3 * playerUpgrades.armorLevel;
    if (fortressActive) a += FORTRESS_ARMOR_BONUS;
    return a;
  }
  function effectiveMaxHp() { return PLAYER_BASE.maxHp + 30 * playerUpgrades.maxHpLevel; }
  function weaponSwitchCooldownMs() { return WEAPON_SWITCH_COOLDOWN_MS; }
  function critChance() { return Math.min(0.6, 0.12 * globalUpgrades.critLevel); }

  function resetWeaponsState() {
    weaponFireState = {};
    WEAPON_ORDER.forEach((key) => { weaponFireState[key] = { nextFireTime: 0 }; });
    unlockedWeapons = new Set(["pistol"]);
    currentWeaponKey = "pistol";
    weaponEvolutions = { pistol: false, smg: false, shotgun: false, rifle: false };
  }

  function getEffectiveWeaponStats(key) {
    const base = WEAPONS[key];
    const g = globalUpgrades;
    let damage = base.damage * (1 + 0.3 * g.heavyRoundsLevel);
    let cooldownMs = base.cooldownMs * Math.pow(0.8, g.quickTriggerLevel);
    let bulletSpeed = base.bulletSpeed * (1 + 0.25 * g.projectileSpeedLevel);
    let pierce = base.pierce + PIERCE_PER_LEVEL_GLOBAL * g.pierceLevel;
    let pellets = base.pellets + g.multishotLevel;
    let spread = base.spread + g.multishotLevel * MULTISHOT_SPREAD_PER_PELLET;
    let railTrail = false;

    if (key === "pistol" && weaponEvolutions.pistol) { pellets += 2; spread += 0.12; }
    if (key === "smg" && weaponEvolutions.smg) { spread *= 0.15; bulletSpeed *= 1.2; }
    if (key === "shotgun" && weaponEvolutions.shotgun) { pellets += 3; spread *= 0.85; }
    if (key === "rifle" && weaponEvolutions.rifle) { damage *= 1.5; pierce += 3; railTrail = true; }

    if (g.overdriveTaken) { damage *= 1.4; cooldownMs *= 0.75; }
    if (now < gunRunnerBoostUntil) cooldownMs *= GUN_RUNNER_COOLDOWN_MULT;

    cooldownMs = Math.max(MIN_COOLDOWN_MS, cooldownMs);
    pellets = clamp(Math.round(pellets), 1, MAX_PELLETS);
    pierce = Math.max(0, Math.round(pierce));
    damage = Math.max(0, damage);
    bulletSpeed = Math.max(0, bulletSpeed);

    return { label: base.label, damage, cooldownMs, bulletSpeed, pierce, pellets, spread, railTrail, obstaclePierce: railTrail ? 1 : 0 };
  }

  function totalDamageBonusPct() {
    let mult = 1 + 0.3 * globalUpgrades.heavyRoundsLevel;
    if (globalUpgrades.overdriveTaken) mult *= 1.4;
    return Math.round((mult - 1) * 100);
  }
  function totalFireRateBonusPct() {
    let mult = 1 / Math.pow(0.8, globalUpgrades.quickTriggerLevel);
    if (globalUpgrades.overdriveTaken) mult /= 0.75;
    return Math.round((mult - 1) * 100);
  }
  function weaponEvolutionNameFor(key) { return weaponEvolutions[key] ? WEAPON_EVOLUTION_NAMES[key] : "Ingen"; }

  // ========================================================================
  // UPGRADE DRAFT (data/logic lives in upgrades.js; this builds the context)
  // ========================================================================
  function draftCtx(finishedRound) {
    return {
      player: playerUpgrades,
      g: globalUpgrades,
      weaponEvolutions,
      unlockedWeapons,
      currentWeaponKey,
      finishedRound: finishedRound || 0,
      dominantTag: UPGRADE_DB.dominantTag(buildTagCounts),
      previousDraftIds: lastDraftIds,
      effectiveMaxHp,
      weaponStats: (key) => getEffectiveWeaponStats(key || currentWeaponKey),
      playerHpMissing: () => player.maxHp - player.hp,
      levelOf: (id) => {
        const def = UPGRADE_DB.DEFS.find((d) => d.id === id);
        if (!def) return 0;
        const v = def.levelOf(draftCtx(finishedRound));
        return v === null ? (def.isAvailable(draftCtx(finishedRound)) ? 0 : 1) : v;
      },
      hasTaken: (id) => {
        const def = UPGRADE_DB.DEFS.find((d) => d.id === id);
        if (!def) return false;
        const v = def.levelOf(draftCtx(finishedRound));
        return v !== null && v > 0;
      },
      actions: {
        heal: (amount) => { player.hp = Math.min(player.maxHp, player.hp + amount); },
        healAndRaiseMaxHp: (amount) => {
          player.maxHp = effectiveMaxHp();
          player.hp = Math.min(player.maxHp, player.hp + amount);
        },
        unlockWeapon: (key) => {
          unlockedWeapons.add(key);
          currentWeaponKey = key;
        },
      },
    };
  }

  function pickUpgradeChoices(finishedRound) {
    return UPGRADE_DB.pickDraftChoices(draftCtx(finishedRound));
  }

  function renderUpgradeChoices(finishedRound, choices) {
    upgradeRoundNumEl.textContent = String(finishedRound);
    upgradeChoicesEl.innerHTML = "";
    const c = draftCtx(finishedRound);
    choices.forEach((upg, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `upgrade-choice upgrade-choice--${upg.rarity}`;
      const level = upg.levelOf(c);
      const rarityMeta = UPGRADE_DB.RARITIES[upg.rarity];
      const scopeLabel = upg.isSynergy ? "Synergi" : (upg.weaponEvolution ? WEAPONS[upg.weaponEvolution].label : UPGRADE_DB.tagLabel(upg.tags[0]));
      let levelText = "";
      if (level !== null) {
        const maxText = upg.maxLevel !== null ? ` / ${upg.maxLevel}` : "";
        levelText = `<span class="upgrade-choice__preview">Level ${level}${maxText} &rarr; ${level + 1}${maxText}</span>`;
      }
      const previewText = upg.preview ? upg.preview(c) : "";
      btn.innerHTML =
        `<span class="upgrade-choice__key" aria-hidden="true">${i + 1}</span>` +
        `<span class="upgrade-choice__rarity upgrade-choice__rarity--${upg.rarity}">${rarityMeta.label}</span>` +
        `<span class="upgrade-choice__name">${upg.name}</span>` +
        `<span class="upgrade-choice__meta">${scopeLabel}</span>` +
        `<span class="upgrade-choice__desc">${upg.description}</span>` +
        (previewText ? `<span class="upgrade-choice__preview">${previewText}</span>` : "") +
        levelText;
      btn.setAttribute("aria-label", `${i + 1}. ${rarityMeta.label}. ${upg.name}. ${upg.description}`);
      btn.addEventListener("click", () => selectUpgrade(upg));
      upgradeChoicesEl.appendChild(btn);
    });
  }

  function updateRerollButton() {
    btnReroll.disabled = rerollUsedThisUpgrade;
    btnReroll.textContent = rerollUsedThisUpgrade ? "Reroll used" : "Reroll (R)";
  }
  function rerollUpgradeChoices() {
    if (state !== "upgrading" || rerollUsedThisUpgrade) return;
    rerollUsedThisUpgrade = true;
    const prevIds = new Set(pendingUpgradeChoices.map((u) => u.id));
    let choices = pickUpgradeChoices(pendingUpgradeRound);
    let attempts = 0;
    while (attempts < 5 && choices.length === prevIds.size && choices.every((u) => prevIds.has(u.id))) {
      choices = pickUpgradeChoices(pendingUpgradeRound);
      attempts++;
    }
    pendingUpgradeChoices = choices;
    renderUpgradeChoices(pendingUpgradeRound, choices);
    updateRerollButton();
    const firstBtn = upgradeChoicesEl.querySelector("button.upgrade-choice");
    if (firstBtn) firstBtn.focus();
    announce("New upgrade choices rerolled.");
  }

  function openUpgradeOverlay(finishedRound) {
    state = "upgrading";
    pendingNextRound = finishedRound + 1;
    pendingUpgradeRound = finishedRound;
    pendingMapSwitch = finishedRound % MAP_ROTATE_ROUND_INTERVAL === 0;
    rerollUsedThisUpgrade = false;
    precisionAim = false;
    firing = false;
    resetTouchControls();
    const choices = pickUpgradeChoices(finishedRound);
    pendingUpgradeChoices = choices;
    renderUpgradeChoices(finishedRound, choices);
    updateRerollButton();
    overlayUpgrade.classList.remove("overlay--hidden");
    updateControls();
    announce(`Round ${finishedRound} cleared. Choose an upgrade.`);
    overlayUpgrade.focus();
    const firstBtn = upgradeChoicesEl.querySelector("button.upgrade-choice");
    if (firstBtn) firstBtn.focus();
  }

  function selectUpgrade(upg) {
    if (state !== "upgrading") return;
    const c = draftCtx(pendingUpgradeRound);
    upg.apply(c);
    const level = upg.levelOf(c);
    upgradeHistory.push({ name: upg.name, level, rarity: upg.rarity });
    upg.tags.forEach((t) => { buildTagCounts[t] = (buildTagCounts[t] || 0) + 1; });
    lastDraftIds = pendingUpgradeChoices.map((u) => u.id);
    refreshUpgradeHistory();
    refreshWeaponList();
    refreshSidePanel();
    playUpgradeSound();
    overlayUpgrade.classList.add("overlay--hidden");
    if (pendingMapSwitch) {
      startMapTransition(pendingNextRound);
    } else {
      startBetweenRounds(pendingNextRound);
    }
    btnPause.focus();
  }

  // ========================================================================
  // ROUND SYSTEM + DIFFICULTY DIRECTOR
  // ========================================================================
  // Rounds 1-10 keep the original curve. Upgrades are now offered every
  // round instead of every 2nd, so players reach a given power level twice
  // as fast -- rather than weakening upgrades, rounds past 10 ramp harder
  // to compensate, keeping challenge scaling with player strength.
  function hpMultiplier(r) {
    const base = 1 + (r - 1) * 0.12;
    return base + (r > 10 ? (r - 10) * 0.06 : 0);
  }
  function speedMultiplier(r) {
    const base = 1 + (r - 1) * 0.025;
    const extra = r > 10 ? (r - 10) * 0.008 : 0;
    return Math.min(1.85, base + extra);
  }
  // Damage/cooldown/projectile-speed scaling -- separate from hp/speed so
  // late-round enemies keep hitting harder and firing faster even once
  // player upgrades outgrow their HP pool. Stored per-enemy at spawn time
  // (see spawnEnemyAt) so every consumer applies it exactly once; never
  // used for player damage or player-created explosions/chain reactions.
  function damageMultiplier(r) { return Math.min(2.5, 1 + (r - 1) * 0.06); }
  function attackCooldownMultiplier(r) { return Math.max(0.55, 1 - (r - 1) * 0.018); }
  function projectileSpeedMultiplier(r) { return Math.min(1.5, 1 + (r - 1) * 0.02); }
  function scaledEnemyDamage(enemy, baseDamage) { return baseDamage * (enemy.damageMult || 1) * (enemy.auraDamageMult || 1); }
  // Folds in the Commander/Commanding-elite aura (see activeAuraFor, cached
  // per-frame on the enemy by updateEnemies) so every cooldown check goes
  // through one place regardless of round-scaling or aura state.
  function scaledEnemyCooldown(enemy, baseCooldownMs) { return baseCooldownMs * (enemy.cooldownMult || 1) * (enemy.auraCooldownMult || 1); }
  function scaledEnemyProjectileSpeed(enemy, baseSpeed) { return baseSpeed * (enemy.projSpeedMult || 1); }
  // enemy.damage is pre-scaled by round at spawn; the aura's damage bonus
  // is dynamic (a Commander can walk away), so it's applied on top here
  // rather than baked into enemy.damage -- still exactly-once per hit.
  function effectiveEnemyDamage(enemy) { return enemy.damage * (enemy.auraDamageMult || 1); }
  // Strongest applicable Commander/Commanding-elite aura in range, or null.
  // Never buffs bosses, other Commanders/elites-with-auras, or the aura
  // source itself; picking the single strongest match (rather than
  // multiplying several) is what keeps auras from stacking.
  function activeAuraFor(enemy) {
    const selfType = ENEMY_DB.TYPES[enemy.typeKey];
    if (selfType.isBoss || selfType.auraRadius || enemy.eliteMod === "commanding") return null;
    let best = null;
    for (const other of enemies) {
      if (other === enemy || other.dead || now < other.spawnUntil) continue;
      const otherType = ENEMY_DB.TYPES[other.typeKey];
      let radius, speedMult, damageMult, cooldownMult;
      if (otherType.auraRadius) {
        radius = otherType.auraRadius; speedMult = otherType.auraSpeedMult;
        damageMult = otherType.auraDamageMult; cooldownMult = otherType.auraCooldownMult;
      } else if (other.isElite && other.eliteMod === "commanding") {
        const m = ENEMY_DB.ELITE_MODIFIERS.commanding;
        radius = m.auraRadius; speedMult = m.auraSpeedMult; damageMult = m.auraDamageMult; cooldownMult = m.auraCooldownMult;
      } else continue;
      if (distanceSquared(enemy.x, enemy.y, other.x, other.y) > radius * radius) continue;
      if (!best || damageMult > best.damageMult) best = { speedMult, damageMult, cooldownMult };
    }
    return best;
  }
  function computeRoundBudget(r) {
    const base = 8 + r * 3;
    return base + (r > 10 ? (r - 10) * 2 : 0);
  }

  function startRound(n) {
    round = n;
    bossRoundActive = n % ENEMY_DB.TYPES.warden.bossEveryNRounds === 0;
    roundBudget = computeRoundBudget(n);
    budgetSpent = 0;
    enemiesSpawnedThisRound = 0;
    spawnBurstRemaining = 0;
    spawnTimer = 0;
    spawnPauseMs = 0;
    Object.keys(spawnCountThisRound).forEach((k) => { spawnCountThisRound[k] = 0; });
    boss = null;
    if (globalUpgrades.shieldLevel > 0) player.shield = SHIELD_PER_LEVEL * globalUpgrades.shieldLevel;
    else player.shield = 0;

    if (bossRoundActive) spawnBoss(n);

    updateHudEnemiesLeft();
    updateBossBar();
    refreshSidePanel();
    const bossLabel = boss ? ENEMY_DB.TYPES[boss.typeKey].label : "Boss";
    announce(bossRoundActive ? `Round ${n}. ${bossLabel} attacks.` : `Round ${n}`);
  }

  function startBetweenRounds(nextRound) {
    state = "betweenRounds";
    pendingNextRound = nextRound;
    betweenRoundsRemainingMs = BETWEEN_ROUNDS_MS;
    roundBannerTextEl.textContent = `ROUND ${nextRound}`;
    roundBanner.classList.remove("overlay--hidden");
    updateControls();
    playRoundClearSound();
    announce(`Round ${nextRound} starting soon`);
  }

  function startMapTransition(nextRound) {
    state = "mapTransition";
    pendingNextRound = nextRound;
    mapTransitionRemainingMs = MAP_TRANSITION_MS;
    // Only decide the next map here -- obstacles/nav grid must not switch
    // under the player while the old map is still on screen and playable.
    // loadMap() runs once the transition banner finishes, in loop().
    pendingMapId = nextMapIdRotation();
    const nextMap = MAPS[pendingMapId] || MAPS.depot;
    mapBannerTextEl.textContent = nextMap.name.toUpperCase();
    mapBanner.classList.remove("overlay--hidden");
    updateControls();
    announce(`New map: ${nextMap.name}`);
  }
  function nextMapIdRotation() {
    const others = MAPS.list.filter((id) => !currentMap || id !== currentMap.id);
    return pickRandom(others.length ? others : MAPS.list);
  }

  function completeRound() {
    const finished = round;
    if (finished > 0 && finished % UPGRADE_EVERY_N_ROUNDS === 0) {
      openUpgradeOverlay(finished);
    } else {
      startBetweenRounds(finished + 1);
    }
  }

  function checkRoundComplete() {
    const budgetExhausted = budgetSpent >= roundBudget && spawnBurstRemaining <= 0;
    const bossDone = !bossRoundActive || boss === null;
    if (budgetExhausted && enemies.length === 0 && bossDone) completeRound();
  }

  function typeAliveCap(type) {
    if (!type.maxAlive) return 0;
    return type.maxAliveLateRound && round >= type.maxAliveLateRoundAt ? type.maxAliveLateRound : type.maxAlive;
  }
  // ---- Director: pick an affordable, sensible enemy type ----
  function directorAffordableTypes(remainingBudget) {
    const available = ENEMY_DB.availableTypesForRound(round);
    const aliveByType = {};
    for (const enemy of enemies) {
      if (!enemy.dead) aliveByType[enemy.typeKey] = (aliveByType[enemy.typeKey] || 0) + 1;
    }
    return available.filter((key) => {
      const type = ENEMY_DB.TYPES[key];
      if (type.cost > remainingBudget) return false;
      if (typeAliveCap(type) && (aliveByType[key] || 0) >= typeAliveCap(type)) return false;
      return true;
    });
  }

  function directorPickType(remainingBudget) {
    const affordable = directorAffordableTypes(remainingBudget);
    if (affordable.length === 0) return null;
    const weighted = affordable.map((key) => {
      const spawnedCount = spawnCountThisRound[key] || 0;
      const weight = 10 / (1 + spawnedCount * 0.5);
      return { key, weight };
    });
    const total = weighted.reduce((s, w) => s + w.weight, 0);
    let r = Math.random() * total;
    for (const w of weighted) {
      r -= w.weight;
      if (r <= 0) return w.key;
    }
    return weighted[weighted.length - 1].key;
  }

  function typeAliveCount(typeKey) {
    let n = 0;
    for (const e of enemies) if (!e.dead && e.typeKey === typeKey) n++;
    return n;
  }
  // At most one coordinated group alive at a time -- tracked by whether any
  // living enemy still carries a groupId (cleared naturally once its whole
  // group is dead).
  function activeGroupCount() { return enemies.some((e) => !e.dead && e.groupId) ? 1 : 0; }
  // Picks a group whose every member is currently unlocked and has
  // maxAlive headroom (counting duplicates inside the group itself, e.g.
  // two Snipers); returns null if none fits -- callers fall back to a
  // normal single spawn, so group-spawning can never stall a round.
  function tryPickGroup(eligibleTypeKeys) {
    if (round < 15 || activeGroupCount() > 0 || Math.random() >= 0.2) return null;
    const candidates = ENEMY_DB.GROUPS.filter((g) => g.members.every((m) => eligibleTypeKeys.includes(m)));
    if (candidates.length === 0) return null;
    const group = pickRandom(candidates);
    const counts = {};
    group.members.forEach((m) => { counts[m] = (counts[m] || 0) + 1; });
    for (const key of Object.keys(counts)) {
      const type = ENEMY_DB.TYPES[key];
      if (typeAliveCap(type) && typeAliveCount(key) + counts[key] > typeAliveCap(type)) return null;
    }
    return group;
  }

  function updateDirector(delta) {
    if (budgetSpent >= roundBudget) {
      spawnBurstRemaining = 0;
      return;
    }
    if (spawnBurstRemaining > 0) {
      spawnTimer += delta;
      if (spawnTimer >= 220) {
        spawnTimer = 0;
        spawnDirectedEnemy();
        spawnBurstRemaining--;
      }
      return;
    }
    spawnPauseMs -= delta;
    if (spawnPauseMs <= 0) {
      spawnBurstRemaining = Math.floor(randRange(2, 5));
      spawnPauseMs = randRange(1400, 2800);
    }
  }

  // Occasionally spawns a whole coordinated group instead of one enemy --
  // always falls back to the normal single spawn below if the group can't
  // be fully afforded/placed, so a round can never stall on this.
  function trySpawnDirectorGroup(remaining) {
    if (enemies.length >= MAX_ENEMIES) return false;
    const group = tryPickGroup(ENEMY_DB.availableTypesForRound(round));
    if (!group) return false;
    const groupCost = group.members.reduce((s, m) => s + ENEMY_DB.TYPES[m].cost, 0);
    if (groupCost > remaining || enemies.length + group.members.length > MAX_ENEMIES) return false;
    const placements = group.members.map((m) => ({ m, pos: pickSpawnPosition(m) }));
    if (!placements.every((p) => p.pos)) return false;
    const groupId = nextGroupId++;
    placements.forEach(({ m, pos }) => {
      const enemy = spawnEnemyAt(m, pos.x, pos.y);
      enemy.groupId = groupId;
      maybeApplyElite(enemy);
      budgetSpent += ENEMY_DB.TYPES[m].cost;
      spawnCountThisRound[m] = (spawnCountThisRound[m] || 0) + 1;
      enemiesSpawnedThisRound++;
    });
    announce("A group of enemies appears");
    return true;
  }
  function spawnDirectedEnemy() {
    const remaining = roundBudget - budgetSpent;
    if (trySpawnDirectorGroup(remaining)) return;
    const typeKey = directorPickType(remaining);
    if (!typeKey) { budgetSpent = roundBudget; return; }
    if (enemies.length >= MAX_ENEMIES) return;
    const type = ENEMY_DB.TYPES[typeKey];
    const pos = pickSpawnPosition(typeKey);
    if (!pos) return;
    const enemy = spawnEnemyAt(typeKey, pos.x, pos.y);
    maybeApplyElite(enemy);
    budgetSpent += type.cost;
    spawnCountThisRound[typeKey] = (spawnCountThisRound[typeKey] || 0) + 1;
    enemiesSpawnedThisRound++;
  }

  // Shared spawn-safety search: never returns a point inside an obstacle,
  // closer to the player than minDistance, or outside the player's own
  // reachable navigation component (which would spawn something the player
  // can never actually reach, or that can never reach the player).
  function findSafeSpawnPosition(radius, minDistance, attempts) {
    const zones = currentMap.spawnZones;
    const playerCell = worldToGrid(player.x, player.y);
    const playerComp = componentAt(playerCell.gx, playerCell.gy);
    for (let attempt = 0; attempt < attempts; attempt++) {
      const zone = pickRandom(zones);
      const x = clamp(randRange(zone.x, zone.x + zone.width), 80, currentMap.worldW - 80);
      const y = clamp(randRange(zone.y, zone.y + zone.height), 80, currentMap.worldH - 80);
      if (collidesWithObstacles(x, y, radius + 6, true)) continue;
      if (distance(x, y, player.x, player.y) < minDistance) continue;
      const g = worldToGrid(x, y);
      if (!isWalkable(g.gx, g.gy)) continue;
      if (playerComp !== -1 && componentAt(g.gx, g.gy) !== playerComp) continue;
      return { x, y };
    }
    return null;
  }

  function pickSpawnPosition(typeKey) {
    const type = ENEMY_DB.TYPES[typeKey];
    const minDistance = typeKey === "bomber" ? 420 : MIN_SPAWN_DISTANCE_PLAYER;
    return findSafeSpawnPosition(type.radius, minDistance, 8);
  }

  // ========================================================================
  // ENEMY SPAWNING
  // ========================================================================
  function spawnEnemyAt(typeKey, x, y) {
    const type = ENEMY_DB.TYPES[typeKey];
    const hp = type.hp * hpMultiplier(round);
    const damageMult = damageMultiplier(round);
    const enemy = {
      id: nextEnemyId++,
      typeKey,
      behavior: type.behavior,
      x, y, radius: type.radius,
      hp, maxHp: hp,
      speed: type.speed * speedMultiplier(round),
      // Stored once at spawn -- every consumer (contact damage, projectiles,
      // explosions, boss attacks) reads enemy.damage/*Mult so nothing is
      // ever scaled twice.
      damage: type.damage * damageMult,
      damageMult, cooldownMult: attackCooldownMultiplier(round), projSpeedMult: projectileSpeedMultiplier(round),
      hitFlashUntil: 0,
      lastDamagedAt: 0,
      spawnRegionId: null, // sandbox only: set by the caller after spawning
      spawnUntil: now + 260,
      slowUntil: 0, slowFactor: 1,
      stunUntil: 0,
      dead: false,
      chainExploded: false,
      knockbackX: 0, knockbackY: 0,
      facingAngle: 0,
      walkPhase: Math.random() * Math.PI * 2,
      path: null, pathIndex: 0, nextPathRecalc: 0,
      // Round-progress/reward accounting: true for a normal director/boss
      // spawn, forced false by the caller for splits/summons/revivals/
      // illusions so they can never inflate coins or block a round.
      countsForRound: true, rewardCoins: true,
      // Elite modifier state -- see maybeApplyElite(). null = not an elite.
      isElite: false, eliteMod: null,
      // Set on every member of a coordinated group spawn (see
      // tryPickGroup/activeGroupCount) so only one such group is ever alive.
      groupId: null,
      // behavior-specific runtime fields, lazily meaningful per behavior:
      aiState: "seek", aiTimer: 0, targetX: x, targetY: y, chargeDX: 0, chargeDY: 0,
      lastFireAt: 0, telegraphUntil: 0,
      lastCastAt: 0, castTimer: 0, summonedIds: [], enraged: false,
      shieldActive: false, shieldCycleTimer: 0, plateHp: null,
    };
    enemies.push(enemy);
    updateHudEnemiesLeft();
    return enemy;
  }

  // Starting at round 12, a small fraction of normal (director/region)
  // spawns become elites; ramps from 10% to a 15% cap by round 20. Never
  // applied to bosses, summons, Splitter children or revived enemies --
  // all of those already spawn with countsForRound:false.
  function eliteChanceForRound(r) {
    if (r < 12) return 0;
    if (r >= 20) return 0.15;
    return 0.10 + ((r - 12) / 8) * 0.05;
  }
  function maybeApplyElite(enemy) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    if (type.isBoss || !enemy.countsForRound) return;
    if (Math.random() >= eliteChanceForRound(round)) return;
    applyEliteModifier(enemy, type);
    announce(`${ENEMY_DB.ELITE_MODIFIERS[enemy.eliteMod].label} ${type.label} appeared`);
  }
  // Shared by regular elites and (for later boss rotations) bosses --
  // applying an elite modifier to a boss reuses the same damage-reduction/
  // vampiric/aura hooks and just gives it a visible ring + double coins,
  // which reads as "this rotation's boss is a bit tougher".
  function applyEliteModifier(enemy, type) {
    const key = pickRandom(ENEMY_DB.ELITE_MODIFIER_KEYS);
    const mod = ENEMY_DB.ELITE_MODIFIERS[key];
    enemy.isElite = true;
    enemy.eliteMod = key;
    if (mod.hpMult) { enemy.maxHp *= mod.hpMult; enemy.hp = enemy.maxHp; }
    if (mod.speedMult) enemy.speed *= mod.speedMult;
    if (mod.cooldownMult) enemy.cooldownMult *= mod.cooldownMult;
  }

  // Boss rotation: every 5th Sandbox round (and Waves' existing interval)
  // draws the next boss from ENEMY_DB.BOSS_ORDER via bossKeyForRound, and
  // scales HP/damage ~25% per full rotation past the first pass.
  function spawnBoss(forRound) {
    const rotationRound = gameMode === "sandbox" ? forRound : (forRound / ENEMY_DB.TYPES.warden.bossEveryNRounds) * 5;
    const bossKey = ENEMY_DB.bossKeyForRound(rotationRound);
    const type = ENEMY_DB.TYPES[bossKey];
    let pos = findSafeSpawnPosition(type.radius, 500, 8);
    if (!pos) pos = findSafeSpawnPosition(type.radius, 0, 8);
    if (!pos) pos = { x: currentMap.playerSpawn.x, y: currentMap.playerSpawn.y };
    const cycle = ENEMY_DB.bossRotationCycle(rotationRound);
    const cycleScale = 1 + cycle * 0.25;
    boss = spawnEnemyAt(bossKey, pos.x, pos.y);
    const hp = type.hp * hpMultiplier(forRound) * cycleScale;
    boss.hp = hp;
    boss.maxHp = hp;
    boss.damageMult = damageMultiplier(forRound) * cycleScale;
    boss.damage = type.damage * boss.damageMult;
    boss.aiState = "cooldown";
    boss.aiTimer = 900;
    boss.bossPhase = 1;
    if (cycle >= 1) applyEliteModifier(boss, type);
    if (bossKey === "ironColossus") {
      boss.plateHp = new Array(type.plateCount).fill(boss.maxHp * 0.15);
    }
    if (bossKey === "voidReaper") {
      for (let i = 0; i < type.illusionCount; i++) {
        const spot = findSummonSpot(pos.x, pos.y) || pos;
        const illusion = spawnEnemyAt("illusion", spot.x, spot.y);
        illusion.hp = boss.maxHp * type.illusionHpPct;
        illusion.maxHp = illusion.hp;
        illusion.countsForRound = false; illusion.rewardCoins = false;
        boss.summonedIds.push(illusion.id);
      }
    }
    playBossSound();
    triggerShake(6, 300);
  }

  // ========================================================================
  // COMBAT
  // ========================================================================
  function spawnDeathParticles(x, y) {
    const reduced = prefersReducedMotion();
    const count = reduced ? 1 : 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = reduced ? 0 : 30 + Math.random() * 60;
      const maxLife = reduced ? 120 : 260 + Math.random() * 200;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: maxLife, maxLife, size: 2 + Math.random() * 2, kind: "square" });
    }
  }
  function spawnDustBurst(x, y) {
    const reduced = prefersReducedMotion();
    const count = reduced ? 2 : 6;
    for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = reduced ? 0 : 20 + Math.random() * 50;
      const maxLife = reduced ? 150 : 300 + Math.random() * 200;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: maxLife, maxLife, size: 2 + Math.random() * 3, kind: "dust" });
    }
  }
  function spawnImpactSpark(x, y, color) {
    if (effects.length >= MAX_EFFECTS) return;
    const reduced = prefersReducedMotion();
    effects.push({ kind: "spark", x, y, color: color || "#efe7d8", life: reduced ? 50 : 110, maxLife: reduced ? 50 : 110 });
  }
  function spawnRingEffect(x, y, maxRadius, color) {
    if (effects.length >= MAX_EFFECTS) return;
    const reduced = prefersReducedMotion();
    effects.push({ kind: "ring", x, y, maxRadius, color: color || "#e2934a", life: reduced ? 90 : 260, maxLife: reduced ? 90 : 260 });
  }
  function spawnCritFlash(x, y) {
    if (effects.length >= MAX_EFFECTS) return;
    const reduced = prefersReducedMotion();
    effects.push({ kind: "flash", x, y, life: reduced ? 60 : 140, maxLife: reduced ? 60 : 140 });
    playCritSound();
  }
  function spawnDamageNumber(x, y, text, color) {
    if (!showDamageNumbers || damageNumbers.length >= MAX_DAMAGE_NUMBERS) return;
    damageNumbers.push({ x, y, text, color: color || "#efe7d8", life: 550, maxLife: 550 });
  }

  // ---- Shared ground hazards (Grenadier/Storm Mage/Burrower/bosses) ----
  function countHazardsOfKind(kind) {
    let n = 0;
    for (const h of groundHazards) if (h.kind === kind) n++;
    return n;
  }
  function spawnGroundHazard(opts) {
    if (groundHazards.length >= MAX_GROUND_HAZARDS) return null;
    const hz = {
      id: nextHazardId++, x: opts.x, y: opts.y, radius: opts.radius,
      damagePerTick: opts.damagePerTick, tickMs: opts.tickMs, color: opts.color || "#e2934a",
      kind: opts.kind || "generic", ownerId: opts.ownerId || null,
      activeAt: now + (opts.warningMs || 0), expiresAt: now + (opts.warningMs || 0) + opts.durationMs,
      nextTickAt: 0,
    };
    groundHazards.push(hz);
    return hz;
  }
  function updateGroundHazards() {
    if (groundHazards.length === 0) return;
    groundHazards = groundHazards.filter((h) => {
      if (now >= h.expiresAt) return false;
      if (now >= h.activeAt && now >= h.nextTickAt && distanceSquared(h.x, h.y, player.x, player.y) <= h.radius * h.radius) {
        const owner = h.ownerId === null ? null : enemies.find((e) => e.id === h.ownerId) || null;
        damagePlayer(h.damagePerTick, h.x, h.y, owner);
        h.nextTickAt = now + h.tickMs;
      }
      return true;
    });
  }
  function drawGroundHazards() {
    groundHazards.forEach((h) => {
      const s = worldToScreen(h.x, h.y);
      if (s.x < -h.radius - 40 || s.x > viewportW + h.radius + 40 || s.y < -h.radius - 40 || s.y > viewportH + h.radius + 40) return;
      ctx2d.beginPath();
      ctx2d.arc(s.x, s.y, h.radius, 0, Math.PI * 2);
      if (now >= h.activeAt) {
        ctx2d.fillStyle = h.color + "33";
        ctx2d.fill();
        ctx2d.strokeStyle = h.color;
        ctx2d.lineWidth = 2;
        ctx2d.stroke();
      } else {
        ctx2d.strokeStyle = h.color;
        ctx2d.lineWidth = 1.6;
        ctx2d.setLineDash([5, 4]);
        ctx2d.stroke();
        ctx2d.setLineDash([]);
      }
    });
  }
  function recordDeathSpot(x, y, typeKey) {
    recentDeaths.push({ x, y, typeKey, at: now });
    if (recentDeaths.length > MAX_RECENT_DEATHS) recentDeaths.shift();
  }

  function applyKnockback(enemy, fromX, fromY, strength) {
    const dx = enemy.x - fromX, dy = enemy.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    enemy.knockbackX = (dx / len) * strength;
    enemy.knockbackY = (dy / len) * strength;
  }

  function damagePlayer(amount, sourceX, sourceY, attacker) {
    if (now < player.invulnUntil) return;
    if (!Number.isFinite(amount) || amount <= 0) return;
    let dmg = amount;
    if (globalUpgrades.overdriveTaken) dmg *= 1.15;
    dmg = Math.max(1, dmg - effectiveArmor());

    if (player.shield > 0) {
      const absorbed = Math.min(player.shield, dmg);
      player.shield -= absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) {
      player.hp = Math.max(0, player.hp - dmg);
      player.lastDamagedAt = now;
    }

    // Vampiric elite: heals off the actual HP damage it just landed, never
    // above its own max, never on a shield-absorbed hit that reached 0.
    if (dmg > 0 && attacker && attacker.isElite && attacker.eliteMod === "vampiric" && !attacker.dead) {
      const pct = ENEMY_DB.ELITE_MODIFIERS.vampiric.healPctOfDamage;
      const heal = Math.min(attacker.maxHp - attacker.hp, dmg * pct);
      if (heal > 0) {
        attacker.hp += heal;
        spawnDamageNumber(attacker.x, attacker.y - attacker.radius - 4, `+${Math.round(heal)}`, "#7a2a4a");
      }
    }

    player.invulnUntil = now + PLAYER_BASE.contactInvulnerabilityMs;
    player.hitFlashUntil = now + (prefersReducedMotion() ? 140 : 320);
    playPlayerHurt();
    if (dmg > 0) spawnDamageNumber(player.x, player.y - 14, `-${Math.round(dmg)}`, "#c1443b");
    refreshSidePanel();

    if (player.hp <= 0) {
      if (globalUpgrades.secondChanceAvailable) {
        globalUpgrades.secondChanceAvailable = false;
        player.hp = Math.round(player.maxHp * SECOND_CHANCE_HP_FRACTION);
        refreshSidePanel();
        announce("Second Chance activated!");
        return;
      }
      triggerGameOver();
    }
  }

  function applyExplosionAt(x, y, sourceDamage, excludeEnemyId, radius, damagePct, damageObstacles) {
    const radiusSquared = radius * radius;
    const affected = enemies.filter((e) => !e.dead && e.id !== excludeEnemyId && distanceSquared(x, y, e.x, e.y) <= radiusSquared);
    affected.forEach((e) => damageEnemy(e, sourceDamage * damagePct, x, y));
    if (damageObstacles) {
      obstaclesNear(x, y, radius).forEach((o) => { if (circleIntersectsAABB(x, y, radius, o)) damageObstacle(o, sourceDamage * damagePct); });
    }
    spawnRingEffect(x, y, radius, "#e2934a");
    playExplosionSound();
    triggerShake(3, 180);
  }

  function applyExplosion(x, y, sourceDamage, excludeEnemyId) {
    const level = globalUpgrades.explosiveLevel;
    if (level <= 0) return;
    const cfg = EXPLOSIVE_LEVELS[level];
    applyExplosionAt(x, y, sourceDamage, excludeEnemyId, cfg.radius, cfg.damagePct, true);
    if (globalUpgrades.fragmentationTaken) spawnFragments(x, y, sourceDamage);

  }

  function spawnFragments(x, y, sourceDamage) {
    const count = Math.floor(randRange(FRAGMENT_COUNT_RANGE[0], FRAGMENT_COUNT_RANGE[1] + 1));
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      bullets.push({
        x, y, dx: Math.cos(angle) * 300, dy: Math.sin(angle) * 300,
        damage: sourceDamage * FRAGMENT_DAMAGE_PCT, hitsRemaining: 1, hitSet: new Set(),
        bouncesRemaining: 0, obstaclePierce: 0, isFragment: true, railTrail: false,
      });
    }
  }

  function applyFreeze(enemy) {
    const level = globalUpgrades.freezeLevel;
    if (level <= 0) return;
    enemy.slowUntil = now + (1500 + 500 * (level - 1));
    enemy.slowFactor = FREEZE_SLOW_FACTOR;
  }

  function triggerChainExplosion(x, y, excludeId, depth) {
    if (depth >= CHAIN_MAX_DEPTH) return;
    spawnRingEffect(x, y, CHAIN_RADIUS, "#c1443b");
    const radiusSquared = CHAIN_RADIUS * CHAIN_RADIUS;
    const nearby = enemies.filter((e) => !e.dead && e.id !== excludeId && distanceSquared(x, y, e.x, e.y) <= radiusSquared);
    nearby.forEach((e) => damageEnemy(e, CHAIN_DAMAGE, x, y, depth + 1));
  }

  function killEnemy(enemy, chainDepth) {
    if (!enemy || enemy.dead) return;
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    const creditedKill = enemy.countsForRound !== false;
    enemy.dead = true;
    enemies = enemies.filter((e) => e.id !== enemy.id);
    // Summons never outlive their owner -- Hive drones, Necromancer/
    // Broodmother revivals+eggs, Void Reaper illusions all disappear
    // cleanly (already worth 0 coins/round-progress, so this never affects
    // scoring, just tidies the field).
    if (enemy.summonedIds && enemy.summonedIds.length > 0) {
      const ownedIds = new Set(enemy.summonedIds);
      enemies = enemies.filter((e) => !ownedIds.has(e.id));
    }
    if (enemy === boss) boss = null;
    if (creditedKill) score += 1;
    if (gameMode === "sandbox") {
      if (enemy.countsForRound) sandboxTotalKilled++;
      if (enemy.countsForRound && enemy.behavior !== "boss") sandboxKilled++;
      if (enemy.rewardCoins) {
        const reward = (SANDBOX_DB.enemyRewards[enemy.typeKey] || 0) * (enemy.isElite ? 2 : 1);
        if (reward > 0) {
          sandboxCoins = Math.max(0, sandboxCoins + reward);
          sandboxTotalCoinsEarned += reward;
          spawnDamageNumber(enemy.x, enemy.y - enemy.radius - 16, `+${reward} coins`, "#e2934a");
          updateSandboxCoinsUI();
        }
      }
    }
    // Necromancer material: only real, non-elite, never-revived kills, in
    // either mode (Necromancer can appear in Waves too once unlocked).
    if (enemy.countsForRound && !enemy.isElite && !type.isBoss && !enemy.revived) {
      recordDeathSpot(enemy.x, enemy.y, enemy.typeKey);
    }
    // Splitter: exactly the parent's death spawns children; children have
    // no splitOnDeath of their own, so this can never chain.
    if (type.splitOnDeath) {
      for (let i = 0; i < type.splitOnDeath.count; i++) {
        const spot = findSummonSpot(enemy.x, enemy.y);
        if (!spot) continue;
        const child = spawnEnemyAt(type.splitOnDeath.childType, spot.x, spot.y);
        child.countsForRound = false; child.rewardCoins = false;
      }
    }
    // Explosive elite: telegraphed delayed burst, player-only damage so it
    // can never chain into another elite's explosion.
    if (enemy.isElite && enemy.eliteMod === "explosive") {
      const mod = ENEMY_DB.ELITE_MODIFIERS.explosive;
      spawnGroundHazard({
        x: enemy.x, y: enemy.y, radius: mod.deathExplosionRadius,
        damagePerTick: scaledEnemyDamage(enemy, mod.deathExplosionDamage), tickMs: 300,
        warningMs: mod.deathFuseMs, durationMs: 300, color: "#e2934a", kind: "eliteExplosive",
      });
    }
    spawnDeathParticles(enemy.x, enemy.y);
    playEnemyDeath();

    if (creditedKill && globalUpgrades.frostNovaTaken) {
      killsSinceFrostNova++;
      if (killsSinceFrostNova >= FROST_NOVA_EVERY_N_KILLS) {
        killsSinceFrostNova = 0;
        const radiusSquared = FROST_NOVA_RADIUS * FROST_NOVA_RADIUS;
        enemies.forEach((e) => {
          if (!e.dead && distanceSquared(e.x, e.y, enemy.x, enemy.y) <= radiusSquared) applyFreeze(e);
        });
        spawnRingEffect(enemy.x, enemy.y, FROST_NOVA_RADIUS, "#4f8fae");
      }
    }
    if (creditedKill && globalUpgrades.vampireLevel > 0) {
      player.hp = Math.min(player.maxHp, player.hp + VAMPIRE_HEAL_PER_LEVEL * globalUpgrades.vampireLevel);
    }
    if (creditedKill && globalUpgrades.chainReactionTaken && !enemy.chainExploded) {
      enemy.chainExploded = true;
      triggerChainExplosion(enemy.x, enemy.y, enemy.id, chainDepth || 0);
    }
    updateHudEnemiesLeft();
    updateBossBar();
    refreshSidePanel();
  }

  // Generic frontal-arc reduction: shared by shieldBearer's shield,
  // Juggernaut/Reflector's shieldedHeavy front arc, and Reflector's active
  // shield window -- one primitive instead of one multiplier per enemy.
  function shieldArcMultiplier(enemy, fromX, fromY, arcDeg, throughMult) {
    const angleToSource = Math.atan2(fromY - enemy.y, fromX - enemy.x);
    let diff = Math.abs(angleToSource - enemy.facingAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const halfArc = (arcDeg * Math.PI) / 360;
    return diff <= halfArc ? throughMult : 1;
  }
  function incomingDamageMultiplier(enemy, fromX, fromY) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    let mult = 1;
    if (enemy.behavior === "shieldBearer") {
      mult *= shieldArcMultiplier(enemy, fromX, fromY, type.shieldArcDeg, 1 - type.shieldReduction);
    } else if (enemy.behavior === "shieldedHeavy") {
      if (type.frontDamageReduction) mult *= shieldArcMultiplier(enemy, fromX, fromY, type.frontArcDeg, 1 - type.frontDamageReduction);
      if (type.reflects && enemy.shieldActive) mult *= shieldArcMultiplier(enemy, fromX, fromY, type.frontArcDeg, 0.1);
    }
    if (enemy.isElite && enemy.eliteMod === "fortified") mult *= ENEMY_DB.ELITE_MODIFIERS.fortified.damageTakenMult;
    return mult;
  }

  function damageEnemy(enemy, amount, fromX, fromY, chainDepth) {
    if (!enemy || enemy.dead) return;
    if (enemy.behavior === "burrower" && enemy.aiState === "burrowed") return; // fully immune underground
    if (!Number.isFinite(amount) || amount < 0) amount = 0;
    const mult = fromX !== undefined ? incomingDamageMultiplier(enemy, fromX, fromY) : 1;
    let finalAmount = amount * mult;

    // Iron Colossus: while any plate survives, this hit chips one plate by
    // the pre-plate amount and the core-bound portion is further reduced
    // by how much armor is still up -- each destroyed plate exposes more
    // of the core, and once all three are gone damage is fully normal.
    if (enemy.plateHp) {
      const idx = enemy.plateHp.findIndex((v) => v > 0);
      if (idx !== -1) {
        enemy.plateHp[idx] = Math.max(0, enemy.plateHp[idx] - amount);
        const aliveCount = enemy.plateHp.filter((v) => v > 0).length;
        const pt = ENEMY_DB.TYPES.ironColossus;
        finalAmount *= 1 - pt.plateDamageReduction * (aliveCount / pt.plateCount);
      }
    }

    if (globalUpgrades.executionerTaken && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.2) {
      enemy.hp = 0;
    } else {
      enemy.hp -= finalAmount;
    }
    enemy.hitFlashUntil = now + 90;
    enemy.lastDamagedAt = now;
    if (fromX !== undefined) applyKnockback(enemy, fromX, fromY, mult < 1 ? 4 : 16);
    if (finalAmount > 0) spawnDamageNumber(enemy.x, enemy.y - enemy.radius - 4, String(Math.round(finalAmount)), mult < 1 ? "#9fb06c" : "#efe7d8");
    if (enemy.hp <= 0) killEnemy(enemy, chainDepth);
  }

  function resolveBulletHit(bullet, enemy) {
    let dmg = bullet.damage;
    let crit = false;
    if (!bullet.isFragment && critChance() > 0 && Math.random() < critChance()) {
      dmg *= 2; crit = true;
      spawnCritFlash(enemy.x, enemy.y);
    }
    damageEnemy(enemy, dmg, bullet.x, bullet.y);
    spawnImpactSpark(bullet.x, bullet.y, "#efe7d8");
    if (enemy.hp > 0) applyFreeze(enemy);
    if (!bullet.isFragment) applyExplosion(enemy.x, enemy.y, bullet.damage, enemy.id);
  }

  function spawnBullet(x, y, angle, speed, damage, pierce, railTrail, obstaclePierce) {
    if (bullets.length >= MAX_BULLETS) return;
    bullets.push({
      x: x + Math.cos(angle) * 10, y: y + Math.sin(angle) * 10,
      dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
      damage, hitsRemaining: Math.max(1, pierce + 1), hitSet: new Set(),
      bouncesRemaining: globalUpgrades.ricochetLevel, railTrail: !!railTrail,
      obstaclePierce: obstaclePierce || 0,
    });
  }

  function checkBulletStorm() {
    if (globalUpgrades.bulletStormLevel <= 0) return;
    totalShotsFired++;
    const threshold = BULLET_STORM_THRESHOLDS[globalUpgrades.bulletStormLevel];
    if (totalShotsFired >= threshold) {
      totalShotsFired = 0;
      triggerBulletStorm();
    }
  }
  function triggerBulletStorm() {
    const stats = getEffectiveWeaponStats(currentWeaponKey);
    for (let i = 0; i < BULLET_STORM_BURST_COUNT; i++) {
      const angle = (Math.PI * 2 * i) / BULLET_STORM_BURST_COUNT;
      spawnBullet(player.x, player.y, angle, stats.bulletSpeed, stats.damage, 0, false, 0);
    }
    spawnRingEffect(player.x, player.y, 40, "#e2934a");
  }

  function fireWeapon() {
    const stats = getEffectiveWeaponStats(currentWeaponKey);
    const pellets = Math.max(1, Math.round(stats.pellets));
    for (let i = 0; i < pellets; i++) {
      let angleOffset = 0;
      if (stats.spread > 0) {
        angleOffset = pellets === 1 ? (Math.random() - 0.5) * stats.spread : stats.spread * (i / (pellets - 1) - 0.5);
      }
      const angle = player.aimAngle + angleOffset;
      spawnBullet(player.x, player.y, angle, stats.bulletSpeed, stats.damage, stats.pierce, stats.railTrail, stats.obstaclePierce);
      checkBulletStorm();
    }
    const visuals = WEAPON_VISUALS[currentWeaponKey] || WEAPON_VISUALS.pistol;
    const muzzleDist = visuals.barrelStart + visuals.barrelLen;
    muzzleFlash = {
      x: player.x + Math.cos(player.aimAngle) * muzzleDist,
      y: player.y + Math.sin(player.aimAngle) * muzzleDist,
      angle: player.aimAngle,
      until: now + 60,
    };
    playerRecoil = visuals.recoil;
    if (fortressActive) playerRecoil *= 0.4;
    playShoot();
    if (globalUpgrades.gunRunnerTaken) gunRunnerMeter = Math.max(0, gunRunnerMeter - 60);
  }

  // ========================================================================
  // ENEMY BEHAVIOR HANDLERS (one per `behavior`, never per specific type)
  // ========================================================================
  function steerToward(enemy, tx, ty, speedOverride) {
    const dx = tx - enemy.x, dy = ty - enemy.y;
    const len = Math.hypot(dx, dy) || 1;
    let dirX = dx / len, dirY = dy / len;

    let sepX = 0, sepY = 0;
    for (const other of enemies) {
      if (other === enemy) continue;
      const d = distance(enemy.x, enemy.y, other.x, other.y);
      const minDist = enemy.radius + other.radius + 4;
      if (d > 0 && d < minDist) { sepX += (enemy.x - other.x) / d; sepY += (enemy.y - other.y) / d; }
    }
    let moveX = dirX + sepX * 0.6, moveY = dirY + sepY * 0.6;
    const moveLen = Math.hypot(moveX, moveY) || 1;
    moveX /= moveLen; moveY /= moveLen;

    const baseSpeed = now < enemy.slowUntil ? enemy.speed * enemy.slowFactor : enemy.speed;
    const speed = speedOverride !== undefined ? speedOverride : baseSpeed * (enemy.auraSpeedMult || 1);
    enemy.facingAngle = Math.atan2(dy, dx);
    return { dx: moveX * speed, dy: moveY * speed };
  }

  function updatePathing(enemy, dt) {
    const directLOS = hasLineOfSight(enemy.x, enemy.y, player.x, player.y);
    const dist = distance(enemy.x, enemy.y, player.x, player.y);
    if (directLOS && dist < DIRECT_STEER_RANGE) {
      const step = steerToward(enemy, player.x, player.y);
      moveWithCollision(enemy, step.dx * dt, step.dy * dt, enemy.radius);
      return;
    }
    if (!enemy.path || enemy.pathIndex >= enemy.path.length || now >= enemy.nextPathRecalc) {
      requestPath(enemy);
    }
    if (enemy.path && enemy.path.length > 0) {
      const wp = enemy.path[enemy.pathIndex];
      if (wp) {
        if (distance(enemy.x, enemy.y, wp.x, wp.y) < GRID_CELL * 0.5) enemy.pathIndex++;
        const target = enemy.path[enemy.pathIndex] || wp;
        const step = steerToward(enemy, target.x, target.y);
        moveWithCollision(enemy, step.dx * dt, step.dy * dt, enemy.radius);
        return;
      }
    }
    // No usable path yet (this frame's pathfinding budget was spent
    // elsewhere, or the goal is genuinely unreachable). Try a few
    // deflected headings so the enemy doesn't grind into an obstacle
    // edge; hold position if every heading is blocked.
    const speed = now < enemy.slowUntil ? enemy.speed * enemy.slowFactor : enemy.speed;
    const baseAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    for (const offset of [0, 0.6, -0.6, 1.2, -1.2]) {
      const angle = baseAngle + offset;
      const testDx = Math.cos(angle) * speed * dt, testDy = Math.sin(angle) * speed * dt;
      if (!collidesWithObstacles(enemy.x + testDx, enemy.y + testDy, enemy.radius, true)) {
        enemy.facingAngle = angle;
        moveWithCollision(enemy, testDx, testDy, enemy.radius);
        return;
      }
    }
    // Every heading is blocked -- in sandbox, chip away at whatever built
    // block is in the way instead of holding position forever.
    if (gameMode === "sandbox") attackNearestBlock(enemy, dt);
  }

  function applyContactDamage(enemy) {
    if (distance(enemy.x, enemy.y, player.x, player.y) < enemy.radius + PLAYER_RADIUS) {
      damagePlayer(effectiveEnemyDamage(enemy), enemy.x, enemy.y, enemy);
    }
  }

  // Generic "enrage below X% HP" hook, reused by any chase-behavior enemy
  // that declares enrageBelowHpPct in its data (currently Berserker) --
  // fires exactly once per enemy instance.
  function maybeEnrage(enemy, type) {
    if (!type.enrageBelowHpPct || enemy.enraged || enemy.hp > enemy.maxHp * type.enrageBelowHpPct) return;
    enemy.enraged = true;
    enemy.speed *= type.enrageSpeedMult;
    enemy.damage *= type.enrageDamageMult;
    spawnRingEffect(enemy.x, enemy.y, enemy.radius + 14, "#c1443b");
    playChargeSound();
  }
  function behaviorChase(enemy, dt) {
    maybeEnrage(enemy, ENEMY_DB.TYPES[enemy.typeKey]);
    updatePathing(enemy, dt);
    applyContactDamage(enemy);
  }

  function behaviorRanged(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    const dist = distance(enemy.x, enemy.y, player.x, player.y);
    const los = hasLineOfSight(enemy.x, enemy.y, player.x, player.y);

    if (dist < type.preferredRangeMin) {
      const step = steerToward(enemy, enemy.x - (player.x - enemy.x), enemy.y - (player.y - enemy.y));
      moveWithCollision(enemy, step.dx * dt, step.dy * dt, enemy.radius);
    } else if (dist > type.preferredRangeMax || !los) {
      updatePathing(enemy, dt);
    } else {
      enemy.facingAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    }

    if (enemy.telegraphUntil > 0 && now >= enemy.telegraphUntil) {
      enemy.telegraphUntil = 0;
      if (hasLineOfSight(enemy.x, enemy.y, player.x, player.y)) {
        const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
        const speed = scaledEnemyProjectileSpeed(enemy, type.projectileSpeed);
        enemyBullets.push({
          x: enemy.x + Math.cos(angle) * enemy.radius, y: enemy.y + Math.sin(angle) * enemy.radius,
          dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
          damage: effectiveEnemyDamage(enemy), radius: type.projectileRadius, ownerId: enemy.id,
        });
        playEnemyShoot();
      }
    } else if (enemy.telegraphUntil === 0 && now - enemy.lastFireAt > scaledEnemyCooldown(enemy, type.fireCooldownMs) && los && dist <= type.preferredRangeMax + 40) {
      enemy.telegraphUntil = now + type.telegraphMs;
      enemy.lastFireAt = now;
    }
    applyContactDamage(enemy);
  }

  function behaviorCharger(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    if (now < enemy.stunUntil) return;

    if (enemy.aiState === "seek") {
      updatePathing(enemy, dt);
      if (distance(enemy.x, enemy.y, player.x, player.y) < type.triggerRange && hasLineOfSight(enemy.x, enemy.y, player.x, player.y)) {
        enemy.aiState = "telegraph";
        enemy.aiTimer = type.telegraphMs;
        enemy.facingAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
      }
    } else if (enemy.aiState === "telegraph") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = "charging";
        enemy.aiTimer = type.chargeDurationMs;
        enemy.chargeDX = Math.cos(enemy.facingAngle);
        enemy.chargeDY = Math.sin(enemy.facingAngle);
        playChargeSound();
      }
    } else if (enemy.aiState === "charging") {
      enemy.aiTimer -= dt * 1000;
      const beforeX = enemy.x, beforeY = enemy.y;
      moveWithCollision(enemy, enemy.chargeDX * type.chargeSpeed * dt, enemy.chargeDY * type.chargeSpeed * dt, enemy.radius);
      const movedDist = distance(beforeX, beforeY, enemy.x, enemy.y);
      const expectedDist = type.chargeSpeed * dt;
      if (movedDist < expectedDist * 0.35) {
        enemy.aiState = "stunned";
        enemy.stunUntil = now + type.stunMs;
        triggerShake(2, 120);
      } else if (enemy.aiTimer <= 0) {
        enemy.aiState = "seek";
      }
      applyContactDamage(enemy);
    } else if (enemy.aiState === "stunned") {
      if (now >= enemy.stunUntil) enemy.aiState = "seek";
    }
  }

  function behaviorBomber(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    if (enemy.aiState === "seek") {
      updatePathing(enemy, dt);
      if (distance(enemy.x, enemy.y, player.x, player.y) < type.triggerRadius) {
        enemy.aiState = "fuse";
        enemy.aiTimer = type.fuseMs;
      }
    } else if (enemy.aiState === "fuse") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        const dmg = scaledEnemyDamage(enemy, type.explosionDamage);
        applyExplosionAt(enemy.x, enemy.y, dmg, enemy.id, type.explosionRadius, 1, true);
        if (distance(enemy.x, enemy.y, player.x, player.y) < type.explosionRadius + PLAYER_RADIUS) {
          damagePlayer(dmg, enemy.x, enemy.y, enemy);
        }
        enemy.hp = 0;
        killEnemy(enemy);
      }
    }
  }

  function behaviorShieldBearer(enemy, dt) {
    updatePathing(enemy, dt);
    applyContactDamage(enemy);
  }

  function applyPlayerKnockback(fromX, fromY, strength) {
    const dx = player.x - fromX, dy = player.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    moveWithCollision(player, (dx / len) * strength, (dy / len) * strength, PLAYER_RADIUS);
  }
  function spawnHealLine(x, y, tx, ty, color) {
    if (effects.length >= MAX_EFFECTS) return;
    effects.push({ kind: "line", x, y, tx, ty, color: color || "#7cbb5d", life: 260, maxLife: 260 });
  }

  // ---- support: Field Medic heals allies, Commander's aura is pulled by
  // activeAuraFor() elsewhere -- this handler just needs to exist for it. ----
  function behaviorSupport(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    updatePathing(enemy, dt);
    applyContactDamage(enemy);
    if (!type.healRadius) return;
    enemy.castTimer -= dt * 1000;
    if (enemy.castTimer > 0) return;
    enemy.castTimer = type.healIntervalMs;
    const radiusSquared = type.healRadius * type.healRadius;
    let healedAny = false;
    enemies.forEach((other) => {
      if (other === enemy || other.dead) return;
      const otherType = ENEMY_DB.TYPES[other.typeKey];
      if (otherType.isBoss || other.typeKey === enemy.typeKey) return; // never self, bosses, other medics
      if (other.hp >= other.maxHp) return;
      if (distanceSquared(enemy.x, enemy.y, other.x, other.y) > radiusSquared) return;
      const heal = Math.max(type.healFlat, other.maxHp * type.healPct);
      other.hp = Math.min(other.maxHp, other.hp + heal);
      spawnHealLine(enemy.x, enemy.y, other.x, other.y);
      healedAny = true;
    });
    if (healedAny) { spawnRingEffect(enemy.x, enemy.y, type.healRadius, "#7cbb5d"); playUpgradeSound(); }
  }

  // ---- sniper: hold range, laser-telegraph, fire, then reposition ----
  function behaviorSniper(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    const dist = distance(enemy.x, enemy.y, player.x, player.y);
    const los = hasLineOfSight(enemy.x, enemy.y, player.x, player.y);

    if (enemy.aiState === "laser") {
      if (!los) { enemy.aiState = "seek"; return; } // broken LOS cancels the shot
      enemy.facingAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
        const speed = scaledEnemyProjectileSpeed(enemy, type.projectileSpeed);
        enemyBullets.push({
          x: enemy.x + Math.cos(angle) * enemy.radius, y: enemy.y + Math.sin(angle) * enemy.radius,
          dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
          damage: effectiveEnemyDamage(enemy), radius: type.projectileRadius, ownerId: enemy.id,
        });
        playEnemyShoot();
        enemy.aiState = "reposition";
        enemy.aiTimer = type.repositionCooldownMs;
        enemy.lastFireAt = now;
      }
      return;
    }
    if (enemy.aiState === "reposition") {
      updatePathing(enemy, dt);
      applyContactDamage(enemy);
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) enemy.aiState = "seek";
      return;
    }
    if (dist < type.preferredRangeMin) {
      const step = steerToward(enemy, enemy.x - (player.x - enemy.x), enemy.y - (player.y - enemy.y));
      moveWithCollision(enemy, step.dx * dt, step.dy * dt, enemy.radius);
    } else if (dist > type.preferredRangeMax || !los) {
      updatePathing(enemy, dt);
    } else {
      enemy.facingAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    }
    if (los && dist <= type.preferredRangeMax + 60 && now - enemy.lastFireAt > scaledEnemyCooldown(enemy, type.fireCooldownMs)) {
      enemy.aiState = "laser";
      enemy.aiTimer = type.laserMs;
    }
    applyContactDamage(enemy);
  }

  // ---- areaCaster: Grenadier leads the player's movement, Storm Mage
  // (leadFactor 0) targets their current spot -- same handler, one number
  // of data difference. ----
  function behaviorAreaCaster(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    const dist = distance(enemy.x, enemy.y, player.x, player.y);
    const los = hasLineOfSight(enemy.x, enemy.y, player.x, player.y);

    if (enemy.aiState === "markerWait") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        spawnGroundHazard({
          x: enemy.targetX, y: enemy.targetY, radius: type.hazardRadius,
          damagePerTick: scaledEnemyDamage(enemy, type.hazardDamage), tickMs: type.hazardTickMs,
          warningMs: 0, durationMs: type.hazardMs, color: "#e2934a", kind: enemy.typeKey, ownerId: enemy.id,
        });
        enemy.aiState = "seek";
        enemy.lastCastAt = now;
        playExplosionSound();
      }
      applyContactDamage(enemy);
      return;
    }
    if (dist < type.preferredRangeMin) {
      const step = steerToward(enemy, enemy.x - (player.x - enemy.x), enemy.y - (player.y - enemy.y));
      moveWithCollision(enemy, step.dx * dt, step.dy * dt, enemy.radius);
    } else if (dist > type.preferredRangeMax || !los) {
      updatePathing(enemy, dt);
    } else {
      enemy.facingAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    }
    if (los && dist <= type.preferredRangeMax + 60 && now - enemy.lastCastAt > scaledEnemyCooldown(enemy, type.castCooldownMs)
        && countHazardsOfKind(enemy.typeKey) < type.maxActiveHazardsOfType) {
      enemy.targetX = clamp(player.x + playerVelX * 0.6 * type.leadFactor, 20, currentMap.worldW - 20);
      enemy.targetY = clamp(player.y + playerVelY * 0.6 * type.leadFactor, 20, currentMap.worldH - 20);
      enemy.aiState = "markerWait";
      enemy.aiTimer = type.markerMs;
    }
    applyContactDamage(enemy);
  }

  // ---- summoner: Hive spawns its own drones, Necromancer revives from
  // recentDeaths -- same handler, data decides which. ----
  function behaviorSummoner(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    updatePathing(enemy, dt);
    applyContactDamage(enemy);

    if (enemy.aiState === "ritual") {
      if (enemy.hp <= enemy.ritualStartHp - enemy.maxHp * type.ritualInterruptHpPct) {
        enemy.aiState = "seek";
        spawnImpactSpark(enemy.x, enemy.y, "#c1443b");
        return;
      }
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        const spot = enemy.ritualTarget;
        const revived = spawnEnemyAt(spot.typeKey, spot.x, spot.y);
        revived.hp = revived.maxHp * type.reviveHpPct;
        revived.countsForRound = false; revived.rewardCoins = false; revived.revived = true;
        enemy.summonedIds.push(revived.id);
        enemy.revivedCount = (enemy.revivedCount || 0) + 1;
        spawnRingEffect(spot.x, spot.y, 26, "#5b3a7a");
        enemy.aiState = "seek";
        enemy.lastCastAt = now;
      }
      return;
    }

    if (type.spawnsOwn) {
      enemy.summonedIds = enemy.summonedIds.filter((id) => enemies.some((e) => e.id === id && !e.dead));
      if (enemy.summonedIds.length >= type.maxActiveSpawns) return;
      if (now - enemy.lastCastAt < type.spawnIntervalMs) return;
      const spot = findSummonSpot(enemy.x, enemy.y);
      if (!spot) return;
      const child = spawnEnemyAt(type.spawnType, spot.x, spot.y);
      child.countsForRound = false; child.rewardCoins = false;
      enemy.summonedIds.push(child.id);
      enemy.lastCastAt = now;
    } else if (type.revives) {
      recentDeaths = recentDeaths.filter((d) => now - d.at <= MAX_RECENT_DEATH_AGE_MS);
      if ((enemy.revivedCount || 0) >= type.reviveMax) return;
      if (now - enemy.lastCastAt < scaledEnemyCooldown(enemy, type.castCooldownMs)) return;
      const spotIdx = recentDeaths.findIndex((d) => distanceSquared(d.x, d.y, enemy.x, enemy.y) <= type.reviveRangeSq && !collidesWithObstacles(d.x, d.y, 14, true));
      if (spotIdx === -1) return;
      const spot = recentDeaths[spotIdx];
      recentDeaths.splice(spotIdx, 1);
      enemy.ritualTarget = { x: spot.x, y: spot.y, typeKey: spot.typeKey };
      enemy.ritualStartHp = enemy.hp;
      enemy.aiState = "ritual";
      enemy.aiTimer = type.ritualMs;
    }
  }

  // ---- teleporter: Phase Hunter jumps toward the player's recent heading,
  // marking its destination first and dealing no damage mid-transition. ----
  function behaviorTeleporter(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    if (enemy.aiState === "warning") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        enemy.x = enemy.targetX; enemy.y = enemy.targetY;
        spawnRingEffect(enemy.x, enemy.y, enemy.radius + 10, "#9d5bb5");
        enemy.aiState = "cooldown";
        enemy.aiTimer = type.teleportCooldownMs;
      }
      return; // no contact damage while mid-transition
    }
    updatePathing(enemy, dt);
    applyContactDamage(enemy);
    if (enemy.aiState !== "cooldown") { enemy.aiState = "cooldown"; enemy.aiTimer = type.teleportCooldownMs; return; }
    enemy.aiTimer -= dt * 1000;
    if (enemy.aiTimer > 0) return;
    const backX = player.x - playerVelX * 0.4, backY = player.y - playerVelY * 0.4;
    const angle = Math.random() * Math.PI * 2;
    const tx = clamp(backX + Math.cos(angle) * type.teleportLeadDist, enemy.radius + 10, currentMap.worldW - enemy.radius - 10);
    const ty = clamp(backY + Math.sin(angle) * type.teleportLeadDist, enemy.radius + 10, currentMap.worldH - enemy.radius - 10);
    if (collidesWithObstacles(tx, ty, enemy.radius, true)) { enemy.aiTimer = 350; return; }
    enemy.targetX = tx; enemy.targetY = ty;
    enemy.aiState = "warning";
    enemy.aiTimer = type.teleportWarningMs;
  }

  // ---- siege: Saboteur prioritizes structures then plants a charge,
  // Siege Golem also lobs mortars -- one handler, data decides which parts
  // apply. Both fall back to normal melee when nothing structural is near. ----
  function behaviorSiege(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    if (enemy.aiState === "planting") {
      if (enemy.hp <= enemy.plantStartHp - enemy.maxHp * type.plantInterruptHpPct) {
        enemy.aiState = "seek";
        spawnImpactSpark(enemy.x, enemy.y, "#c1443b");
        return;
      }
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        const target = enemy.plantTarget;
        if (target && obstacles.includes(target)) {
          damageSandboxBlockByEnemy(target, scaledEnemyDamage(enemy, type.plantDamage));
          spawnRingEffect(target.x + target.width / 2, target.y + target.height / 2, type.plantRadius, "#c1443b");
          playExplosionSound();
        }
        enemy.aiState = "seek";
      }
      return;
    }
    if (enemy.aiState === "mortarWait") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        spawnGroundHazard({
          x: enemy.targetX, y: enemy.targetY, radius: type.mortarRadius,
          damagePerTick: scaledEnemyDamage(enemy, type.mortarDamage), tickMs: 400,
          warningMs: 0, durationMs: 450, color: "#a5713a", kind: "mortar", ownerId: enemy.id,
        });
        if (gameMode === "sandbox") {
          damageSandboxBlocksInRadius(enemy.targetX, enemy.targetY, type.mortarRadius, scaledEnemyDamage(enemy, type.mortarDamage));
        }
        enemy.aiState = "seek";
        enemy.lastCastAt = now;
        playExplosionSound();
      }
      applyContactDamage(enemy);
      return;
    }
    if (type.canPlant) {
      const near = obstaclesNear(enemy.x, enemy.y, 55).find((o) => o.kind === "block" &&
        distance(enemy.x, enemy.y, o.x + o.width / 2, o.y + o.height / 2) < 50);
      if (near) {
        enemy.plantTarget = near;
        enemy.plantStartHp = enemy.hp;
        enemy.aiState = "planting";
        enemy.aiTimer = type.plantMs;
        return;
      }
    }
    if (type.mortar) {
      const dist = distance(enemy.x, enemy.y, player.x, player.y);
      const los = hasLineOfSight(enemy.x, enemy.y, player.x, player.y);
      if (los && dist >= type.mortarRangeMin && dist <= type.mortarRangeMax && now - enemy.lastCastAt > scaledEnemyCooldown(enemy, type.mortarCooldownMs)) {
        enemy.targetX = player.x; enemy.targetY = player.y;
        enemy.aiState = "mortarWait";
        enemy.aiTimer = type.mortarMarkerMs;
        return;
      }
    }
    updatePathing(enemy, dt);
    applyContactDamage(enemy);
  }

  // ---- burrower: dives underground (immune, see damageEnemy), telegraphs
  // an emergence at the player's recent heading, then AoEs on surfacing. ----
  function behaviorBurrower(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    if (enemy.aiState === "burrowed") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        enemy.x = enemy.targetX; enemy.y = enemy.targetY;
        enemy.aiState = "warning";
        enemy.aiTimer = type.emergeWarningMs;
      }
      return;
    }
    if (enemy.aiState === "warning") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = "seek";
        enemy.lastCastAt = now;
        if (distance(enemy.x, enemy.y, player.x, player.y) < type.emergeRadius + PLAYER_RADIUS) {
          damagePlayer(effectiveEnemyDamage(enemy), enemy.x, enemy.y, enemy);
          applyPlayerKnockback(enemy.x, enemy.y, type.emergeKnockback);
        }
        spawnRingEffect(enemy.x, enemy.y, type.emergeRadius, "#6a5a3a");
        triggerShake(3, 200);
      }
      return;
    }
    updatePathing(enemy, dt);
    applyContactDamage(enemy);
    if (now - enemy.lastCastAt > scaledEnemyCooldown(enemy, type.burrowCooldownMs)) {
      const tx = clamp(player.x - playerVelX * 0.5, enemy.radius + 10, currentMap.worldW - enemy.radius - 10);
      const ty = clamp(player.y - playerVelY * 0.5, enemy.radius + 10, currentMap.worldH - enemy.radius - 10);
      enemy.targetX = tx; enemy.targetY = ty;
      enemy.aiState = "burrowed";
      enemy.aiTimer = type.burrowMs;
    }
  }

  // ---- shieldedHeavy: Juggernaut has an always-on frontal reduction plus
  // a periodic telegraphed slam; Reflector cycles a frontal reflect shield.
  // incomingDamageMultiplier() consumes frontDamageReduction/shieldActive. ----
  function behaviorShieldedHeavy(enemy, dt) {
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    updatePathing(enemy, dt);
    applyContactDamage(enemy);

    if (type.slamRadius) {
      if (enemy.aiState === "slamWarning") {
        enemy.aiTimer -= dt * 1000;
        if (enemy.aiTimer <= 0) {
          enemy.aiState = "seek";
          enemy.lastCastAt = now;
          if (distance(enemy.x, enemy.y, player.x, player.y) < type.slamRadius + PLAYER_RADIUS) {
            damagePlayer(scaledEnemyDamage(enemy, type.slamDamage), enemy.x, enemy.y, enemy);
            applyPlayerKnockback(enemy.x, enemy.y, type.slamKnockback);
          }
          spawnRingEffect(enemy.x, enemy.y, type.slamRadius, "#5a5f6a");
          triggerShake(4, 220);
        }
      } else if (now - enemy.lastCastAt > scaledEnemyCooldown(enemy, type.slamCooldownMs) &&
        distance(enemy.x, enemy.y, player.x, player.y) < type.slamRadius + 40) {
        enemy.aiState = "slamWarning";
        enemy.aiTimer = type.slamWarningMs;
      }
    }

    if (type.shieldCycleMs) {
      enemy.shieldCycleTimer -= dt * 1000;
      if (enemy.shieldActive) {
        if (enemy.shieldCycleTimer <= 0) { enemy.shieldActive = false; enemy.shieldCycleTimer = type.shieldCycleMs; }
      } else if (enemy.aiState === "shieldWarning") {
        if (enemy.shieldCycleTimer <= 0) { enemy.shieldActive = true; enemy.aiState = "seek"; enemy.shieldCycleTimer = type.shieldActiveMs; }
      } else if (enemy.shieldCycleTimer <= 0) {
        enemy.aiState = "shieldWarning";
        enemy.shieldCycleTimer = type.shieldWarningMs;
      }
    }
  }

  // ---- egg: stationary, destroyable like any enemy; hatches if it survives.
  function behaviorEgg(enemy) {
    if (now < enemy.hatchAt) return;
    const spot = { x: enemy.x, y: enemy.y };
    const childType = enemy.hatchChildType || "hatchling";
    killEnemy(enemy);
    const child = spawnEnemyAt(childType, spot.x, spot.y);
    child.countsForRound = false; child.rewardCoins = false;
  }

  // Below phase2HpPct exactly once: shorter cooldowns / bigger attacks per
  // boss data, plus a clear one-time visual/audio phase transition.
  function checkBossPhase2(enemy, type) {
    if (!type.phase2HpPct || enemy.bossPhase === 2) return;
    if (enemy.hp <= enemy.maxHp * type.phase2HpPct) {
      enemy.bossPhase = 2;
      spawnRingEffect(enemy.x, enemy.y, enemy.radius + 30, "#c1443b");
      triggerShake(6, 300);
      playBossSound();
      announce(`${type.label} enters phase 2`);
    }
  }
  // Shared telegraph -> dash -> contact-damage state machine, reused by
  // every boss's charge attack. Caller sets aiTimer to the telegraph
  // duration and chargeDX/DY to 0 before switching into this state; returns
  // true exactly once, on the frame the charge fully finishes.
  function bossRunCharge(enemy, type, dt) {
    if (enemy.aiTimer > 0 && enemy.chargeDX === 0 && enemy.chargeDY === 0) {
      enemy.aiTimer -= dt * 1000;
      enemy.facingAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
      if (enemy.aiTimer <= 0) {
        enemy.chargeDX = Math.cos(enemy.facingAngle);
        enemy.chargeDY = Math.sin(enemy.facingAngle);
        enemy.aiTimer = type.chargeDurationMs;
        playChargeSound();
      }
      return false;
    }
    enemy.aiTimer -= dt * 1000;
    moveWithCollision(enemy, enemy.chargeDX * type.chargeSpeed * dt, enemy.chargeDY * type.chargeSpeed * dt, enemy.radius);
    applyContactDamage(enemy);
    if (enemy.aiTimer <= 0) { enemy.chargeDX = 0; enemy.chargeDY = 0; return true; }
    return false;
  }
  function bossFireRadialVolley(enemy, type, count, baseSpeed) {
    const speed = scaledEnemyProjectileSpeed(enemy, baseSpeed);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      enemyBullets.push({ x: enemy.x, y: enemy.y, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, damage: effectiveEnemyDamage(enemy), radius: 6, ownerId: enemy.id });
    }
    playEnemyShoot();
    triggerShake(3, 200);
  }

  function bossWarden(enemy, type, dt) {
    checkBossPhase2(enemy, type);
    const cooldownMs = enemy.bossPhase === 2 ? type.attackCooldownMs * type.phase2CooldownMult : type.attackCooldownMs;
    if (enemy.aiState === "cooldown") {
      enemy.aiTimer -= dt * 1000;
      updatePathing(enemy, dt);
      applyContactDamage(enemy);
      if (enemy.aiTimer <= 0) {
        enemy.aiState = pickRandom(["radialVolley", "charge", "summon"]);
        enemy.aiTimer = 600; // matches the original Warden's fixed wind-up
        if (enemy.aiState === "charge") { enemy.chargeDX = 0; enemy.chargeDY = 0; }
      }
    } else if (enemy.aiState === "radialVolley") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        bossFireRadialVolley(enemy, type, type.radialVolleyCount + (enemy.bossPhase === 2 ? type.phase2VolleyBonus : 0), type.radialVolleySpeed);
        enemy.aiState = "cooldown";
        enemy.aiTimer = scaledEnemyCooldown(enemy, cooldownMs);
      }
    } else if (enemy.aiState === "charge") {
      if (bossRunCharge(enemy, type, dt)) { enemy.aiState = "cooldown"; enemy.aiTimer = scaledEnemyCooldown(enemy, cooldownMs); }
    } else if (enemy.aiState === "summon") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        for (let i = 0; i < type.summonCount; i++) {
          const spot = findSummonSpot(enemy.x, enemy.y);
          if (!spot) continue;
          const s = spawnEnemyAt(Math.random() < 0.5 ? "walker" : "runner", spot.x, spot.y);
          s.countsForRound = false; s.rewardCoins = false;
          enemy.summonedIds.push(s.id);
        }
        enemy.aiState = "cooldown";
        enemy.aiTimer = scaledEnemyCooldown(enemy, cooldownMs);
      }
    }
  }

  function bossBroodmother(enemy, type, dt) {
    if (enemy.aiState === "cooldown") {
      enemy.aiTimer -= dt * 1000;
      updatePathing(enemy, dt);
      applyContactDamage(enemy);
      if (enemy.aiTimer <= 0) {
        enemy.aiState = pickRandom(["eggs", "charge"]);
        if (enemy.aiState === "charge") { enemy.aiTimer = type.chargeTelegraphMs; enemy.chargeDX = 0; enemy.chargeDY = 0; }
        else enemy.aiTimer = 400;
      }
    } else if (enemy.aiState === "eggs") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        enemy.summonedIds = enemy.summonedIds.filter((id) => enemies.some((e) => e.id === id && !e.dead));
        for (let i = 0; i < type.eggCount && enemy.summonedIds.length < type.maxEggs; i++) {
          const spot = findSummonSpot(enemy.x, enemy.y);
          if (!spot) continue;
          const egg = spawnEnemyAt("egg", spot.x, spot.y);
          egg.countsForRound = false; egg.rewardCoins = false;
          egg.hatchStartAt = now; egg.hatchAt = now + type.eggHatchMs; egg.hatchChildType = type.eggChildType;
          enemy.summonedIds.push(egg.id);
        }
        enemy.aiState = "cooldown";
        enemy.aiTimer = scaledEnemyCooldown(enemy, type.attackCooldownMs);
      }
    } else if (enemy.aiState === "charge") {
      if (bossRunCharge(enemy, type, dt)) { enemy.aiState = "cooldown"; enemy.aiTimer = scaledEnemyCooldown(enemy, type.attackCooldownMs); }
    }
  }

  function bossIronColossus(enemy, type, dt) {
    if (enemy.aiState === "cooldown") {
      enemy.aiTimer -= dt * 1000;
      updatePathing(enemy, dt);
      applyContactDamage(enemy);
      if (enemy.aiTimer <= 0) {
        enemy.aiState = pickRandom(["slam", "charge", "volley"]);
        if (enemy.aiState === "charge") { enemy.aiTimer = type.chargeTelegraphMs; enemy.chargeDX = 0; enemy.chargeDY = 0; }
        else if (enemy.aiState === "slam") enemy.aiTimer = type.slamWarningMs;
        else enemy.aiTimer = 500;
      }
    } else if (enemy.aiState === "slam") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        if (distance(enemy.x, enemy.y, player.x, player.y) < type.slamRadius + PLAYER_RADIUS) {
          damagePlayer(scaledEnemyDamage(enemy, type.slamDamage), enemy.x, enemy.y, enemy);
          applyPlayerKnockback(enemy.x, enemy.y, 200);
        }
        spawnRingEffect(enemy.x, enemy.y, type.slamRadius, "#8d8a78");
        triggerShake(5, 240);
        enemy.aiState = "cooldown";
        enemy.aiTimer = scaledEnemyCooldown(enemy, type.attackCooldownMs);
      }
    } else if (enemy.aiState === "charge") {
      if (bossRunCharge(enemy, type, dt)) { enemy.aiState = "cooldown"; enemy.aiTimer = scaledEnemyCooldown(enemy, type.attackCooldownMs); }
    } else if (enemy.aiState === "volley") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        bossFireRadialVolley(enemy, type, type.radialVolleyCount, type.radialVolleySpeed);
        enemy.aiState = "cooldown";
        enemy.aiTimer = scaledEnemyCooldown(enemy, type.attackCooldownMs);
      }
    }
  }

  function bossStormQueen(enemy, type, dt) {
    checkBossPhase2(enemy, type);
    if (enemy.aiState === "cooldown") {
      enemy.aiTimer -= dt * 1000;
      updatePathing(enemy, dt);
      applyContactDamage(enemy);
      if (enemy.aiTimer <= 0) {
        enemy.aiState = pickRandom(["volley", "dash", "hazard"]);
        if (enemy.aiState === "dash") { enemy.aiTimer = 500; enemy.chargeDX = 0; enemy.chargeDY = 0; }
        else enemy.aiTimer = 450;
      }
    } else if (enemy.aiState === "volley") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        bossFireRadialVolley(enemy, type, type.radialVolleyCount, type.radialVolleySpeed);
        enemy.aiState = "cooldown";
        enemy.aiTimer = scaledEnemyCooldown(enemy, type.attackCooldownMs);
      }
    } else if (enemy.aiState === "dash") {
      if (enemy.aiTimer > 0 && enemy.chargeDX === 0 && enemy.chargeDY === 0) {
        enemy.aiTimer -= dt * 1000;
        enemy.facingAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
        if (enemy.aiTimer <= 0) {
          enemy.chargeDX = Math.cos(enemy.facingAngle); enemy.chargeDY = Math.sin(enemy.facingAngle);
          enemy.aiTimer = type.dashMs;
        }
      } else {
        enemy.aiTimer -= dt * 1000;
        moveWithCollision(enemy, enemy.chargeDX * type.dashSpeed * dt, enemy.chargeDY * type.dashSpeed * dt, enemy.radius);
        applyContactDamage(enemy);
        if (enemy.aiTimer <= 0) {
          enemy.chargeDX = 0; enemy.chargeDY = 0;
          enemy.aiState = "cooldown";
          enemy.aiTimer = scaledEnemyCooldown(enemy, type.dashCooldownMs);
        }
      }
    } else if (enemy.aiState === "hazard") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        const wanted = enemy.bossPhase === 2 ? 2 : 1;
        for (let i = 0; i < wanted && countHazardsOfKind("stormQueen") < type.maxActiveHazards; i++) {
          const angle = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 120;
          spawnGroundHazard({
            x: clamp(player.x + Math.cos(angle) * dist, 20, currentMap.worldW - 20),
            y: clamp(player.y + Math.sin(angle) * dist, 20, currentMap.worldH - 20),
            radius: type.hazardRadius, damagePerTick: scaledEnemyDamage(enemy, type.hazardDamage),
            tickMs: type.hazardTickMs, warningMs: 600, durationMs: type.hazardMs,
            color: "#5b7ac9", kind: "stormQueen", ownerId: enemy.id,
          });
        }
        enemy.aiState = "cooldown";
        enemy.aiTimer = scaledEnemyCooldown(enemy, type.attackCooldownMs);
      }
    }
  }

  function bossVoidReaper(enemy, type, dt) {
    checkBossPhase2(enemy, type);
    if (enemy.aiState === "cooldown") {
      enemy.aiTimer -= dt * 1000;
      updatePathing(enemy, dt);
      applyContactDamage(enemy);
      if (enemy.aiTimer <= 0) { enemy.aiState = "fracture"; enemy.aiTimer = 500; }
    } else if (enemy.aiState === "fracture") {
      enemy.aiTimer -= dt * 1000;
      if (enemy.aiTimer <= 0) {
        const wanted = type.fractureCount + (enemy.bossPhase === 2 ? type.phase2ExtraFractures : 0);
        for (let i = 0; i < wanted && countHazardsOfKind("voidReaper") < 8; i++) {
          const angle = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 200;
          spawnGroundHazard({
            x: clamp(player.x + Math.cos(angle) * dist, 20, currentMap.worldW - 20),
            y: clamp(player.y + Math.sin(angle) * dist, 20, currentMap.worldH - 20),
            radius: type.fractureRadius, damagePerTick: scaledEnemyDamage(enemy, type.fractureDamage),
            tickMs: 500, warningMs: 700, durationMs: type.fractureMs,
            color: "#9d5bb5", kind: "voidReaper", ownerId: enemy.id,
          });
        }
        enemy.aiState = "cooldown";
        enemy.aiTimer = scaledEnemyCooldown(enemy, type.attackCooldownMs);
      }
    }
  }

  const BOSS_ATTACKS = {
    warden: bossWarden, broodmother: bossBroodmother, ironColossus: bossIronColossus,
    stormQueen: bossStormQueen, voidReaper: bossVoidReaper,
  };
  // Dispatches by bossKey rather than one big branch per boss -- each boss
  // still gets its own focused attack function (see BOSS_ATTACKS) since
  // bosses are deliberately unique set-pieces, but they all share the
  // charge/volley/hazard/summon primitives above instead of reimplementing
  // movement, telegraphs or damage from scratch.
  function behaviorBoss(enemy, dt) {
    if (now < enemy.stunUntil) return;
    const type = ENEMY_DB.TYPES[enemy.typeKey];
    const handler = BOSS_ATTACKS[type.bossKey] || bossWarden;
    handler(enemy, type, dt);
  }

  // Finds a nearby free, walkable, player-reachable spot for a Warden
  // summon -- never places a summoned enemy inside an obstacle or in an
  // isolated pocket of the map.
  function findSummonSpot(originX, originY) {
    const playerCell = worldToGrid(player.x, player.y);
    const playerComp = componentAt(playerCell.gx, playerCell.gy);
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 50 + Math.random() * 60;
      const sx = clamp(originX + Math.cos(angle) * dist, 30, currentMap.worldW - 30);
      const sy = clamp(originY + Math.sin(angle) * dist, 30, currentMap.worldH - 30);
      if (collidesWithObstacles(sx, sy, 9 + 6, true)) continue;
      const g = worldToGrid(sx, sy);
      if (!isWalkable(g.gx, g.gy)) continue;
      if (playerComp !== -1 && componentAt(g.gx, g.gy) !== playerComp) continue;
      return { x: sx, y: sy };
    }
    return null;
  }

  const BEHAVIORS = {
    chase: behaviorChase, ranged: behaviorRanged, charger: behaviorCharger,
    bomber: behaviorBomber, shieldBearer: behaviorShieldBearer, boss: behaviorBoss,
    support: behaviorSupport, sniper: behaviorSniper, areaCaster: behaviorAreaCaster,
    summoner: behaviorSummoner, teleporter: behaviorTeleporter, siege: behaviorSiege,
    burrower: behaviorBurrower, shieldedHeavy: behaviorShieldedHeavy, egg: behaviorEgg,
  };

  // ========================================================================
  // UPDATE
  // ========================================================================
  function updateMovement(delta) {
    let dx = 0, dy = 0;
    let keyboardActive = false;
    if (moveInput.up) { dy -= 1; keyboardActive = true; }
    if (moveInput.down) { dy += 1; keyboardActive = true; }
    if (moveInput.left) { dx -= 1; keyboardActive = true; }
    if (moveInput.right) { dx += 1; keyboardActive = true; }
    // Left joystick feeds an eased-magnitude vector into the same dx/dy --
    // keyboard and touch can be combined, and the shared normalize below
    // still guarantees diagonal movement isn't faster.
    dx += joyMoveX; dy += joyMoveY;
    const len = Math.hypot(dx, dy);
    const moving = len > 0.001;
    if (moving) {
      dx /= len; dy /= len;
      // Keyboard always moves at full speed; joystick-only input scales
      // speed by how far the stick is pushed (analog feel).
      const speedScale = keyboardActive ? 1 : clamp(Math.hypot(joyMoveX, joyMoveY), 0, 1);
      const speed = effectiveMoveSpeed() * speedScale;
      moveWithCollision(player, dx * speed * (delta / 1000), dy * speed * (delta / 1000), PLAYER_RADIUS);
      player.walkPhase += delta * 0.012;
      if (globalUpgrades.gunRunnerTaken) gunRunnerMeter = Math.min(GUN_RUNNER_METER_MAX, gunRunnerMeter + delta);
      fortressStillTimer = 0;
      fortressActive = false;
      // Consumed by Grenadier/Storm Mage to lead their throw toward where
      // the player is heading, not just where they stand right now.
      playerVelX = dx * speed; playerVelY = dy * speed;
    } else if (globalUpgrades.fortressTaken) {
      fortressStillTimer += delta;
      fortressActive = fortressStillTimer >= FORTRESS_STILL_MS;
      playerVelX = 0; playerVelY = 0;
    } else {
      playerVelX = 0; playerVelY = 0;
    }
    if (globalUpgrades.gunRunnerTaken && gunRunnerMeter >= GUN_RUNNER_METER_MAX) {
      gunRunnerMeter = 0;
      gunRunnerBoostUntil = now + GUN_RUNNER_BOOST_MS;
      announce("Gun Runner activated");
    }
    player.aimAngle = aimInputMethod === "joystick"
      ? joyAimAngle
      : Math.atan2(mouseWorldY - player.y, mouseWorldX - player.x);
    if (playerRecoil > 0) playerRecoil = Math.max(0, playerRecoil - delta * 0.02);
  }

  function updateShooting() {
    if (!firing) return;
    const fireState = weaponFireState[currentWeaponKey];
    if (now >= fireState.nextFireTime) {
      fireWeapon();
      fireState.nextFireTime = now + getEffectiveWeaponStats(currentWeaponKey).cooldownMs;
    }
  }

  function firstBulletObstacleHit(b, fromX, fromY) {
    const radius = b.radius || BULLET_RADIUS;
    const midX = (fromX + b.x) / 2, midY = (fromY + b.y) / 2;
    const searchRadius = distance(fromX, fromY, b.x, b.y) / 2 + radius;
    const near = obstaclesNear(midX, midY, searchRadius);
    let closest = null;
    for (const obstacle of near) {
      if (b.lastObstacleId === obstacle.id && circleIntersectsAABB(fromX, fromY, radius, obstacle)) continue;
      const hit = segmentAABBHit(fromX, fromY, b.x, b.y, obstacle, radius);
      if (hit && (!closest || hit.t < closest.t)) closest = { obstacle, ...hit };
    }
    return closest;
  }

  function bounceBulletFromObstacle(b, collision, fromX, fromY) {
    let nx = collision.normalX, ny = collision.normalY;
    if (nx === 0 && ny === 0) {
      if (Math.abs(b.dx) >= Math.abs(b.dy)) nx = b.dx > 0 ? -1 : 1;
      else ny = b.dy > 0 ? -1 : 1;
    }
    const travelX = b.x - fromX, travelY = b.y - fromY;
    const hitT = Math.max(0, collision.t - 0.001);
    b.x = fromX + travelX * hitT + nx * 0.5;
    b.y = fromY + travelY * hitT + ny * 0.5;
    const dot = b.dx * nx + b.dy * ny;
    b.dx -= 2 * dot * nx;
    b.dy -= 2 * dot * ny;
    b.bouncesRemaining--;
    b.lastObstacleId = collision.obstacle.id;
  }

  function updateBullets(delta) {
    const dt = delta / 1000;
    bullets = bullets.filter((b) => {
      const fromX = b.x, fromY = b.y;
      b.x += b.dx * dt;
      b.y += b.dy * dt;

      let bounced = false;
      if (b.x < 0 || b.x > currentMap.worldW) {
        if (b.bouncesRemaining > 0) { b.dx = -b.dx; b.x = clamp(b.x, 0, currentMap.worldW); b.bouncesRemaining--; bounced = true; }
        else return false;
      }
      if (b.y < 0 || b.y > currentMap.worldH) {
        if (b.bouncesRemaining > 0) { b.dy = -b.dy; b.y = clamp(b.y, 0, currentMap.worldH); b.bouncesRemaining--; bounced = true; }
        else return false;
      }
      if (bounced) return true;

      const obstacleCollision = firstBulletObstacleHit(b, fromX, fromY);
      if (obstacleCollision) {
        const hitObstacle = obstacleCollision.obstacle;
        const impactX = fromX + (b.x - fromX) * obstacleCollision.t;
        const impactY = fromY + (b.y - fromY) * obstacleCollision.t;
        spawnImpactSpark(impactX, impactY, "#9fb06c");
        if (hitObstacle.type === "wall") {
          if (b.bouncesRemaining <= 0) return false;
          bounceBulletFromObstacle(b, obstacleCollision, fromX, fromY);
          return true;
        }
        damageObstacle(hitObstacle, b.damage);
        if (b.obstaclePierce > 0) {
          b.obstaclePierce--;
          b.lastObstacleId = hitObstacle.id;
        } else {
          return false;
        }
      }

      for (const enemy of enemies) {
        if (enemy.dead || b.hitSet.has(enemy.id)) continue;
        const hitRadius = enemy.radius + BULLET_RADIUS;
        if (segmentPointDistanceSquared(fromX, fromY, b.x, b.y, enemy.x, enemy.y) < hitRadius * hitRadius) {
          b.hitSet.add(enemy.id);
          resolveBulletHit(b, enemy);
          b.hitsRemaining -= 1;
          if (b.hitsRemaining <= 0) return false;
        }
      }
      return true;
    });

    enemyBullets = enemyBullets.filter((b) => {
      const fromX = b.x, fromY = b.y;
      b.x += b.dx * dt;
      b.y += b.dy * dt;
      if (b.x < -20 || b.x > currentMap.worldW + 20 || b.y < -20 || b.y > currentMap.worldH + 20) return false;
      const obstacleCollision = firstBulletObstacleHit(b, fromX, fromY);
      if (obstacleCollision) {
        const impactX = fromX + (b.x - fromX) * obstacleCollision.t;
        const impactY = fromY + (b.y - fromY) * obstacleCollision.t;
        spawnImpactSpark(impactX, impactY, "#c1443b");
        return false;
      }
      const hitRadius = (b.radius || 5) + PLAYER_RADIUS;
      if (segmentPointDistanceSquared(fromX, fromY, b.x, b.y, player.x, player.y) < hitRadius * hitRadius) {
        const owner = b.ownerId === undefined ? null : enemies.find((e) => e.id === b.ownerId) || null;
        damagePlayer(b.damage, b.x, b.y, owner);
        spawnImpactSpark(b.x, b.y, "#c1443b");
        return false;
      }
      return true;
    });
  }

  function updateEnemies(delta) {
    const dt = delta / 1000;
    pathfindsThisFrame = 0;
    enemies.forEach((enemy) => {
      if (enemy.dead || now < enemy.spawnUntil) return;
      if (Math.abs(enemy.knockbackX) > 0.5 || Math.abs(enemy.knockbackY) > 0.5) {
        moveWithCollision(enemy, enemy.knockbackX * dt, enemy.knockbackY * dt, enemy.radius);
        enemy.knockbackX *= 0.85; enemy.knockbackY *= 0.85;
      }
      enemy.walkPhase += delta * 0.01 * (enemy.speed / 45);
      // Recomputed fresh every frame (never persisted into base stats) so
      // walking out of a Commander's aura removes the buff immediately and
      // it can never accumulate/stack.
      const aura = activeAuraFor(enemy);
      enemy.auraSpeedMult = aura ? aura.speedMult : 1;
      enemy.auraDamageMult = aura ? aura.damageMult : 1;
      enemy.auraCooldownMult = aura ? aura.cooldownMult : 1;
      const handler = BEHAVIORS[enemy.behavior] || behaviorChase;
      handler(enemy, dt);
    });
  }

  function updateParticles(delta) {
    particles = particles.filter((p) => { p.x += p.vx * (delta / 1000); p.y += p.vy * (delta / 1000); p.life -= delta; return p.life > 0; });
    effects = effects.filter((e) => { e.life -= delta; return e.life > 0; });
    damageNumbers = damageNumbers.filter((d) => { d.y -= delta * 0.03; d.life -= delta; return d.life > 0; });
  }

  function updateRegen(delta) {
    if (globalUpgrades.regenLevel <= 0) return;
    regenTimer += delta;
    while (regenTimer >= REGEN_INTERVAL_MS) {
      regenTimer -= REGEN_INTERVAL_MS;
      if (player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + Math.round(globalUpgrades.regenLevel * REGEN_HP_PER_LEVEL_MULT)); refreshSidePanel(); }
    }
  }

  function updateDrones(delta) {
    const wantedCount = globalUpgrades.droneLevel > 0 ? (globalUpgrades.droneCommanderTaken ? 2 : 1) : 0;
    while (drones.length < wantedCount) drones.push({ x: player.x - 16, y: player.y - 16, nextFireTime: 0, offset: drones.length });
    if (drones.length > wantedCount) drones.length = wantedCount;

    drones.forEach((drone) => {
      const angle = (drone.offset / Math.max(1, wantedCount)) * Math.PI * 2 + now * 0.0006;
      const targetX = player.x + Math.cos(angle) * 22 - 16;
      const targetY = player.y + Math.sin(angle) * 22 - 16;
      const t = Math.min(1, delta / 180);
      drone.x += (targetX - drone.x) * t;
      drone.y += (targetY - drone.y) * t;

      if (now >= drone.nextFireTime) {
        const target = findNearestEnemy(drone.x, drone.y);
        if (target) {
          const shots = globalUpgrades.droneCommanderTaken ? 2 : 1;
          const dmg = DRONE_BASE_DAMAGE + DRONE_DAMAGE_PER_LEVEL * (globalUpgrades.droneLevel - 1);
          for (let i = 0; i < shots; i++) {
            const spreadAngle = Math.atan2(target.y - drone.y, target.x - drone.x) + (i - (shots - 1) / 2) * 0.15;
            spawnBullet(drone.x, drone.y, spreadAngle, DRONE_BULLET_SPEED, dmg, 0, false, 0);
          }
          drone.nextFireTime = now + DRONE_FIRE_INTERVAL_MS;
        } else {
          drone.nextFireTime = now + 250;
        }
      }
    });
  }

  function findNearestEnemy(x, y) {
    let best = null, bestDistanceSquared = Infinity;
    enemies.forEach((enemy) => {
      if (enemy.dead) return;
      const candidateDistanceSquared = distanceSquared(x, y, enemy.x, enemy.y);
      if (candidateDistanceSquared < bestDistanceSquared) {
        bestDistanceSquared = candidateDistanceSquared;
        best = enemy;
      }
    });
    return best;
  }

  function updateBossBar() {
    if (boss) {
      bossBarEl.hidden = false;
      bossBarLabelEl.textContent = ENEMY_DB.TYPES[boss.typeKey].label.toUpperCase();
      bossBarFillEl.style.width = `${clamp((boss.hp / boss.maxHp) * 100, 0, 100)}%`;
    } else {
      bossBarEl.hidden = true;
    }
  }

  // Only called while !isWorldFrozen() (see loop()) -- quick-craft and the
  // hotbar are non-modal and never reach here to freeze anything; they just
  // render inventory/tool/selection state on top of a running game.
  function update(delta) {
    ensureNavComponentsFresh();
    updateMovement(delta);
    updateShooting();
    updateBullets(delta);
    updateEnemies(delta);
    updateGroundHazards();
    updateParticles(delta);
    if (gameMode === "sandbox") {
      updateSandboxDirector(delta);
      updateSandboxHarvest(delta);
      updateSandboxStructures(delta);
    } else {
      updateDirector(delta);
      checkRoundComplete();
    }
    updateRegen(delta);
    updateDrones(delta);
    updateBossBar();
  }

  // ========================================================================
  // DRAW
  // ========================================================================
  function visibleBounds() {
    return { x0: camera.x - 40, y0: camera.y - 40, x1: camera.x + viewportW + 40, y1: camera.y + viewportH + 40 };
  }

  function drawFloor() {
    const b = visibleBounds();
    const cell = 60;
    if (gameMode === "sandbox") drawSandboxRegionFloor(b);
    else {
      ctx2d.fillStyle = currentMap.theme.floorA;
      ctx2d.fillRect(0, 0, viewportW, viewportH);
    }
    ctx2d.fillStyle = "rgba(0,0,0,0.05)";
    const startX = Math.floor(b.x0 / cell) * cell, startY = Math.floor(b.y0 / cell) * cell;
    for (let wy = startY; wy < b.y1; wy += cell) {
      for (let wx = startX; wx < b.x1; wx += cell) {
        if (((wx / cell) + (wy / cell)) % 2 === 0) continue;
        const s = worldToScreen(wx, wy);
        ctx2d.fillRect(s.x, s.y, cell, cell);
      }
    }
  }

  function drawSandboxRegionFloor(b) {
    SANDBOX_DB.regions.forEach((r) => {
      if (r.x + r.width < b.x0 || r.x > b.x1 || r.y + r.height < b.y0 || r.y > b.y1) return;
      const clampedX = Math.max(r.x, b.x0), clampedY = Math.max(r.y, b.y0);
      const s = worldToScreen(clampedX, clampedY);
      const w = Math.min(r.x + r.width, b.x1) - clampedX, h = Math.min(r.y + r.height, b.y1) - clampedY;
      ctx2d.fillStyle = r.floorColor;
      ctx2d.fillRect(s.x, s.y, w, h);
    });
    ctx2d.strokeStyle = "rgba(239,231,216,0.3)";
    ctx2d.setLineDash([8, 6]);
    ctx2d.lineWidth = 2;
    ctx2d.font = "700 13px " + getComputedStyle(document.documentElement).getPropertyValue("--font-display");
    ctx2d.textAlign = "left";
    SANDBOX_DB.regions.forEach((r) => {
      const s = worldToScreen(r.x, r.y);
      ctx2d.strokeRect(s.x, s.y, r.width, r.height);
      if (s.x + 14 > -80 && s.x < viewportW && s.y + 20 > 0 && s.y < viewportH) {
        ctx2d.fillStyle = "rgba(46,59,29,0.55)";
        ctx2d.fillRect(s.x + 10, s.y + 10, r.name.length * 8 + 12, 20);
        ctx2d.fillStyle = "#efe7d8";
        ctx2d.fillText(r.name.toUpperCase(), s.x + 16, s.y + 25);
      }
    });
    ctx2d.setLineDash([]);
  }

  // Single spatial-rect query + one pass, dispatched by kind -- replaces
  // three separate full-array scans (map obstacles / resources / blocks)
  // with one obstaclesInRect() lookup against the obstacle spatial index.
  function drawObstacles() {
    const b = visibleBounds();
    obstaclesInRect(b.x0 - 20, b.y0 - 20, b.x1 + 20, b.y1 + 20).forEach((o) => {
      if (o.kind === "resource") drawSandboxResourceShape(o);
      else if (o.kind === "block") drawSandboxBlockShape(o);
      else drawMapObstacleShape(o);
    });
  }

  function drawMapObstacleShape(o) {
    const s = worldToScreen(o.x, o.y);
    if (o.type === "wall") {
      ctx2d.fillStyle = "#26301a";
    } else if (o.type === "crate") {
      const dmgRatio = o.hp / o.maxHp;
      ctx2d.fillStyle = dmgRatio > 0.5 ? "#5c6e46" : dmgRatio > 0.2 ? "#4a5a38" : "#3a4a2c";
    } else {
      ctx2d.fillStyle = "#455334";
    }
    ctx2d.fillRect(s.x, s.y, o.width, o.height);
    if (o.destructible && o.hp < o.maxHp) {
      ctx2d.strokeStyle = "rgba(46,59,29,0.5)";
      ctx2d.lineWidth = 1;
      const cracks = Math.floor((1 - o.hp / o.maxHp) * 3);
      for (let i = 0; i < cracks; i++) {
        ctx2d.beginPath();
        ctx2d.moveTo(s.x + o.width * 0.2 + i * 6, s.y);
        ctx2d.lineTo(s.x + o.width * 0.5, s.y + o.height * 0.6);
        ctx2d.stroke();
      }
    }
    ctx2d.strokeStyle = "rgba(239,231,216,0.15)";
    ctx2d.lineWidth = 1;
    ctx2d.strokeRect(s.x + 0.5, s.y + 0.5, o.width - 1, o.height - 1);
  }

  function drawSandboxResourceShape(o) {
    const s = worldToScreen(o.x + o.width / 2, o.y + o.height / 2);
    const hit = now < o.hitFxUntil;
    const shakeAmount = prefersReducedMotion() ? 0.6 : 2.2;
    const shake = hit ? Math.sin(now * 0.09) * shakeAmount : 0;
    ctx2d.save();
    ctx2d.translate(shake, 0);
    if (o.resourceKey === "tree") {
      ctx2d.fillStyle = "#4a3323";
      ctx2d.fillRect(s.x - 2, s.y + 2, 4, 10);
      ctx2d.fillStyle = "#6b8a45";
      ctx2d.beginPath();
      ctx2d.moveTo(s.x, s.y - 14); ctx2d.lineTo(s.x - 10, s.y + 4); ctx2d.lineTo(s.x + 10, s.y + 4);
      ctx2d.closePath(); ctx2d.fill();
    } else if (o.resourceKey === "stone") {
      ctx2d.fillStyle = "#8d8a78";
      ctx2d.beginPath();
      ctx2d.moveTo(s.x - 11, s.y + 8); ctx2d.lineTo(s.x - 7, s.y - 8); ctx2d.lineTo(s.x + 4, s.y - 10);
      ctx2d.lineTo(s.x + 12, s.y - 1); ctx2d.lineTo(s.x + 8, s.y + 9); ctx2d.closePath(); ctx2d.fill();
      if (o.hp < o.maxHp) {
        ctx2d.strokeStyle = "rgba(46,59,29,0.5)"; ctx2d.lineWidth = 1;
        ctx2d.beginPath(); ctx2d.moveTo(s.x - 2, s.y - 6); ctx2d.lineTo(s.x + 1, s.y + 3); ctx2d.stroke();
      }
    } else {
      const pulse = 1 + Math.sin(now * 0.004 + o.id) * 0.06;
      ctx2d.fillStyle = "#6f8fae";
      ctx2d.beginPath();
      ctx2d.moveTo(s.x, s.y - 11 * pulse); ctx2d.lineTo(s.x + 9 * pulse, s.y); ctx2d.lineTo(s.x, s.y + 11 * pulse); ctx2d.lineTo(s.x - 9 * pulse, s.y);
      ctx2d.closePath(); ctx2d.fill();
      ctx2d.fillStyle = "#c8d8e6";
      ctx2d.beginPath(); ctx2d.arc(s.x - 2, s.y - 2, 2, 0, Math.PI * 2); ctx2d.fill();
    }
    ctx2d.restore();
    if (harvestTarget === o) {
      const pct = clamp(harvestProgressMs / sandboxHarvestMsFor(o.resourceKey), 0, 1);
      ctx2d.strokeStyle = "rgba(46,59,29,0.5)";
      ctx2d.lineWidth = 1.4;
      ctx2d.beginPath(); ctx2d.arc(s.x, s.y, 15, 0, Math.PI * 2); ctx2d.stroke();
      ctx2d.strokeStyle = "#e2934a";
      ctx2d.beginPath(); ctx2d.arc(s.x, s.y, 15, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); ctx2d.stroke();
    }
  }

  function drawSandboxBlockShape(o) {
    const hit = now < o.hitFxUntil;
    const shakeAmount = prefersReducedMotion() ? 0.5 : 1.8;
    const shake = hit ? Math.sin(now * 0.09) * shakeAmount : 0;
    const s = worldToScreen(o.x + shake, o.y);
    const bt = SANDBOX_DB.blockTypes[o.blockKey];
    ctx2d.fillStyle = bt.color;
    ctx2d.fillRect(s.x, s.y, o.width, o.height);
    if (o.blockKey === "campfire") {
      const cx = s.x + o.width / 2, cy = s.y + o.height / 2;
      ctx2d.strokeStyle = "#5f3b25";
      ctx2d.lineWidth = 4;
      ctx2d.beginPath();
      ctx2d.moveTo(cx - 9, cy + 8); ctx2d.lineTo(cx + 9, cy - 2);
      ctx2d.moveTo(cx + 9, cy + 8); ctx2d.lineTo(cx - 9, cy - 2);
      ctx2d.stroke();
      const flicker = prefersReducedMotion() ? 0 : Math.sin(now * 0.012) * 2;
      ctx2d.fillStyle = "#f4e9c9";
      ctx2d.beginPath();
      ctx2d.moveTo(cx, cy - 13 - flicker);
      ctx2d.lineTo(cx + 7, cy + 6);
      ctx2d.lineTo(cx - 7, cy + 6);
      ctx2d.closePath();
      ctx2d.fill();
    } else if (o.blockKey === "spikeTrap") {
      ctx2d.fillStyle = "#efe7d8";
      for (let i = 0; i < 4; i++) {
        const x = s.x + 6 + i * 9;
        ctx2d.beginPath();
        ctx2d.moveTo(x, s.y + 31);
        ctx2d.lineTo(x + 5, s.y + 8);
        ctx2d.lineTo(x + 9, s.y + 31);
        ctx2d.closePath();
        ctx2d.fill();
      }
    }
    if (o.hp < o.maxHp) {
      ctx2d.strokeStyle = "rgba(46,59,29,0.6)";
      ctx2d.lineWidth = 1;
      const cracks = Math.floor((1 - o.hp / o.maxHp) * 3);
      for (let i = 0; i < cracks; i++) {
        ctx2d.beginPath();
        ctx2d.moveTo(s.x + o.width * 0.2 + i * 8, s.y);
        ctx2d.lineTo(s.x + o.width * 0.5, s.y + o.height * 0.7);
        ctx2d.stroke();
      }
    }
    ctx2d.strokeStyle = "rgba(239,231,216,0.2)";
    ctx2d.lineWidth = 1;
    ctx2d.strokeRect(s.x + 0.5, s.y + 0.5, o.width - 1, o.height - 1);
  }

  function drawBuildPreview() {
    if (!buildMode || !selectedBlockType) return;
    const fp = blockFootprintAt(mouseWorldX, mouseWorldY, selectedBlockType);
    const ok = previewPlacementOk(fp);
    const s = worldToScreen(fp.x, fp.y);
    ctx2d.fillStyle = ok ? "rgba(124,187,93,0.4)" : "rgba(193,68,59,0.4)";
    ctx2d.fillRect(s.x, s.y, fp.width, fp.height);
    ctx2d.strokeStyle = ok ? "#7cbb5d" : "#c1443b";
    ctx2d.lineWidth = 2;
    ctx2d.strokeRect(s.x + 1, s.y + 1, fp.width - 2, fp.height - 2);
  }

  function drawParticles() {
    particles.forEach((p) => {
      const s = worldToScreen(p.x, p.y);
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx2d.fillStyle = p.kind === "dust" ? `rgba(159,176,108,${alpha.toFixed(2)})` : `rgba(46,59,29,${alpha.toFixed(2)})`;
      ctx2d.fillRect(s.x - p.size / 2, s.y - p.size / 2, p.size, p.size);
    });
  }

  function drawEffects() {
    effects.forEach((e) => {
      const s = worldToScreen(e.x, e.y);
      const t = 1 - Math.max(0, e.life / e.maxLife);
      const alpha = Math.max(0, e.life / e.maxLife);
      if (e.kind === "ring") {
        const r = e.maxRadius * (0.3 + 0.7 * t);
        ctx2d.strokeStyle = e.color;
        ctx2d.globalAlpha = alpha;
        ctx2d.lineWidth = 2;
        ctx2d.beginPath();
        ctx2d.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx2d.stroke();
        ctx2d.globalAlpha = 1;
      } else if (e.kind === "flash") {
        ctx2d.fillStyle = "#f4e9c9";
        ctx2d.globalAlpha = alpha;
        ctx2d.beginPath();
        ctx2d.arc(s.x, s.y, 7, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.globalAlpha = 1;
      } else if (e.kind === "spark") {
        ctx2d.fillStyle = e.color;
        ctx2d.globalAlpha = alpha;
        ctx2d.beginPath();
        ctx2d.arc(s.x, s.y, 3, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.globalAlpha = 1;
      } else if (e.kind === "line") {
        const ts = worldToScreen(e.tx, e.ty);
        ctx2d.strokeStyle = e.color;
        ctx2d.globalAlpha = alpha * 0.8;
        ctx2d.lineWidth = 1.4;
        ctx2d.beginPath();
        ctx2d.moveTo(s.x, s.y);
        ctx2d.lineTo(ts.x, ts.y);
        ctx2d.stroke();
        ctx2d.globalAlpha = 1;
      }
    });
  }

  function drawDamageNumbers() {
    ctx2d.font = "bold 11px " + getComputedStyle(document.documentElement).getPropertyValue("--font-display");
    ctx2d.textAlign = "center";
    damageNumbers.forEach((d) => {
      const s = worldToScreen(d.x, d.y);
      ctx2d.globalAlpha = Math.max(0, d.life / d.maxLife);
      ctx2d.fillStyle = d.color;
      ctx2d.fillText(d.text, s.x, s.y);
      ctx2d.globalAlpha = 1;
    });
  }

  function drawShapeAt(s, r, shape, telegraph) {
    ctx2d.beginPath();
    if (shape === "square") { ctx2d.rect(s.x - r, s.y - r, r * 2, r * 2); }
    else if (shape === "triangle") { ctx2d.moveTo(s.x, s.y - r); ctx2d.lineTo(s.x + r, s.y + r); ctx2d.lineTo(s.x - r, s.y + r); ctx2d.closePath(); }
    else if (shape === "diamond") { ctx2d.moveTo(s.x, s.y - r); ctx2d.lineTo(s.x + r, s.y); ctx2d.lineTo(s.x, s.y + r); ctx2d.lineTo(s.x - r, s.y); ctx2d.closePath(); }
    else if (shape === "chevron") { ctx2d.moveTo(s.x, s.y - r); ctx2d.lineTo(s.x + r, s.y + r * 0.6); ctx2d.lineTo(s.x, s.y + r * 0.1); ctx2d.lineTo(s.x - r, s.y + r * 0.6); ctx2d.closePath(); }
    else if (shape === "circle") { ctx2d.arc(s.x, s.y, r, 0, Math.PI * 2); }
    else if (shape === "shield") { ctx2d.moveTo(s.x, s.y - r); ctx2d.lineTo(s.x + r, s.y - r * 0.3); ctx2d.lineTo(s.x + r * 0.6, s.y + r); ctx2d.lineTo(s.x - r * 0.6, s.y + r); ctx2d.lineTo(s.x - r, s.y - r * 0.3); ctx2d.closePath(); }
    else if (shape === "pentagon" || shape === "hexagon" || shape === "octagon") {
      const sides = shape === "pentagon" ? 5 : shape === "hexagon" ? 6 : 8;
      for (let i = 0; i < sides; i++) {
        const a = (Math.PI * 2 * i) / sides - Math.PI / 2;
        const px = s.x + Math.cos(a) * r, py = s.y + Math.sin(a) * r;
        if (i === 0) ctx2d.moveTo(px, py); else ctx2d.lineTo(px, py);
      }
      ctx2d.closePath();
    } else if (shape === "star") {
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10 - Math.PI / 2;
        const pointRadius = i % 2 === 0 ? r : r * 0.45;
        const px = s.x + Math.cos(a) * pointRadius, py = s.y + Math.sin(a) * pointRadius;
        if (i === 0) ctx2d.moveTo(px, py); else ctx2d.lineTo(px, py);
      }
      ctx2d.closePath();
    } else if (shape === "cross") {
      const arm = r * 0.35;
      ctx2d.moveTo(s.x - arm, s.y - r);
      ctx2d.lineTo(s.x + arm, s.y - r);
      ctx2d.lineTo(s.x + arm, s.y - arm);
      ctx2d.lineTo(s.x + r, s.y - arm);
      ctx2d.lineTo(s.x + r, s.y + arm);
      ctx2d.lineTo(s.x + arm, s.y + arm);
      ctx2d.lineTo(s.x + arm, s.y + r);
      ctx2d.lineTo(s.x - arm, s.y + r);
      ctx2d.lineTo(s.x - arm, s.y + arm);
      ctx2d.lineTo(s.x - r, s.y + arm);
      ctx2d.lineTo(s.x - r, s.y - arm);
      ctx2d.lineTo(s.x - arm, s.y - arm);
      ctx2d.closePath();
    } else {
      ctx2d.arc(s.x, s.y, r, 0, Math.PI * 2);
    }
    ctx2d.fill();
    if (telegraph) { ctx2d.strokeStyle = "#c1443b"; ctx2d.lineWidth = 2; ctx2d.stroke(); }
  }

  // Green (high HP) -> pale green -> near-white (low HP), interpolated --
  // no red, and bar width also shrinks with HP so color isn't the only cue.
  function enemyHealthBarColor(ratio) {
    const r = clamp(ratio, 0, 1);
    const dark = [58, 107, 40], mid = [150, 199, 96], white = [236, 242, 224];
    const a = r >= 0.5 ? mid : white, b = r >= 0.5 ? dark : mid;
    const t = r >= 0.5 ? (r - 0.5) / 0.5 : r / 0.5;
    const cr = Math.round(a[0] + (b[0] - a[0]) * t);
    const cg = Math.round(a[1] + (b[1] - a[1]) * t);
    const cb = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${cr},${cg},${cb})`;
  }
  function drawEnemyHealthBar(enemy, drawS, r) {
    const ratio = clamp(enemy.hp / enemy.maxHp, 0, 1);
    const summon = !enemy.countsForRound;
    const barW = clamp(20 + r * 0.9, 20, 44) * (summon ? 0.6 : 1);
    const barH = summon ? 4 : 5;
    const bx = drawS.x - barW / 2, by = drawS.y - r - (summon ? 9 : 12);
    ctx2d.fillStyle = "rgba(20,26,14,0.8)";
    ctx2d.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx2d.fillStyle = "rgba(10,14,8,0.9)";
    ctx2d.fillRect(bx, by, barW, barH);
    ctx2d.fillStyle = enemyHealthBarColor(ratio);
    ctx2d.fillRect(bx, by, barW * ratio, barH);
    if (enemy.isElite) {
      ctx2d.strokeStyle = ENEMY_DB.ELITE_MODIFIERS[enemy.eliteMod].color;
      ctx2d.lineWidth = 1.3;
      ctx2d.strokeRect(bx - 1.5, by - 1.5, barW + 3, barH + 3);
    }
    if (enemy.plateHp) {
      const pt = ENEMY_DB.TYPES.ironColossus;
      const segW = 8, gap = 3;
      const totalW = pt.plateCount * segW + (pt.plateCount - 1) * gap;
      let sx = drawS.x - totalW / 2;
      for (let i = 0; i < pt.plateCount; i++) {
        ctx2d.fillStyle = enemy.plateHp[i] > 0 ? "#8d8a78" : "rgba(141,138,120,0.25)";
        ctx2d.fillRect(sx, by + barH + 3, segW, 3);
        sx += segW + gap;
      }
    }
  }
  // Impact/emergence markers drawn at a world point that isn't necessarily
  // the enemy's own position (Grenadier/Storm Mage throw target, Siege
  // Golem mortar, Burrower/Phase Hunter destination).
  function drawWorldTelegraphMarker(wx, wy, radius, color) {
    const s = worldToScreen(wx, wy);
    if (s.x < -radius - 40 || s.x > viewportW + radius + 40 || s.y < -radius - 40 || s.y > viewportH + radius + 40) return;
    ctx2d.strokeStyle = color;
    ctx2d.lineWidth = 1.8;
    ctx2d.setLineDash([5, 4]);
    ctx2d.beginPath();
    ctx2d.arc(s.x, s.y, radius, 0, Math.PI * 2);
    ctx2d.stroke();
    ctx2d.setLineDash([]);
    const cs = 6;
    ctx2d.lineWidth = 1.4;
    ctx2d.beginPath();
    ctx2d.moveTo(s.x - cs, s.y); ctx2d.lineTo(s.x + cs, s.y);
    ctx2d.moveTo(s.x, s.y - cs); ctx2d.lineTo(s.x, s.y + cs);
    ctx2d.stroke();
  }
  function drawEnemies() {
    enemies.forEach((enemy) => {
      const s = worldToScreen(enemy.x, enemy.y);
      if (s.x < -40 || s.x > viewportW + 40 || s.y < -40 || s.y > viewportH + 40) return;
      const type = ENEMY_DB.TYPES[enemy.typeKey];
      if (enemy.behavior === "burrower" && enemy.aiState === "burrowed") {
        // Underground: a small moving dirt mound instead of the normal
        // shape/health bar -- it really is untargetable right now.
        const wobble = Math.sin(now * 0.006) * 3;
        ctx2d.fillStyle = "rgba(106,90,58,0.6)";
        ctx2d.beginPath();
        ctx2d.ellipse(s.x + wobble, s.y, enemy.radius * 0.8, enemy.radius * 0.4, 0, 0, Math.PI * 2);
        ctx2d.fill();
        return;
      }
      if (enemy.behavior === "areaCaster" && enemy.aiState === "markerWait") drawWorldTelegraphMarker(enemy.targetX, enemy.targetY, type.hazardRadius, "#e2934a");
      if (enemy.behavior === "siege" && enemy.aiState === "mortarWait") drawWorldTelegraphMarker(enemy.targetX, enemy.targetY, type.mortarRadius, "#c1443b");
      if (enemy.behavior === "siege" && enemy.aiState === "planting" && enemy.plantTarget) {
        drawWorldTelegraphMarker(enemy.plantTarget.x + enemy.plantTarget.width / 2, enemy.plantTarget.y + enemy.plantTarget.height / 2, type.plantRadius, "#c1443b");
      }
      if (enemy.behavior === "teleporter" && enemy.aiState === "warning") drawWorldTelegraphMarker(enemy.targetX, enemy.targetY, enemy.radius + 4, "#9d5bb5");
      if (enemy.behavior === "burrower" && enemy.aiState === "warning") drawWorldTelegraphMarker(enemy.x, enemy.y, type.emergeRadius, "#6a5a3a");
      const spawning = now < enemy.spawnUntil;
      const spawnT = spawning ? clamp(1 - (enemy.spawnUntil - now) / 260, 0, 1) : 1;
      const bob = Math.sin(enemy.walkPhase) * 1.4;
      const flashing = now < enemy.hitFlashUntil;

      ctx2d.save();
      ctx2d.globalAlpha = spawnT * (type.isIllusion ? 0.55 : 1);
      const r = enemy.radius * (0.5 + 0.5 * spawnT);
      ctx2d.fillStyle = flashing ? "#c7d69a" : (type.color || (enemy.behavior === "boss" ? "#c1443b" : "#2e3b1d"));
      const drawS = { x: s.x, y: s.y + bob };
      const telegraphing = (enemy.behavior === "charger" && enemy.aiState === "telegraph") ||
        (enemy.behavior === "ranged" && enemy.telegraphUntil > 0) ||
        (enemy.behavior === "bomber" && enemy.aiState === "fuse" && Math.floor(now / 120) % 2 === 0) ||
        (enemy.behavior === "sniper" && enemy.aiState === "laser") ||
        (enemy.behavior === "burrower" && enemy.aiState === "warning") ||
        (enemy.behavior === "siege" && enemy.aiState === "planting") ||
        (enemy.behavior === "summoner" && enemy.aiState === "ritual") ||
        (enemy.behavior === "boss" && (enemy.aiState === "charge" && enemy.chargeDX === 0 && enemy.aiTimer > 0));
      drawShapeAt(drawS, r, type.shape, telegraphing);

      if (enemy.behavior === "shieldBearer") {
        ctx2d.strokeStyle = "#4f8fae";
        ctx2d.lineWidth = 3;
        ctx2d.beginPath();
        const arc = (type.shieldArcDeg * Math.PI) / 360;
        ctx2d.arc(drawS.x, drawS.y, r + 4, enemy.facingAngle - arc, enemy.facingAngle + arc);
        ctx2d.stroke();
      }
      if (enemy.behavior === "shieldedHeavy" && (type.frontDamageReduction || enemy.shieldActive)) {
        ctx2d.strokeStyle = enemy.shieldActive ? "#4f8fae" : "rgba(93,95,106,0.85)";
        ctx2d.lineWidth = enemy.shieldActive ? 3.2 : 2.4;
        ctx2d.beginPath();
        const arc = ((type.frontArcDeg || 100) * Math.PI) / 360;
        ctx2d.arc(drawS.x, drawS.y, r + 4, enemy.facingAngle - arc, enemy.facingAngle + arc);
        ctx2d.stroke();
      }
      if (enemy.behavior === "charger" && enemy.aiState === "telegraph") {
        ctx2d.strokeStyle = "rgba(193,68,59,0.7)";
        ctx2d.lineWidth = 2;
        ctx2d.beginPath();
        ctx2d.moveTo(drawS.x, drawS.y);
        ctx2d.lineTo(drawS.x + Math.cos(enemy.facingAngle) * 60, drawS.y + Math.sin(enemy.facingAngle) * 60);
        ctx2d.stroke();
      }
      if (enemy.behavior === "egg" && enemy.hatchAt) {
        const pt = clamp(1 - (enemy.hatchAt - now) / (enemy.hatchAt - enemy.hatchStartAt), 0, 1);
        ctx2d.strokeStyle = "rgba(46,59,29,0.5)";
        ctx2d.lineWidth = 1.4;
        ctx2d.beginPath(); ctx2d.arc(drawS.x, drawS.y, r + 5, 0, Math.PI * 2); ctx2d.stroke();
        ctx2d.strokeStyle = "#c1443b";
        ctx2d.beginPath(); ctx2d.arc(drawS.x, drawS.y, r + 5, -Math.PI / 2, -Math.PI / 2 + pt * Math.PI * 2); ctx2d.stroke();
      }
      if (enemy.behavior === "boss" && boss === enemy) {
        ctx2d.strokeStyle = "#e2934a";
        ctx2d.lineWidth = 2;
        ctx2d.beginPath();
        ctx2d.arc(drawS.x, drawS.y, r + 6, 0, Math.PI * 2);
        ctx2d.stroke();
      }
      if (enemy.isElite) {
        ctx2d.strokeStyle = ENEMY_DB.ELITE_MODIFIERS[enemy.eliteMod].color;
        ctx2d.lineWidth = 2;
        ctx2d.setLineDash([3, 2]);
        ctx2d.beginPath();
        ctx2d.arc(drawS.x, drawS.y, r + 5, 0, Math.PI * 2);
        ctx2d.stroke();
        ctx2d.setLineDash([]);
      }
      if (now < enemy.slowUntil) {
        ctx2d.strokeStyle = "rgba(79,143,174,0.8)";
        ctx2d.lineWidth = 1.4;
        ctx2d.beginPath();
        ctx2d.arc(drawS.x, drawS.y, r + 3, 0, Math.PI * 2);
        ctx2d.stroke();
      }
      if (now < enemy.stunUntil) {
        ctx2d.strokeStyle = "rgba(226,147,74,0.9)";
        ctx2d.lineWidth = 1.6;
        ctx2d.setLineDash([2, 3]);
        ctx2d.beginPath();
        ctx2d.arc(drawS.x, drawS.y, r + 6, 0, Math.PI * 2);
        ctx2d.stroke();
        ctx2d.setLineDash([]);
      }
      drawEnemyHealthBar(enemy, drawS, r);
      ctx2d.restore();
    });
  }

  function drawBullets() {
    bullets.forEach((b) => {
      const s = worldToScreen(b.x, b.y);
      if (b.railTrail) {
        ctx2d.strokeStyle = "#f4e9c9";
        ctx2d.lineWidth = 2;
        const len = Math.hypot(b.dx, b.dy) || 1;
        ctx2d.beginPath();
        ctx2d.moveTo(s.x - (b.dx / len) * 10, s.y - (b.dy / len) * 10);
        ctx2d.lineTo(s.x, s.y);
        ctx2d.stroke();
      }
      ctx2d.fillStyle = b.isFragment ? "#e2934a" : "#2e3b1d";
      ctx2d.beginPath();
      ctx2d.arc(s.x, s.y, BULLET_RADIUS, 0, Math.PI * 2);
      ctx2d.fill();
    });
    enemyBullets.forEach((b) => {
      const s = worldToScreen(b.x, b.y);
      ctx2d.fillStyle = "#c1443b";
      ctx2d.beginPath();
      ctx2d.arc(s.x, s.y, b.radius || 5, 0, Math.PI * 2);
      ctx2d.fill();
    });
  }

  function drawDrones() {
    drones.forEach((drone) => {
      const s = worldToScreen(drone.x, drone.y);
      ctx2d.fillStyle = "#2e3b1d";
      fillRoundedRect(s.x - 4.5, s.y - 4.5, 9, 9, 2);
      ctx2d.strokeStyle = "#e2934a";
      ctx2d.lineWidth = 1.2;
      ctx2d.beginPath();
      ctx2d.arc(s.x, s.y, 6.5, 0, Math.PI * 2);
      ctx2d.stroke();
    });
  }

  function drawShield() {
    if (!player.shield || player.shield <= 0) return;
    const s = worldToScreen(player.x, player.y);
    ctx2d.strokeStyle = "rgba(79,143,174,0.75)";
    ctx2d.lineWidth = 2;
    ctx2d.beginPath();
    ctx2d.arc(s.x, s.y, 15, 0, Math.PI * 2);
    ctx2d.stroke();
  }

  // Draws the equipped weapon in local space: origin at the grip, +x toward
  // the muzzle (the caller has already translated/rotated to the player's
  // screen position and player.aimAngle, so this needs no aim math of its
  // own and never touches collision radius or position).
  function drawEquippedWeapon(ctx, weaponKey, color) {
    const v = WEAPON_VISUALS[weaponKey] || WEAPON_VISUALS.pistol;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    if (v.stockLen) fillRoundedRect(-v.barrelStart - v.stockLen, -1.6, v.stockLen, 3.2, 1);
    ctx.fillRect(v.barrelStart, -v.barrelW / 2, v.barrelLen, v.barrelW);
    fillRoundedRect(-1.7, 0, 3.4, v.gripLen, 1);
    if (v.magLen) fillRoundedRect(-3.4, 1, 2.6, v.magLen, 1);
    if (v.sight) ctx.fillRect(v.barrelStart + v.barrelLen - 4, -v.barrelW / 2 - 2.2, 2, 2);
    // hands: rear at the grip, front supporting the barrel
    ctx.beginPath();
    ctx.arc(0, 1, 1.6, 0, Math.PI * 2);
    ctx.arc(v.barrelStart + v.barrelLen * 0.3, 0, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sandbox: drawn instead of the weapon while actively harvesting/
  // demolishing (see drawPlayer's `harvesting` branch). Same local-space
  // convention as drawEquippedWeapon: origin at the grip, +x toward target.
  function drawSandboxTool(ctx, tool, color) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = "round";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(13, 0);
    ctx.stroke();
    if (tool === "axe") {
      ctx.beginPath();
      ctx.moveTo(13, -6); ctx.lineTo(19, -2); ctx.lineTo(19, 4); ctx.lineTo(13, 6);
      ctx.closePath(); ctx.fill();
    } else if (tool === "pickaxe" || tool === "stonePickaxe") {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, -7); ctx.lineTo(18, -2);
      ctx.moveTo(8, 7); ctx.lineTo(18, 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(11, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer() {
    if (playerDeathAnim > 0) {
      ctx2d.globalAlpha = clamp(1 - playerDeathAnim, 0, 1);
    }
    const flashing = now < player.hitFlashUntil;
    const reduced = prefersReducedMotion();
    if (flashing && !reduced && Math.floor(now / 70) % 2 === 0) { ctx2d.globalAlpha = 1; return; }

    // Reduced motion dampens bob/leg-swing/arm-swing/recoil to a faint
    // trace instead of hiding them outright, so hit-flash/shield/death
    // animation (all state, not motion) stay fully legible either way.
    const motionScale = reduced ? 0.2 : 1;
    const isMoving = !fortressActive &&
      (moveInput.up || moveInput.down || moveInput.left || moveInput.right || Math.hypot(joyMoveX, joyMoveY) > 0.01);
    const bob = fortressActive ? 0 : Math.sin(player.walkPhase) * 1.6 * motionScale;
    const legSwing = isMoving ? Math.sin(player.walkPhase) * 3 * motionScale : 0;
    const armSwing = isMoving ? Math.sin(player.walkPhase) * 2.4 * motionScale : Math.sin(now * 0.0015) * 0.5 * motionScale;
    const inkColor = flashing && reduced ? "#c1443b" : "#2e3b1d";
    ctx2d.fillStyle = inkColor;
    ctx2d.strokeStyle = inkColor;
    // Dark ink reads fine on the meadow/forest floors but disappears against
    // the quarry/mine's dark grays -- a soft shadow keeps the silhouette
    // readable across every region without changing the ink color itself.
    ctx2d.shadowColor = "rgba(239,231,216,0.55)";
    ctx2d.shadowBlur = 3;

    const s = worldToScreen(player.x, player.y);
    const cx = s.x, cy = s.y + bob;
    ctx2d.lineWidth = 2.4;
    ctx2d.lineCap = "round";
    ctx2d.beginPath();
    ctx2d.moveTo(cx - 5, cy - 1 - legSwing); ctx2d.lineTo(cx - 9, cy + 3 + legSwing);
    ctx2d.moveTo(cx + 5, cy - 1 + legSwing); ctx2d.lineTo(cx + 9, cy + 3 - legSwing);
    ctx2d.stroke();

    fillRoundedRect(cx - 5.5, cy - 4, 11, 13, 3);

    ctx2d.beginPath();
    ctx2d.arc(cx, cy - 8, 5, 0, Math.PI * 2);
    ctx2d.fill();

    // Off-hand support arm: a short counter-swinging stroke opposite the
    // weapon arm's general side, purely decorative walk-cycle detail.
    const offArmAngle = player.aimAngle + Math.PI * 0.65;
    ctx2d.lineWidth = 2;
    ctx2d.beginPath();
    ctx2d.moveTo(cx, cy - 3);
    ctx2d.lineTo(cx + Math.cos(offArmAngle) * (6 + armSwing), cy - 3 + Math.sin(offArmAngle) * (6 + armSwing) * 0.4);
    ctx2d.stroke();

    // Weapon/tool arm: a plain rotate (no body flip) always points the
    // barrel/tool-head away from the player toward the aim/target angle,
    // whichever hemisphere it's in, so nothing ever draws back through
    // the body silhouette.
    const harvesting = gameMode === "sandbox" && harvestTarget && state === "playing";
    ctx2d.save();
    ctx2d.translate(cx, cy);
    if (harvesting) {
      const tx = harvestTarget.x + harvestTarget.width / 2, ty = harvestTarget.y + harvestTarget.height / 2;
      ctx2d.rotate(Math.atan2(ty - player.y, tx - player.x));
      // Swing arcs out and recovers once per harvest tick, landing the
      // visual impact exactly when sandboxHarvestTick() actually fires.
      const swingPhase = clamp(harvestTarget.tickAccumMs / RESOURCE_TICK_MS, 0, 1);
      ctx2d.rotate(Math.sin(swingPhase * Math.PI) * (reduced ? 0.25 : 0.7));
      drawSandboxTool(ctx2d, activeTool, inkColor);
    } else {
      ctx2d.rotate(player.aimAngle);
      ctx2d.translate(-playerRecoil * motionScale, 0);
      ctx2d.lineWidth = 2;
      ctx2d.beginPath();
      ctx2d.moveTo(0, 0); ctx2d.lineTo(4, -1.5);
      ctx2d.stroke();
      drawEquippedWeapon(ctx2d, currentWeaponKey, inkColor);
    }
    ctx2d.restore();

    if (fortressActive) {
      ctx2d.strokeStyle = "#e2934a";
      ctx2d.lineWidth = 1.4;
      ctx2d.beginPath();
      ctx2d.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx2d.stroke();
    }
    ctx2d.shadowColor = "transparent";
    ctx2d.shadowBlur = 0;
    ctx2d.globalAlpha = 1;
  }

  function drawMuzzleFlash() {
    if (!muzzleFlash || now > muzzleFlash.until) return;
    const s = worldToScreen(muzzleFlash.x, muzzleFlash.y);
    const reduced = prefersReducedMotion();
    const len = reduced ? 3 : 6;
    ctx2d.save();
    ctx2d.translate(s.x, s.y);
    ctx2d.rotate(muzzleFlash.angle || 0);
    ctx2d.fillStyle = "#e2934a";
    ctx2d.beginPath();
    ctx2d.moveTo(0, -2.2);
    ctx2d.lineTo(len, 0);
    ctx2d.lineTo(0, 2.2);
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.restore();
  }

  const AIM_LINE_MAX_DIST = 900;
  const AIM_LINE_STEP = 45; // also the graduation-mark spacing
  // Distance from (ox,oy) to the edge of the currently visible world rect
  // along direction (dx,dy) -- O(1), no obstacle work, just clips the line
  // to what the camera can actually show.
  function rayViewportClipDistance(ox, oy, dx, dy) {
    const x0 = camera.x, x1 = camera.x + viewportW, y0 = camera.y, y1 = camera.y + viewportH;
    let tMax = Infinity;
    if (dx > 0) tMax = Math.min(tMax, (x1 - ox) / dx);
    else if (dx < 0) tMax = Math.min(tMax, (x0 - ox) / dx);
    if (dy > 0) tMax = Math.min(tMax, (y1 - oy) / dy);
    else if (dy < 0) tMax = Math.min(tMax, (y0 - oy) / dy);
    return Math.max(0, tMax);
  }
  function drawAimAssist() {
    const visuals = WEAPON_VISUALS[currentWeaponKey] || WEAPON_VISUALS.pistol;
    const muzzleDist = visuals.barrelStart + visuals.barrelLen;
    const dirX = Math.cos(player.aimAngle), dirY = Math.sin(player.aimAngle);
    const originX = player.x + dirX * muzzleDist, originY = player.y + dirY * muzzleDist;

    // Query only obstacles near the visible ray, then use exact segment/AABB
    // hits so thin resources and walls cannot be skipped between graduation
    // marks.
    const maxDist = Math.min(AIM_LINE_MAX_DIST, rayViewportClipDistance(originX, originY, dirX, dirY));
    let hitDist = maxDist;
    const rayEndX = originX + dirX * maxDist, rayEndY = originY + dirY * maxDist;
    const near = obstaclesNear(originX + dirX * maxDist / 2, originY + dirY * maxDist / 2, maxDist / 2 + 4);
    for (const obstacle of near) {
      const hit = segmentAABBHit(originX, originY, rayEndX, rayEndY, obstacle, 2);
      if (hit && hit.t * maxDist < hitDist) hitDist = hit.t * maxDist;
    }

    const start = worldToScreen(originX, originY);
    const end = worldToScreen(originX + dirX * hitDist, originY + dirY * hitDist);
    const reduced = prefersReducedMotion();

    ctx2d.save();
    ctx2d.strokeStyle = "rgba(226,147,74,0.4)";
    ctx2d.lineWidth = 1.2;
    ctx2d.beginPath();
    ctx2d.moveTo(start.x, start.y);
    ctx2d.lineTo(end.x, end.y);
    ctx2d.stroke();

    // Graduation marks, fading out with distance; every 4th mark longer.
    let markIndex = 0;
    for (let d = AIM_LINE_STEP; d < hitDist; d += AIM_LINE_STEP, markIndex++) {
      const mx = originX + dirX * d, my = originY + dirY * d;
      const ms = worldToScreen(mx, my);
      const long = markIndex % 4 === 3;
      const len = long ? 7 : 4;
      const perpX = -dirY, perpY = dirX;
      const alpha = Math.max(0, 1 - d / AIM_LINE_MAX_DIST) * 0.6;
      ctx2d.strokeStyle = `rgba(226,147,74,${alpha.toFixed(2)})`;
      ctx2d.lineWidth = long ? 1.6 : 1;
      ctx2d.beginPath();
      ctx2d.moveTo(ms.x - perpX * len, ms.y - perpY * len);
      ctx2d.lineTo(ms.x + perpX * len, ms.y + perpY * len);
      ctx2d.stroke();
    }

    // Endpoint marker -- static, no pulse (respects reduced motion by
    // construction: there's nothing time-varying to disable).
    ctx2d.strokeStyle = reduced ? "#c1443b" : "rgba(193,68,59,0.85)";
    ctx2d.lineWidth = 1.6;
    const cs = 6;
    ctx2d.beginPath();
    ctx2d.moveTo(end.x - cs, end.y); ctx2d.lineTo(end.x + cs, end.y);
    ctx2d.moveTo(end.x, end.y - cs); ctx2d.lineTo(end.x, end.y + cs);
    ctx2d.stroke();
    ctx2d.beginPath();
    ctx2d.arc(end.x, end.y, cs * 0.5, 0, Math.PI * 2);
    ctx2d.stroke();
    ctx2d.restore();
  }

  function draw() {
    if (viewportW === 0 || !currentMap || !player) return;
    ctx2d.clearRect(0, 0, viewportW, viewportH);
    drawFloor();
    drawObstacles();
    drawGroundHazards();
    drawParticles();
    drawEffects();
    drawEnemies();
    drawBullets();
    drawDrones();
    drawShield();
    drawPlayer();
    drawMuzzleFlash();
    drawDamageNumbers();
    if (precisionAim && !isWorldFrozen() && !buildMode) drawAimAssist();
    if (gameMode === "sandbox" && state === "playing") drawBuildPreview();
    drawMinimap();
  }

  let minimapTimer = 0;
  function drawMinimap() {
    if (!minimapVisible || !currentMap) { minimapCanvas.style.display = "none"; return; }
    minimapCanvas.style.display = "block";
    minimapTimer += 1;
    if (minimapTimer % 9 !== 0) return;
    const w = minimapCanvas.width, h = minimapCanvas.height;
    const sx = w / currentMap.worldW, sy = h / currentMap.worldH;
    minimapCtx.clearRect(0, 0, w, h);
    minimapCtx.fillStyle = "rgba(46,59,29,0.5)";
    minimapCtx.fillRect(0, 0, w, h);
    minimapCtx.fillStyle = "rgba(38,48,26,0.9)";
    obstacles.forEach((o) => {
      if (o.type !== "wall" && o.width * o.height < 3000) return;
      minimapCtx.fillRect(o.x * sx, o.y * sy, Math.max(1, o.width * sx), Math.max(1, o.height * sy));
    });
    minimapCtx.fillStyle = "#c1443b";
    enemies.forEach((e) => {
      if (e.behavior === "boss") return;
      minimapCtx.fillRect(e.x * sx - 1, e.y * sy - 1, 2, 2);
    });
    if (boss) {
      minimapCtx.fillStyle = "#e2934a";
      minimapCtx.beginPath();
      minimapCtx.arc(boss.x * sx, boss.y * sy, 3, 0, Math.PI * 2);
      minimapCtx.fill();
    }
    minimapCtx.fillStyle = "#efe7d8";
    minimapCtx.beginPath();
    minimapCtx.arc(player.x * sx, player.y * sy, 2.5, 0, Math.PI * 2);
    minimapCtx.fill();
  }

  // ========================================================================
  // MAIN LOOP (single requestAnimationFrame loop, started once)
  // ========================================================================
  // Central freeze check used instead of scattered state comparisons:
  // pause, upgrade draft, confirm-quit (a paused substate) and game-over
  // are the only things that stop all gameplay simulation (player, enemies,
  // bullets, director, sandbox time/respawns/harvest). The hotbar and build
  // mode remain non-modal; quick-craft only freezes on touch. lastTime still
  // tracks real frames while now advances only with active simulation, so
  // cooldowns pause without a large delta jump on resume.
  function isWorldFrozen() {
    if (state !== "playing") return true;
    if (gameMode === "sandbox" && sandboxPhase !== "combat") return true;
    // On touch, quick-craft becomes a full bottom sheet that covers the
    // movement controls, so it must freeze like any other blocking panel.
    // On desktop it stays a small non-modal corner panel and never freezes.
    if (gameMode === "sandbox" && craftingOpen && touchControlsActive) return true;
    return false;
  }

  function loop(timestamp) {
    const delta = Math.min(timestamp - lastTime, 250);
    lastTime = timestamp;

    if (!isWorldFrozen()) {
      now += delta;
      updateCamera(delta);
      updateMouseWorldPosition();
      update(delta);
    } else if (state === "betweenRounds") {
      betweenRoundsRemainingMs -= delta;
      if (betweenRoundsRemainingMs <= 0) {
        roundBanner.classList.add("overlay--hidden");
        state = "playing";
        startRound(pendingNextRound);
      }
    } else if (state === "mapTransition") {
      mapTransitionRemainingMs -= delta;
      if (mapTransitionRemainingMs <= 0) {
        mapBanner.classList.add("overlay--hidden");
        state = "playing";
        loadMap(pendingMapId);
        player.x = currentMap.playerSpawn.x;
        player.y = currentMap.playerSpawn.y;
        camera.x = clamp(player.x - viewportW / 2, 0, Math.max(0, currentMap.worldW - viewportW));
        camera.y = clamp(player.y - viewportH / 2, 0, Math.max(0, currentMap.worldH - viewportH));
        bullets = []; enemyBullets = []; enemies = []; boss = null; particles = []; effects = []; damageNumbers = [];
        groundHazards = []; recentDeaths = [];
        startRound(pendingNextRound);
      }
    } else if (gameMode === "sandbox" && (sandboxPhase === "roundIntro" || sandboxPhase === "roundOutro")) {
      sandboxPhaseTimerMs -= delta;
      if (sandboxPhaseTimerMs <= 0) {
        if (sandboxPhase === "roundIntro") sandboxBeginCombat();
        else sandboxBeginShopAfterRound();
      }
    }

    draw();
    requestAnimationFrame(loop);
  }

  // ========================================================================
  // UI / SIDE PANEL
  // ========================================================================
  const textCache = {};
  function setText(el, key, value) {
    if (textCache[key] === value) return;
    textCache[key] = value;
    el.textContent = value;
  }
  function setRowVisible(rowEl, key, visible) {
    const cacheKey = `${key}Visible`;
    if (textCache[cacheKey] === visible) return;
    textCache[cacheKey] = visible;
    rowEl.hidden = !visible;
  }

  function updateHudEnemiesLeft() {
    // The budget director doesn't fix a total enemy count up front (cost
    // varies per type), so "remaining" reports enemies currently on the
    // field rather than a speculative forecast of future spawns.
    const remaining = gameMode === "sandbox" ? Math.max(0, sandboxRoundTarget - sandboxKilled) : enemies.length;
    setText(enemiesLeftValueEl, "enemiesLeft", String(remaining));
  }

  function updateControls() {
    const gameActive = state === "playing" || state === "paused" || state === "betweenRounds" || state === "mapTransition";
    btnPause.disabled = !gameActive;
    btnPause.setAttribute("aria-label", state === "paused" ? "Resume the game" : "Pause the game");
  }

  function buildArchetypeLabel() {
    const tag = UPGRADE_DB.dominantTag(buildTagCounts);
    if (!tag) return "—";
    const names = { ballistic: "Ballistic", rapidFire: "Rapid Fire", explosive: "Explosive", control: "Control", defense: "Defensive", mobility: "Mobile", companion: "Drone" };
    return names[tag] || tag;
  }

  function refreshSidePanel() {
    setText(hpValueEl, "hudHp", String(Math.round(player.hp)));
    const hpLow = player.hp <= player.maxHp * 0.25;
    hpValueEl.classList.toggle("hud__value--low", hpLow);
    const hpPct = clamp((player.hp / player.maxHp) * 100, 0, 100);
    hpBarFillEl.style.width = `${hpPct}%`;
    hpBarFillEl.classList.toggle("hud__hp-bar-fill--low", hpLow);
    const shield = Math.round(player.shield || 0);
    hpShieldValueEl.hidden = shield <= 0;
    if (shield > 0) setText(hpShieldValueEl, "hudShield", `+${shield}`);
    setText(roundValueEl, "hudRound", String(round));
    setText(scoreValueEl, "hudScore", String(score));
    setText(weaponValueEl, "hudWeapon", WEAPONS[currentWeaponKey].label);
    setText(buildArchetypeValueEl, "hudBuild", buildArchetypeLabel());

    setText(panelHpEl, "panelHp", `${Math.round(player.hp)} / ${Math.round(player.maxHp)}`);
    setText(panelSpeedEl, "panelSpeed", String(Math.round(effectiveMoveSpeed())));
    setText(panelArmorEl, "panelArmor", String(effectiveArmor()));
    setText(panelRoundEl, "panelRound", String(round));
    setText(panelScoreEl, "panelScore", String(score));
    setText(panelBuildSummaryEl, "panelBuildSummary", buildTagSummaryText());

    const stats = getEffectiveWeaponStats(currentWeaponKey);
    setText(panelWeaponNameEl, "panelWeaponName", WEAPONS[currentWeaponKey].label);
    setText(panelWeaponLevelEl, "panelWeaponLevel", weaponEvolutionNameFor(currentWeaponKey));
    setText(panelWeaponDamageEl, "panelWeaponDamage", String(Math.round(stats.damage)));
    setText(panelWeaponFireRateEl, "panelWeaponFireRate", `${(1000 / stats.cooldownMs).toFixed(1)}/s`);
    setText(panelWeaponBulletSpeedEl, "panelWeaponBulletSpeed", String(Math.round(stats.bulletSpeed)));
    setText(panelWeaponPelletsEl, "panelWeaponPellets", String(Math.round(stats.pellets)));
    setText(panelWeaponSpreadEl, "panelWeaponSpread", `${Math.round(stats.spread * (180 / Math.PI))}°`);
    setText(panelWeaponPierceEl, "panelWeaponPierce", String(stats.pierce));

    const g = globalUpgrades;
    setRowVisible(buildRows.damage[0], "rowDamage", g.heavyRoundsLevel > 0 || g.overdriveTaken);
    if (g.heavyRoundsLevel > 0 || g.overdriveTaken) setText(buildRows.damage[1], "panelDamageBonus", `+${totalDamageBonusPct()}%`);
    setRowVisible(buildRows.firerate[0], "rowFireRate", g.quickTriggerLevel > 0 || g.overdriveTaken);
    if (g.quickTriggerLevel > 0 || g.overdriveTaken) setText(buildRows.firerate[1], "panelFireRateBonus", `+${totalFireRateBonusPct()}%`);
    setRowVisible(buildRows.crit[0], "rowCrit", g.critLevel > 0);
    if (g.critLevel > 0) setText(buildRows.crit[1], "panelCrit", `${Math.round(critChance() * 100)}% / 2x`);
    setRowVisible(buildRows.multishot[0], "rowMultishot", g.multishotLevel > 0);
    if (g.multishotLevel > 0) setText(buildRows.multishot[1], "panelMultishot", `Level ${g.multishotLevel}`);
    setRowVisible(buildRows.explosive[0], "rowExplosive", g.explosiveLevel > 0);
    if (g.explosiveLevel > 0) setText(buildRows.explosive[1], "panelExplosive", `${Math.round(EXPLOSIVE_LEVELS[g.explosiveLevel].damagePct * 100)}% / r${EXPLOSIVE_LEVELS[g.explosiveLevel].radius}`);
    setRowVisible(buildRows.freeze[0], "rowFreeze", g.freezeLevel > 0);
    if (g.freezeLevel > 0) setText(buildRows.freeze[1], "panelFreeze", `30% for ${(1.5 + 0.5 * (g.freezeLevel - 1)).toFixed(1)}s`);
    setRowVisible(buildRows.ricochet[0], "rowRicochet", g.ricochetLevel > 0);
    if (g.ricochetLevel > 0) setText(buildRows.ricochet[1], "panelRicochet", `${g.ricochetLevel} bounces`);
    setRowVisible(buildRows.regen[0], "rowRegen", g.regenLevel > 0);
    if (g.regenLevel > 0) setText(buildRows.regen[1], "panelRegen", `${Math.round(g.regenLevel * REGEN_HP_PER_LEVEL_MULT)} HP/3s`);
    setRowVisible(buildRows.vampire[0], "rowVampire", g.vampireLevel > 0);
    if (g.vampireLevel > 0) setText(buildRows.vampire[1], "panelVampire", `${VAMPIRE_HEAL_PER_LEVEL * g.vampireLevel} HP/kill`);
    setRowVisible(buildRows.shield[0], "rowShieldRow", g.shieldLevel > 0);
    if (g.shieldLevel > 0) setText(buildRows.shield[1], "panelShield", `${shield} / ${SHIELD_PER_LEVEL * g.shieldLevel}`);
    setRowVisible(buildRows.drone[0], "rowDrone", g.droneLevel > 0);
    if (g.droneLevel > 0) setText(buildRows.drone[1], "panelDrone", `Level ${g.droneLevel}`);
    setRowVisible(buildRows.secondchance[0], "rowSecondChance", g.secondChanceTaken);
    if (g.secondChanceTaken) setText(buildRows.secondchance[1], "panelSecondChance", g.secondChanceAvailable ? "Available" : "Used");
    const synergyCount = [g.fragmentationTaken, g.frostNovaTaken, g.fortressTaken, g.gunRunnerTaken, g.droneCommanderTaken].filter(Boolean).length;
    setRowVisible(buildRows.synergy[0], "rowSynergy", synergyCount > 0);
    if (synergyCount > 0) setText(buildRows.synergy[1], "panelSynergy", String(synergyCount));
  }

  function buildTagSummaryText() {
    const tag = UPGRADE_DB.dominantTag(buildTagCounts);
    return tag ? `Direction: ${buildArchetypeLabel()}` : "No clear direction yet";
  }

  function buildWeaponList() {
    weaponListEl.innerHTML = "";
    weaponButtons = {};
    WEAPON_ORDER.forEach((key, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "weapon-list__btn";
      btn.dataset.weapon = key;
      btn.innerHTML = `<span class="weapon-list__key" aria-hidden="true">${i + 1}</span><span class="weapon-list__name">${WEAPONS[key].label}</span><span class="weapon-list__level"></span>`;
      weaponListEl.appendChild(btn);
      weaponButtons[key] = btn;
    });
  }
  function refreshWeaponList() {
    WEAPON_ORDER.forEach((key) => {
      const btn = weaponButtons[key];
      const unlocked = unlockedWeapons.has(key);
      btn.disabled = !unlocked;
      btn.setAttribute("aria-pressed", String(key === currentWeaponKey));
      btn.setAttribute("aria-label", `${WEAPONS[key].label}${unlocked ? "" : " (locked)"}`);
      btn.querySelector(".weapon-list__level").textContent = !unlocked ? "Locked" : (weaponEvolutions[key] ? "Evolved" : "");
    });
  }
  function refreshUpgradeHistory() {
    upgradeHistoryEl.querySelectorAll("li:not(#upgrade-history-empty)").forEach((li) => li.remove());
    upgradeHistoryEmptyEl.hidden = upgradeHistory.length > 0;
    upgradeHistory.forEach((entry) => {
      const li = document.createElement("li");
      li.className = `upgrade-history__item upgrade-history__item--${entry.rarity}`;
      const levelText = entry.level !== null ? `Level ${entry.level}` : "Applied";
      li.innerHTML = `<span>${entry.name}</span><span>${levelText}</span>`;
      upgradeHistoryEl.appendChild(li);
    });
  }

  // ========================================================================
  // SANDBOX MODE -- reuses camera/collision/spatial index/pathfinding/enemy
  // behaviors/twin-stick input from the systems above. Resources and blocks
  // are plain obstacles (type:"wall", destructible:false) so bullets and
  // explosions treat them exactly like map walls -- collidesWithObstacles,
  // moveWithCollision, the bullet/obstacle hit test, buildNavGrid and
  // labelNavComponents all already handle them for free. `hp`/`maxHp` are
  // repurposed as harvest/structural health for these obstacles specifically.
  // ========================================================================
  const MATERIAL_LABELS = { wood: "wood", stone: "stone", mineral: "mineral" };
  const TOOL_LABELS = { none: "None", pickaxe: "Basic Pickaxe", axe: "Axe", stonePickaxe: "Stone Pickaxe" };
  const TOOL_CYCLE_ORDER = ["pickaxe", "axe", "stonePickaxe"];

  function freshSandboxInventory() {
    const blocks = {};
    Object.keys(SANDBOX_DB.blockTypes).forEach((k) => { blocks[k] = 0; });
    return { wood: 0, stone: 0, mineral: 0, blocks, tools: { pickaxe: false, axe: false, stonePickaxe: false } };
  }

  function sandboxRegionAt(x, y) {
    const regions = SANDBOX_DB.regions;
    for (const r of regions) { if (x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height) return r; }
    return regions[0];
  }
  // Hysteresis: once a region is "active" for spawning, standing right on
  // the boundary line doesn't flip the enemy table back and forth --
  // switching requires being clearly (50 units) inside the new region.
  let sandboxActiveRegionId = null;
  function sandboxActiveRegion() {
    const measured = sandboxRegionAt(player.x, player.y);
    if (!sandboxActiveRegionId) { sandboxActiveRegionId = measured.id; return measured; }
    if (measured.id === sandboxActiveRegionId) return measured;
    const margin = 50;
    const inside = player.x > measured.x + margin && player.x < measured.x + measured.width - margin &&
      player.y > measured.y + margin && player.y < measured.y + measured.height - margin;
    if (inside) sandboxActiveRegionId = measured.id;
    return SANDBOX_DB.regions.find((r) => r.id === sandboxActiveRegionId) || measured;
  }

  function sandboxSpawnResourceObstacle(key, x, y) {
    const rt = SANDBOX_DB.resourceTypes[key];
    const ob = {
      id: nextSandboxObstacleId--, x: x - rt.width / 2, y: y - rt.height / 2, width: rt.width, height: rt.height,
      type: "wall", destructible: false, hp: rt.hp, maxHp: rt.hp,
      kind: "resource", resourceKey: key, hitFxUntil: 0, tickAccumMs: 0,
    };
    obstacles.push(ob);
    return ob;
  }
  function sandboxSpawnBlockObstacle(key, gx, gy) {
    const bt = SANDBOX_DB.blockTypes[key];
    const ob = {
      id: nextSandboxObstacleId--, x: gx * BUILD_GRID, y: gy * BUILD_GRID, width: bt.width, height: bt.height,
      type: "wall", destructible: false, hp: bt.hp, maxHp: bt.hp,
      kind: "block", blockKey: key, hitFxUntil: 0, tickAccumMs: 0,
    };
    obstacles.push(ob);
    return ob;
  }
  const RESOURCE_TICK_MS = 260; // interval between harvest "hit" feedback pulses
  const RESOURCE_FX_COLOR = { tree: "#8a6a3f", stone: "#c9c4b3", mineral: "#bfe6ff" };
  function sandboxHarvestTick(o, delta) {
    o.tickAccumMs += delta;
    if (o.tickAccumMs < RESOURCE_TICK_MS) return;
    o.tickAccumMs -= RESOURCE_TICK_MS;
    const reduced = prefersReducedMotion();
    o.hitFxUntil = now + (reduced ? 60 : 140);
    const cx = o.x + o.width / 2, cy = o.y + o.height / 2;
    if (o.kind === "resource") {
      if (o.resourceKey === "mineral") spawnImpactSpark(cx, cy, RESOURCE_FX_COLOR.mineral);
      else spawnImpactSpark(cx, cy, RESOURCE_FX_COLOR[o.resourceKey]);
      if (!reduced) spawnDustBurst(cx, cy);
    } else {
      spawnImpactSpark(cx, cy, "#efe7d8");
    }
  }
  function sandboxRemoveObstacle(ob) {
    obstacles = obstacles.filter((o) => o.id !== ob.id);
    rebuildObstacleSpatialIndex();
    markGridRectWalkable(ob.x, ob.y, ob.width, ob.height);
  }

  function initSandboxWorld() {
    SANDBOX_DB.regions.forEach((region) => {
      region.resourceSpawns.forEach((spawn) => {
        if (distance(spawn.x, spawn.y, currentMap.playerSpawn.x, currentMap.playerSpawn.y) < SANDBOX_SPAWN_CLEAR_RADIUS) return;
        sandboxSpawnResourceObstacle(spawn.key, spawn.x, spawn.y);
      });
    });
    rebuildObstacleSpatialIndex();
    buildNavGrid();
  }
  function resetSandboxRuntimeState() {
    inventory = freshSandboxInventory();
    activeTool = "none";
    buildMode = false;
    selectedBlockType = null;
    harvestTarget = null;
    harvestProgressMs = 0;
    harvestHeld = false;
    // Quick-craft panel: visible by default on desktop, collapsed on narrow
    // screens -- matches the existing build-panel narrow-screen default.
    const narrow = window.matchMedia && window.matchMedia("(max-width: 900px)").matches;
    craftingOpen = !narrow;
    sandboxElapsedMs = 0;
    sandboxSpawnTimer = 1200;
    sandboxRespawnQueue = [];
    sandboxCoins = 0;
    sandboxPhase = "combat";
    sandboxPhaseTimerMs = 0;
    sandboxBossRoundActive = false;
    sandboxRoundTarget = 0;
    sandboxConcurrentCap = 0;
    sandboxSpawned = 0;
    sandboxKilled = 0;
    sandboxTotalKilled = 0;
    sandboxTotalCoinsEarned = 0;
    sandboxRoundBonus = 0;
    campfireHealAccumulatorMs = 0;
    sandboxShopOffers = [];
    sandboxShopUsedHeal = false;
    sandboxShopUsedShield = false;
    sandboxShopRerollUsed = false;
    if (overlayShop) overlayShop.classList.add("overlay--hidden");
    const before = obstacles.length;
    obstacles = obstacles.filter((o) => !o.kind);
    // Never leave removed resources/blocks in the spatial index (only
    // matters when called outside newGame(), which rebuilds unconditionally
    // right after via loadMap()/initSandboxWorld()).
    if (obstacles.length !== before) rebuildObstacleSpatialIndex();
    syncBuildToggleButtons(false);
    buildHintEl.hidden = true;
  }

  // ---- Harvesting (E / AGERA) ----
  function sandboxCanHarvest(resourceKey) {
    const rt = SANDBOX_DB.resourceTypes[resourceKey];
    if (!rt.requiresTool) return true;
    if (rt.requiresTool === "pickaxe") return activeTool === "pickaxe" || activeTool === "stonePickaxe";
    return activeTool === rt.requiresTool;
  }
  function sandboxHarvestMsFor(resourceKey) {
    const rt = SANDBOX_DB.resourceTypes[resourceKey];
    const mult = rt.toolTimeMultipliers[activeTool];
    return mult ? rt.baseHarvestMs * mult : rt.baseHarvestMs;
  }
  function updateHarvestProgressUI() {
    const active = !!harvestTarget;
    harvestProgressEl.classList.toggle("overlay--hidden", !active);
    if (!active) return;
    const msNeeded = sandboxHarvestMsFor(harvestTarget.resourceKey);
    harvestProgressFillEl.style.width = `${clamp((harvestProgressMs / msNeeded) * 100, 0, 100)}%`;
  }
  // Explicit state machine: idle (no target) -> targeting (scan locks one)
  // -> harvesting (progress accrues against the locked target only) ->
  // completed (grants exactly once) or cancelled (target lost/out of
  // range/released/paused -- never switches to a "closer" target mid-swing).
  // Only kind:"resource" is ever a hold-harvest target -- blocks are picked
  // up instantly with a single E press (see sandboxTryPickupBlock).
  function sandboxHarvestTargetValid(o) {
    if (!obstacles.includes(o)) return false;
    if (!sandboxCanHarvest(o.resourceKey)) return false;
    return distanceSquared(player.x, player.y, o.x + o.width / 2, o.y + o.height / 2) <= HARVEST_RANGE * HARVEST_RANGE;
  }
  function sandboxFindHarvestTarget() {
    const near = obstaclesNear(player.x, player.y, HARVEST_RANGE + 30);
    let best = null, bestDistSq = Infinity;
    for (const o of near) {
      if (o.kind !== "resource") continue;
      if (!sandboxHarvestTargetValid(o)) continue;
      const dSq = distanceSquared(player.x, player.y, o.x + o.width / 2, o.y + o.height / 2);
      if (dSq < bestDistSq) { bestDistSq = dSq; best = o; }
    }
    return best;
  }
  function cancelHarvest() {
    harvestTarget = null;
    harvestProgressMs = 0;
    updateHarvestProgressUI();
  }
  function updateSandboxHarvest(delta) {
    if (!harvestHeld || buildMode) { cancelHarvest(); return; }
    if (harvestTarget && !sandboxHarvestTargetValid(harvestTarget)) cancelHarvest();
    if (!harvestTarget) {
      const found = sandboxFindHarvestTarget();
      if (!found) { updateHarvestProgressUI(); return; }
      harvestTarget = found;
      harvestProgressMs = 0;
    }
    const msNeeded = sandboxHarvestMsFor(harvestTarget.resourceKey);
    harvestProgressMs += delta;
    harvestTarget.hp = harvestTarget.maxHp * clamp(1 - harvestProgressMs / msNeeded, 0, 1);
    sandboxHarvestTick(harvestTarget, delta);
    if (harvestProgressMs >= msNeeded) {
      const finished = harvestTarget;
      harvestTarget = null; harvestProgressMs = 0; // cleared before granting -- never double-completes
      sandboxCompleteHarvest(finished);
      updateHarvestProgressUI();
      return;
    }
    updateHarvestProgressUI();
  }
  function sandboxCompleteHarvest(node) {
    const rt = SANDBOX_DB.resourceTypes[node.resourceKey];
    const amount = Math.floor(randRange(rt.yieldMin, rt.yieldMax + 1));
    inventory[rt.material] = Math.max(0, inventory[rt.material] + amount);
    const cx = node.x + node.width / 2, cy = node.y + node.height / 2;
    sandboxRemoveObstacle(node);
    spawnDustBurst(cx, cy);
    spawnImpactSpark(cx, cy, RESOURCE_FX_COLOR[node.resourceKey]);
    spawnDamageNumber(cx, cy - 12, `+${amount} ${MATERIAL_LABELS[rt.material]}`, RESOURCE_FX_COLOR[node.resourceKey]);
    sandboxRespawnQueue.push({ key: node.resourceKey, x: cx, y: cy, atMs: sandboxElapsedMs + randRange(rt.respawnMinMs, rt.respawnMaxMs) });
    refreshSandboxUI();
    announce(`+${amount} ${MATERIAL_LABELS[rt.material]}`);
  }
  // Instant pickup (single E press, no tool/hold needed): only ever
  // kind:"block", never map walls or resources. Returns the finished block
  // to inventory -- no raw-material refund. A short cooldown stops one
  // press (or one AGERA tap) from ever sweeping up more than one block.
  let lastBlockPickupAt = 0;
  function sandboxTryPickupBlock() {
    if (isWorldFrozen()) return false; // banners/shop/pause: no world mutation until combat resumes
    if (now - lastBlockPickupAt < BLOCK_PICKUP_COOLDOWN_MS) return true; // still cooling down; swallow the press
    const near = blocksNear(player.x, player.y, HARVEST_RANGE + 30);
    let best = null, bestDistSq = Infinity;
    for (const o of near) {
      const dSq = distanceSquared(player.x, player.y, o.x + o.width / 2, o.y + o.height / 2);
      if (dSq > HARVEST_RANGE * HARVEST_RANGE) continue;
      if (dSq < bestDistSq) { bestDistSq = dSq; best = o; }
    }
    if (!best) return false;
    lastBlockPickupAt = now;
    const bt = SANDBOX_DB.blockTypes[best.blockKey];
    const cx = best.x + best.width / 2, cy = best.y + best.height / 2;
    inventory.blocks[best.blockKey] = (inventory.blocks[best.blockKey] || 0) + 1;
    sandboxRemoveObstacle(best);
    spawnDustBurst(cx, cy);
    spawnRingEffect(cx, cy, 22, "#7cbb5d");
    spawnDamageNumber(cx, cy - 12, `+1 ${bt.label}`, "#efe7d8");
    refreshSandboxUI();
    announce(`+1 ${bt.label}`);
    return true;
  }
  function sandboxDestroyBlockByEnemy(block) {
    sandboxRemoveObstacle(block);
    spawnDustBurst(block.x + block.width / 2, block.y + block.height / 2);
    refreshSandboxUI();
  }
  function damageSandboxBlockByEnemy(block, amount) {
    if (!block || block.kind !== "block" || !obstacles.includes(block) || !Number.isFinite(amount) || amount <= 0) return;
    block.hp -= amount;
    block.hitFxUntil = now + (prefersReducedMotion() ? 60 : 140);
    if (block.hp <= 0) sandboxDestroyBlockByEnemy(block);
  }
  function damageSandboxBlocksInRadius(x, y, radius, amount) {
    for (const block of blocksNear(x, y, radius + 30)) {
      if (circleIntersectsAABB(x, y, radius, block)) damageSandboxBlockByEnemy(block, amount);
    }
  }
  function updateSandboxStructures(delta) {
    const campfire = blocksNear(player.x, player.y, 120).find((block) => {
      if (block.blockKey !== "campfire") return false;
      const bt = SANDBOX_DB.blockTypes.campfire;
      return distanceSquared(player.x, player.y, block.x + block.width / 2, block.y + block.height / 2) <= bt.healRadius * bt.healRadius;
    });
    const campfireType = SANDBOX_DB.blockTypes.campfire;
    if (campfire && player.hp < player.maxHp && now - player.lastDamagedAt >= campfireType.safeAfterMs) {
      campfireHealAccumulatorMs += delta;
      if (campfireHealAccumulatorMs >= 1000) {
        const ticks = Math.floor(campfireHealAccumulatorMs / 1000);
        campfireHealAccumulatorMs -= ticks * 1000;
        const before = player.hp;
        player.hp = Math.min(player.maxHp, player.hp + ticks * campfireType.healPerSecond);
        if (player.hp > before) {
          spawnDamageNumber(player.x, player.y - 14, `+${Math.round(player.hp - before)}`, "#7cbb5d");
          refreshSidePanel();
        }
      }
    } else {
      campfireHealAccumulatorMs = 0;
    }

    const trapType = SANDBOX_DB.blockTypes.spikeTrap;
    const traps = obstacles.filter((o) => o.kind === "block" && o.blockKey === "spikeTrap");
    for (const trap of traps) {
      if (!obstacles.includes(trap) || now < (trap.nextTriggerAt || 0)) continue;
      const cx = trap.x + trap.width / 2, cy = trap.y + trap.height / 2;
      const target = enemies.find((enemy) => !enemy.dead &&
        distanceSquared(cx, cy, enemy.x, enemy.y) <= (trapType.triggerRadius + enemy.radius) ** 2);
      if (!target) continue;
      trap.nextTriggerAt = now + trapType.cooldownMs;
      damageEnemy(target, trapType.damage, cx, cy);
      damageSandboxBlockByEnemy(trap, trapType.durabilityDamage);
      spawnRingEffect(cx, cy, trapType.triggerRadius, "#c9c4b3");
    }
  }
  // Called from updatePathing()'s stuck-enemy fallback (see below) --
  // resources and permanent map walls are never attacked, only kind:"block".
  function attackNearestBlock(enemy, dt) {
    let target = null, bestDistSq = Infinity;
    for (const o of blocksNear(enemy.x, enemy.y, enemy.radius + 40)) {
      const dSq = distanceSquared(enemy.x, enemy.y, o.x + o.width / 2, o.y + o.height / 2);
      if (dSq < bestDistSq) { bestDistSq = dSq; target = o; }
    }
    const range = enemy.radius + 32;
    if (!target || bestDistSq > range * range) return;
    damageSandboxBlockByEnemy(target, effectiveEnemyDamage(enemy) * dt * 0.6);
    sandboxHarvestTick(target, dt * 1000);
    // damageSandboxBlockByEnemy handles destruction and never grants a refund.
  }

  // ---- Building ----
  function aabbOverlap(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }
  function blockFootprintAt(wx, wy, blockKey) {
    const bt = SANDBOX_DB.blockTypes[blockKey];
    const gx = Math.floor(wx / BUILD_GRID), gy = Math.floor(wy / BUILD_GRID);
    return { gx, gy, x: gx * BUILD_GRID, y: gy * BUILD_GRID, width: bt.width, height: bt.height };
  }
  // Fast check used every frame for the live preview -- world bounds,
  // player, enemies, and existing obstacles (resources/blocks/map walls).
  function previewPlacementOk(fp) {
    if (fp.x < 0 || fp.y < 0 || fp.x + fp.width > currentMap.worldW || fp.y + fp.height > currentMap.worldH) return false;
    if (circleIntersectsAABB(player.x, player.y, PLAYER_RADIUS + 4, fp)) return false;
    for (const e of enemies) { if (circleIntersectsAABB(e.x, e.y, e.radius + 2, fp)) return false; }
    for (const o of obstaclesNear(fp.x + fp.width / 2, fp.y + fp.height / 2, 60)) { if (aabbOverlap(fp, o)) return false; }
    return true;
  }
  // Counts cells in the world position's nav component, capped early --
  // used to detect a placement that would seal the player into a pocket.
  function navComponentSizeAt(wx, wy, capAt) {
    const g = worldToGrid(wx, wy);
    const comp = componentAt(g.gx, g.gy);
    if (comp === -1) return 0;
    let count = 0;
    for (let i = 0; i < navGrid.componentId.length; i++) { if (navGrid.componentId[i] === comp) { count++; if (count > capAt) break; } }
    return count;
  }
  function sandboxFirstOwnedBlockType() { return Object.keys(inventory.blocks).find((k) => inventory.blocks[k] > 0) || null; }
  // Placement and the live preview both snap through blockFootprintAt() and
  // previewPlacementOk() -- green preview always means placement will
  // succeed. The full trap-check (buildNavGrid + component size) only runs
  // here at commit time, tentatively, and is rolled back on rejection --
  // nothing is consumed unless the block is actually kept.
  function tryPlaceBlockAt(wx, wy) {
    if (isWorldFrozen()) return; // banners/shop/pause: no world mutation until combat resumes
    if (!buildMode || !selectedBlockType || (inventory.blocks[selectedBlockType] || 0) <= 0) return;
    const fp = blockFootprintAt(wx, wy, selectedBlockType);
    if (!previewPlacementOk(fp)) { announce("Can't place here"); return; }
    const bt = SANDBOX_DB.blockTypes[selectedBlockType];
    const ob = {
      id: nextSandboxObstacleId--, x: fp.x, y: fp.y, width: fp.width, height: fp.height, type: "wall", destructible: false, hp: bt.hp, maxHp: bt.hp,
      kind: "block", blockKey: selectedBlockType, hitFxUntil: 0, tickAccumMs: 0,
    };
    obstacles.push(ob);
    buildNavGrid();
    if (navComponentSizeAt(player.x, player.y, 12) <= 12) {
      obstacles.pop();
      buildNavGrid();
      announce("Can't place here");
      return;
    }
    rebuildObstacleSpatialIndex();
    inventory.blocks[selectedBlockType]--;
    if ((inventory.blocks[selectedBlockType] || 0) <= 0) selectedBlockType = sandboxFirstOwnedBlockType();
    const cx = fp.x + fp.width / 2, cy = fp.y + fp.height / 2;
    spawnRingEffect(cx, cy, 26, "#7cbb5d");
    spawnDustBurst(cx, cy);
    refreshSandboxUI();
    playUpgradeSound();
  }
  // Desktop's round icon button and mobile's BYGG button are the same
  // toggle, mirrored in the DOM -- kept in sync from one place.
  function syncBuildToggleButtons(pressed) {
    if (btnBuildToggle) btnBuildToggle.setAttribute("aria-pressed", String(pressed));
    if (btnTouchBuild) btnTouchBuild.setAttribute("aria-pressed", String(pressed));
  }
  function toggleBuildMode() {
    if (gameMode !== "sandbox" || state !== "playing") return;
    buildMode = !buildMode;
    if (buildMode) {
      if (!selectedBlockType || (inventory.blocks[selectedBlockType] || 0) <= 0) selectedBlockType = sandboxFirstOwnedBlockType();
      firing = false;
    }
    syncBuildToggleButtons(buildMode);
    refreshSandboxUI();
    announce(buildMode ? "Build mode on" : "Build mode off");
  }

  // ---- Crafting ----
  function canAffordRecipe(recipe) { return Object.keys(recipe.cost).every((mat) => inventory[mat] >= recipe.cost[mat]); }
  // Crafting a tool marks it owned (inventory.tools) forever -- no
  // durability -- and auto-equips it. Crafting a block adds one to its
  // stack. Exactly one grant per call; UI only re-renders after the state
  // actually changed.
  function craftItem(recipe) {
    if (!canAffordRecipe(recipe)) return;
    Object.keys(recipe.cost).forEach((mat) => { inventory[mat] = Math.max(0, inventory[mat] - recipe.cost[mat]); });
    if (recipe.kind === "tool") {
      inventory.tools[recipe.grants] = true;
      activeTool = recipe.grants;
    } else if (recipe.kind === "block") {
      inventory.blocks[recipe.grants] = (inventory.blocks[recipe.grants] || 0) + 1;
      if (!selectedBlockType) selectedBlockType = recipe.grants;
    }
    playUpgradeSound();
    refreshSandboxUI();
  }
  function renderCraftRecipes() {
    craftRecipesEl.innerHTML = "";
    SANDBOX_DB.recipes.forEach((r) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "upgrade-choice";
      const owned = r.kind === "tool" && inventory.tools[r.grants];
      const affordable = canAffordRecipe(r);
      btn.disabled = owned || !affordable;
      const costText = Object.keys(r.cost).map((m) => `${r.cost[m]} ${MATERIAL_LABELS[m]}`).join(", ");
      const metaText = owned ? "Owned" : r.kind === "block" ? `${costText} · Owned: ${inventory.blocks[r.grants] || 0}` : costText;
      // Unaffordable items state exactly what's missing instead of just looking disabled.
      const requirementText = !owned && !affordable ? `Requires ${costText}` : "";
      btn.innerHTML =
        `<span class="upgrade-choice__name">${r.name}</span>` +
        `<span class="upgrade-choice__meta">${metaText}</span>` +
        `<span class="upgrade-choice__desc">${r.desc}</span>` +
        (requirementText ? `<span class="upgrade-choice__requirement">${requirementText}</span>` : "");
      btn.addEventListener("click", () => { craftItem(r); returnFocusToGame(); });
      craftRecipesEl.appendChild(btn);
    });
    craftWoodEl.textContent = String(inventory.wood);
    craftStoneEl.textContent = String(inventory.stone);
    craftMineralEl.textContent = String(inventory.mineral);
  }
  // Quick-craft is non-modal: toggling it never touches state/firing/harvest
  // and never freezes the world -- see isWorldFrozen().
  function toggleQuickCraft() {
    if (gameMode !== "sandbox") return;
    craftingOpen = !craftingOpen;
    quickCraftEl.classList.toggle("is-collapsed", !craftingOpen);
    btnCraftToggle.setAttribute("aria-pressed", String(craftingOpen));
  }

  function refreshSandboxPanel() {
    if (gameMode !== "sandbox") return;
    setText(panelSandboxWoodEl, "sbWood", String(inventory.wood));
    setText(panelSandboxStoneEl, "sbStone", String(inventory.stone));
    setText(panelSandboxMineralEl, "sbMineral", String(inventory.mineral));
    setText(panelSandboxToolEl, "sbTool", TOOL_LABELS[activeTool]);
  }

  // Coins already have their own top-left HUD stat -- the hotbar line only
  // needs to repeat the raw-material counts so nothing is shown twice.

  // Bottom hotbar: owned tools first (fixed order), then all block types
  // (0-owned shown disabled, not hidden). Pure render of inventory/
  // activeTool/selectedBlockType/buildMode -- never mutates state itself.
  // Split so a coins-only change (every kill) doesn't rebuild the slot
  // buttons -- only the cheap text line updates on that path.
  function renderHotbarMaterials() {
    if (gameMode !== "sandbox") return;
    hotbarMaterialsEl.textContent = `Wood ${inventory.wood} · Stone ${inventory.stone} · Mineral ${inventory.mineral}`;
  }
  function renderHotbar() {
    if (gameMode !== "sandbox") return;
    renderHotbarMaterials();
    hotbarSlotsEl.innerHTML = "";
    TOOL_CYCLE_ORDER.forEach((key) => {
      const owned = inventory.tools[key];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hotbar__slot";
      btn.disabled = !owned;
      btn.setAttribute("aria-pressed", String(owned && activeTool === key));
      btn.setAttribute("aria-label", owned ? TOOL_LABELS[key] : `${TOOL_LABELS[key]} (locked)`);
      btn.innerHTML = `<span class="hotbar__slot-label">${TOOL_LABELS[key]}</span>` + (!owned ? `<span class="hotbar__slot-count">Locked</span>` : "");
      if (owned) btn.addEventListener("click", () => { selectSandboxItem(key); returnFocusToGame(); });
      hotbarSlotsEl.appendChild(btn);
    });
    Object.keys(SANDBOX_DB.blockTypes).forEach((key) => {
      const bt = SANDBOX_DB.blockTypes[key];
      const count = inventory.blocks[key] || 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hotbar__slot";
      btn.disabled = count <= 0;
      btn.setAttribute("aria-pressed", String(buildMode && selectedBlockType === key));
      btn.setAttribute("aria-label", `${bt.label}, ${count} owned`);
      btn.innerHTML = `<span class="hotbar__slot-label">${bt.label}</span><span class="hotbar__slot-count">${count}</span>`;
      if (count > 0) btn.addEventListener("click", () => { selectSandboxItem(key); returnFocusToGame(); });
      hotbarSlotsEl.appendChild(btn);
    });
    renderBuildHint();
  }
  // Build mode is already shown on the HUD toggle and the highlighted hotbar
  // slot -- this line adds the two things neither of those convey: cost and
  // how to actually place the block.
  function renderBuildHint() {
    if (gameMode !== "sandbox") return;
    if (!buildMode || !selectedBlockType) { buildHintEl.hidden = true; return; }
    const bt = SANDBOX_DB.blockTypes[selectedBlockType];
    const costText = Object.keys(bt.cost).map((m) => `${bt.cost[m]} ${MATERIAL_LABELS[m]}`).join(", ");
    const instruction = touchControlsActive ? "tap to place" : "left-click to place";
    buildHintEl.textContent = `Building: ${bt.label} (${costText}) — ${instruction}`;
    buildHintEl.hidden = false;
  }
  function sandboxSelectTool(key) {
    if (!inventory.tools[key]) return;
    activeTool = key;
    buildMode = false;
    syncBuildToggleButtons(false);
    refreshSandboxUI();
    announce(`Tool: ${TOOL_LABELS[key]}`);
  }
  function sandboxSelectBlock(key) {
    if ((inventory.blocks[key] || 0) <= 0) return;
    if (buildMode && selectedBlockType === key) {
      buildMode = false;
    } else {
      selectedBlockType = key;
      buildMode = true;
    }
    syncBuildToggleButtons(buildMode);
    refreshSandboxUI();
    announce(buildMode ? `Building: ${SANDBOX_DB.blockTypes[key].label}` : "Build mode off");
  }

  // ========================================================================
  // UNIFIED GAMEPLAY ACTIONS
  // Desktop (keyboard/mouse/hotbar clicks) and mobile (joysticks/touch
  // buttons/hotbar taps) both call these instead of duplicating harvesting/
  // shooting/building/crafting/shop logic in two places.
  // ========================================================================
  function setMoveVector(x, y) { joyMoveX = x; joyMoveY = y; }
  function setAimVector(angle) { joyAimAngle = angle; aimInputMethod = "joystick"; }
  function setFiring(active) { firing = active; }
  // Pickup-first, harvest-fallback -- the single path both `E` and AGERA use.
  function trySandboxInteract() {
    if (gameMode !== "sandbox") return;
    if (!sandboxTryPickupBlock()) harvestHeld = true;
  }
  function selectSandboxItem(key) {
    if (TOOL_CYCLE_ORDER.includes(key)) sandboxSelectTool(key);
    else if (SANDBOX_DB.blockTypes[key]) sandboxSelectBlock(key);
  }
  function cycleOwnedTool(direction) {
    if (gameMode !== "sandbox" || isWorldFrozen()) return;
    const owned = TOOL_CYCLE_ORDER.filter((k) => inventory.tools[k]);
    if (owned.length < 2) return; // nothing meaningful to switch between
    let idx = owned.indexOf(activeTool);
    if (idx === -1) idx = 0;
    idx = (idx + direction + owned.length) % owned.length;
    activeTool = owned[idx];
    refreshSandboxUI();
    announce(`Tool: ${TOOL_LABELS[activeTool]}`);
  }
  function openSandboxShop() { sandboxOpenShop(false); }
  // Single place that re-renders every sandbox UI surface from state --
  // called after any inventory/tool/selection change, never every frame.
  function refreshSandboxUI() {
    refreshSandboxPanel();
    renderHotbar();
    renderCraftRecipes();
  }
  // Cheap coins-only refresh (every kill) -- avoids rebuilding hotbar slots
  // or the recipe list just because the balance changed.
  function updateSandboxCoinsUI() {
    if (gameMode !== "sandbox") return;
    setText(coinsValueEl, "sbCoinsHud", String(sandboxCoins));
    renderHotbarMaterials();
    if (sandboxPhase === "shop" && shopCoinsEl) shopCoinsEl.textContent = String(sandboxCoins);
  }

  // ---- Upgrade shop (reuses upgrades.js DEFS/isAvailable/levelOf/apply/preview) ----
  const SHOP_RARITY_PRICE = { common: 10, rare: 18, legendary: 45, synergy: 45 };
  const SHOP_OFFER_COUNT = 5;
  function sandboxPriceFor(def, ctx) {
    const base = SHOP_RARITY_PRICE[def.rarity] || 10;
    const level = def.levelOf(ctx);
    const lvl = typeof level === "number" ? level : 0;
    return Math.round(base * Math.pow(1.2, lvl));
  }
  // Simple weighted-random sample without replacement (reuses the same
  // rarity weights as the waves-mode draft) -- distinct from
  // UPGRADE_DB.pickDraftChoices(), which is hardcoded to exactly 3 curated
  // slots and isn't a fit for a priced 4-5 offer shop.
  function sandboxPickShopOffers(ctx, count) {
    const pool = UPGRADE_DB.DEFS.filter((d) => d.isAvailable(ctx));
    const chosen = [];
    for (let i = 0; i < count && pool.length > 0; i++) {
      const total = pool.reduce((s, d) => s + UPGRADE_DB.RARITIES[d.rarity].weight, 0);
      let r = Math.random() * total, idx = pool.length - 1;
      for (let j = 0; j < pool.length; j++) {
        r -= UPGRADE_DB.RARITIES[pool[j].rarity].weight;
        if (r <= 0) { idx = j; break; }
      }
      chosen.push(pool[idx]);
      pool.splice(idx, 1);
    }
    return chosen;
  }
  function renderSandboxShop() {
    const ctx = draftCtx(round);
    shopCoinsEl.textContent = String(sandboxCoins);
    shopOffersEl.innerHTML = "";
    sandboxShopOffers.forEach((def) => {
      if (!def.isAvailable(ctx)) return; // bought to max since offered -- never shown as purchasable
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `upgrade-choice upgrade-choice--${def.rarity}`;
      const level = def.levelOf(ctx);
      const rarityMeta = UPGRADE_DB.RARITIES[def.rarity];
      const price = sandboxPriceFor(def, ctx);
      btn.disabled = sandboxCoins < price;
      if (btn.disabled) btn.title = "Not enough coins";
      const maxText = def.maxLevel !== null ? ` / ${def.maxLevel}` : "";
      const levelText = level !== null ? `Level ${level}${maxText} &rarr; ${level + 1}${maxText}` : "";
      const previewText = def.preview ? def.preview(ctx) : "";
      btn.innerHTML =
        `<span class="upgrade-choice__rarity upgrade-choice__rarity--${def.rarity}">${rarityMeta.label}</span>` +
        `<span class="upgrade-choice__name">${def.name}</span>` +
        `<span class="upgrade-choice__desc">${def.description}</span>` +
        (previewText ? `<span class="upgrade-choice__preview">${previewText}</span>` : "") +
        (levelText ? `<span class="upgrade-choice__preview">${levelText}</span>` : "") +
        `<span class="upgrade-choice__meta">${price} coins</span>`;
      btn.addEventListener("click", () => { sandboxBuyUpgrade(def); returnFocusToGame(); });
      shopOffersEl.appendChild(btn);
    });
    btnShopHeal.disabled = sandboxShopUsedHeal || sandboxCoins < 8 || player.hp >= player.maxHp;
    btnShopHeal.title = sandboxShopUsedHeal ? "Already used this visit" : player.hp >= player.maxHp ? "HP already full" : sandboxCoins < 8 ? "Not enough coins" : "";
    btnShopShield.disabled = sandboxShopUsedShield || sandboxCoins < 10;
    btnShopShield.title = sandboxShopUsedShield ? "Already used this visit" : sandboxCoins < 10 ? "Not enough coins" : "";
    btnShopReroll.disabled = sandboxShopRerollUsed || sandboxCoins < 5;
    btnShopReroll.title = sandboxShopRerollUsed ? "Already used this visit" : sandboxCoins < 5 ? "Not enough coins" : "";
    btnShopNextRound.hidden = !sandboxShopBetweenRounds;
    btnShopClose.hidden = sandboxShopBetweenRounds;
  }
  function sandboxBuyUpgrade(def) {
    if (sandboxPhase !== "shop") return;
    const ctx = draftCtx(round);
    if (!def.isAvailable(ctx)) return;
    const price = sandboxPriceFor(def, ctx);
    if (sandboxCoins < price) return;
    sandboxCoins -= price;
    def.apply(ctx); // exactly once
    const level = def.levelOf(ctx);
    upgradeHistory.push({ name: def.name, level, rarity: def.rarity });
    (def.tags || []).forEach((t) => { buildTagCounts[t] = (buildTagCounts[t] || 0) + 1; });
    refreshUpgradeHistory();
    refreshWeaponList();
    refreshSidePanel();
    updateSandboxCoinsUI();
    renderSandboxShop();
    playUpgradeSound();
  }
  function sandboxBuyHeal() {
    if (sandboxPhase !== "shop" || sandboxShopUsedHeal || sandboxCoins < 8 || player.hp >= player.maxHp) return;
    sandboxCoins -= 8;
    sandboxShopUsedHeal = true;
    player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.3);
    refreshSidePanel();
    updateSandboxCoinsUI();
    renderSandboxShop();
    playUpgradeSound();
  }
  function sandboxBuyShield() {
    if (sandboxPhase !== "shop" || sandboxShopUsedShield || sandboxCoins < 10) return;
    sandboxCoins -= 10;
    sandboxShopUsedShield = true;
    player.shield = (player.shield || 0) + 20;
    refreshSidePanel();
    updateSandboxCoinsUI();
    renderSandboxShop();
    playUpgradeSound();
  }
  function sandboxRerollShop() {
    if (sandboxPhase !== "shop" || sandboxShopRerollUsed || sandboxCoins < 5) return;
    const ctx = draftCtx(round);
    const prevIds = new Set(sandboxShopOffers.map((d) => d.id));
    let attempt = sandboxPickShopOffers(ctx, SHOP_OFFER_COUNT);
    let tries = 0;
    while (tries < 5 && attempt.length > 0 && attempt.every((d) => prevIds.has(d.id))) {
      attempt = sandboxPickShopOffers(ctx, SHOP_OFFER_COUNT);
      tries++;
    }
    if (attempt.length === 0 || attempt.every((d) => prevIds.has(d.id))) {
      announce("No new offers to show");
      return; // never charge if nothing new could be generated
    }
    sandboxCoins -= 5;
    sandboxShopRerollUsed = true;
    sandboxShopOffers = attempt;
    updateSandboxCoinsUI();
    renderSandboxShop();
    playUpgradeSound();
  }
  function sandboxOpenShop(betweenRounds) {
    if (gameMode !== "sandbox" || state !== "playing") return;
    if (sandboxPhase === "shop") return;
    if (!betweenRounds && sandboxPhase !== "combat") return; // no manual open during round banners
    sandboxShopBetweenRounds = betweenRounds;
    sandboxShopUsedHeal = false;
    sandboxShopUsedShield = false;
    if (betweenRounds || sandboxShopOffers.length === 0) {
      sandboxShopOffers = sandboxPickShopOffers(draftCtx(round), SHOP_OFFER_COUNT);
    }
    sandboxPhase = "shop";
    firing = false;
    harvestHeld = false;
    renderSandboxShop();
    overlayShop.classList.remove("overlay--hidden");
    const firstBtn = shopOffersEl.querySelector("button:not(:disabled)");
    (firstBtn || (betweenRounds ? btnShopNextRound : btnShopClose)).focus();
    announce("Shop open");
  }
  function sandboxCloseShopMidRound() {
    if (sandboxPhase !== "shop" || sandboxShopBetweenRounds) return;
    sandboxPhase = "combat";
    overlayShop.classList.add("overlay--hidden");
    btnShopToggle.focus();
    announce("Shop closed");
  }
  function sandboxStartNextRoundFromShop() {
    if (sandboxPhase !== "shop" || !sandboxShopBetweenRounds) return;
    overlayShop.classList.add("overlay--hidden");
    sandboxStartRound(round + 1);
  }

  // ---- Rounds: finite target per round, regional spawns, far-away cull ----
  function updateSandboxRespawns() {
    if (sandboxRespawnQueue.length === 0) return;
    const ready = sandboxRespawnQueue.filter((r) => r.atMs <= sandboxElapsedMs);
    if (ready.length === 0) return;
    sandboxRespawnQueue = sandboxRespawnQueue.filter((r) => r.atMs > sandboxElapsedMs);
    const spawned = [];
    ready.forEach((r) => {
      const blocked = distance(r.x, r.y, player.x, player.y) < 120 ||
        collidesWithObstacles(r.x, r.y, 20, true) ||
        enemies.some((e) => distance(e.x, e.y, r.x, r.y) < e.radius + 20);
      if (blocked) {
        r.atMs = sandboxElapsedMs + 5000;
        sandboxRespawnQueue.push(r);
        return;
      }
      spawned.push(sandboxSpawnResourceObstacle(r.key, r.x, r.y));
    });
    if (spawned.length === 0) return;
    // Spatial index must include the new obstacles before the dirty-rect
    // nav update queries it, or a resource's own cell won't read blocked.
    rebuildObstacleSpatialIndex();
    spawned.forEach((ob) => markGridRectWalkable(ob.x, ob.y, ob.width, ob.height));
  }
  const SANDBOX_MAX_PER_REGION = 16;
  const SANDBOX_DESPAWN_GRACE_MS = 3000; // never despawn something hit in the last 3s

  function sandboxRoundTargetFor(n) { return Math.min(60, 6 + n * 2); }
  function sandboxConcurrentCapFor(n) { return Math.min(18, 6 + Math.floor(n / 2)); }

  // Only runs during sandboxPhase "combat" (update() is skipped entirely
  // while isWorldFrozen(), which covers roundIntro/roundOutro/shop too).
  // Region-curated list, narrowed to what's actually unlocked this round
  // and still has maxAlive headroom (Juggernaut's late-round exception
  // included) -- unlockRound always applies even if the player reaches a
  // region early.
  function sandboxSpawnableTypesForRegion(region) {
    return region.enemyTypes.filter((key) => {
      const type = ENEMY_DB.TYPES[key];
      if (round < type.unlockRound) return false;
      if (type.maxAlive) {
        const cap = type.maxAliveLateRound && round >= type.maxAliveLateRoundAt ? type.maxAliveLateRound : type.maxAlive;
        if (typeAliveCount(key) >= cap) return false;
      }
      return true;
    });
  }
  function sandboxSpawnSingle(region, spawnable) {
    const typeKey = pickRandom(spawnable);
    const type = ENEMY_DB.TYPES[typeKey];
    const pos = sandboxPickSpawnPosition(region, type.radius, 16);
    if (!pos) return false;
    const enemy = spawnEnemyAt(typeKey, pos.x, pos.y);
    enemy.spawnRegionId = region.id;
    maybeApplyElite(enemy);
    sandboxSpawned++;
    return true;
  }
  function updateSandboxDirector(delta) {
    sandboxElapsedMs += delta;
    updateSandboxRespawns();
    sandboxSpawnTimer -= delta;
    if (sandboxSpawnTimer <= 0) {
      sandboxSpawnTimer = randRange(700, 1400);
      const regularAlive = enemies.reduce((n, e) => n + (e === boss ? 0 : 1), 0);
      if (sandboxSpawned < sandboxRoundTarget && regularAlive < sandboxConcurrentCap) {
        const region = sandboxActiveRegion();
        const spawnable = sandboxSpawnableTypesForRegion(region);
        if (spawnable.length > 0) {
          const remainingSlots = Math.min(sandboxRoundTarget - sandboxSpawned, sandboxConcurrentCap - regularAlive);
          const group = tryPickGroup(spawnable);
          let spawnedGroup = false;
          if (group && group.members.length <= remainingSlots) {
            const placements = group.members.map((m) => ({ m, pos: sandboxPickSpawnPosition(region, ENEMY_DB.TYPES[m].radius, 16) }));
            if (placements.every((p) => p.pos)) {
              const groupId = nextGroupId++;
              placements.forEach(({ m, pos }) => {
                const enemy = spawnEnemyAt(m, pos.x, pos.y);
                enemy.spawnRegionId = region.id;
                enemy.groupId = groupId;
                maybeApplyElite(enemy);
                sandboxSpawned++;
              });
              announce("A group of enemies appears");
              spawnedGroup = true;
            }
          }
          if (!spawnedGroup) sandboxSpawnSingle(region, spawnable);
        }
      }
    }
    // Culling never touches the boss, and frees a regular enemy's slot so
    // the director spawns a replacement -- a round can never stall because
    // something was culled instead of killed. Summons never held a slot in
    // the first place (see behaviorSummoner/killEnemy), so culling one must
    // never free a slot either.
    if (enemies.length > 0) {
      const cullDistSq = SANDBOX_CULL_DIST * SANDBOX_CULL_DIST;
      const before = enemies.length;
      enemies = enemies.filter((e) => {
        if (e === boss) return true;
        if (now - e.lastDamagedAt < SANDBOX_DESPAWN_GRACE_MS) return true; // recently hit: never auto-despawn
        if (distanceSquared(e.x, e.y, player.x, player.y) <= cullDistSq) return true;
        const s = worldToScreen(e.x, e.y);
        if (s.x > -80 && s.x < viewportW + 80 && s.y > -80 && s.y < viewportH + 80) return true; // still onscreen
        if (e.countsForRound) sandboxSpawned = Math.max(0, sandboxSpawned - 1); // free the slot, no kill credit
        return false; // far away, offscreen, undamaged: removed silently, no score
      });
      if (enemies.length !== before) updateHudEnemiesLeft();
    }
    sandboxCheckRoundComplete();
  }
  function sandboxCheckRoundComplete() {
    const regularAlive = enemies.some((e) => e !== boss && e.countsForRound);
    const targetMet = sandboxKilled >= sandboxRoundTarget && !regularAlive;
    const bossDone = !sandboxBossRoundActive || boss === null;
    if (targetMet && bossDone) sandboxEndRound();
  }
  // Reuses roundBanner/roundBannerTextEl (same elements/styles as waves
  // mode's "ROUND N" banner) for both the round-start and round-clear
  // messages -- only the text and sandboxPhase differ.
  function sandboxStartRound(n) {
    round = n;
    sandboxBossRoundActive = n % SANDBOX_BOSS_ROUND_INTERVAL === 0;
    sandboxRoundTarget = sandboxRoundTargetFor(n);
    sandboxConcurrentCap = sandboxConcurrentCapFor(n);
    sandboxSpawned = 0;
    sandboxKilled = 0;
    sandboxSpawnTimer = 0;
    boss = null;
    sandboxPhase = "roundIntro";
    sandboxPhaseTimerMs = 1200;
    roundBannerTextEl.textContent = sandboxBossRoundActive ? `BOSS ROUND ${n}` : `ROUND ${n}`;
    roundBanner.classList.remove("overlay--hidden");
    updateHudEnemiesLeft();
    refreshSidePanel();
    announce(sandboxBossRoundActive ? `Boss round ${n} starting` : `Round ${n} starting`);
  }
  function sandboxBeginCombat() {
    roundBanner.classList.add("overlay--hidden");
    sandboxPhase = "combat";
    if (sandboxBossRoundActive) spawnBoss(round);
  }
  function sandboxEndRound() {
    enemies = [];
    enemyBullets = [];
    groundHazards = [];
    recentDeaths = [];
    updateHudEnemiesLeft();
    updateBossBar();
    sandboxRoundBonus = 5 + round * 2;
    sandboxCoins = Math.max(0, sandboxCoins + sandboxRoundBonus); // exactly once
    sandboxTotalCoinsEarned += sandboxRoundBonus;
    updateSandboxCoinsUI();
    sandboxPhase = "roundOutro";
    sandboxPhaseTimerMs = 1400;
    roundBannerTextEl.innerHTML = `ROUND ${round} CLEAR<br><span class="round-banner__bonus">+${sandboxRoundBonus} round bonus</span>`;
    roundBanner.classList.remove("overlay--hidden");
    playRoundClearSound();
    announce(`Round ${round} cleared. +${sandboxRoundBonus} coins.`);
  }
  function sandboxBeginShopAfterRound() {
    roundBanner.classList.add("overlay--hidden");
    roundBannerTextEl.innerHTML = "";
    sandboxOpenShop(true);
  }
  function sandboxPickSpawnPosition(region, radius, attempts) {
    const minDist = Math.max(SANDBOX_MIN_SPAWN_DIST, Math.hypot(viewportW, viewportH) / 2 + 80);
    const playerCell = worldToGrid(player.x, player.y);
    const playerComp = componentAt(playerCell.gx, playerCell.gy);
    for (let i = 0; i < attempts; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = minDist + Math.random() * 300;
      const x = clamp(player.x + Math.cos(angle) * dist, 40, currentMap.worldW - 40);
      const y = clamp(player.y + Math.sin(angle) * dist, 40, currentMap.worldH - 40);
      const margin = radius + 8;
      if (x < region.x + margin || x > region.x + region.width - margin ||
          y < region.y + margin || y > region.y + region.height - margin) continue;
      if (collidesWithObstacles(x, y, radius + 6, true)) continue;
      // Don't spawn wedged directly against a resource/block either, even
      // if the exact point is technically clear.
      if (obstaclesNear(x, y, radius + 34).some((o) => o.kind === "resource" || o.kind === "block")) continue;
      const g = worldToGrid(x, y);
      if (!isWalkable(g.gx, g.gy)) continue;
      if (playerComp !== -1 && componentAt(g.gx, g.gy) !== playerComp) continue;
      return { x, y };
    }
    const fallbackMargin = radius + 8;
    for (let i = 0; i < attempts * 2; i++) {
      const x = randRange(region.x + fallbackMargin, region.x + region.width - fallbackMargin);
      const y = randRange(region.y + fallbackMargin, region.y + region.height - fallbackMargin);
      if (distance(x, y, player.x, player.y) < minDist) continue;
      if (collidesWithObstacles(x, y, radius + 6, true)) continue;
      if (obstaclesNear(x, y, radius + 34).some((o) => o.kind === "resource" || o.kind === "block")) continue;
      const g = worldToGrid(x, y);
      if (!isWalkable(g.gx, g.gy)) continue;
      if (playerComp !== -1 && componentAt(g.gx, g.gy) !== playerComp) continue;
      return { x, y };
    }
    return null;
  }

  // ========================================================================
  // GAME LIFECYCLE
  // ========================================================================
  function createPlayer(spawn) {
    return {
      x: spawn.x, y: spawn.y, maxHp: effectiveMaxHp(), hp: effectiveMaxHp(), shield: 0,
      aimAngle: -Math.PI / 2, invulnUntil: 0, hitFlashUntil: 0, lastDamagedAt: -Infinity, walkPhase: 0,
    };
  }
  function resetMoveInput() { moveInput.up = false; moveInput.down = false; moveInput.left = false; moveInput.right = false; }
  function resetStickThumb(thumbEl) { thumbEl.style.transform = "translate(-50%, -50%)"; }
  // Clears joystick movement/firing and releases tracked pointers whenever
  // the game pauses, quits, or an overlay opens -- called alongside the
  // existing precisionAim/firing resets at each of those points.
  function resetTouchControls() {
    setMoveVector(0, 0);
    setFiring(false);
    leftStickPointerId = null;
    rightStickPointerId = null;
    touchBuildPointerId = null;
    resetStickThumb(joyMoveThumb);
    resetStickThumb(joyAimThumb);
    // Sandbox: never leave harvesting/building active across a pause,
    // overlay open, quit, or game-over transition. Quick-craft/hotbar are
    // non-modal and stay exactly as the player left them -- pause's own
    // overlay already covers them visually, same as the joysticks/HUD.
    harvestHeld = false;
    harvestTarget = null;
    harvestProgressMs = 0;
    if (harvestProgressEl) harvestProgressEl.classList.add("overlay--hidden");
    buildMode = false;
    syncBuildToggleButtons(false);
  }
  function hideAllOverlays() {
    overlayStart.classList.add("overlay--hidden");
    overlayPause.classList.add("overlay--hidden");
    overlayUpgrade.classList.add("overlay--hidden");
    overlayGameOver.classList.add("overlay--hidden");
    overlayConfirmQuit.classList.add("overlay--hidden");
    roundBanner.classList.add("overlay--hidden");
    mapBanner.classList.add("overlay--hidden");
  }

  function newGame() {
    loadMap(gameMode === "sandbox" ? "wilderness" : selectedMapChoice);
    round = 1;
    score = 0;
    bullets = []; enemyBullets = []; enemies = []; particles = []; effects = []; damageNumbers = []; drones = [];
    groundHazards = []; recentDeaths = []; nextGroupId = 1; playerVelX = 0; playerVelY = 0;
    boss = null;
    nextEnemyId = 1;
    totalShotsFired = 0;
    killsSinceFrostNova = 0;
    regenTimer = 0;
    fortressStillTimer = 0;
    fortressActive = false;
    gunRunnerMeter = 0;
    gunRunnerBoostUntil = 0;
    playerRecoil = 0;
    playerDeathAnim = 0;
    playerUpgrades = { maxHpLevel: 0, moveSpeedLevel: 0, armorLevel: 0 };
    globalUpgrades = createGlobalUpgrades();
    buildTagCounts = {};
    lastDraftIds = [];
    resetWeaponsState();
    upgradeHistory = [];
    player = createPlayer(currentMap.playerSpawn);
    resetMoveInput();
    precisionAim = false;
    firing = false;
    resetTouchControls();
    nextWeaponSwitchAllowedAt = 0;
    muzzleFlash = null;
    camera.x = clamp(player.x - viewportW / 2, 0, Math.max(0, currentMap.worldW - viewportW));
    camera.y = clamp(player.y - viewportH / 2, 0, Math.max(0, currentMap.worldH - viewportH));
    refreshWeaponList();
    refreshUpgradeHistory();
    refreshSidePanel();
    resetSandboxRuntimeState();
    if (gameMode === "sandbox") { initSandboxWorld(); startSandboxRun(); }
    else { startRound(1); }
  }

  function startSandboxRun() {
    boss = null;
    bossRoundActive = false;
    player.shield = 0;
    updateBossBar();
    refreshSandboxUI();
    sandboxStartRound(1);
  }

  function startGame() {
    ensureAudio();
    const modeChosen = modeSelectEl.querySelector('input[name="mode"]:checked');
    gameMode = modeChosen ? modeChosen.value : "waves";
    localStorage.setItem(GAME_MODE_KEY, gameMode);
    document.body.classList.toggle("mode-sandbox", gameMode === "sandbox");
    panelSandboxEl.hidden = gameMode !== "sandbox";
    const chosen = mapSelectEl.querySelector('input[name="map"]:checked');
    selectedMapChoice = chosen ? chosen.value : "depot";
    localStorage.setItem(LAST_MAP_KEY, selectedMapChoice);
    newGame();
    state = "playing";
    hideAllOverlays();
    updateControls();
    announce(`Defense started on ${currentMap.name}`);
    playStartSound();
  }

  function togglePause() {
    if (state === "playing" || state === "betweenRounds" || state === "mapTransition") {
      stateBeforePause = state;
      state = "paused";
      precisionAim = false;
      firing = false;
      resetTouchControls();
      overlayPause.classList.remove("overlay--hidden");
      updateControls();
      announce("Paused");
    } else if (state === "paused") {
      state = stateBeforePause;
      overlayPause.classList.add("overlay--hidden");
      updateControls();
      announce("Resuming");
    }
  }

  // Stops the current run and returns to the start screen. Does not touch
  // highScore/bestRound/settings, and never records the abandoned run --
  // newGame() (called on the next "Start Defense") resets round/score/
  // upgrades from scratch, so no leftover state can carry into a new run.
  function quitToStart() {
    state = "start";
    precisionAim = false;
    firing = false;
    resetTouchControls();
    resetMoveInput();
    bullets = []; enemyBullets = []; enemies = []; particles = []; effects = []; damageNumbers = []; drones = [];
    groundHazards = []; recentDeaths = [];
    boss = null;
    resetSandboxRuntimeState();
    document.body.classList.remove("mode-sandbox");
    panelSandboxEl.hidden = true;
    hideAllOverlays();
    overlayStart.classList.remove("overlay--hidden");
    updateControls();
    announce("Game quit");
  }

  function openQuitConfirm() {
    if (confirmingQuit || state !== "paused") return;
    confirmingQuit = true;
    overlayPause.classList.add("overlay--hidden");
    overlayConfirmQuit.classList.remove("overlay--hidden");
    btnConfirmQuit.focus();
    announce("Quit the current game?");
  }
  function closeQuitConfirm() {
    if (!confirmingQuit) return;
    confirmingQuit = false;
    overlayConfirmQuit.classList.add("overlay--hidden");
    overlayPause.classList.remove("overlay--hidden");
    btnQuitPause.focus();
    announce("Resuming");
  }
  function confirmQuitGame() {
    confirmingQuit = false;
    quitToStart();
    btnStart.focus();
  }

  function formatElapsed(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    return `${String(minutes).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;
  }
  function triggerGameOver() {
    state = "gameover";
    precisionAim = false;
    firing = false;
    resetTouchControls();
    playGameOverSound();
    finalScoreEl.textContent = `Score: ${score}`;
    finalRoundEl.textContent = `Round: ${round}`;
    finalUpgradesEl.textContent = `Upgrades: ${upgradeHistory.length}`;
    let isRecord = false;
    if (gameMode === "sandbox") {
      finalKillsEl.textContent = `Enemies killed: ${sandboxTotalKilled}`;
      finalCoinsEl.textContent = `Coins earned: ${sandboxTotalCoinsEarned}`;
      if (sandboxTotalKilled > sandboxBestKills) {
        sandboxBestKills = sandboxTotalKilled;
        localStorage.setItem(SANDBOX_BEST_KILLS_KEY, String(sandboxBestKills));
        isRecord = true;
      }
      if (sandboxElapsedMs > sandboxBestTimeMs) {
        sandboxBestTimeMs = sandboxElapsedMs;
        localStorage.setItem(SANDBOX_BEST_TIME_KEY, String(Math.round(sandboxBestTimeMs)));
        isRecord = true;
      }
      finalSandboxRecordsEl.textContent = `Sandbox record: ${sandboxBestKills} killed · ${formatElapsed(sandboxBestTimeMs)}`;
    }
    if (gameMode !== "sandbox") {
    if (score > highScore) { highScore = score; localStorage.setItem(HIGH_SCORE_KEY, String(highScore)); isRecord = true; }
    if (round > bestRound) { bestRound = round; localStorage.setItem(BEST_ROUND_KEY, String(bestRound)); }
    }
    newRecordEl.hidden = !isRecord;
    overlayGameOver.classList.remove("overlay--hidden");
    updateControls();
    announce(`Game over. Score ${score}. Round ${round}.${isRecord ? " New record!" : ""}`);
  }

  function switchWeapon(key) {
    if (!unlockedWeapons.has(key) || key === currentWeaponKey) return;
    if (now < nextWeaponSwitchAllowedAt) return;
    currentWeaponKey = key;
    nextWeaponSwitchAllowedAt = now + weaponSwitchCooldownMs();
    refreshWeaponList();
    refreshSidePanel();
  }

  // ========================================================================
  // INPUT: keyboard
  // ========================================================================
  window.addEventListener("keydown", (e) => {
    if (SCROLL_CODES.has(e.code)) e.preventDefault();

    if (confirmingQuit) {
      if (e.code === "Escape" && !e.repeat) closeQuitConfirm();
      return;
    }

    if (gameMode === "sandbox" && sandboxPhase === "shop") {
      // Between rounds the shop is forced open -- only the explicit
      // "Start Next Round" button advances, U/Escape do nothing there.
      if (!sandboxShopBetweenRounds && (e.code === "Escape" || e.code === "KeyU") && !e.repeat) sandboxCloseShopMidRound();
      return;
    }

    if (state === "upgrading") {
      if (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3") {
        const idx = Number(e.code.slice(-1)) - 1;
        if (pendingUpgradeChoices[idx]) selectUpgrade(pendingUpgradeChoices[idx]);
      } else if (e.code === "KeyR") {
        rerollUpgradeChoices();
      }
      return;
    }

    if (e.target instanceof Element && e.target.closest("button, input, select, textarea")) return;

    if (e.code === "Space" || e.code === "Escape") {
      if (e.repeat) return;
      if (e.code === "Space" && (state === "start" || state === "gameover")) {
        startGame();
      } else if (state === "playing" || state === "paused" || state === "betweenRounds" || state === "mapTransition") {
        ensureAudio();
        togglePause();
      }
      return;
    }

    if (state !== "playing") return;
    const dir = MOVE_KEY_MAP[e.code];
    if (dir) { moveInput[dir] = true; return; }
    const weaponKey = WEAPON_KEYS[e.code];
    if (weaponKey) { switchWeapon(weaponKey); return; }
    if (gameMode === "sandbox") {
      if (e.code === "KeyE") { if (!e.repeat) trySandboxInteract(); return; }
      if (e.code === "KeyB" && !e.repeat) { toggleBuildMode(); return; }
      if (e.code === "KeyC" && !e.repeat) { toggleQuickCraft(); return; }
      if (e.code === "KeyU" && !e.repeat) { openSandboxShop(); return; }
    }
  });

  window.addEventListener("keyup", (e) => {
    const dir = MOVE_KEY_MAP[e.code];
    if (dir) moveInput[dir] = false;
    if (e.code === "KeyE") harvestHeld = false;
  });

  window.addEventListener("blur", () => {
    resetMoveInput();
    precisionAim = false;
    firing = false;
    resetTouchControls();
    harvestHeld = false;
    if (state === "playing" || state === "betweenRounds" || state === "mapTransition") togglePause();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (state === "playing" || state === "betweenRounds" || state === "mapTransition")) togglePause();
  });
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && (state === "playing" || state === "betweenRounds" || state === "mapTransition")) togglePause();
  });
  // Rotation must never be required to keep playing -- clear any
  // mid-gesture movement/aim/harvest/pointer state (same as blur) and let
  // resizeCanvas() pick up the new viewport, but never force a pause.
  window.addEventListener("orientationchange", () => {
    resetMoveInput();
    precisionAim = false;
    resetTouchControls();
    harvestHeld = false;
    resizeCanvas();
  });

  // ========================================================================
  // INPUT: mouse aim / fire (screen -> world conversion via camera)
  // ========================================================================
  // Recomputes mouseWorldX/Y from the last known client position + the
  // CURRENT canvas rect/camera. Called every frame (after the camera
  // updates) so aim stays correct while the camera/player moves even if
  // the mouse itself is perfectly still, and also on resize/fullscreen
  // changes. Clamping to the canvas rect means a cursor that has left the
  // canvas keeps aiming at the edge it exited through, i.e. the last valid
  // direction, instead of jumping.
  function updateMouseWorldPosition() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const relX = (mouseClientX - rect.left) / rect.width;
    const relY = (mouseClientY - rect.top) / rect.height;
    const screenX = clamp(relX, 0, 1) * viewportW;
    const screenY = clamp(relY, 0, 1) * viewportH;
    const world = screenToWorld(screenX, screenY);
    mouseWorldX = world.x;
    mouseWorldY = world.y;
  }
  // Event-driven: records a genuine mouse/pointer move and hands mouse back
  // control of aiming (see aimInputMethod) without touching precisionAim or
  // the existing left/right-click firing behavior.
  function updateMouseClient(clientX, clientY) {
    mouseClientX = clientX;
    mouseClientY = clientY;
    aimInputMethod = "mouse";
    updateMouseWorldPosition();
  }

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  canvas.addEventListener("mousedown", (e) => {
    if (state !== "playing") return;
    ensureAudio();
    updateMouseClient(e.clientX, e.clientY);
    if (buildMode) { if (e.button === 0) tryPlaceBlockAt(mouseWorldX, mouseWorldY); return; }
    if (e.button === 2) { precisionAim = true; e.preventDefault(); }
    else if (e.button === 0) { setFiring(true); }
  });
  canvas.addEventListener("mousemove", (e) => { updateMouseClient(e.clientX, e.clientY); });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return; // touch aiming is handled by the right joystick
    updateMouseClient(e.clientX, e.clientY);
  });
  // Touch: tapping the world directly (not the joysticks) places a block
  // while buildMode is active. Placement commits on pointerup rather than
  // pointerdown, and only if the finger stayed within a small tap
  // tolerance -- a swipe (e.g. a stray drag toward a joystick) never places.
  const TOUCH_BUILD_TAP_TOLERANCE_PX = 10;
  let touchBuildPointerId = null;
  let touchBuildStartX = 0, touchBuildStartY = 0;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !buildMode || state !== "playing") return;
    touchBuildPointerId = e.pointerId;
    touchBuildStartX = e.clientX;
    touchBuildStartY = e.clientY;
    e.preventDefault();
  });
  function commitTouchBuildTap(e) {
    if (touchBuildPointerId !== e.pointerId) return;
    touchBuildPointerId = null;
    if (!buildMode || state !== "playing") return;
    if (Math.hypot(e.clientX - touchBuildStartX, e.clientY - touchBuildStartY) > TOUCH_BUILD_TAP_TOLERANCE_PX) return;
    const rect = canvas.getBoundingClientRect();
    const sx = clamp((e.clientX - rect.left) / rect.width, 0, 1) * viewportW;
    const sy = clamp((e.clientY - rect.top) / rect.height, 0, 1) * viewportH;
    const world = screenToWorld(sx, sy);
    tryPlaceBlockAt(world.x, world.y);
  }
  canvas.addEventListener("pointerup", commitTouchBuildTap);
  canvas.addEventListener("pointercancel", (e) => { if (touchBuildPointerId === e.pointerId) touchBuildPointerId = null; });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 2) precisionAim = false;
    else if (e.button === 0) setFiring(false);
  });

  // Sandbox: mouse wheel over the play area cycles activeTool among owned
  // tools only, in a fixed order. One physical wheel step = one switch
  // (cooldown absorbs smooth-scroll trackpads firing many small events).
  const TOOL_WHEEL_COOLDOWN_MS = 150;
  let lastToolWheelAt = 0;
  canvas.addEventListener("wheel", (e) => {
    if (gameMode !== "sandbox" || isWorldFrozen()) return;
    if (e.target instanceof Element && e.target.closest("button, input, select, textarea, #hotbar, #quick-craft")) return;
    if (now - lastToolWheelAt < TOOL_WHEEL_COOLDOWN_MS) return;
    const owned = TOOL_CYCLE_ORDER.filter((k) => inventory.tools[k]);
    if (owned.length < 2) return; // nothing meaningful to switch between
    lastToolWheelAt = now;
    cycleOwnedTool(e.deltaY > 0 ? 1 : -1); // wheel down = forward, wheel up = backward
    e.preventDefault();
  }, { passive: false });

  // ========================================================================
  // INPUT: D-pad
  // ========================================================================
  dpad.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest(".dpad__btn");
    if (!btn || state !== "playing") return;
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    moveInput[btn.dataset.dir] = true;
  });
  function releaseDpadPointer(e) {
    const btn = e.target.closest(".dpad__btn");
    if (!btn) return;
    moveInput[btn.dataset.dir] = false;
  }
  dpad.addEventListener("pointerup", releaseDpadPointer);
  dpad.addEventListener("pointercancel", releaseDpadPointer);

  // ========================================================================
  // INPUT: twin-stick touch controls (Pointer Events, one pointerId per
  // stick so both can be held at once; a third touch is simply ignored
  // since each stick only accepts a pointerdown while its slot is free).
  // ========================================================================
  const STICK_DEAD_ZONE = 0.15;
  const STICK_FIRE_THRESHOLD = 0.35;
  const STICK_THUMB_TRAVEL_PX = 28;

  function stickVectorFromEvent(baseEl, e) {
    const rect = baseEl.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const mag = Math.min(1, Math.hypot(dx, dy));
    const len = Math.hypot(dx, dy) || 1;
    return { ux: dx / len, uy: dy / len, mag, angle: Math.atan2(dy, dx) };
  }
  function setStickThumb(thumbEl, ux, uy, mag) {
    const tx = ux * mag * STICK_THUMB_TRAVEL_PX, ty = uy * mag * STICK_THUMB_TRAVEL_PX;
    thumbEl.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px))`;
  }

  joyMoveEl.addEventListener("pointerdown", (e) => {
    if (state !== "playing" || leftStickPointerId !== null) return;
    leftStickPointerId = e.pointerId;
    joyMoveEl.setPointerCapture(e.pointerId);
    handleLeftStick(e);
    e.preventDefault();
  });
  joyMoveEl.addEventListener("pointermove", (e) => { if (e.pointerId === leftStickPointerId) handleLeftStick(e); });
  function handleLeftStick(e) {
    const { ux, uy, mag } = stickVectorFromEvent(joyMoveEl, e);
    // Ease from the dead-zone edge up to full magnitude instead of a hard
    // on/off jump -- gives analog speed control (see updateMovement's
    // speedScale) with no added latency, it's still a direct per-frame read.
    const eased = mag <= STICK_DEAD_ZONE ? 0 : (mag - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE);
    setMoveVector(ux * eased, uy * eased);
    setStickThumb(joyMoveThumb, ux, uy, mag);
  }
  function endLeftStick(e) {
    if (e.pointerId !== leftStickPointerId) return;
    leftStickPointerId = null;
    setMoveVector(0, 0);
    resetStickThumb(joyMoveThumb);
  }
  joyMoveEl.addEventListener("pointerup", endLeftStick);
  joyMoveEl.addEventListener("pointercancel", endLeftStick);
  joyMoveEl.addEventListener("lostpointercapture", endLeftStick);

  joyAimEl.addEventListener("pointerdown", (e) => {
    if (state !== "playing" || rightStickPointerId !== null) return;
    rightStickPointerId = e.pointerId;
    joyAimEl.setPointerCapture(e.pointerId);
    handleRightStick(e);
    e.preventDefault();
  });
  joyAimEl.addEventListener("pointermove", (e) => { if (e.pointerId === rightStickPointerId) handleRightStick(e); });
  function handleRightStick(e) {
    const { ux, uy, mag, angle } = stickVectorFromEvent(joyAimEl, e);
    if (mag > 0.05) setAimVector(angle);
    setFiring(state === "playing" && !buildMode && mag >= STICK_FIRE_THRESHOLD);
    setStickThumb(joyAimThumb, ux, uy, mag);
  }
  function endRightStick(e) {
    if (e.pointerId !== rightStickPointerId) return;
    rightStickPointerId = null;
    setFiring(false);
    resetStickThumb(joyAimThumb);
    // joyAimAngle is intentionally left as-is: the last aim direction
    // persists until the mouse is used again (see aimInputMethod).
  }
  joyAimEl.addEventListener("pointerup", endRightStick);
  joyAimEl.addEventListener("pointercancel", endRightStick);
  joyAimEl.addEventListener("lostpointercapture", endRightStick);

  // ========================================================================
  // INPUT: buttons
  // ========================================================================
  // HUD utility buttons stay on screen during play, so a click on them
  // would otherwise leave keyboard focus parked on a <button> -- and the
  // keydown handler deliberately ignores game hotkeys while focus sits in
  // a form control. Returning focus to the page after these one-shot
  // toggles keeps WASD/Space/Escape/1-4 working without requiring the
  // player to click back onto the canvas first.
  function returnFocusToGame() {
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
  }

  btnStart.addEventListener("click", startGame);
  btnResume.addEventListener("click", () => { ensureAudio(); togglePause(); });
  btnRestart.addEventListener("click", startGame);
  btnPause.addEventListener("click", () => { ensureAudio(); togglePause(); returnFocusToGame(); });
  btnQuitPause.addEventListener("click", () => { ensureAudio(); openQuitConfirm(); });
  btnQuitGameOver.addEventListener("click", () => { quitToStart(); btnStart.focus(); });
  btnConfirmQuit.addEventListener("click", confirmQuitGame);
  btnCancelQuit.addEventListener("click", closeQuitConfirm);
  btnMute.addEventListener("click", () => {
    muted = !muted;
    localStorage.setItem(MUTED_KEY, String(muted));
    updateMuteUI();
    if (!muted) ensureAudio();
    returnFocusToGame();
  });
  btnReroll.addEventListener("click", () => { rerollUpgradeChoices(); returnFocusToGame(); });
  weaponListEl.addEventListener("click", (e) => {
    if (state === "upgrading") return;
    const btn = e.target.closest(".weapon-list__btn");
    if (!btn || btn.disabled) return;
    switchWeapon(btn.dataset.weapon);
    returnFocusToGame();
  });

  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      gameShell.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.();
    }
    returnFocusToGame();
  });

  btnTogglePanel.addEventListener("click", () => {
    panelCollapsed = !panelCollapsed;
    buildPanel.classList.toggle("is-collapsed", panelCollapsed);
    btnTogglePanel.setAttribute("aria-pressed", String(!panelCollapsed));
    btnCollapsePanel.setAttribute("aria-expanded", String(!panelCollapsed));
    returnFocusToGame();
  });
  btnCollapsePanel.addEventListener("click", () => {
    panelCollapsed = true;
    buildPanel.classList.add("is-collapsed");
    btnTogglePanel.setAttribute("aria-pressed", "false");
    btnCollapsePanel.setAttribute("aria-expanded", "false");
    returnFocusToGame();
  });
  btnToggleMinimap.addEventListener("click", () => {
    minimapVisible = !minimapVisible;
    btnToggleMinimap.setAttribute("aria-pressed", String(minimapVisible));
    minimapCanvas.style.display = minimapVisible ? "block" : "none";
    returnFocusToGame();
  });
  btnToggleDmgNum.addEventListener("click", () => {
    showDamageNumbers = !showDamageNumbers;
    localStorage.setItem(DMG_NUMBERS_KEY, String(showDamageNumbers));
    btnToggleDmgNum.setAttribute("aria-pressed", String(showDamageNumbers));
    if (!showDamageNumbers) damageNumbers = [];
    returnFocusToGame();
  });

  btnBuildToggle.addEventListener("click", () => { toggleBuildMode(); returnFocusToGame(); });
  btnCraftToggle.addEventListener("click", () => { ensureAudio(); toggleQuickCraft(); returnFocusToGame(); });
  btnShopToggle.addEventListener("click", () => {
    ensureAudio();
    if (sandboxPhase === "shop" && !sandboxShopBetweenRounds) sandboxCloseShopMidRound();
    else openSandboxShop();
  });
  btnControlsToggle.addEventListener("click", () => {
    const expanded = controlsLegendEl.classList.toggle("is-expanded");
    btnControlsToggle.setAttribute("aria-expanded", String(expanded));
    controlsLegendEl.setAttribute("aria-hidden", String(!expanded));
  });
  btnShopHeal.addEventListener("click", () => { sandboxBuyHeal(); returnFocusToGame(); });
  btnShopShield.addEventListener("click", () => { sandboxBuyShield(); returnFocusToGame(); });
  btnShopReroll.addEventListener("click", () => { sandboxRerollShop(); returnFocusToGame(); });
  btnShopNextRound.addEventListener("click", sandboxStartNextRoundFromShop);
  btnShopClose.addEventListener("click", sandboxCloseShopMidRound);
  btnAgera.addEventListener("pointerdown", (e) => {
    if (state !== "playing" || gameMode !== "sandbox") return;
    // Capture the pointer so a hold-to-harvest doesn't get cut short by a
    // tiny finger drift off this small button -- without capture, drifting
    // even one pixel outside its bounds fires pointerleave mid-hold and
    // resets harvestHeld, making harvesting near e.g. a tree feel broken.
    btnAgera.setPointerCapture(e.pointerId);
    trySandboxInteract();
    e.preventDefault();
  });
  function releaseAgera() { harvestHeld = false; }
  btnAgera.addEventListener("pointerup", releaseAgera);
  btnAgera.addEventListener("pointercancel", releaseAgera);
  btnAgera.addEventListener("pointerleave", releaseAgera);
  btnAgera.addEventListener("lostpointercapture", releaseAgera);
  btnTouchBuild.addEventListener("click", () => { toggleBuildMode(); returnFocusToGame(); });
  btnToolCycle.addEventListener("click", () => { cycleOwnedTool(1); returnFocusToGame(); });
  btnCraftClose.addEventListener("click", () => { toggleQuickCraft(); returnFocusToGame(); });

  // ========================================================================
  // BOOT
  // ========================================================================
  const storedMap = localStorage.getItem(LAST_MAP_KEY);
  if (storedMap && ["depot", "ruins", "bunker", "random"].includes(storedMap)) {
    selectedMapChoice = storedMap;
    const input = mapSelectEl.querySelector(`input[name="map"][value="${storedMap}"]`);
    if (input) input.checked = true;
  }

  const storedMode = localStorage.getItem(GAME_MODE_KEY);
  if (storedMode === "sandbox" || storedMode === "waves") {
    const modeInput = modeSelectEl.querySelector(`input[name="mode"][value="${storedMode}"]`);
    if (modeInput) modeInput.checked = true;
  }
  function updateMapSelectVisibility() {
    const sandboxChosen = modeSelectEl.querySelector('input[name="mode"]:checked')?.value === "sandbox";
    mapSelectEl.hidden = sandboxChosen;
  }
  updateMapSelectVisibility();
  modeSelectEl.addEventListener("change", updateMapSelectVisibility);

  // On narrow screens the panel is a collapsible overlay, not a docked
  // sidebar -- default it collapsed so it doesn't sit on top of (and
  // intercept clicks meant for) the game area and its overlays.
  const isNarrowScreen = window.matchMedia && window.matchMedia("(max-width: 900px)").matches;
  if (isNarrowScreen) {
    panelCollapsed = true;
    buildPanel.classList.add("is-collapsed");
    btnTogglePanel.setAttribute("aria-pressed", "false");
    btnCollapsePanel.setAttribute("aria-expanded", "false");
  }

  // Twin-stick touch controls replace the D-pad on any device that has (or
  // demonstrably uses) a coarse pointer. Screen width never decides this --
  // a touch laptop must keep mouse+keyboard fully live at any window size,
  // and a narrow desktop browser window must not sprout joysticks.
  const touchControlsQuery = window.matchMedia && window.matchMedia("(any-pointer: coarse)");
  let touchEverUsed = false;
  function applyTouchControlsMode() {
    touchControlsActive = !!(touchEverUsed || (touchControlsQuery && touchControlsQuery.matches));
    document.body.classList.toggle("touch-controls", touchControlsActive);
    // Visual-cost caps and DPR follow the same flag -- see resizeCanvas().
    MAX_PARTICLES = touchControlsActive ? 120 : 220;
    MAX_DAMAGE_NUMBERS = touchControlsActive ? 24 : 40;
    resizeCanvas();
  }
  applyTouchControlsMode();
  if (touchControlsQuery) touchControlsQuery.addEventListener?.("change", applyTouchControlsMode);
  // Belt-and-suspenders: some hybrid devices report a fine primary pointer
  // even though a touchscreen is in active use -- once a real touch input
  // is observed, keep touch controls on regardless of what the media query
  // reports (never turned back off, matching "an actual touch pointer is
  // used" rather than transient pointer-capability sniffing).
  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && !touchEverUsed) { touchEverUsed = true; applyTouchControlsMode(); }
  }, { passive: true });

  updateMuteUI();
  resetWeaponsState();
  buildWeaponList();
  resizeCanvas();
  updateControls();
  loadMap(selectedMapChoice);
  player = createPlayer(currentMap.playerSpawn);
  camera.x = clamp(player.x - viewportW / 2, 0, Math.max(0, currentMap.worldW - viewportW));
  camera.y = clamp(player.y - viewportH / 2, 0, Math.max(0, currentMap.worldH - viewportH));
  refreshWeaponList();
  refreshSidePanel();

  requestAnimationFrame((t) => {
    lastTime = t;
    now = 0;
    requestAnimationFrame(loop);
  });
})();
