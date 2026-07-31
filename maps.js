window.LCDDefender = window.LCDDefender || {};

(function () {
  "use strict";

  const WORLD_W = 2200;
  const WORLD_H = 1400;

  // ---- Authoring helpers (produce plain data, no collision logic here) ----
  function wall(x, y, w, h) { return { x, y, width: w, height: h, type: "wall", destructible: false }; }
  function crate(x, y, w, h, hp) { return { x, y, width: w, height: h, type: "crate", hp: hp || 40, maxHp: hp || 40, destructible: true }; }
  function barricade(x, y, w, h, hp) { return { x, y, width: w, height: h, type: "barricade", hp: hp || 22, maxHp: hp || 22, destructible: true }; }

  // Returns 4 wall segments forming a rectangular room border with a door
  // gap (default 70 units wide, centered) on each side listed in doorSides.
  function room(x, y, w, h, doorSides, doorGap) {
    const gap = doorGap || 70;
    const segs = [];
    const sides = doorSides || [];
    // top
    if (sides.includes("top")) {
      const mid = x + w / 2;
      segs.push(wall(x, y, mid - gap / 2 - x, 16));
      segs.push(wall(mid + gap / 2, y, x + w - (mid + gap / 2), 16));
    } else {
      segs.push(wall(x, y, w, 16));
    }
    // bottom
    if (sides.includes("bottom")) {
      const mid = x + w / 2;
      segs.push(wall(x, y + h - 16, mid - gap / 2 - x, 16));
      segs.push(wall(mid + gap / 2, y + h - 16, x + w - (mid + gap / 2), 16));
    } else {
      segs.push(wall(x, y + h - 16, w, 16));
    }
    // left
    if (sides.includes("left")) {
      const mid = y + h / 2;
      segs.push(wall(x, y, 16, mid - gap / 2 - y));
      segs.push(wall(x, mid + gap / 2, 16, y + h - (mid + gap / 2)));
    } else {
      segs.push(wall(x, y, 16, h));
    }
    // right
    if (sides.includes("right")) {
      const mid = y + h / 2;
      segs.push(wall(x + w - 16, y, 16, mid - gap / 2 - y));
      segs.push(wall(x + w - 16, mid + gap / 2, 16, y + h - (mid + gap / 2)));
    } else {
      segs.push(wall(x + w - 16, y, 16, h));
    }
    return segs;
  }

  // Segmented wall with rectangular door gaps cut out at given x-centers
  // (used for long corridor boundary walls that need multiple doorways).
  function corridorWall(y, thickness, x0, x1, gapCenters, gapWidth) {
    const segs = [];
    let cursor = x0;
    const sorted = gapCenters.slice().sort((a, b) => a - b);
    for (const c of sorted) {
      const gapStart = c - gapWidth / 2;
      const gapEnd = c + gapWidth / 2;
      if (gapStart > cursor) segs.push(wall(cursor, y, gapStart - cursor, thickness));
      cursor = Math.max(cursor, gapEnd);
    }
    if (cursor < x1) segs.push(wall(cursor, y, x1 - cursor, thickness));
    return segs;
  }

  function perimeterSpawnZones(margin, thickness, worldW, worldH) {
    const w = worldW || WORLD_W, h = worldH || WORLD_H;
    return [
      { x: margin, y: 40, width: w - margin * 2, height: thickness }, // top
      { x: margin, y: h - 40 - thickness, width: w - margin * 2, height: thickness }, // bottom
      { x: 40, y: margin, width: thickness, height: h - margin * 2 }, // left
      { x: w - 40 - thickness, y: margin, width: thickness, height: h - margin * 2 }, // right
    ];
  }

  // ==========================================================================
  // DEPOT -- open beginner map: wide roads, crate/short-wall clusters, two
  // clear combat zones, few dead ends.
  // ==========================================================================
  const depotObstacles = [];
  // Crates are spaced 150 units apart (90-unit internal gaps between 60-unit
  // crates) -- comfortably above both one pathfinding grid cell (44 units)
  // and the Warden's 44-unit diameter, so a straight run through a
  // cluster's interior never clips a crate corner at Warden radius (22).
  function crateCluster(ox, oy) {
    depotObstacles.push(
      crate(ox, oy, 60, 60),
      crate(ox + 150, oy, 60, 60),
      crate(ox, oy + 150, 60, 60),
      crate(ox + 300, oy + 150, 60, 60),
      crate(ox + 150, oy + 300, 60, 60),
      wall(ox - 60, oy - 60, 360, 16),
      wall(ox - 60, oy + 380, 360, 16)
    );
  }
  crateCluster(560, 560); // zone A
  crateCluster(1460, 560); // zone B (mirrored placement)
  depotObstacles.push(
    crate(1075, 260, 50, 50),
    crate(1075, 1090, 50, 50),
    // Offset off the y=700 line (playerSpawn.y, and the direct route to the
    // west/east perimeter zones) so they read as flanking cover instead of
    // sitting in the middle of the main route at Warden's radius (22).
    crate(260, 800, 50, 50),
    crate(1890, 800, 50, 50)
  );

  const depot = {
    id: "depot",
    name: "Depot",
    description: "An open map with plenty of cover and wide lanes.",
    worldW: WORLD_W,
    worldH: WORLD_H,
    playerSpawn: { x: 1100, y: 700 },
    obstacles: depotObstacles,
    spawnZones: perimeterSpawnZones(150, 260),
    theme: { floorA: "#9fb06c", floorB: "#86975a" },
  };

  // ==========================================================================
  // RUINERNA -- broken walls, small corner rooms, open central courtyard,
  // flank routes along the edges, one narrow risky passage.
  // ==========================================================================
  const ruinsObstacles = [];
  // Central courtyard boundary with gaps on all four sides.
  ruinsObstacles.push(...room(850, 550, 500, 300, ["top", "bottom", "left", "right"], 190));
  // Corner rooms, each with a single doorway facing the courtyard.
  ruinsObstacles.push(...room(300, 250, 250, 200, ["bottom"]));   // NW
  ruinsObstacles.push(...room(1650, 250, 250, 200, ["bottom"]));  // NE
  ruinsObstacles.push(...room(300, 950, 250, 200, ["top"]));      // SW
  ruinsObstacles.push(...room(1650, 950, 250, 200, ["top"]));     // SE
  // A narrow, risky passage linking the courtyard's east gap toward the NE room.
  ruinsObstacles.push(wall(1350, 610, 300, 16), wall(1350, 710, 300, 16));
  // Scattered rubble (destructible) offering extra cover along the flanks.
  ruinsObstacles.push(
    barricade(650, 650, 60, 60),
    barricade(1490, 650, 60, 60),
    crate(1100, 400, 55, 55),
    crate(1100, 950, 55, 55)
  );

  const ruins = {
    id: "ruins",
    name: "Ruins",
    description: "Broken walls, small rooms, and an open courtyard.",
    worldW: WORLD_W,
    worldH: WORLD_H,
    playerSpawn: { x: 1100, y: 700 },
    obstacles: ruinsObstacles,
    spawnZones: perimeterSpawnZones(150, 260),
    theme: { floorA: "#93a869", floorB: "#7c8f57" },
  };

  // ==========================================================================
  // BUNKERN -- tight corridors and rooms, clear chokepoints, at least two
  // alternate routes between the major areas, little open ground.
  // ==========================================================================
  const bunkerObstacles = [];
  const BUNKER_DOOR_GAP = 90; // wide enough for the Warden (radius 22) to pass safely
  // Six room pods (3 columns x 2 rows) opening onto a shared central corridor.
  const cols = [250, 950, 1650];
  const topRoomY = 250, roomH = 260;
  const topDoorMidY = topRoomY + roomH / 2; // vertical center of the top rooms' side doors
  cols.forEach((cx, i) => {
    const topDoors = ["bottom"];
    if (i > 0) topDoors.push("left");
    if (i < cols.length - 1) topDoors.push("right");
    bunkerObstacles.push(...room(cx, topRoomY, 300, roomH, topDoors, BUNKER_DOOR_GAP));
    bunkerObstacles.push(...room(cx, 900, 300, roomH, ["top"], BUNKER_DOOR_GAP));
  });
  // Central horizontal spine corridor connecting all rooms (primary route).
  // Door gaps are cut directly under each column so the spine's own
  // boundary walls never seal off a room's door (the previous unbroken
  // spine walls at y=510/890 did exactly that, isolating every room).
  const spineDoorCenters = cols.map((cx) => cx + 150);
  bunkerObstacles.push(...corridorWall(510, 16, 150, 2050, spineDoorCenters, BUNKER_DOOR_GAP));
  bunkerObstacles.push(...corridorWall(890, 16, 150, 2050, spineDoorCenters, BUNKER_DOOR_GAP));
  // A second, independent top corridor linking columns 1-2 and 2-3
  // (alternate route that bypasses the central spine entirely). Only its
  // top boundary is walled -- the rooms' own side walls already bound it
  // left/right, and it opens onto the same door gap the rooms' left/right
  // doors use, so the two connect cleanly. A floor wall here would seal a
  // dead pocket between this corridor and the spine below, since neither
  // the room side walls nor the spine's own door gaps line up with one.
  bunkerObstacles.push(wall(cols[0] + 300, topDoorMidY - BUNKER_DOOR_GAP / 2 - 16, cols[1] - (cols[0] + 300), 16));
  bunkerObstacles.push(wall(cols[1] + 300, topDoorMidY - BUNKER_DOOR_GAP / 2 - 16, cols[2] - (cols[1] + 300), 16));
  // A couple of destructible barricades inside the spine as soft chokepoints.
  bunkerObstacles.push(barricade(1075, 660, 50, 100), barricade(1600, 660, 50, 100));

  const bunker = {
    id: "bunker",
    name: "Bunker",
    description: "Tight corridors and clear choke points.",
    worldW: WORLD_W,
    worldH: WORLD_H,
    playerSpawn: { x: 1000, y: 700 },
    obstacles: bunkerObstacles,
    spawnZones: perimeterSpawnZones(150, 260),
    theme: { floorA: "#7f9166", floorB: "#6b7c54" },
  };

  // ==========================================================================
  // VILDMARKEN -- sandbox mode's permanent map. Open terrain (no internal
  // walls) so its four regions are trivially all one connected component;
  // resource nodes are added dynamically at sandbox startup from
  // window.LCDDefender.Sandbox.regions, not baked in here as static
  // obstacles, since they deplete/respawn at runtime. Not part of `list`,
  // so it never appears in waves mode's map picker or rotation.
  const WILDERNESS_W = 3200;
  const WILDERNESS_H = 2200;
  const wilderness = {
    id: "wilderness",
    name: "Wilderness",
    description: "An open world with four regions: Meadow, Forest, Quarry, and Mine.",
    worldW: WILDERNESS_W,
    worldH: WILDERNESS_H,
    playerSpawn: { x: 800, y: 550 },
    obstacles: [],
    spawnZones: perimeterSpawnZones(200, 260, WILDERNESS_W, WILDERNESS_H),
    theme: { floorA: "#9fb06c", floorB: "#86975a" },
  };

  window.LCDDefender.Maps = {
    WORLD_W,
    WORLD_H,
    list: ["depot", "ruins", "bunker"],
    depot,
    ruins,
    bunker,
    wilderness,
  };
})();
