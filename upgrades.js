window.LCDDefender = window.LCDDefender || {};

(function () {
  "use strict";

  const TAGS = ["ballistic", "rapidFire", "explosive", "control", "defense", "mobility", "companion"];

  const RARITIES = {
    common: { label: "Common", weight: 70 },
    rare: { label: "Rare", weight: 25 },
    legendary: { label: "Legendary", weight: 5 },
    synergy: { label: "Synergy", weight: 12 },
  };

  // Metagroups used only for balancing which "slot" (1 of the 3 draft
  // choices) a tag's upgrades tend to fill -- not exposed to the player.
  const TAG_META = {
    ballistic: "offense", rapidFire: "offense", explosive: "offense", control: "offense",
    defense: "defense", mobility: "defense",
    companion: "special",
  };

  // Short, direct labels shown on each upgrade card instead of raw tag
  // identifiers, so a choice reads as "Damage" / "Explosive" / etc.
  const TAG_LABELS = {
    ballistic: "Damage", rapidFire: "Fire Rate", explosive: "Explosive",
    control: "Control", defense: "Survival", mobility: "Mobility", companion: "Companion",
  };
  function tagLabel(tag) { return TAG_LABELS[tag] || tag; }

  function underMax(level, maxLevel) {
    return maxLevel === null || level < maxLevel;
  }

  // ==========================================================================
  // Upgrade pool. `ctx` (built by game.js) exposes:
  //   ctx.levelOf(id) -> current numeric level (0 if never taken)
  //   ctx.hasTaken(id) -> boolean, for one-time upgrades
  //   ctx.player, ctx.g (globalUpgrades), ctx.weaponEvolutions, ctx.unlockedWeapons
  //   ctx.currentWeaponKey, ctx.weaponStats(key) -> effective stats snapshot
  // ==========================================================================
  const DEFS = [
    // ---- Common: ballistic / rapidFire / explosive / control ----
    {
      id: "heavyRounds", name: "Heavy Rounds", tags: ["ballistic"], rarity: "common", maxLevel: null,
      description: "+30% base damage for all unlocked weapons.",
      isAvailable: () => true,
      preview: (c) => `Damage bonus: +${c.g.heavyRoundsLevel * 30}% → +${(c.g.heavyRoundsLevel + 1) * 30}%`,
      apply: (c) => { c.g.heavyRoundsLevel++; },
      levelOf: (c) => c.g.heavyRoundsLevel,
    },
    {
      id: "quickTrigger", name: "Quick Trigger", tags: ["rapidFire"], rarity: "common", maxLevel: 5,
      description: "20% shorter cooldown on all weapons (min 55 ms).",
      isAvailable: (c) => underMax(c.g.quickTriggerLevel, 5),
      preview: (c) => `Level ${c.g.quickTriggerLevel} → ${c.g.quickTriggerLevel + 1}`,
      apply: (c) => { c.g.quickTriggerLevel++; },
      levelOf: (c) => c.g.quickTriggerLevel,
    },
    {
      id: "projectileSpeed", name: "Projectile Speed", tags: ["ballistic"], rarity: "common", maxLevel: 4,
      description: "+25% bullet speed.",
      isAvailable: (c) => underMax(c.g.projectileSpeedLevel, 4),
      preview: (c) => `Level ${c.g.projectileSpeedLevel} → ${c.g.projectileSpeedLevel + 1}`,
      apply: (c) => { c.g.projectileSpeedLevel++; },
      levelOf: (c) => c.g.projectileSpeedLevel,
    },
    {
      id: "pierceGlobal", name: "Piercing", tags: ["ballistic"], rarity: "common", maxLevel: 3,
      description: "+3 pierce on all weapons.",
      isAvailable: (c) => underMax(c.g.pierceLevel, 3),
      preview: (c) => `Pierce +${c.g.pierceLevel * 3} → +${(c.g.pierceLevel + 1) * 3}`,
      apply: (c) => { c.g.pierceLevel++; },
      levelOf: (c) => c.g.pierceLevel,
    },
    // ---- Common: defense / mobility ----
    {
      id: "maxHp", name: "Toughened Body", tags: ["defense"], rarity: "common", maxLevel: 5,
      description: "+30 max HP and restores 30 HP.",
      isAvailable: (c) => underMax(c.player.maxHpLevel, 5),
      preview: (c) => `Max HP: ${c.effectiveMaxHp()} → ${c.effectiveMaxHp() + 30}`,
      apply: (c) => { c.player.maxHpLevel++; c.actions.healAndRaiseMaxHp(30); },
      levelOf: (c) => c.player.maxHpLevel,
    },
    {
      id: "moveSpeed", name: "Fleet Feet", tags: ["mobility"], rarity: "common", maxLevel: 5,
      description: "+15% move speed.",
      isAvailable: (c) => underMax(c.player.moveSpeedLevel, 5),
      preview: (c) => `Level ${c.player.moveSpeedLevel} → ${c.player.moveSpeedLevel + 1}`,
      apply: (c) => { c.player.moveSpeedLevel++; },
      levelOf: (c) => c.player.moveSpeedLevel,
    },
    {
      id: "armor", name: "Reinforced Armor", tags: ["defense"], rarity: "common", maxLevel: 5,
      description: "+3 armor (incoming damage is always at least 1).",
      isAvailable: (c) => underMax(c.player.armorLevel, 5),
      preview: (c) => `Armor ${c.player.armorLevel * 3} → ${(c.player.armorLevel + 1) * 3}`,
      apply: (c) => { c.player.armorLevel++; },
      levelOf: (c) => c.player.armorLevel,
    },
    {
      id: "fieldRepair", name: "Field Repair", tags: ["defense"], rarity: "common", maxLevel: null,
      description: "Restores 65 HP.",
      isAvailable: (c) => c.playerHpMissing() >= 20,
      preview: () => "Restores 65 HP",
      apply: (c) => { c.actions.heal(65); },
      levelOf: () => null,
    },
    // ---- Common: weapon unlocks ----
    {
      id: "unlockSmg", name: "Unlock SMG", tags: ["rapidFire"], rarity: "common", maxLevel: 1,
      description: "Fast-firing automatic weapon. Equipped immediately.",
      isWeaponUnlock: true,
      isAvailable: (c) => !c.unlockedWeapons.has("smg"),
      preview: () => "New weapon",
      apply: (c) => { c.actions.unlockWeapon("smg"); },
      levelOf: () => null,
    },
    {
      id: "unlockShotgun", name: "Unlock Shotgun", tags: ["explosive"], rarity: "common", maxLevel: 1,
      description: "Multiple pellets in a wide spread. Equipped immediately.",
      isWeaponUnlock: true,
      isAvailable: (c) => !c.unlockedWeapons.has("shotgun"),
      preview: () => "New weapon",
      apply: (c) => { c.actions.unlockWeapon("shotgun"); },
      levelOf: () => null,
    },
    {
      id: "unlockRifle", name: "Unlock Rifle", tags: ["ballistic"], rarity: "common", maxLevel: 1,
      description: "High damage, pierces through multiple enemies. Equipped immediately.",
      isWeaponUnlock: true,
      isAvailable: (c) => !c.unlockedWeapons.has("rifle"),
      preview: () => "New weapon",
      apply: (c) => { c.actions.unlockWeapon("rifle"); },
      levelOf: () => null,
    },
    // ---- Rare: offense ----
    {
      id: "multishot", name: "Multishot", tags: ["ballistic", "rapidFire"], rarity: "rare", maxLevel: 3,
      description: "+1 projectile per level, small symmetric spread. All weapons.",
      isAvailable: (c) => underMax(c.g.multishotLevel, 3),
      preview: (c) => `Pellets +${c.g.multishotLevel} → +${c.g.multishotLevel + 1}`,
      apply: (c) => { c.g.multishotLevel++; },
      levelOf: (c) => c.g.multishotLevel,
    },
    {
      id: "explosive", name: "Explosive Rounds", tags: ["explosive"], rarity: "rare", maxLevel: 3,
      description: "Hits deal area damage (35/50/70% of the damage).",
      isAvailable: (c) => underMax(c.g.explosiveLevel, 3),
      preview: (c) => `Level ${c.g.explosiveLevel} → ${c.g.explosiveLevel + 1}`,
      apply: (c) => { c.g.explosiveLevel++; },
      levelOf: (c) => c.g.explosiveLevel,
    },
    {
      id: "crit", name: "Critical Hits", tags: ["ballistic"], rarity: "rare", maxLevel: 5,
      description: "+12 percentage points of crit chance (max 60%). 2x damage.",
      isAvailable: (c) => underMax(c.g.critLevel, 5),
      preview: (c) => `Crit ${c.g.critLevel * 12}% → ${Math.min(60, (c.g.critLevel + 1) * 12)}%`,
      apply: (c) => { c.g.critLevel++; },
      levelOf: (c) => c.g.critLevel,
    },
    // ---- Rare: defense ----
    {
      id: "vampire", name: "Vampiric Rounds", tags: ["defense"], rarity: "rare", maxLevel: 3,
      description: "Restores 3 HP per enemy killed, per level.",
      isAvailable: (c) => underMax(c.g.vampireLevel, 3),
      preview: (c) => `${c.g.vampireLevel * 3} → ${(c.g.vampireLevel + 1) * 3} HP/kill`,
      apply: (c) => { c.g.vampireLevel++; },
      levelOf: (c) => c.g.vampireLevel,
    },
    {
      id: "regen", name: "Regeneration", tags: ["defense"], rarity: "rare", maxLevel: 4,
      description: "Restores HP every third second, more per level.",
      isAvailable: (c) => underMax(c.g.regenLevel, 4),
      preview: (c) => `${Math.round(c.g.regenLevel * 1.4)} → ${Math.round((c.g.regenLevel + 1) * 1.4)} HP/3s`,
      apply: (c) => { c.g.regenLevel++; },
      levelOf: (c) => c.g.regenLevel,
    },
    {
      id: "shield", name: "Round Shield", tags: ["defense"], rarity: "rare", maxLevel: 3,
      description: "Shield at the start of every round, absorbs 20 damage per level.",
      isAvailable: (c) => underMax(c.g.shieldLevel, 3),
      preview: (c) => `${c.g.shieldLevel * 20} → ${(c.g.shieldLevel + 1) * 20} shield`,
      apply: (c) => { c.g.shieldLevel++; },
      levelOf: (c) => c.g.shieldLevel,
    },
    // ---- Rare: control / special ----
    {
      id: "freeze", name: "Freezing Ammo", tags: ["control"], rarity: "rare", maxLevel: 3,
      description: "Hit enemies are 30% slower for a time (increases with level).",
      isAvailable: (c) => underMax(c.g.freezeLevel, 3),
      preview: (c) => `Level ${c.g.freezeLevel} → ${c.g.freezeLevel + 1}`,
      apply: (c) => { c.g.freezeLevel++; },
      levelOf: (c) => c.g.freezeLevel,
    },
    {
      id: "ricochet", name: "Ricochet", tags: ["ballistic", "control"], rarity: "rare", maxLevel: 2,
      description: "Bullets bounce once off walls, per level.",
      isAvailable: (c) => underMax(c.g.ricochetLevel, 2),
      preview: (c) => `${c.g.ricochetLevel} → ${c.g.ricochetLevel + 1} bounces`,
      apply: (c) => { c.g.ricochetLevel++; },
      levelOf: (c) => c.g.ricochetLevel,
    },
    // ---- Rare weapon evolutions (gated on unlock) ----
    {
      id: "pistolTripleShot", name: "Triple Shot", tags: ["ballistic"], rarity: "rare", maxLevel: 1,
      description: "The pistol fires three projectiles in a narrow fan.",
      weaponEvolution: "pistol",
      isAvailable: (c) => c.unlockedWeapons.has("pistol") && !c.weaponEvolutions.pistol,
      preview: () => "Pistol: pellets 1 → 3",
      apply: (c) => { c.weaponEvolutions.pistol = true; },
      levelOf: (c) => (c.weaponEvolutions.pistol ? 1 : 0),
    },
    {
      id: "smgStabilize", name: "Stabilization", tags: ["rapidFire"], rarity: "rare", maxLevel: 1,
      description: "Greatly reduced SMG spread and +20% bullet speed.",
      weaponEvolution: "smg",
      isAvailable: (c) => c.unlockedWeapons.has("smg") && !c.weaponEvolutions.smg,
      preview: () => "SMG: spread greatly reduced",
      apply: (c) => { c.weaponEvolutions.smg = true; },
      levelOf: (c) => (c.weaponEvolutions.smg ? 1 : 0),
    },
    {
      id: "shotgunHeavySwarm", name: "Heavy Buckshot", tags: ["explosive"], rarity: "rare", maxLevel: 1,
      description: "+3 pellets and a slightly tighter spread on the Shotgun.",
      weaponEvolution: "shotgun",
      isAvailable: (c) => c.unlockedWeapons.has("shotgun") && !c.weaponEvolutions.shotgun,
      preview: () => "Shotgun: pellets +3",
      apply: (c) => { c.weaponEvolutions.shotgun = true; },
      levelOf: (c) => (c.weaponEvolutions.shotgun ? 1 : 0),
    },
    {
      id: "rifleRailSlug", name: "Rail Slug", tags: ["ballistic"], rarity: "rare", maxLevel: 1,
      description: "+50% damage and +3 pierce on the Rifle. Penetrates one destructible barrier.",
      weaponEvolution: "rifle",
      isAvailable: (c) => c.unlockedWeapons.has("rifle") && !c.weaponEvolutions.rifle,
      preview: () => "Rifle: damage +50%, pierce +3",
      apply: (c) => { c.weaponEvolutions.rifle = true; },
      levelOf: (c) => (c.weaponEvolutions.rifle ? 1 : 0),
    },
    // ---- Legendary ----
    {
      id: "chainReaction", name: "Chain Reaction", tags: ["explosive"], rarity: "legendary", maxLevel: 1,
      description: "Killed enemies explode and can trigger new explosions.",
      isAvailable: (c) => !c.g.chainReactionTaken,
      preview: () => "New ability",
      apply: (c) => { c.g.chainReactionTaken = true; },
      levelOf: (c) => (c.g.chainReactionTaken ? 1 : 0),
    },
    {
      id: "bulletStorm", name: "Bullet Storm", tags: ["ballistic", "rapidFire"], rarity: "legendary", maxLevel: 3,
      description: "Every 15th shot (fewer per level) triggers a circular volley.",
      isAvailable: (c) => underMax(c.g.bulletStormLevel, 3),
      preview: (c) => `Level ${c.g.bulletStormLevel} → ${c.g.bulletStormLevel + 1}`,
      apply: (c) => { c.g.bulletStormLevel++; },
      levelOf: (c) => c.g.bulletStormLevel,
    },
    {
      id: "executioner", name: "Executioner", tags: ["ballistic"], rarity: "legendary", maxLevel: 1,
      description: "Enemies below 20% HP (even tanks) die instantly when hit.",
      isAvailable: (c) => !c.g.executionerTaken,
      preview: () => "New ability",
      apply: (c) => { c.g.executionerTaken = true; },
      levelOf: (c) => (c.g.executionerTaken ? 1 : 0),
    },
    {
      id: "overdrive", name: "Overdrive", tags: ["rapidFire", "ballistic"], rarity: "legendary", maxLevel: 1,
      description: "+40% damage, 25% faster fire rate. You take 15% more contact damage.",
      isAvailable: (c) => !c.g.overdriveTaken,
      preview: () => "Damage/fire rate up, but more vulnerable",
      apply: (c) => { c.g.overdriveTaken = true; },
      levelOf: (c) => (c.g.overdriveTaken ? 1 : 0),
    },
    {
      id: "secondChance", name: "Second Chance", tags: ["defense"], rarity: "legendary", maxLevel: 1,
      description: "If your HP reaches 0, you're revived once with 50% HP.",
      isAvailable: (c) => !c.g.secondChanceTaken,
      preview: () => "One-time protection",
      apply: (c) => { c.g.secondChanceTaken = true; c.g.secondChanceAvailable = true; },
      levelOf: (c) => (c.g.secondChanceTaken ? 1 : 0),
    },
    {
      id: "drone", name: "Weapon Drone", tags: ["companion"], rarity: "legendary", maxLevel: 3,
      description: "An LCD drone automatically fires at the nearest enemy ~1x/s. More damage per level.",
      isAvailable: (c) => underMax(c.g.droneLevel, 3),
      preview: (c) => `Level ${c.g.droneLevel} → ${c.g.droneLevel + 1}`,
      apply: (c) => { c.g.droneLevel++; },
      levelOf: (c) => c.g.droneLevel,
    },
    // ==========================================================================
    // Synergy upgrades: require earlier picks, offered rarely, always with a
    // "Synergi" badge, strictly stronger than a normal pick.
    // ==========================================================================
    {
      id: "fragmentation", name: "Fragmentation", tags: ["explosive"], rarity: "synergy", maxLevel: 1,
      description: "Explosions create 2-4 weaker fragments that don't chain further.",
      isSynergy: true,
      prerequisites: [{ id: "explosive", minLevel: 2 }, { id: "multishot", minLevel: 1 }],
      isAvailable: (c) => !c.g.fragmentationTaken && c.levelOf("explosive") >= 2 && c.levelOf("multishot") >= 1,
      getWeight: () => 1.4,
      preview: () => "Explosions splinter into fragments",
      apply: (c) => { c.g.fragmentationTaken = true; },
      levelOf: (c) => (c.g.fragmentationTaken ? 1 : 0),
    },
    {
      id: "frostNova", name: "Frost Nova", tags: ["control", "explosive"], rarity: "synergy", maxLevel: 1,
      description: "Every 10th enemy killed creates a slow wave around the death spot.",
      isSynergy: true,
      prerequisites: [{ id: "freeze", minLevel: 2 }, { id: "explosive", minLevel: 1 }],
      isAvailable: (c) => !c.g.frostNovaTaken && c.levelOf("freeze") >= 2 && c.levelOf("explosive") >= 1,
      getWeight: () => 1.4,
      preview: () => "Every 10th kill → slow wave",
      apply: (c) => { c.g.frostNovaTaken = true; },
      levelOf: (c) => (c.g.frostNovaTaken ? 1 : 0),
    },
    {
      id: "fortress", name: "Fortress", tags: ["defense"], rarity: "synergy", maxLevel: 1,
      description: "Stand still for 1.25s for extra armor and less recoil. Ends immediately when you move.",
      isSynergy: true,
      prerequisites: [{ id: "armor", minLevel: 2 }, { id: "shield", minLevel: 1 }],
      isAvailable: (c) => !c.g.fortressTaken && c.levelOf("armor") >= 2 && c.levelOf("shield") >= 1,
      getWeight: () => 1.4,
      preview: () => "Standing still → bonus armor",
      apply: (c) => { c.g.fortressTaken = true; },
      levelOf: (c) => (c.g.fortressTaken ? 1 : 0),
    },
    {
      id: "gunRunner", name: "Gun Runner", tags: ["mobility", "rapidFire"], rarity: "synergy", maxLevel: 1,
      description: "Moving charges a meter. A full meter grants a few seconds of faster fire.",
      isSynergy: true,
      prerequisites: [{ id: "moveSpeed", minLevel: 2 }, { id: "quickTrigger", minLevel: 2 }],
      isAvailable: (c) => !c.g.gunRunnerTaken && c.levelOf("moveSpeed") >= 2 && c.levelOf("quickTrigger") >= 2,
      getWeight: () => 1.4,
      preview: () => "Movement → temporary fire rate",
      apply: (c) => { c.g.gunRunnerTaken = true; },
      levelOf: (c) => (c.g.gunRunnerTaken ? 1 : 0),
    },
    {
      id: "droneCommander", name: "Drone Commander", tags: ["companion"], rarity: "synergy", maxLevel: 1,
      description: "Your drone fires two shots per volley (max 2 drones total).",
      isSynergy: true,
      prerequisites: [{ id: "drone", minLevel: 2 }],
      isAvailable: (c) => !c.g.droneCommanderTaken && c.levelOf("drone") >= 2,
      getWeight: () => 1.4,
      preview: () => "The drone fires double",
      apply: (c) => { c.g.droneCommanderTaken = true; },
      levelOf: (c) => (c.g.droneCommanderTaken ? 1 : 0),
    },
  ];

  function weightedPick(list, ctx) {
    const total = list.reduce((sum, u) => sum + effectiveWeight(u, ctx), 0);
    if (total <= 0) return list[Math.floor(Math.random() * list.length)];
    let r = Math.random() * total;
    for (const u of list) {
      r -= effectiveWeight(u, ctx);
      if (r <= 0) return u;
    }
    return list[list.length - 1];
  }

  function effectiveWeight(u, ctx) {
    let w = RARITIES[u.rarity].weight * (u.getWeight ? u.getWeight(ctx) : 1);
    if (ctx.dominantTag && u.tags.includes(ctx.dominantTag)) w *= 1.35;
    return w;
  }

  function checkPrereqs(u, ctx) {
    if (!u.prerequisites) return true;
    return u.prerequisites.every((p) => ctx.levelOf(p.id) >= p.minLevel);
  }
  function checkExcludes(u, ctx) {
    if (!u.excludes) return true;
    return !u.excludes.some((id) => ctx.levelOf(id) > 0 || ctx.hasTaken(id));
  }

  function metaOf(u) {
    if (u.isSynergy || u.isWeaponUnlock || u.weaponEvolution || u.tags.includes("companion")) return "special";
    return TAG_META[u.tags[0]] || "special";
  }

  function pickDraftChoices(ctx) {
    const available = DEFS.filter((u) => u.isAvailable(ctx) && checkPrereqs(u, ctx) && checkExcludes(u, ctx));
    const notRecent = available.filter((u) => !ctx.previousDraftIds.includes(u.id));
    const pool = notRecent.length >= 3 ? notRecent : available;

    const byMeta = { offense: [], defense: [], special: [] };
    pool.forEach((u) => byMeta[metaOf(u)].push(u));

    const chosen = [];
    const usedIds = new Set();
    const usedTags = new Set();

    function pickFromMeta(meta, biasUnlock) {
      let candidates = byMeta[meta].filter((u) => !usedIds.has(u.id));
      if (candidates.length === 0) return null;
      if (biasUnlock) {
        const unlocks = candidates.filter((u) => u.isWeaponUnlock);
        if (unlocks.length > 0 && Math.random() < 0.7) candidates = unlocks;
      }
      const pick = weightedPick(candidates, ctx);
      usedIds.add(pick.id);
      pick.tags.forEach((t) => usedTags.add(t));
      return pick;
    }

    const remainingWeaponSlots = ctx.unlockedWeapons.size < 4;
    [
      pickFromMeta("offense", false),
      pickFromMeta("defense", false),
      pickFromMeta("special", remainingWeaponSlots),
    ].forEach((u) => { if (u) chosen.push(u); });

    if (chosen.length < 3) {
      const rest = shuffle(pool.filter((u) => !usedIds.has(u.id)));
      for (const u of rest) {
        if (chosen.length >= 3) break;
        chosen.push(u);
        usedIds.add(u.id);
      }
    }

    // Guarantee at least two distinct tags among the three choices.
    if (chosen.length === 3) {
      const distinctTags = new Set(chosen.flatMap((u) => u.tags));
      if (distinctTags.size < 2) {
        const alt = pool.find((u) => !usedIds.has(u.id) && u.tags.some((t) => !distinctTags.has(t)));
        if (alt) { usedIds.delete(chosen[2].id); chosen[2] = alt; usedIds.add(alt.id); }
      }
    }

    // Best-effort: a draft with zero offensive options feels bad, so swap
    // one in if the offense pool still has something left to offer.
    if (chosen.length === 3 && !chosen.some((u) => metaOf(u) === "offense")) {
      const offenseAlt = byMeta.offense.find((u) => !usedIds.has(u.id));
      if (offenseAlt) {
        const idx = chosen.length - 1;
        usedIds.delete(chosen[idx].id);
        chosen[idx] = offenseAlt;
        usedIds.add(offenseAlt.id);
      }
    }

    // Round-based rarity floor. Upgrades are drafted every round now, so
    // these intervals map directly onto round numbers: every 5th round
    // guarantees a Legendary/Synergy pick (the strongest tier) if one is
    // available; every 3rd round (round 15, 30... already covered by the
    // 5th-round rule) guarantees at least a Rare-or-better pick.
    function ensureRarityFloor(meetsFloor) {
      if (chosen.some((u) => meetsFloor(u.rarity))) return;
      const candidate =
        pool.find((u) => !usedIds.has(u.id) && meetsFloor(u.rarity)) ||
        available.find((u) => !usedIds.has(u.id) && meetsFloor(u.rarity));
      if (!candidate) return;
      let idx = chosen.findIndex((u) => u.rarity === "common");
      if (idx === -1) idx = chosen.length - 1;
      usedIds.delete(chosen[idx].id);
      chosen[idx] = candidate;
      usedIds.add(candidate.id);
    }
    const isTopTier = (r) => r === "legendary" || r === "synergy";
    const isRareOrBetter = (r) => r !== "common";
    if (chosen.length === 3 && ctx.finishedRound > 0) {
      if (ctx.finishedRound % 5 === 0) ensureRarityFloor(isTopTier);
      else if (ctx.finishedRound % 3 === 0) ensureRarityFloor(isRareOrBetter);
    }

    return chosen;
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function dominantTag(tagCounts) {
    let best = null, bestCount = 0;
    TAGS.forEach((t) => {
      const n = tagCounts[t] || 0;
      if (n > bestCount) { bestCount = n; best = t; }
    });
    return bestCount > 0 ? best : null;
  }

  window.LCDDefender.Upgrades = {
    TAGS,
    RARITIES,
    DEFS,
    pickDraftChoices,
    dominantTag,
    tagLabel,
  };
})();
