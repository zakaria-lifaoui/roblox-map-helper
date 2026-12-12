// RoBuilder AI — طبقة التفاصيل: مصدر واحد للديكور، كياخدو بيه السكريبت وملف rbxlx
window.RB = window.RB || {};
(function () {
  function seedRnd(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function n(v) { return Math.round(v * 100) / 100; }

  var DENSITY = {
    light: { name: "خفيف", clutter: 1, columns: 0, torches: 0, trim: 0, beams: 1, veg: 0, rubble: 0, panels: 0 },
    medium: { name: "متوسط", clutter: 3, columns: 2, torches: 1, trim: 1, beams: 2, veg: 2, rubble: 2, panels: 0 },
    rich: { name: "غني", clutter: 9, columns: 4, torches: 2, trim: 1, beams: 6, veg: 6, rubble: 8, panels: 1 }
  };

  function decor(bp) {
    var map = bp.map, COL = bp.colors, M = bp.mats;
    var D = DENSITY[bp.detail || "medium"] || DENSITY.medium;
    var rnd = seedRnd((map.seed || 1) + 7919 * (bp.detail === "rich" ? 3 : bp.detail === "light" ? 1 : 2));
    var parts = [], lights = [], lightCount = 0;
    var MAX_LIGHTS = 26;
    var gen = bp.main.id;

    function add(o) { parts.push(o); return o; }
    function part(name, size, pos, color, material, opts) {
      opts = opts || {};
      var p = add({
        name: name, size: size, pos: pos, color: color, material: material,
        shape: opts.shape || "Block", rot: opts.rot || null,
        transparency: opts.transparency || 0, canCollide: opts.canCollide !== false
      });
      if (opts.light && lightCount < MAX_LIGHTS) {
        lightCount += 1;
        p.light = { color: opts.lightColor || color, range: opts.light.range, brightness: opts.light.brightness };
        lights.push({ part: p, color: p.light.color, range: p.light.range, brightness: p.light.brightness });
      }
      return p;
    }

    function gapsFor(r, side) {
      var out = [];
      map.corridors.forEach(function (c) {
        if (side === "+x" || side === "-x") {
          if (c.axis !== "x" || Math.abs(c.z - r.z) >= 2) return;
          var edge = side === "+x" ? r.x + r.w / 2 : r.x - r.w / 2;
          if (Math.abs(c.x1 - edge) < 2 || Math.abs(c.x2 - edge) < 2) out.push(c.z - r.z);
        } else {
          if (c.axis !== "z" || Math.abs(c.x - r.x) >= 2) return;
          var e2 = side === "+z" ? r.z + r.d / 2 : r.z - r.d / 2;
          if (Math.abs(c.z1 - e2) < 2 || Math.abs(c.z2 - e2) < 2) out.push(c.x - r.x);
        }
      });
      return out;
    }

    // سطوح فيها فتحة الباب: كترجع القطع [بداية، نهاية] على طول الحيط
    function segments(r, side) {
      var horiz = side === "-z" || side === "+z";
      var len = horiz ? r.w : r.d;
      var center = horiz ? r.x : r.z;
      var gaps = gapsFor(r, side).map(function (o) { return { c: center + o, w: map.corridorW }; })
        .sort(function (a, b) { return a.c - b.c; });
      var out = [], cursor = center - len / 2, end = center + len / 2;
      gaps.forEach(function (g) {
        var s0 = g.c - g.w / 2, s1 = g.c + g.w / 2;
        if (s0 - cursor > 1) out.push([cursor, s0]);
        cursor = Math.max(cursor, s1);
      });
      if (end - cursor > 1) out.push([cursor, end]);
      return { horiz: horiz, segs: out };
    }

    var woodMat = "Wood", stoneMat = "Slate", metalMat = "Metal";

    map.rooms.forEach(function (r) {
      var sides = ["-z", "+z", "-x", "+x"];

      // 1) اللوح السفلي (baseboard) + الطرّة الفوقانية (crown)
      sides.forEach(function (side) {
        var info = segments(r, side);
        info.segs.forEach(function (sg) {
          var mid = (sg[0] + sg[1]) / 2, len = sg[1] - sg[0];
          var fixed = info.horiz
            ? r.z + (side === "+z" ? r.d / 2 - 0.15 : -(r.d / 2 - 0.15))
            : r.x + (side === "+x" ? r.w / 2 - 0.15 : -(r.w / 2 - 0.15));
          // اللوح السفلي
          if (info.horiz) part("Baseboard", [len, 0.7, 0.3], [mid, 0.35, fixed], COL.wall, woodMat, { canCollide: false });
          else part("Baseboard", [0.3, 0.7, len], [fixed, 0.35, mid], COL.wall, woodMat, { canCollide: false });
          // بانوات فالحيط (غير فالتفاصيل الغنية)
          if (D.panels > 0 && len > 4) {
            var py = r.h * 0.52, plen = len - 1.2;
            if (info.horiz) part("WallPanel", [plen, r.h * 0.45, 0.2], [mid, py, fixed + (side === "+z" ? -0.1 : 0.1)], COL.wall, "WoodPlanks", { canCollide: false });
            else part("WallPanel", [0.2, r.h * 0.45, plen], [fixed + (side === "+x" ? -0.1 : 0.1), py, mid], COL.wall, "WoodPlanks", { canCollide: false });
          }
          // الطرّة الفوقانية
          if (D.trim > 0) {
            var yTop = r.h - 0.45;
            if (info.horiz) part("Trim", [len, 0.5, 0.35], [mid, yTop, fixed], COL.accent, stoneMat, { canCollide: false });
            else part("Trim", [0.35, 0.5, len], [fixed, yTop, mid], COL.accent, stoneMat, { canCollide: false });
          }
        });
      });

      // 2) الأعمدة فالزوايا
      if (D.columns > 0) {
        var cols = [
          [-(r.w / 2 - 1), -(r.d / 2 - 1)], [(r.w / 2 - 1), -(r.d / 2 - 1)],
          [-(r.w / 2 - 1), (r.d / 2 - 1)], [(r.w / 2 - 1), (r.d / 2 - 1)]
        ];
        for (var ci = 0; ci < D.columns && ci < 4; ci++) {
          part("Column", [1.2, r.h, 1.2], [r.x + cols[ci][0], r.h / 2, r.z + cols[ci][1]], COL.wall, "Marble", { canCollide: false });
          part("ColumnBase", [2, 0.6, 2], [r.x + cols[ci][0], 0.3, r.z + cols[ci][1]], COL.accent, "Marble", { canCollide: false });
        }
      }

      // 3) عروق السقف
      for (var bi = 0; bi < D.beams; bi++) {
        var t = (bi + 1) / (D.beams + 1);
        part("Beam", [r.w, 0.6, 0.8], [r.x, r.h - 0.3, r.z - r.d / 2 + r.d * t], COL.wall, woodMat, { canCollide: false });
      }

      // 4) إطار الأرضية + ميدالية فالوسط
      part("FloorInlay", [r.w - 3, 0.12, 0.8], [r.x, 0.06, r.z - r.d / 2 + 1.8], COL.accent, "Marble", { canCollide: false });
      part("FloorInlay", [r.w - 3, 0.12, 0.8], [r.x, 0.06, r.z + r.d / 2 - 1.8], COL.accent, "Marble", { canCollide: false });
      part("FloorInlay", [0.8, 0.12, r.d - 3], [r.x - r.w / 2 + 1.8, 0.06, r.z], COL.accent, "Marble", { canCollide: false });
      part("FloorInlay", [0.8, 0.12, r.d - 3], [r.x + r.w / 2 - 1.8, 0.06, r.z], COL.accent, "Marble", { canCollide: false });
      if (D.trim > 0) part("Medallion", [6, 0.14, 6], [r.x, 0.07, r.z], COL.accent, "Marble", { shape: "Cylinder", rot: "z90", canCollide: false });

      // 5) مشاعل فالحيوط (ضو)
      for (var ti = 0; ti < D.torches; ti++) {
        var side = sides[(ti + (r.x > 0 ? 1 : 0)) % 4];
        var horiz = side === "-z" || side === "+z";
        var fx = horiz ? r.x + (rnd() - 0.5) * (r.w - 6) : r.x + (side === "+x" ? r.w / 2 - 0.6 : -(r.w / 2 - 0.6));
        var fz = horiz ? r.z + (side === "+z" ? r.d / 2 - 0.6 : -(r.d / 2 - 0.6)) : r.z + (rnd() - 0.5) * (r.d - 6);
        part("TorchBracket", [0.4, 1.6, 0.4], [fx, 3.4, fz], COL.wall, metalMat, { canCollide: false });
        part("TorchFlame", [0.9, 0.9, 0.9], [fx, 4.4, fz], COL.light, "Neon",
          { shape: "Ball", canCollide: false, light: { range: 20, brightness: 2 } });
      }

      // 6) كلوتير: صناديق، براميل، حطام
      for (var k = 0; k < D.clutter; k++) {
        var cx = r.x + (rnd() - 0.5) * (r.w - 6);
        var cz = r.z + (rnd() - 0.5) * (r.d - 6);
        var pick = rnd();
        if (pick < 0.4) part("Crate", [2.6, 2.6, 2.6], [cx, 1.3, cz], COL.accent, woodMat);
        else if (pick < 0.7) part("Barrel", [2.2, 2.8, 2.2], [cx, 1.4, cz], COL.wall, metalMat, { shape: "Cylinder", rot: "z90" });
        else part("Debris", [3.2, 0.5, 2.4], [cx, 0.25, cz], COL.wall, stoneMat, { canCollide: false });
      }

      // 7) حطام صغير
      for (var ri = 0; ri < D.rubble; ri++) {
        var rx = r.x + (rnd() - 0.5) * (r.w - 4);
        var rz = r.z + (rnd() - 0.5) * (r.d - 4);
        part("Rubble", [1.2, 0.4, 1], [rx, 0.2, rz], COL.wall, stoneMat, { canCollide: false, transparency: 0.05 });
      }

      // 8) نباتات فالأنواع اللي كتسمح
      if (D.veg > 0 && /forest|temple|rp|mansion|dungeon/.test(gen)) {
        for (var vi = 0; vi < D.veg; vi++) {
          var vx = r.x + (rnd() - 0.5) * (r.w - 5);
          var vz = r.z + (rnd() - 0.5) * (r.d - 5);
          part("Bush", [2, 1.6, 2], [vx, 0.8, vz], COL.accent, "LeafyGrass", { canCollide: false });
        }
      }
    });

    // 9) إطارات الأبواب
    map.doors.forEach(function (d) {
      var h = d.h, w = d.w;
      if (d.axis === "x") {
        part("DoorFrame", [0.7, h + 0.6, 0.9], [d.x, (h + 0.6) / 2, d.z - w / 2 - 0.4], COL.accent, metalMat, { canCollide: false });
        part("DoorFrame", [0.7, h + 0.6, 0.9], [d.x, (h + 0.6) / 2, d.z + w / 2 + 0.4], COL.accent, metalMat, { canCollide: false });
        part("DoorFrame", [0.7, 0.7, w + 1.6], [d.x, h + 0.35, d.z], COL.accent, metalMat, { canCollide: false });
      } else {
        part("DoorFrame", [0.9, h + 0.6, 0.7], [d.x - w / 2 - 0.4, (h + 0.6) / 2, d.z], COL.accent, metalMat, { canCollide: false });
        part("DoorFrame", [0.9, h + 0.6, 0.7], [d.x + w / 2 + 0.4, (h + 0.6) / 2, d.z], COL.accent, metalMat, { canCollide: false });
        part("DoorFrame", [w + 1.6, 0.7, 0.7], [d.x, h + 0.35, d.z], COL.accent, metalMat, { canCollide: false });
      }
    });

    // 10) عتبات الممرات (أرضية مختلفة)
    map.corridors.forEach(function (c, i) {
      if (c.pit) return;
      var mid = c.axis === "x" ? (c.x1 + c.x2) / 2 : (c.z1 + c.z2) / 2;
      if (c.axis === "x") part("Threshold", [2, 0.14, c.w], [mid, 0.07, c.z], COL.accent, stoneMat, { canCollide: false });
      else part("Threshold", [c.w, 0.14, 2], [c.x, 0.07, mid], COL.accent, stoneMat, { canCollide: false });
    });

    return { parts: parts, lights: lights };
  }

  window.RB.decor = decor;
  window.RB.DENSITY = DENSITY;
})();
