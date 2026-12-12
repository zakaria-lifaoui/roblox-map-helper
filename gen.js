// محرك توليد الماب: من فكرة مكتوبة → غرف وممرات وأبواب ومفاتيح وپروپس
window.GEN = (function () {
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rngFrom(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // كلمات زايدة ما كتحددش النوع (وصف ماشي موضوع)
  var STOP = ["مهجور", "قديم", "كبير", "صغير", "مظلم", "رعب", "مخيف", "جديد", "زوين", "حلو", "ماب", "خريطه", "غرفه", "map", "big", "small", "dark", "scary", "new"];

  function pickArch(idea) {
    var norm = window.normalizeIdea(idea);
    var words = norm.split(" ");
    var best = null, bestScore = 0;
    window.ARCH.forEach(function (a) {
      var score = 0;
      a.kw.forEach(function (k) {
        var kn = window.normalizeIdea(k);
        if (!kn) return;
        if (STOP.indexOf(kn) >= 0) return;
        var hit = kn.indexOf(" ") >= 0 ? norm.indexOf(kn) >= 0 : words.indexOf(kn) >= 0 || norm.indexOf(kn) === 0;
        if (!hit) return;
        score += kn.length >= 5 ? 3 : kn.length >= 3 ? 2 : 1;
      });
      if (score > bestScore) { bestScore = score; best = a; }
    });
    return { arch: best || window.ARCH_FALLBACK, matched: !!best, score: bestScore };
  }

  var SIZES = {
    small: { rooms: 3, base: 24, h: 12, label: "صغير" },
    medium: { rooms: 4, base: 30, h: 14, label: "متوسط" },
    large: { rooms: 6, base: 38, h: 16, label: "كبير" }
  };

  function generate(idea, sizeId) {
    var m = pickArch(idea);
    var a = m.arch;
    var S = SIZES[sizeId] || SIZES.medium;
    var seed = hash(window.normalizeIdea(idea) + "|" + sizeId);
    var rnd = rngFrom(seed);
    var CW = 10, GH = 8, TH = 1;
    var rooms = [], corridors = [], doors = [], keys = [], props = [];

    function jit(n) { return Math.round(n + (rnd() - 0.5) * 8); }

    // الغرفة الأولى
    var first = { x: 0, z: 0, w: S.base + 6, d: S.base + 6, h: S.h, first: true };
    rooms.push(first);

    var dir = "x", sign = 1;
    for (var i = 1; i < S.rooms; i++) {
      if (i > 1 && rnd() < 0.5) { dir = dir === "x" ? "z" : "x"; sign = rnd() < 0.5 ? 1 : -1; }
      var prev = rooms[i - 1];
      var L = Math.round(14 + rnd() * 8);
      var w = jit(S.base), d = jit(S.base);
      var nr = { x: 0, z: 0, w: w, d: d, h: S.h };
      if (dir === "x") {
        nr.x = prev.x + sign * (prev.w / 2 + L + w / 2);
        nr.z = prev.z;
      } else {
        nr.z = prev.z + sign * (prev.d / 2 + L + d / 2);
        nr.x = prev.x;
      }
      rooms.push(nr);

      var c = { axis: dir, w: CW, h: S.h, pit: !!a.pit };
      if (dir === "x") {
        c.z = prev.z;
        var e1 = prev.x + sign * prev.w / 2, e2 = nr.x - sign * w / 2;
        c.x1 = Math.min(e1, e2); c.x2 = Math.max(e1, e2);
      } else {
        c.x = prev.x;
        var f1 = prev.z + sign * prev.d / 2, f2 = nr.z - sign * d / 2;
        c.z1 = Math.min(f1, f2); c.z2 = Math.max(f1, f2);
      }
      corridors.push(c);

      // باب فوسط الممر
      var door = { axis: dir, w: CW, h: GH, room: i };
      if (dir === "x") { door.x = (c.x1 + c.x2) / 2; door.z = c.z; }
      else { door.z = (c.z1 + c.z2) / 2; door.x = c.x; }
      doors.push(door);

    }

    // مفتاح لكل باب، فالسالة اللي قبل الباب
    doors.forEach(function (d, di) {
      var r = rooms[di];
      keys.push({
        x: Math.round(r.x + (rnd() - 0.5) * (r.w - 12)),
        y: 3.5,
        z: Math.round(r.z + (rnd() - 0.5) * (r.d - 12)),
        door: di
      });
    });

    // پروپس فكل غرفة
    rooms.forEach(function (r, ri) {
      var kinds = a.props;
      var n = ri === 0 ? 5 : 4;
      for (var p = 0; p < n; p++) {
        var kind = kinds[Math.floor(rnd() * kinds.length)];
        var px = r.x + (rnd() - 0.5) * (r.w - 10);
        var pz = r.z + (rnd() - 0.5) * (r.d - 10);
        // خلي بلاصة فالوسط
        if (Math.abs(px - r.x) < 5 && Math.abs(pz - r.z) < 5) { px += 7; }
        // خليها داخل الغرفة
        var mx = r.w / 2 - 3, mz = r.d / 2 - 3;
        px = Math.max(r.x - mx, Math.min(r.x + mx, px));
        pz = Math.max(r.z - mz, Math.min(r.z + mz, pz));
        props.push({ kind: kind, x: Math.round(px), z: Math.round(pz), room: ri });
      }
    });

    var last = rooms[rooms.length - 1];
    var finish = { x: last.x, y: 0.5, z: last.z };

    return {
      arch: a, matched: m.matched, idea: idea, sizeId: sizeId, sizeLabel: S.label,
      seed: seed, rooms: rooms, corridors: corridors, doors: doors, keys: keys,
      props: props, finish: finish, gapH: GH, corridorW: CW,
      name: a.name
    };
  }

  return { generate: generate, pickArch: pickArch, SIZES: SIZES };
})();
