window.LCDDefender = window.LCDDefender || {};

(function () {
  "use strict";

  // Each enemy declares a `behavior` key. game.js implements exactly one
  // update handler per behavior (chase / ranged / charger / bomber /
  // shieldBearer / boss / support / sniper / areaCaster / summoner /
  // teleporter / siege / burrower / shieldedHeavy) -- never one branch per
  // enemy type -- so adding a new enemy that reuses an existing behavior
  // needs no new code. Per-type numeric knobs (cooldowns, radii, durations,
  // telegraphs, damage) all live here as data.
  const TYPES = {
    walker: {
      label: "Walker", shape: "square", behavior: "chase",
      hp: 30, speed: 45, damage: 10, radius: 9,
      cost: 1, unlockRound: 1,
    },
    runner: {
      label: "Runner", shape: "triangle", behavior: "chase",
      hp: 20, speed: 78, damage: 8, radius: 7,
      cost: 1, unlockRound: 3,
    },
    tank: {
      label: "Tank", shape: "hexagon", behavior: "chase",
      hp: 100, speed: 28, damage: 18, radius: 13,
      cost: 4, unlockRound: 5, maxAlive: 2,
    },
    gunner: {
      label: "Gunner", shape: "diamond", behavior: "ranged",
      hp: 35, speed: 42, damage: 12, radius: 9,
      cost: 2, unlockRound: 3,
      preferredRangeMin: 240, preferredRangeMax: 380,
      projectileSpeed: 170, projectileRadius: 5,
      fireCooldownMs: 1800, telegraphMs: 350,
      repositionCooldownMs: 900,
    },
    charger: {
      label: "Charger", shape: "chevron", behavior: "charger",
      hp: 40, speed: 55, chargeSpeed: 360, damage: 22, radius: 10,
      cost: 2, unlockRound: 5,
      telegraphMs: 650, chargeDurationMs: 850, stunMs: 1200,
      triggerRange: 420,
    },
    bomber: {
      label: "Bomber", shape: "circle", behavior: "bomber",
      hp: 25, speed: 58, damage: 0, radius: 10,
      cost: 2, unlockRound: 6,
      triggerRadius: 80, fuseMs: 1500,
      explosionRadius: 75, explosionDamage: 36,
    },
    shieldBearer: {
      label: "Shield Bearer", shape: "shield", behavior: "shieldBearer",
      hp: 70, speed: 34, damage: 14, radius: 11,
      cost: 3, unlockRound: 8, maxAlive: 2,
      shieldArcDeg: 130, shieldReduction: 0.85,
    },

    // ---- Splitter + its non-director-spawned child ----
    splitter: {
      label: "Splitter", shape: "pentagon", behavior: "chase",
      hp: 75, speed: 50, damage: 11, radius: 11, color: "#6a8a4a",
      cost: 3, unlockRound: 6,
      splitOnDeath: { childType: "crawler", count: 3 },
    },
    crawler: {
      // Only ever created via splitOnDeath -- never in ORDER, never
      // director-picked, never counted or rewarded, never splits again.
      label: "Crawler", shape: "triangle", behavior: "chase",
      hp: 15, speed: 95, damage: 5, radius: 5, color: "#8fae5f",
      cost: 0, unlockRound: 999, noReward: true,
    },

    fieldMedic: {
      label: "Field Medic", shape: "cross", behavior: "support",
      hp: 90, speed: 38, damage: 0, radius: 10, color: "#7cbb5d",
      cost: 4, unlockRound: 8, maxAlive: 2,
      healRadius: 180, healIntervalMs: 3000, healFlat: 18, healPct: 0.05,
    },

    sniper: {
      label: "Sniper", shape: "chevron", behavior: "sniper",
      hp: 70, speed: 36, damage: 34, radius: 9, color: "#c9793a",
      cost: 4, unlockRound: 9, maxAlive: 2,
      preferredRangeMin: 420, preferredRangeMax: 650,
      laserMs: 1200, projectileSpeed: 620, projectileRadius: 4,
      fireCooldownMs: 3200, repositionCooldownMs: 1400,
    },

    grenadier: {
      label: "Grenadier", shape: "circle", behavior: "areaCaster",
      hp: 110, speed: 40, damage: 0, radius: 11, color: "#a5713a",
      cost: 5, unlockRound: 10, maxAlive: 2,
      preferredRangeMin: 260, preferredRangeMax: 500,
      castCooldownMs: 4200, markerMs: 1000, hazardMs: 2500,
      hazardRadius: 70, hazardDamage: 28, hazardTickMs: 500,
      leadFactor: 0.5, maxActiveHazardsOfType: 2,
    },

    juggernaut: {
      label: "Juggernaut", shape: "hexagon", behavior: "shieldedHeavy",
      hp: 260, speed: 24, damage: 24, radius: 16, color: "#5a5f6a",
      cost: 8, unlockRound: 11, maxAlive: 1, maxAliveLateRound: 2, maxAliveLateRoundAt: 26,
      frontArcDeg: 130, frontDamageReduction: 0.7,
      slamRadius: 90, slamDamage: 34, slamKnockback: 220,
      slamWarningMs: 800, slamCooldownMs: 3600,
    },

    saboteur: {
      label: "Saboteur", shape: "diamond", behavior: "siege",
      hp: 130, speed: 46, damage: 8, radius: 10, color: "#8a5a3a",
      cost: 5, unlockRound: 12, maxAlive: 2,
      canPlant: true, plantMs: 2000, plantInterruptHpPct: 0.08,
      plantDamage: 90, plantRadius: 60,
    },

    berserker: {
      label: "Berserker", shape: "triangle", behavior: "chase",
      hp: 170, speed: 50, damage: 16, radius: 12, color: "#7a4a3a",
      cost: 6, unlockRound: 13,
      enrageBelowHpPct: 0.4, enrageSpeedMult: 1.45, enrageDamageMult: 1.5,
    },

    phaseHunter: {
      label: "Phase Hunter", shape: "star", behavior: "teleporter",
      hp: 150, speed: 44, damage: 16, radius: 10, color: "#9d5bb5",
      cost: 6, unlockRound: 14,
      teleportCooldownMs: 5200, teleportWarningMs: 700, teleportLeadDist: 90,
    },

    commander: {
      label: "Commander", shape: "octagon", behavior: "support",
      hp: 220, speed: 34, damage: 12, radius: 13, color: "#c1443b",
      cost: 8, unlockRound: 15, maxAlive: 1,
      auraRadius: 200, auraSpeedMult: 1.2, auraDamageMult: 1.25, auraCooldownMult: 0.8,
    },

    hive: {
      label: "Hive", shape: "circle", behavior: "summoner",
      hp: 260, speed: 18, damage: 0, radius: 15, color: "#c9a53a",
      cost: 8, unlockRound: 16, maxAlive: 1,
      spawnsOwn: true, spawnType: "drone", spawnIntervalMs: 6000, maxActiveSpawns: 6,
    },
    drone: {
      label: "Drone", shape: "triangle", behavior: "ranged",
      hp: 12, speed: 70, damage: 5, radius: 5, color: "#c9a53a",
      cost: 0, unlockRound: 999, noReward: true,
      preferredRangeMin: 120, preferredRangeMax: 260,
      projectileSpeed: 140, projectileRadius: 3,
      fireCooldownMs: 2200, telegraphMs: 300, repositionCooldownMs: 800,
    },

    burrower: {
      label: "Burrower", shape: "square", behavior: "burrower",
      hp: 210, speed: 40, damage: 26, radius: 12, color: "#6a5a3a",
      cost: 7, unlockRound: 17,
      burrowCooldownMs: 6000, burrowMs: 1400, emergeWarningMs: 900,
      emergeRadius: 70, emergeKnockback: 140,
    },

    reflector: {
      label: "Reflector", shape: "shield", behavior: "shieldedHeavy",
      hp: 240, speed: 30, damage: 14, radius: 13, color: "#4f8fae",
      cost: 8, unlockRound: 18, maxAlive: 2,
      frontArcDeg: 110, shieldCycleMs: 5000, shieldActiveMs: 1500, shieldWarningMs: 600,
      reflects: true,
    },

    necromancer: {
      label: "Necromancer", shape: "pentagon", behavior: "summoner",
      hp: 300, speed: 30, damage: 10, radius: 13, color: "#5b3a7a",
      cost: 10, unlockRound: 20, maxAlive: 1,
      revives: true, reviveMax: 2, reviveRangeSq: 260 * 260,
      ritualMs: 2000, ritualInterruptHpPct: 0.1, reviveHpPct: 0.5,
      castCooldownMs: 5000,
    },

    siegeGolem: {
      label: "Siege Golem", shape: "hexagon", behavior: "siege",
      hp: 450, speed: 16, damage: 30, radius: 20, color: "#7a6a4a",
      cost: 14, unlockRound: 22, maxAlive: 1,
      mortar: true, mortarRangeMin: 260, mortarRangeMax: 620,
      mortarCooldownMs: 4600, mortarMarkerMs: 1200, mortarRadius: 90, mortarDamage: 40,
    },

    stormMage: {
      label: "Storm Mage", shape: "star", behavior: "areaCaster",
      hp: 280, speed: 34, damage: 0, radius: 12, color: "#4f6fae",
      cost: 10, unlockRound: 24, maxAlive: 1,
      preferredRangeMin: 220, preferredRangeMax: 480,
      castCooldownMs: 5000, markerMs: 900, hazardMs: 3000,
      hazardRadius: 65, hazardDamage: 22, hazardTickMs: 500,
      leadFactor: 0, maxActiveHazardsOfType: 3,
    },

    // ---- Bosses (behavior:"boss", isBoss:true, selected via BOSS_ORDER) ----
    warden: {
      label: "Warden", shape: "octagon", behavior: "boss", isBoss: true, bossKey: "warden",
      hp: 500, speed: 30, damage: 20, radius: 22, color: "#c1443b",
      cost: 0, unlockRound: 5, bossEveryNRounds: 10,
      attackCooldownMs: 2400,
      radialVolleyCount: 14, radialVolleySpeed: 130,
      chargeSpeed: 300, chargeTelegraphMs: 750, chargeDurationMs: 900,
      summonCount: 3,
      phase2HpPct: 0.5, phase2CooldownMult: 0.75, phase2VolleyBonus: 6,
    },
    broodmother: {
      label: "Broodmother", shape: "octagon", behavior: "boss", isBoss: true, bossKey: "broodmother",
      hp: 900, speed: 26, damage: 22, radius: 24, color: "#6a3a5a",
      cost: 0, unlockRound: 10,
      attackCooldownMs: 2600,
      eggCount: 2, eggHatchMs: 4000, maxEggs: 5, eggChildType: "hatchling",
      chargeSpeed: 220, chargeTelegraphMs: 700, chargeDurationMs: 700,
    },
    hatchling: {
      label: "Hatchling", shape: "triangle", behavior: "chase",
      hp: 18, speed: 85, damage: 8, radius: 6, color: "#8a4a6a",
      cost: 0, unlockRound: 999, noReward: true,
    },
    egg: {
      // Stationary, destroyable like any enemy (bullets hit it normally);
      // if it survives its countdown it hatches into eggHatchType.
      label: "Egg", shape: "circle", behavior: "egg",
      hp: 25, speed: 0, damage: 0, radius: 9, color: "#8a4a6a",
      cost: 0, unlockRound: 999, noReward: true,
    },
    ironColossus: {
      label: "Iron Colossus", shape: "hexagon", behavior: "boss", isBoss: true, bossKey: "ironColossus",
      hp: 1300, speed: 20, damage: 26, radius: 28, color: "#8d8a78",
      cost: 0, unlockRound: 15,
      attackCooldownMs: 2800,
      plateCount: 3, plateDamageReduction: 0.75,
      radialVolleyCount: 10, radialVolleySpeed: 150,
      chargeSpeed: 260, chargeTelegraphMs: 800, chargeDurationMs: 900,
      slamRadius: 100, slamDamage: 36, slamWarningMs: 800,
    },
    stormQueen: {
      label: "Storm Queen", shape: "octagon", behavior: "boss", isBoss: true, bossKey: "stormQueen",
      hp: 1050, speed: 32, damage: 24, radius: 24, color: "#5b7ac9",
      cost: 0, unlockRound: 20,
      attackCooldownMs: 2200,
      radialVolleyCount: 16, radialVolleySpeed: 160,
      dashSpeed: 480, dashMs: 260, dashCooldownMs: 1800,
      hazardMs: 3000, hazardRadius: 60, hazardDamage: 20, hazardTickMs: 500,
      maxActiveHazards: 3, phase2HpPct: 0.5,
    },
    voidReaper: {
      label: "Void Reaper", shape: "star", behavior: "boss", isBoss: true, bossKey: "voidReaper",
      hp: 1500, speed: 30, damage: 28, radius: 24, color: "#2a1a3a",
      cost: 0, unlockRound: 25,
      attackCooldownMs: 2400,
      illusionCount: 2, illusionHpPct: 0.15,
      fractureCount: 3, fractureMs: 2600, fractureRadius: 55, fractureDamage: 22,
      phase2HpPct: 0.4, phase2ExtraFractures: 2,
    },
    illusion: {
      // Void Reaper decoy -- simple chase, no fractures/summons of its own,
      // drawn slightly translucent (see game.js) as its "small visible
      // difference" from the real boss.
      label: "Illusion", shape: "star", behavior: "chase",
      hp: 1, speed: 32, damage: 6, radius: 24, color: "#2a1a3a", isIllusion: true,
      cost: 0, unlockRound: 999, noReward: true,
    },
  };

  // Director-pickable order (bosses excluded -- selected via BOSS_ORDER).
  // crawler / drone / hatchling are intentionally absent: they only ever
  // exist as runtime summons, never picked directly.
  const ORDER = [
    "walker", "runner", "gunner", "tank", "charger", "bomber", "splitter",
    "shieldBearer", "fieldMedic", "sniper", "grenadier", "juggernaut",
    "saboteur", "berserker", "phaseHunter", "commander", "hive", "burrower",
    "reflector", "necromancer", "siegeGolem", "stormMage",
  ];

  // Boss rotation: every 5th Sandbox round (and every existing Waves boss
  // round) picks the next boss in this list, cycling and scaling up ~25%
  // per full rotation past the first pass.
  const BOSS_ORDER = ["warden", "broodmother", "ironColossus", "stormQueen", "voidReaper"];

  function bossKeyForSlot(slot) {
    return BOSS_ORDER[((slot % BOSS_ORDER.length) + BOSS_ORDER.length) % BOSS_ORDER.length];
  }
  // slot 0 = round 5, slot 1 = round 10, ... -- also used by Waves mode's
  // own (unchanged) 10-round boss interval so both modes draw from one list.
  function bossKeyForRound(round) {
    const slot = Math.round(round / 5) - 1;
    return bossKeyForSlot(Math.max(0, slot));
  }
  function bossRotationCycle(round) {
    const slot = Math.max(0, Math.round(round / 5) - 1);
    return Math.floor(slot / BOSS_ORDER.length);
  }

  // One random modifier, applied at most once, never to bosses/summons.
  const ELITE_MODIFIERS = {
    fortified: { label: "Fortified", hpMult: 1.75, damageTakenMult: 0.75, color: "#c9793a" },
    frenzied: { label: "Frenzied", speedMult: 1.25, cooldownMult: 0.75, color: "#c1443b" },
    vampiric: { label: "Vampiric", healPctOfDamage: 0.25, color: "#7a2a4a" },
    // Fixed base damage, then the normal round damage multiplier is applied
    // once in game.js. Scaling from max HP made late fortified enemies deal
    // unavoidable, four-digit death damage.
    explosive: { label: "Explosive", deathExplosionRadius: 70, deathExplosionDamage: 28, deathFuseMs: 700, color: "#e2934a" },
    commanding: { label: "Commanding", auraRadius: 130, auraSpeedMult: 1.1, auraDamageMult: 1.12, auraCooldownMult: 0.9, color: "#9d5bb5" },
  };
  const ELITE_MODIFIER_KEYS = Object.keys(ELITE_MODIFIERS);

  // Coordinated groups the director may spawn together starting ~round 15
  // instead of fully independent picks. Every member must already be
  // unlocked and within its own maxAlive -- see game.js's group spawner.
  const GROUPS = [
    { id: "juggMedic", members: ["juggernaut", "fieldMedic"] },
    { id: "shieldSnipers", members: ["shieldBearer", "sniper", "sniper"] },
    { id: "commanderRunners", members: ["commander", "runner", "runner", "runner"] },
    { id: "saboteurGolem", members: ["saboteur", "siegeGolem"] },
    { id: "hiveGrenadier", members: ["hive", "grenadier"] },
    { id: "reflectorNecro", members: ["reflector", "necromancer"] },
  ];

  function availableTypesForRound(round) {
    return ORDER.filter((key) => round >= TYPES[key].unlockRound);
  }

  window.LCDDefender.Enemies = {
    TYPES,
    ORDER,
    BOSS_ORDER,
    GROUPS,
    ELITE_MODIFIERS,
    ELITE_MODIFIER_KEYS,
    availableTypesForRound,
    bossKeyForSlot,
    bossKeyForRound,
    bossRotationCycle,
  };
})();
