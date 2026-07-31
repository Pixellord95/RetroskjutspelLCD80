window.LCDDefender = window.LCDDefender || {};

(function () {
  "use strict";

  // Deterministic grid scatter for resource nodes -- fixed arithmetic, no
  // randomness, so region content is authored data, not procedural
  // generation. `stagger` shifts odd rows by half a spacing step (a simple
  // brick pattern) so the layout doesn't read as a perfectly tight grid.
  function grid(regionX, regionY, offsetX, offsetY, cols, rows, spacing, key, stagger) {
    const spawns = [];
    for (let r = 0; r < rows; r++) {
      const rowShift = stagger && r % 2 === 1 ? spacing / 2 : 0;
      for (let c = 0; c < cols; c++) {
        spawns.push({ key, x: regionX + offsetX + rowShift + c * spacing, y: regionY + offsetY + r * spacing });
      }
    }
    return spawns;
  }

  // Meadow trees are hand-placed (not gridded) so every one stays outside
  // the player's 350-unit spawn clearance around (800, 550).
  const meadowTrees = [
    { key: "tree", x: 150, y: 150 }, { key: "tree", x: 1450, y: 150 },
    { key: "tree", x: 150, y: 950 }, { key: "tree", x: 1450, y: 950 },
    { key: "tree", x: 800, y: 110 }, { key: "tree", x: 800, y: 990 },
    { key: "tree", x: 400, y: 300 }, { key: "tree", x: 1200, y: 300 },
    { key: "tree", x: 400, y: 800 }, { key: "tree", x: 1200, y: 800 },
    { key: "tree", x: 250, y: 550 }, { key: "tree", x: 1350, y: 550 },
  ];

  const regions = [
    {
      id: "meadow", name: "Meadow", x: 0, y: 0, width: 1600, height: 1100,
      floorColor: "#9fb06c", lineColor: "rgba(46,59,29,0.35)",
      enemyTypes: ["walker", "splitter", "fieldMedic", "berserker"],
      resourceSpawns: meadowTrees,
    },
    {
      id: "forest", name: "Forest", x: 1600, y: 0, width: 1600, height: 1100,
      floorColor: "#5f7a3e", lineColor: "rgba(239,231,216,0.18)",
      enemyTypes: ["walker", "runner", "gunner", "sniper", "phaseHunter", "hive", "commander"],
      resourceSpawns: grid(1600, 0, 100, 100, 6, 4, 220, "tree", true),
    },
    {
      id: "quarry", name: "Quarry", x: 0, y: 1100, width: 1600, height: 1100,
      floorColor: "#8d8a78", lineColor: "rgba(46,59,29,0.35)",
      enemyTypes: ["tank", "charger", "juggernaut", "saboteur", "burrower", "siegeGolem"],
      resourceSpawns: grid(0, 1100, 150, 150, 6, 3, 230, "stone", true),
    },
    {
      id: "mine", name: "Mine", x: 1600, y: 1100, width: 1600, height: 1100,
      floorColor: "#4c4a44", lineColor: "rgba(159,176,108,0.3)",
      enemyTypes: ["gunner", "bomber", "shieldBearer", "grenadier", "reflector", "necromancer", "stormMage"],
      resourceSpawns: grid(1600, 1100, 150, 150, 6, 3, 230, "mineral", true),
    },
  ];

  // requiresTool accepts the named tool or anything strictly better in its
  // family (pickaxe -> stonePickaxe). toolTimeMultipliers only speeds up
  // harvesting -- it never gates whether a resource can be harvested.
  const resourceTypes = {
    tree: {
      label: "Tree", material: "wood", width: 22, height: 26,
      hp: 30, yieldMin: 4, yieldMax: 7, baseHarvestMs: 3000,
      requiresTool: null, toolTimeMultipliers: { axe: 0.5 },
      respawnMinMs: 90000, respawnMaxMs: 180000,
    },
    stone: {
      label: "Stone", material: "stone", width: 26, height: 22,
      hp: 50, yieldMin: 3, yieldMax: 5, baseHarvestMs: 4200,
      requiresTool: "pickaxe", toolTimeMultipliers: {},
      respawnMinMs: 90000, respawnMaxMs: 180000,
    },
    mineral: {
      label: "Mineral", material: "mineral", width: 22, height: 22,
      hp: 80, yieldMin: 1, yieldMax: 3, baseHarvestMs: 5200,
      requiresTool: "stonePickaxe", toolTimeMultipliers: {},
      respawnMinMs: 90000, respawnMaxMs: 180000,
    },
  };

  // kind: "tool" grants a tool (no durability); "block" grants one block of
  // blockTypes[grants] into inventory.blocks for later placement.
  const recipes = [
    { id: "pickaxe", name: "Basic Pickaxe", kind: "tool", grants: "pickaxe", cost: { wood: 6 }, desc: "Required to harvest stone." },
    { id: "axe", name: "Axe", kind: "tool", grants: "axe", cost: { wood: 5, stone: 2 }, desc: "Doubles harvest speed on trees." },
    { id: "stonePickaxe", name: "Stone Pickaxe", kind: "tool", grants: "stonePickaxe", cost: { wood: 4, stone: 8 }, desc: "Required to harvest minerals." },
    { id: "woodWall", name: "Wood Wall", kind: "block", grants: "woodWall", cost: { wood: 3 }, desc: "Basic building block." },
    { id: "stoneWall", name: "Stone Wall", kind: "block", grants: "stoneWall", cost: { stone: 4 }, desc: "Sturdier building block." },
    { id: "reinforcedWall", name: "Reinforced Wall", kind: "block", grants: "reinforcedWall", cost: { stone: 3, mineral: 2 }, desc: "The strongest building block." },
    { id: "campfire", name: "Campfire", kind: "block", grants: "campfire", cost: { wood: 6, stone: 4 }, desc: "Heals 2 HP/s nearby after 4 seconds without taking damage." },
    { id: "spikeTrap", name: "Spike Trap", kind: "block", grants: "spikeTrap", cost: { wood: 4, stone: 3 }, desc: "Damages enemies that get close; wears down with each hit." },
  ];

  const blockTypes = {
    woodWall: { label: "Wood Wall", width: 40, height: 40, hp: 60, demolishMs: 1400, refundPct: 0.5, cost: { wood: 3 }, color: "#8a6a3f" },
    stoneWall: { label: "Stone Wall", width: 40, height: 40, hp: 110, demolishMs: 2200, refundPct: 0.5, cost: { stone: 4 }, color: "#8d8a78" },
    reinforcedWall: { label: "Reinforced Wall", width: 40, height: 40, hp: 200, demolishMs: 3200, refundPct: 0.5, cost: { stone: 3, mineral: 2 }, color: "#5b6b8a" },
    campfire: { label: "Campfire", width: 40, height: 40, hp: 80, demolishMs: 900, refundPct: 0.5, cost: { wood: 6, stone: 4 }, color: "#c97730", healRadius: 90, healPerSecond: 2, safeAfterMs: 4000 },
    spikeTrap: { label: "Spike Trap", width: 40, height: 40, hp: 70, demolishMs: 900, refundPct: 0.5, cost: { wood: 4, stone: 3 }, color: "#7a8a6a", triggerRadius: 30, damage: 12, cooldownMs: 700, durabilityDamage: 4 },
  };

  // Coin reward per kill, keyed by the enemy's real typeKey from enemies.js.
  // Summons/children/revived enemies (crawler, drone, hatchling, egg,
  // illusion) are intentionally absent -- they spawn with rewardCoins:false
  // and never reach this table regardless.
  const enemyRewards = {
    walker: 2, runner: 3, gunner: 4, charger: 5,
    tank: 6, bomber: 6, shieldBearer: 7, warden: 35,
    splitter: 4, fieldMedic: 6, sniper: 7, grenadier: 8,
    juggernaut: 12, saboteur: 9, berserker: 10, phaseHunter: 11,
    commander: 14, hive: 14, burrower: 13, reflector: 15,
    necromancer: 18, siegeGolem: 24, stormMage: 18,
    broodmother: 60, ironColossus: 85, stormQueen: 100, voidReaper: 125,
  };

  window.LCDDefender.Sandbox = { regions, resourceTypes, recipes, blockTypes, enemyRewards };
})();
