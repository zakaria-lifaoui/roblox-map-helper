// RoBuilder AI — تصدير .rbxlx (Roblox XML place) من نفس بيانات الblueprint
window.RBXLX = (function () {
  var MAT = {
    Plastic: 256, SmoothPlastic: 272, Neon: 288, Wood: 512, WoodPlanks: 528,
    Marble: 784, Basalt: 788, Slate: 800, Concrete: 816, Limestone: 820,
    Granite: 832, Pavement: 836, Brick: 848, Pebble: 864, Cobblestone: 880,
    Rock: 896, Sandstone: 912, CorrodedMetal: 1040, DiamondPlate: 1056, Foil: 1072,
    Metal: 1088, Grass: 1280, LeafyGrass: 1284, Sand: 1296, Fabric: 1312,
    Snow: 1328, Mud: 1344, Ground: 1360, Asphalt: 1376, Ice: 1536,
    Glacier: 1552, Glass: 1568, Cardboard: 2304, Carpet: 2305,
    CeramicTiles: 2306, ClayRoofTiles: 2307, Leather: 2309, Plaster: 2310
  };
  var SHAPE = { Ball: 0, Block: 1, Cylinder: 2, Wedge: 3, CornerWedge: 4 };

  function n(v) { return Math.round(v * 1000) / 1000; }
  function matToken(name) { return MAT[name] != null ? MAT[name] : MAT.Plastic; }
  function clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }

  // ---------- الهندسة: نفس اللي كيديرها سكريبت البناء ----------
  function scene(bp) {
    var map = bp.map, COL = bp.colors, M = bp.mats;
    var parts = [], lights = [], WALL_T = 1, gapH = map.gapH || 8;

    function add(o) { parts.push(o); return o; }
    function box(name, size, pos, color, material, opts) {
      opts = opts || {};
      return add({
        name: name, size: size, pos: pos, color: color, material: material,
        shape: opts.shape || "Block", rot: opts.rot || null,
        transparency: opts.transparency || 0, canCollide: opts.canCollide !== false,
        neutral: !!opts.neutral, spawn: !!opts.spawn
      });
    }

    // الفراغات فحيط الغرفة = فين كيدخل الممر
    function gapsFor(r, side) {
      var out = [];
      map.corridors.forEach(function (c) {
        if (side === "+x" || side === "-x") {
          if (c.axis !== "x" || Math.abs(c.z - r.z) >= 2) return;
          var edge = side === "+x" ? r.x + r.w / 2 : r.x - r.w / 2;
          if (Math.abs(c.x1 - edge) < 2 || Math.abs(c.x2 - edge) < 2) out.push(c.z - r.z);
        } else {
          if (c.axis !== "z" || Math.abs(c.x - r.x) >= 2) return;
          var edge2 = side === "+z" ? r.z + r.d / 2 : r.z - r.d / 2;
          if (Math.abs(c.z1 - edge2) < 2 || Math.abs(c.z2 - edge2) < 2) out.push(c.x - r.x);
        }
      });
      return out;
    }

    function wall(r, side, offsets) {
      var horiz = side === "-z" || side === "+z";
      var len = horiz ? r.w : r.d;
      var center = horiz ? r.x : r.z;
      var fixed = horiz
        ? r.z + (side === "+z" ? r.d / 2 + WALL_T / 2 : -(r.d / 2 + WALL_T / 2))
        : r.x + (side === "+x" ? r.w / 2 + WALL_T / 2 : -(r.w / 2 + WALL_T / 2));

      var gaps = offsets.map(function (off) { return { c: center + off, w: map.corridorW }; })
        .sort(function (a, b) { return a.c - b.c; });

      var start = center - len / 2, cursor = start;
      function seg(a0, a1) {
        var l = a1 - a0;
        if (l <= 0.1) return;
        var mid = (a0 + a1) / 2;
        if (horiz) box("Wall", [l, r.h, WALL_T], [mid, r.h / 2, fixed], COL.wall, M.wall);
        else box("Wall", [WALL_T, r.h, l], [fixed, r.h / 2, mid], COL.wall, M.wall);
      }
      gaps.forEach(function (g) {
        var s0 = g.c - g.w / 2, s1 = g.c + g.w / 2;
        if (s0 > cursor) seg(cursor, s0);
        var lh = r.h - gapH;
        if (lh > 0) {
          if (horiz) box("Lintel", [g.w, lh, WALL_T], [g.c, gapH + lh / 2, fixed], COL.wall, M.wall);
          else box("Lintel", [WALL_T, lh, g.w], [fixed, gapH + lh / 2, g.c], COL.wall, M.wall);
        }
        cursor = s1;
      });
      if (cursor < start + len) seg(cursor, start + len);
    }

    map.rooms.forEach(function (r) {
      box("Floor", [r.w, 1, r.d], [r.x, -0.5, r.z], COL.floor, M.floor);
      box("Ceiling", [r.w, 1, r.d], [r.x, r.h + 0.5, r.z], COL.ceil, M.wall);
      ["-z", "+z", "-x", "+x"].forEach(function (s) { wall(r, s, gapsFor(r, s)); });
      // لمبة الغرفة
      var lamp = box("Lamp", [1.6, 1.6, 1.6], [r.x, r.h - 1.5, r.z], COL.light, "Neon", { shape: "Ball", canCollide: false });
      lights.push({ parent: lamp, color: COL.light, range: Math.max(r.w, r.d) * 1.4, brightness: 1.6 });
    });

    map.corridors.forEach(function (c) {
      var len, mid;
      if (c.axis === "x") { len = c.x2 - c.x1; mid = (c.x1 + c.x2) / 2; }
      else { len = c.z2 - c.z1; mid = (c.z1 + c.z2) / 2; }

      if (!c.pit) {
        if (c.axis === "x") box("CorridorFloor", [len, 1, c.w], [mid, -0.5, c.z], COL.floor, M.floor);
        else box("CorridorFloor", [c.w, 1, len], [c.x, -0.5, mid], COL.floor, M.floor);
      }
      if (c.axis === "x") {
        box("CorridorCeiling", [len, 1, c.w], [mid, c.h + 0.5, c.z], COL.ceil, M.wall);
        box("CorridorWall", [len, c.h, 1], [mid, c.h / 2, c.z - c.w / 2 - 0.5], COL.wall, M.wall);
        box("CorridorWall", [len, c.h, 1], [mid, c.h / 2, c.z + c.w / 2 + 0.5], COL.wall, M.wall);
      } else {
        box("CorridorCeiling", [c.w, 1, len], [c.x, c.h + 0.5, mid], COL.ceil, M.wall);
        box("CorridorWall", [1, c.h, len], [c.x - c.w / 2 - 0.5, c.h / 2, mid], COL.wall, M.wall);
        box("CorridorWall", [1, c.h, len], [c.x + c.w / 2 + 0.5, c.h / 2, mid], COL.wall, M.wall);
      }
      if (c.pit) {
        var count = Math.max(2, Math.floor(len / 11));
        for (var k = 1; k <= count; k++) {
          var t = k / (count + 1);
          var px = c.axis === "x" ? c.x1 + len * t : c.x;
          var pz = c.axis === "z" ? c.z1 + len * t : c.z;
          box("Platform", [6, 1, 6], [px, 0, pz], COL.accent, M.accent);
        }
        if (c.axis === "x") box("Void", [len, 1, c.w], [mid, -60, c.z], COL.floor, M.floor, { transparency: 1, canCollide: false });
        else box("Void", [c.w, 1, len], [c.x, -60, mid], COL.floor, M.floor, { transparency: 1, canCollide: false });
      }
    });

    map.doors.forEach(function (d) {
      if (d.axis === "x") box("Door", [0.8, d.h, d.w], [d.x, d.h / 2, d.z], COL.accent, "Metal");
      else box("Door", [d.w, d.h, 0.8], [d.x, d.h / 2, d.z], COL.accent, "Metal");
    });

    map.keys.forEach(function (k, i) {
      var kp = box("Key", [1.6, 1.6, 0.5], [k.x, k.y, k.z], [255, 220, 0], "Neon", { canCollide: false });
      lights.push({ parent: kp, color: [255, 220, 0], range: 12, brightness: 2 });
    });

    // الپروپس (نفس القياسات اللي فسكريبت البناء)
    var rotZ90 = [[0, -1, 0], [1, 0, 0], [0, 0, 1]];
    var rotY90 = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]];
    map.props.forEach(function (pr) {
      var r = map.rooms[pr.room] || map.rooms[0];
      var x = pr.x, z = pr.z, kind = pr.kind;
      if (kind === "pillar") box("Pillar", [2, r.h, 2], [x, r.h / 2, z], COL.wall, M.prop);
      else if (kind === "crate") box("Crate", [3, 3, 3], [x, 1.5, z], COL.accent, M.prop);
      else if (kind === "barrel") box("Barrel", [2.4, 3, 2.4], [x, 1.5, z], COL.accent, M.prop, { shape: "Cylinder", rot: rotZ90 });
      else if (kind === "torch") {
        box("Torch", [0.6, 2.2, 0.6], [x, 2.4, z], COL.wall, M.prop);
        var fl = box("Flame", [0.9, 0.9, 0.9], [x, 3.7, z], COL.light, "Neon", { shape: "Ball", canCollide: false });
        lights.push({ parent: fl, color: COL.light, range: 18, brightness: 2 });
      } else if (kind === "tree") {
        box("Trunk", [2, 12, 2], [x, 6, z], [90, 66, 44], "Wood", { shape: "Cylinder", rot: rotZ90 });
        box("Leaves", [9, 7, 9], [x, 14, z], COL.accent, "LeafyGrass");
      } else if (kind === "rock") box("Rock", [3.5, 2.4, 3.2], [x, 1.2, z], COL.wall, "Rock");
      else if (kind === "statue") {
        box("Statue", [2, 5, 2], [x, 2.5, z], COL.wall, M.prop);
        box("StatueHead", [1.6, 1.6, 1.6], [x, 5.8, z], COL.wall, M.prop, { shape: "Ball" });
      } else if (kind === "desk") {
        box("Desk", [4.5, 0.4, 2.2], [x, 2.4, z], COL.accent, M.prop);
        box("DeskLeg", [3.6, 2.2, 0.4], [x, 1.1, z], COL.wall, M.prop);
      } else if (kind === "bed") {
        box("Bed", [2.6, 0.7, 5], [x, 1.2, z], COL.accent, "Fabric");
        box("Pillow", [2, 0.4, 1.2], [x, 1.7, z - 1.7], [240, 240, 245], "Fabric");
      } else if (kind === "console") {
        box("Console", [3.4, 1, 2], [x, 1.2, z], COL.wall, M.prop);
        box("Screen", [3, 1.6, 0.2], [x, 2.6, z - 0.9], COL.accent, "Neon");
      } else if (kind === "pipe") box("Pipe", [1.8, 16, 1.8], [x, r.h - 2, z], COL.wall, M.prop, { shape: "Cylinder", rot: rotY90 });
      else if (kind === "bars") {
        for (var b = 1; b <= 4; b++) box("Bar", [0.35, 5, 0.35], [x + (b - 2.5) * 1.1, 2.5, z], [120, 124, 130], "Metal");
      } else if (kind === "lamp") {
        var lp = box("LampProp", [1.4, 1.4, 1.4], [x, r.h - 1.2, z], COL.light, "Neon", { shape: "Ball", canCollide: false });
        lights.push({ parent: lp, color: COL.light, range: 26, brightness: 1.8 });
      }
    });

    // أشياء خاصة بكل نوع — نفس اللي كيدير سكريبت البناء
    var id = bp.main.id, rooms = map.rooms, last = rooms[rooms.length - 1];
    function pad(name, pos, color, size) {
      return box(name, size || [8, 1, 8], pos, color, "Neon");
    }
    if (id === "obby") {
      rooms.forEach(function (r, i) { if (i > 0) pad("Checkpoint" + i, [r.x, 0.5, r.z], COL.accent, [10, 1, 10]); });
      map.corridors.forEach(function (c, i) {
        if (i % 2 !== 0) return;
        if (c.axis === "x") pad("KillBrick" + i, [(c.x1 + c.x2) / 2, 0.5, c.z], [255, 60, 60], [6, 1, 6]);
        else pad("KillBrick" + i, [c.x, 0.5, (c.z1 + c.z2) / 2], [255, 60, 60], [6, 1, 6]);
      });
    } else if (id === "tycoon") {
      var r0 = rooms[0];
      pad("Dropper", [r0.x - 6, 8, r0.z], COL.accent, [4, 4, 4]);
      box("Conveyor", [4, 0.4, 24], [r0.x - 6, 1, r0.z], [60, 60, 70], "DiamondPlate");
      pad("Collector", [r0.x - 6, 0.6, r0.z + 13], [80, 220, 120], [8, 1, 6]);
      pad("Buy_Dropper1", [r0.x + 8, 1, r0.z], COL.accent, [4, 4, 1]);
      pad("Buy_Dropper2", [r0.x + 8, 1, r0.z + 8], COL.accent, [4, 4, 1]);
    } else if (id === "simulator") {
      rooms.forEach(function (r, i) {
        for (var k = 1; k <= 3; k++) {
          var ore = pad("Ore", [r.x + (k - 2) * 8, 2, r.z + 6 + (i + 1) * 2], COL.accent, [5, 5, 5]);
          ore.material = "Slate";
        }
      });
      pad("SellPad", [rooms[0].x, 0.5, rooms[0].z - 8], [80, 220, 120], [10, 1, 10]);
      pad("RebirthPad", [rooms[0].x + 10, 0.5, rooms[0].z - 8], [255, 200, 60], [8, 1, 8]);
    } else if (id === "horror") {
      box("Body", [2.4, 4.4, 1.4], [last.x, 2.5, last.z], [20, 20, 25], "Plastic", { canCollide: true });
      pad("Battery", [rooms[1] ? rooms[1].x : 0, 1, rooms[1] ? rooms[1].z : 0], [120, 220, 255], [2, 2, 2]);
    } else if (id === "fps") {
      box("RedSpawn", [8, 1, 8], [rooms[0].x, 0.5, rooms[0].z], [200, 60, 60], "Neon", { spawn: true });
      box("BlueSpawn", [8, 1, 8], [last.x, 0.5, last.z], [60, 120, 220], "Neon", { spawn: true });
      rooms.forEach(function (r) {
        for (var k = 1; k <= 3; k++) box("Cover", [4, 4, 4], [r.x + (k - 2) * 9, 2, r.z + 7], COL.wall, "Concrete");
      });
    } else if (id === "td") {
      rooms.forEach(function (r) { pad("Waypoint", [r.x, 0.5, r.z], COL.accent, [6, 1, 6]); });
      pad("Base", [last.x, 0.5, last.z], [255, 90, 90], [14, 1, 14]);
      rooms.forEach(function (r) {
        for (var k = 1; k <= 4; k++) pad("TowerSlot", [r.x + (k - 2.5) * 7, 0.5, r.z - 6], COL.accent, [5, 1, 5]);
      });
    } else if (id === "anime") {
      box("Arena", [120, 2, 120], [rooms[0].x, -1, rooms[0].z], COL.floor, M.floor);
      for (var pi = 1; pi <= 6; pi++) {
        box("Pillar", [3, 16, 3], [rooms[0].x + Math.cos(pi) * 30, 8, rooms[0].z + Math.sin(pi) * 30], COL.wall, M.wall);
      }
    } else if (id === "rp") {
      rooms.forEach(function (r, i) {
        box("HouseDoor", [4, 8, 1], [r.x, 4, r.z], [150, 100, 60], "Wood");
        if (i === 0) {
          pad("Job_Doctor", [r.x + 10, 0.5, r.z], [80, 180, 255], [6, 1, 6]);
          pad("Job_Police", [r.x - 10, 0.5, r.z], [80, 120, 255], [6, 1, 6]);
          pad("Job_Cashier", [r.x, 0.5, r.z + 12], [255, 200, 80], [6, 1, 6]);
        }
      });
    } else if (id === "mystery") {
      box("Knife", [1, 4, 0.4], [rooms[0].x + 6, 1, rooms[0].z], [220, 220, 230], "Metal", { canCollide: false, transparency: 1 });
    } else if (id === "racing") {
      for (var ci = 1; ci <= 8; ci++) {
        var ang = (ci / 8) * Math.PI * 2;
        pad("Checkpoint" + ci, [rooms[0].x + Math.cos(ang) * 70, 0.5, rooms[0].z + Math.sin(ang) * 70], COL.accent, [12, 1, 12]);
      }
    } else if (id === "puzzle") {
      pad("Lock_1234", [rooms[0].x + 12, 4, rooms[0].z], [200, 90, 90], [3, 6, 1]);
      if (rooms[1]) pad("Lock_4321", [rooms[1].x + 12, 4, rooms[1].z], [200, 90, 90], [3, 6, 1]);
      pad("Clue", [rooms[0].x - 8, 1, rooms[0].z + 6], [255, 240, 150], [2, 0.4, 3]);
    }

    // تفاصيل الديكور (نفس المصدر اللي كياخد منو السكريبت)
    var dec = window.RB.decor(bp);
    dec.parts.forEach(function (d) {
      var p = box(d.name, d.size, d.pos, d.color, d.material, {
        shape: d.shape, rot: d.rot === "z90" ? [[0, -1, 0], [1, 0, 0], [0, 0, 1]] : d.rot === "y90" ? [[0, 0, 1], [0, 1, 0], [-1, 0, 0]] : null,
        transparency: d.transparency, canCollide: d.canCollide
      });
      if (d.light) lights.push({ parent: p, color: d.light.color || d.color, range: d.light.range, brightness: d.light.brightness });
    });

    // السبون والنهاية
    var first = map.rooms[0];
    box("MapSpawn", [6, 1, 6], [first.x, 0.5, first.z], [255, 255, 255], "SmoothPlastic", { transparency: 1, neutral: true, spawn: true });
    box("Finish", [8, 1, 8], [map.finish.x, 0.5, map.finish.z], COL.accent, "Neon", { canCollide: false });

    // السكريبتات: من نفس الblueprint
    var scripts = (bp.scripts || []).map(function (s) {
      var base = s.file.split("/").pop().replace(/\.(server|client)\.lua$|\.lua$/i, "");
      var isClient = /StarterPlayer|client\.lua|LocalScript/i.test(s.place + " " + s.file);
      return { name: base, source: s.code, client: isClient };
    });

    return { parts: parts, lights: lights, scripts: scripts, remotes: remotesOf(bp) };
  }

  function remotesOf(bp) {
    var id = bp.main.id, base = ["GameEvent"];
    var map = {
      obby: ["StageUpdate", "CheckpointReached"],
      tycoon: ["BuyDropper", "CollectCash", "ClaimPlot"],
      simulator: ["HitOre", "Sell", "Rebirth"],
      horror: ["Jumpscare", "BatteryUpdate"],
      fps: ["Fire", "Hit", "Killfeed"],
      td: ["PlaceTower", "Upgrade", "WaveStart"],
      anime: ["Skill", "Hit", "CharacterSelect"],
      rp: ["BuyHouse", "SetJob", "SpawnCar"],
      mystery: ["AssignRole", "Kill", "RoundState"],
      racing: ["Lap", "Finish", "StartRace"],
      puzzle: ["TryCode", "DoorOpen"]
    };
    return map[id] || base;
  }

  // ---------- XML ----------
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function num(v) { return String(Math.round(v * 10000) / 10000); }

  function xml(bp) {
    var sc = scene(bp);
    var ref = 0;
    function rid() { ref += 1; return "RBX" + ref; }

    function props(lines) { return "\t\t<Properties>\n" + lines.join("\n") + "\n\t\t</Properties>\n"; }
    function str(name, value) { return "\t\t\t<string name=\"" + name + "\">" + esc(value) + "</string>"; }
    function bool(name, v) { return "\t\t\t<bool name=\"" + name + "\">" + (v ? "true" : "false") + "</bool>"; }
    function float(name, v) { return "\t\t\t<float name=\"" + name + "\">" + num(v) + "</float>"; }
    function token(name, v) { return "\t\t\t<token name=\"" + name + "\">" + v + "</token>"; }

    function cframeXml(pos, rot) {
      var r = rot || [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      var L = ["\t\t\t<CoordinateFrame name=\"CFrame\">"];
      L.push("\t\t\t\t<X>" + num(pos[0]) + "</X>");
      L.push("\t\t\t\t<Y>" + num(pos[1]) + "</Y>");
      L.push("\t\t\t\t<Z>" + num(pos[2]) + "</Z>");
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) L.push("\t\t\t\t<R" + i + j + ">" + num(r[i][j]) + "</R" + i + j + ">");
      L.push("\t\t\t</CoordinateFrame>");
      return L.join("\n");
    }
    function colorXml(name, rgb) {
      return "\t\t\t<Color3uint8 name=\"" + name + "\">" + (0xFF000000 + (clamp255(rgb[0]) << 16) + (clamp255(rgb[1]) << 8) + clamp255(rgb[2])) + "</Color3uint8>";
    }
    function vec3(name, v) {
      return "\t\t\t<Vector3 name=\"" + name + "\">\n\t\t\t\t<X>" + num(v[0]) + "</X>\n\t\t\t\t<Y>" + num(v[1]) + "</Y>\n\t\t\t\t<Z>" + num(v[2]) + "</Z>\n\t\t\t</Vector3>";
    }
    function color3f(name, rgb) {
      return "\t\t\t<Color3 name=\"" + name + "\">\n\t\t\t\t<R>" + num(clamp255(rgb[0]) / 255) + "</R>\n\t\t\t\t<G>" + num(clamp255(rgb[1]) / 255) + "</G>\n\t\t\t\t<B>" + num(clamp255(rgb[2]) / 255) + "</B>\n\t\t\t</Color3>";
    }

    var out = [];
    out.push("<roblox xmlns:xmime=\"http://www.w3.org/2005/05/xmlmime\" xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" xsi:noNamespaceSchemaLocation=\"http://www.roblox.com/roblox.xsd\" version=\"4\">");
    out.push("\t<External>null</External>");
    out.push("\t<External>nil</External>");

    // Workspace + Map folder
    out.push("\t<Item class=\"Workspace\" referent=\"" + rid() + "\">");
    out.push(props([str("Name", "Workspace")]));
    out.push("\t\t<Item class=\"Folder\" referent=\"" + rid() + "\">");
    out.push(props([str("Name", "Map")]));

    var lightByPart = {};
    sc.lights.forEach(function (l) { lightByPart[l.parent.name + "|" + l.parent.pos.join(",")] = l; });

    sc.parts.forEach(function (p) {
      var cls = p.spawn ? "SpawnLocation" : "Part";
      var L = [str("Name", p.name), cframeXml(p.pos, p.rot), vec3("size", p.size),
        colorXml("Color3uint8", p.color), token("Material", matToken(p.material)),
        token("shape", SHAPE[p.shape] != null ? SHAPE[p.shape] : 1),
        bool("Anchored", true), bool("CanCollide", p.canCollide),
        float("Transparency", p.transparency), bool("CastShadow", true)];
      if (p.spawn) L.push(bool("Neutral", true), bool("Enabled", true));
      out.push("\t\t\t<Item class=\"" + cls + "\" referent=\"" + rid() + "\">");
      out.push(props(L));
      var lt = lightByPart[p.name + "|" + p.pos.join(",")];
      if (lt) {
        out.push("\t\t\t\t<Item class=\"PointLight\" referent=\"" + rid() + "\">");
        out.push(props([color3f("Color", lt.color), float("Brightness", lt.brightness), float("Range", lt.range), bool("Enabled", true)]));
        out.push("\t\t\t\t</Item>");
      }
      out.push("\t\t\t</Item>");
    });

    out.push("\t\t</Item>");
    out.push("\t</Item>");

    // Lighting
    var L2 = [str("Name", "Lighting"),
      float("Brightness", bp.lighting.brightness),
      float("ClockTime", bp.lighting.clock),
      color3f("Ambient", bp.lighting.ambient),
      color3f("OutdoorAmbient", bp.lighting.ambient),
      color3f("FogColor", bp.lighting.fog),
      float("FogStart", bp.lighting.fogStart),
      float("FogEnd", bp.lighting.fogEnd),
      bool("GlobalShadows", true)];
    out.push("\t<Item class=\"Lighting\" referent=\"" + rid() + "\">");
    out.push(props(L2));
    out.push("\t</Item>");

    // ReplicatedStorage/Remotes
    out.push("\t<Item class=\"ReplicatedStorage\" referent=\"" + rid() + "\">");
    out.push(props([str("Name", "ReplicatedStorage")]));
    out.push("\t\t<Item class=\"Folder\" referent=\"" + rid() + "\">");
    out.push(props([str("Name", "Remotes")]));
    sc.remotes.forEach(function (rname) {
      out.push("\t\t\t<Item class=\"RemoteEvent\" referent=\"" + rid() + "\">");
      out.push(props([str("Name", rname)]));
      out.push("\t\t\t</Item>");
    });
    out.push("\t\t</Item>");
    out.push("\t</Item>");

    // ServerScriptService
    out.push("\t<Item class=\"ServerScriptService\" referent=\"" + rid() + "\">");
    out.push(props([str("Name", "ServerScriptService")]));
    sc.scripts.filter(function (s) { return !s.client; }).forEach(function (s) {
      out.push("\t\t<Item class=\"Script\" referent=\"" + rid() + "\">");
      out.push(props([str("Name", s.name), "\t\t\t<ProtectedString name=\"Source\">" + esc(s.source) + "</ProtectedString>", bool("Disabled", false)]));
      out.push("\t\t</Item>");
    });
    out.push("\t</Item>");

    // StarterPlayer/StarterPlayerScripts
    out.push("\t<Item class=\"StarterPlayer\" referent=\"" + rid() + "\">");
    out.push(props([str("Name", "StarterPlayer")]));
    out.push("\t\t<Item class=\"StarterPlayerScripts\" referent=\"" + rid() + "\">");
    out.push(props([str("Name", "StarterPlayerScripts")]));
    sc.scripts.filter(function (s) { return s.client; }).forEach(function (s) {
      out.push("\t\t\t<Item class=\"LocalScript\" referent=\"" + rid() + "\">");
      out.push(props([str("Name", s.name), "\t\t\t\t<ProtectedString name=\"Source\">" + esc(s.source) + "</ProtectedString>", bool("Disabled", false)]));
      out.push("\t\t\t</Item>");
    });
    out.push("\t\t</Item>");
    out.push("\t</Item>");

    out.push("</roblox>");
    return out.join("\n");
  }

  function download(bp) {
    var text = xml(bp);
    var blob = new Blob([text], { type: "application/xml" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "robuilder-" + bp.main.id + "-" + bp.style.id + ".rbxlx";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    return text.length;
  }

  return { xml: xml, scene: scene, download: download, MAT: MAT };
})();
