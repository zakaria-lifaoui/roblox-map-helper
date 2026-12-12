// منطق التطبيق: بناء لائحة القطع، العرض، النسخ، التنقل
(function () {
  "use strict";

  var D = window.DATA;
  var state = { type: "horror", size: "medium", theme: "purple" };

  // ---------- helpers ----------
  function n(x) {
    var r = Math.round(x * 100) / 100;
    return String(r);
  }
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }
  function v3(a) { return "Vector3.new(" + a.map(n).join(", ") + ")"; }
  function rgb(a) { return "Color3.fromRGB(" + a.join(", ") + ")"; }

  // ---------- room parts ----------
  function buildParts() {
    var t = byId(D.types, state.type);
    var s = byId(D.sizes, state.size);
    var th = byId(D.themes, state.theme);

    var W = s.w, Dp = s.w, H = s.h, gw = s.gapW, gh = s.gapH;
    var wallMat = state.type === "horror" ? "Brick" : state.type === "treasure" ? "Marble" : "Concrete";
    var floorMat = state.type === "horror" ? "Slate" : "Concrete";
    var parts = [];

    function add(name, kind, size, pos, color, material, note, light) {
      parts.push({ name: name, kind: kind || "Part", size: size, pos: pos, color: color, material: material, note: note || "", light: light || null });
    }

    // floor + ceiling
    add("Floor", "Part", [W, 1, Dp], [0, -0.5, 0], th.floor, floorMat);
    add("Ceiling", "Part", [W, 1, Dp], [0, H + 0.5, 0], th.ceil, "Concrete");

    // side walls
    add("Wall_Left", "Part", [1, H, Dp], [-(W / 2 + 0.5), H / 2, 0], th.wall, wallMat);
    add("Wall_Right", "Part", [1, H, Dp], [W / 2 + 0.5, H / 2, 0], th.wall, wallMat);

    // a wall with a doorway gap, along the X axis at a given Z
    function doorWall(z, label) {
      var seg = (W - gw) / 2;
      add(label + "_Left", "Part", [seg, H, 1], [-(gw / 2 + seg / 2), H / 2, z], th.wall, wallMat);
      add(label + "_Right", "Part", [seg, H, 1], [gw / 2 + seg / 2, H / 2, z], th.wall, wallMat);
      var lh = H - gh;
      if (lh > 0) add(label + "_Top", "Part", [gw, lh, 1], [0, gh + lh / 2, z], th.wall, wallMat);
    }

    if (state.type === "corridor") {
      doorWall(-(Dp / 2 + 0.5), "Wall_Back");
      doorWall(Dp / 2 + 0.5, "Wall_Front");
    } else {
      add("Wall_Back", "Part", [W, H, 1], [0, H / 2, -(Dp / 2 + 0.5)], th.wall, wallMat);
      doorWall(Dp / 2 + 0.5, "Wall_Front");
    }

    // door in the front doorway
    add("Door", "Part", [gw - 1, gh - 1, 0.6], [0, (gh - 1) / 2, Dp / 2 + 0.5], [120, 70, 30], "Wood",
      "خليه كيصد (CanCollide = true) · سكريبت الباب كيحلو");

    // key on the back wall
    add("Key", "Part", [1.5, 1.5, 0.5], [-(W / 2 - 4), H * 0.6, -(Dp / 2 - 0.7)], [255, 220, 0], "Neon",
      "CanCollide = false · CanTouch = true");

    // spawn
    add("RoomSpawn", "SpawnLocation", [6, 1, 6], [0, 0.5, Dp / 2 - 4], [255, 255, 255], "SmoothPlastic",
      "Transparency = 1 · Neutral = true");

    // props per type
    if (state.type === "horror") {
      var px = W / 2 - 2.5, pz = Dp / 2 - 2.5;
      add("Pillar_1", "Part", [2, H, 2], [-px, H / 2, -pz], th.wall, "Brick");
      add("Pillar_2", "Part", [2, H, 2], [px, H / 2, -pz], th.wall, "Brick");
      add("Pillar_3", "Part", [2, H, 2], [-px, H / 2, pz], th.wall, "Brick");
      add("Pillar_4", "Part", [2, H, 2], [px, H / 2, pz], th.wall, "Brick");
      add("Candle_1", "Part", [0.8, 1.6, 0.8], [-(W / 2 - 5), 0.8, 0], th.light, "Neon",
        "زيد PointLight: Range 12 · Brightness 1.5", { range: 12, brightness: 1.5 });
      add("Candle_2", "Part", [0.8, 1.6, 0.8], [W / 2 - 5, 0.8, 0], th.light, "Neon",
        "زيد PointLight: Range 12 · Brightness 1.5", { range: 12, brightness: 1.5 });
      add("Lamp", "Part", [2, 2, 2], [0, H - 2.5, Dp / 2 - 6], th.light, "Neon",
        "Shape = Ball · زيد PointLight: Range 50 · Brightness 3 · Shadows on", { range: 50, brightness: 3, shadows: true });
    } else if (state.type === "normal") {
      add("Lamp", "Part", [4, 0.5, 4], [0, H - 0.5, 0], th.light, "Neon",
        "زيد PointLight: Range 45 · Brightness 2.5", { range: 45, brightness: 2.5 });
      add("Crate_1", "Part", [3, 3, 3], [-(W / 4), 1.5, 0], th.accent, "Wood");
      add("Crate_2", "Part", [3, 3, 3], [W / 4, 1.5, 0], th.accent, "Wood");
      add("Bench", "Part", [6, 1, 2], [0, 0.5, -(Dp / 2 - 3)], th.wall, "Wood");
    } else if (state.type === "corridor") {
      add("Lamp_1", "Part", [3, 0.4, 3], [0, H - 0.4, -(Dp / 4)], th.light, "Neon",
        "زيد PointLight: Range 35 · Brightness 2", { range: 35, brightness: 2 });
      add("Lamp_2", "Part", [3, 0.4, 3], [0, H - 0.4, 0], th.light, "Neon",
        "زيد PointLight: Range 35 · Brightness 2", { range: 35, brightness: 2 });
      add("Lamp_3", "Part", [3, 0.4, 3], [0, H - 0.4, Dp / 4], th.light, "Neon",
        "زيد PointLight: Range 35 · Brightness 2", { range: 35, brightness: 2 });
      add("Side_Rail_L", "Part", [1, 2, Dp - 4], [-(W / 2 - 1), 1, 0], th.accent, "Metal");
      add("Side_Rail_R", "Part", [1, 2, Dp - 4], [W / 2 - 1, 1, 0], th.accent, "Metal");
    } else {
      var qx = W / 2 - 2.5, qz = Dp / 2 - 2.5;
      add("Pillar_1", "Part", [2, H, 2], [-qx, H / 2, -qz], th.wall, "Marble");
      add("Pillar_2", "Part", [2, H, 2], [qx, H / 2, -qz], th.wall, "Marble");
      add("Pillar_3", "Part", [2, H, 2], [-qx, H / 2, qz], th.wall, "Marble");
      add("Pillar_4", "Part", [2, H, 2], [qx, H / 2, qz], th.wall, "Marble");
      add("Pedestal", "Part", [6, 3, 6], [0, 1.5, -(Dp / 2 - 6)], th.wall, "Marble");
      add("Chest", "Part", [4, 3, 3], [0, 4.5, -(Dp / 2 - 6)], th.accent, "Metal",
        "Material = Metal · Reflectance = 0.3");
      add("Spot", "Part", [1, 1, 1], [0, H - 1, -(Dp / 2 - 6)], th.light, "Neon",
        "زيد SpotLight: Range 30 · Brightness 4 · Angle 60", { range: 30, brightness: 4, spot: true });
    }

    return { parts: parts, cfg: { t: t, s: s, th: th } };
  }

  function partLine(p) {
    return p.name + " | " + p.kind + " | Size: " + p.size.map(n).join(", ") +
      " | Position: " + p.pos.map(n).join(", ") +
      " | Color: " + p.color.join(", ") + " | Material: " + p.material;
  }

  function fullListText(res) {
    var head = "غرفة: " + res.cfg.t.name + " · " + res.cfg.s.name + " · " + res.cfg.th.name + "\n" +
      "القطع: " + res.parts.length + "\n";
    var lines = res.parts.map(function (p, i) { return (i + 1) + ". " + partLine(p) + (p.note ? "  [" + p.note + "]" : ""); });
    return head + "\n" + lines.join("\n");
  }

  function buildScript(res) {
    var L = [];
    L.push("-- بناء " + res.cfg.t.name + " (" + res.cfg.s.name + " · " + res.cfg.th.name + ")");
    L.push("-- حطو فـServerScriptService كـ Script، ومن بعد دير Play");
    L.push("");
    L.push("local function part(name, size, pos, color, material)");
    L.push("\tlocal p = Instance.new(\"Part\")");
    L.push("\tp.Name = name");
    L.push("\tp.Size = size");
    L.push("\tp.Position = pos");
    L.push("\tp.Color = color");
    L.push("\tp.Material = material");
    L.push("\tp.Anchored = true");
    L.push("\tp.Parent = workspace");
    L.push("\treturn p");
    L.push("end");
    L.push("");
    res.parts.forEach(function (p) {
      if (p.kind === "SpawnLocation") {
        L.push("local spawn = Instance.new(\"SpawnLocation\")");
        L.push("spawn.Name = " + JSON.stringify(p.name));
        L.push("spawn.Size = " + v3(p.size));
        L.push("spawn.Position = " + v3(p.pos));
        L.push("spawn.Anchored = true");
        L.push("spawn.Transparency = 1");
        L.push("spawn.Neutral = true");
        L.push("spawn.Parent = workspace");
        L.push("");
      } else {
        L.push("part(" + JSON.stringify(p.name) + ", " + v3(p.size) + ", " + v3(p.pos) + ", " + rgb(p.color) + ", Enum.Material." + p.material + ")");
      }
    });
    // light instances
    var lights = res.parts.filter(function (p) { return p.light; });
    if (lights.length) {
      L.push("");
      L.push("-- الأضواء");
      lights.forEach(function (p) {
        var v = "light_" + p.name.replace(/[^A-Za-z0-9]/g, "");
        L.push("local " + v + " = Instance.new(\"" + (p.light.spot ? "SpotLight" : "PointLight") + "\")");
        L.push(v + ".Color = " + rgb(p.color));
        L.push(v + ".Range = " + p.light.range);
        L.push(v + ".Brightness = " + p.light.brightness);
        if (p.light.shadows) L.push(v + ".Shadows = true");
        L.push(v + ".Parent = workspace:WaitForChild(" + JSON.stringify(p.name) + ")");
      });
    }

    // safe defaults for interactive parts
    L.push("");
    L.push("-- إعدادات المفتاح (باش اللاعب يقدر يلمسو)");
    L.push("local keyPart = workspace:WaitForChild(\"Key\")");
    L.push("keyPart.CanCollide = false");
    L.push("keyPart.CanTouch = true");
    if (res.cfg.t.id === "horror") {
      L.push("");
      L.push("local Lighting = game:GetService(\"Lighting\")");
      L.push("Lighting.Brightness = 0");
      L.push("Lighting.ClockTime = 0");
      L.push("Lighting.Ambient = Color3.fromRGB(12, 10, 25)");
      L.push("Lighting.OutdoorAmbient = Color3.fromRGB(12, 10, 25)");
    }
    return L.join("\n");
  }

  // ---------- copy ----------
  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.className = "toast show" + (isErr ? " err" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = "toast"; }, 1800);
  }
  function copy(text, okMsg) {
    function done() { toast(okMsg || "تنسخ ✓"); }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) done(); else toast("ما قدرتش ننسخ. ضغط مطول على الكود وانسخو بيدك.", true);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  }

  // ---------- render: room ----------
  var elType = document.getElementById("pick-type");
  var elSize = document.getElementById("pick-size");
  var elTheme = document.getElementById("pick-theme");
  var elSummary = document.getElementById("room-summary");
  var elParts = document.getElementById("parts-list");
  var elCount = document.getElementById("parts-count");

  function chip(label, active, onClick, swatch) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.setAttribute("aria-pressed", active ? "true" : "false");
    if (swatch) {
      var sp = document.createElement("span");
      sp.className = "swatch";
      sp.style.background = swatch;
      b.appendChild(sp);
    }
    b.appendChild(document.createTextNode(label));
    b.addEventListener("click", onClick);
    return b;
  }

  function renderChoices() {
    elType.innerHTML = "";
    D.types.forEach(function (t) {
      elType.appendChild(chip(t.name, state.type === t.id, function () {
        state.type = t.id; save(); renderAll();
      }));
    });
    elSize.innerHTML = "";
    D.sizes.forEach(function (s) {
      elSize.appendChild(chip(s.name + " " + s.w + "×" + s.w, state.size === s.id, function () {
        state.size = s.id; save(); renderAll();
      }));
    });
    elTheme.innerHTML = "";
    D.themes.forEach(function (th) {
      elTheme.appendChild(chip(th.name, state.theme === th.id, function () {
        state.theme = th.id; save(); renderAll();
      }, th.swatch));
    });
  }

  function renderRoom() {
    var res = buildParts();
    var t = res.cfg.t, s = res.cfg.s, th = res.cfg.th;

    elSummary.innerHTML = "";
    var mini = document.createElement("div");
    mini.className = "mini";
    mini.style.background = "linear-gradient(145deg, rgb(" + th.wall.join(",") + "), rgb(" + th.floor.join(",") + "))";
    mini.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-6h6v6"/></svg>';
    var txt = document.createElement("div");
    txt.innerHTML = "<b>" + t.name + " · " + s.name + "</b><small>القياس <span class=\"ltr\">" + s.w + "×" + s.w + "</span> ستود · علو <span class=\"ltr\">" + s.h +
      "</span> · باب <span class=\"ltr\">" + s.gapW + "×" + s.gapH + "</span><br>" + t.note + "</small>";
    elSummary.appendChild(mini);
    elSummary.appendChild(txt);

    elCount.textContent = res.parts.length + " قطعة";
    elParts.innerHTML = "";
    res.parts.forEach(function (p, i) {
      var card = document.createElement("div");
      card.className = "part";

      var idx = document.createElement("div");
      idx.className = "idx";
      idx.textContent = String(i + 1);

      var body = document.createElement("div");
      body.className = "body";

      var nameRow = document.createElement("div");
      nameRow.className = "name";
      var nm = document.createElement("span");
      nm.textContent = p.name;
      var kd = document.createElement("span");
      kd.className = "kind";
      kd.textContent = p.kind === "SpawnLocation" ? "Spawn" : "Part";
      nameRow.appendChild(nm);
      nameRow.appendChild(kd);

      var rows = document.createElement("div");
      rows.className = "rows";
      function row(k, v, swatchColor) {
        var r = document.createElement("div");
        r.className = "row";
        var kk = document.createElement("span");
        kk.className = "k";
        kk.textContent = k;
        var vv = document.createElement("span");
        vv.className = "v";
        if (swatchColor) {
          var sw = document.createElement("span");
          sw.className = "swatch";
          sw.style.background = "rgb(" + swatchColor.join(",") + ")";
          sw.style.display = "inline-block";
          sw.style.verticalAlign = "middle";
          sw.style.marginLeft = "6px";
          vv.appendChild(sw);
        }
        vv.appendChild(document.createTextNode(v));
        r.appendChild(kk);
        r.appendChild(vv);
        rows.appendChild(r);
      }
      row("Size", p.size.map(n).join(", "));
      row("Position", p.pos.map(n).join(", "));
      row("Color", p.color.join(", "), p.color);
      row("Material", p.material);

      body.appendChild(nameRow);
      body.appendChild(rows);

      if (p.note) {
        var nt = document.createElement("div");
        nt.className = "note";
        nt.textContent = p.note;
        body.appendChild(nt);
      }

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy";
      btn.textContent = "⧉";
      btn.setAttribute("aria-label", "انسخ " + p.name);
      btn.addEventListener("click", function () { copy(partLine(p), "تنسخت " + p.name + " ✓"); });

      card.appendChild(idx);
      card.appendChild(body);
      card.appendChild(btn);
      elParts.appendChild(card);
    });

    document.getElementById("btn-copy-all").onclick = function () { copy(fullListText(res), "اللائحة كاملة تنسخت ✓"); };
    document.getElementById("btn-copy-script").onclick = function () { copy(buildScript(res), "سكريبت البناء تنسخ ✓"); };
  }

  // ---------- render: scripts ----------
  function renderScripts() {
    var box = document.getElementById("scripts-list");
    box.innerHTML = "";
    D.scripts.forEach(function (s) {
      var card = document.createElement("div");
      card.className = "script";

      var head = document.createElement("header");
      var info = document.createElement("div");
      var h = document.createElement("h3");
      h.textContent = s.title;
      var where = document.createElement("div");
      where.className = "where";
      where.textContent = s.where;
      var desc = document.createElement("div");
      desc.className = "desc";
      desc.textContent = s.desc;
      info.appendChild(h);
      info.appendChild(where);
      info.appendChild(desc);
      head.appendChild(info);

      var pre = document.createElement("pre");
      pre.textContent = s.code;

      var foot = document.createElement("div");
      foot.className = "foot";
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn primary";
      b.textContent = "انسخ السكريبت";
      b.addEventListener("click", function () { copy(s.code, "السكريبت تنسخ ✓"); });
      foot.appendChild(b);

      card.appendChild(head);
      card.appendChild(pre);
      card.appendChild(foot);
      box.appendChild(card);
    });
  }

  // ---------- render: steps ----------
  var STEP_KEY = "maphelper_steps_v1";
  function loadSteps() {
    try { return JSON.parse(localStorage.getItem(STEP_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveSteps(a) {
    try { localStorage.setItem(STEP_KEY, JSON.stringify(a)); } catch (e) {}
  }
  function renderSteps() {
    var done = loadSteps();
    var box = document.getElementById("steps-list");
    box.innerHTML = "";
    D.steps.forEach(function (st, i) {
      var row = document.createElement("div");
      row.className = "step" + (done[i] ? " done" : "");
      var bx = document.createElement("div");
      bx.className = "box";
      bx.textContent = "✓";
      var txt = document.createElement("div");
      txt.className = "txt";
      txt.textContent = (i + 1) + ". " + st.t;
      var sub = document.createElement("span");
      sub.className = "sub";
      sub.textContent = st.s;
      txt.appendChild(sub);
      row.appendChild(bx);
      row.appendChild(txt);
      row.addEventListener("click", function () {
        var d = loadSteps();
        d[i] = !d[i];
        saveSteps(d);
        renderSteps();
      });
      box.appendChild(row);
    });
  }
  document.getElementById("btn-reset-steps").addEventListener("click", function () {
    saveSteps([]);
    renderSteps();
    toast("تعاودو من الأول");
  });

  // ---------- tabs ----------
  var tabBtns = document.querySelectorAll(".tabbtn");
  function showTab(name) {
    document.querySelectorAll(".tab").forEach(function (s) { s.classList.remove("active"); });
    document.getElementById("tab-" + name).classList.add("active");
    tabBtns.forEach(function (b) { b.classList.toggle("active", b.dataset.tab === name); });
    window.scrollTo(0, 0);
  }
  tabBtns.forEach(function (b) {
    b.addEventListener("click", function () { showTab(b.dataset.tab); });
  });

  // ---------- persistence of choices ----------
  var CFG_KEY = "maphelper_cfg_v1";
  function save() {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      if (v && v.type && v.size && v.theme) state = v;
    } catch (e) {}
  }

  function renderAll() {
    renderChoices();
    renderRoom();
  }

  load();
  renderAll();
  renderScripts();
  renderSteps();


  // ---------- الماب: من فكرة لسكريبت واحد ----------
  var IDEA_KEY = "maphelper_idea_v1";
  var MSIZE_KEY = "maphelper_msize_v1";
  var elIdea = document.getElementById("idea");
  var elQuick = document.getElementById("pick-idea");
  var elMSize = document.getElementById("pick-msize");
  var elResult = document.getElementById("map-result");
  var msize = "medium";
  var QUICK = ["سجن مهجور", "قصر مهجور", "غابة فالليل", "محطة فضاء", "دنجن", "أوبي", "معبد قديم", "مصنع"];
  try { msize = localStorage.getItem(MSIZE_KEY) || "medium"; } catch (e) {}
  try { elIdea.value = localStorage.getItem(IDEA_KEY) || ""; } catch (e) {}

  function renderQuick() {
    elQuick.innerHTML = "";
    QUICK.forEach(function (q) {
      elQuick.appendChild(chip(q, false, function () {
        elIdea.value = q;
        generateMap();
      }));
    });
    elMSize.innerHTML = "";
    Object.keys(GEN.SIZES).forEach(function (k) {
      elMSize.appendChild(chip(GEN.SIZES[k].label, msize === k, function () {
        msize = k;
        try { localStorage.setItem(MSIZE_KEY, k); } catch (e) {}
        renderQuick();
        if ((elIdea.value || "").trim()) generateMap();
      }));
    });
  }

  function generateMap() {
    var idea = (elIdea.value || "").trim();
    if (!idea) { toast("كتب فكرة الماب الأول", true); return; }
    try { localStorage.setItem(IDEA_KEY, idea); } catch (e) {}
    var map = GEN.generate(idea, msize);
    var script = LUA.build(map);
    renderMap(map, script);
    elResult.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderMap(map, script) {
    var a = map.arch;
    var parts = map.rooms.length * 8 + map.corridors.length * 4 +
      Math.round(map.props.length * 1.6) + map.doors.length + map.keys.length + 8;

    elResult.innerHTML = "";
    var card = document.createElement("div");
    card.className = "mapcard";

    var head = document.createElement("div");
    head.className = "maphead";
    head.innerHTML = "<h3>" + map.name + "</h3><span class=\"badge\">" + map.sizeLabel + "</span>" +
      "<p class=\"blurb\">" + a.blurb + "</p>";

    var stats = document.createElement("div");
    stats.className = "stats";
    [
      [map.rooms.length, "غرفة"],
      [map.corridors.length, "ممر"],
      [map.doors.length, "باب + مفتاح"],
      [map.props.length, "پروپ"],
      ["~" + parts, "قطعة"]
    ].forEach(function (s) {
      var d = document.createElement("div");
      d.className = "stat";
      d.innerHTML = "<b dir=\"ltr\">" + s[0] + "</b><span>" + s[1] + "</span>";
      stats.appendChild(d);
    });

    var note = document.createElement("div");
    note.className = "note-box" + (map.matched ? "" : " warn");
    note.textContent = map.matched
      ? "الفكرة معروفة، فالماب كيخرج مزيان: غرف وممرات مربوطة، أبواب بمفاتيح، إضاءة، پروپس، ونهاية."
      : "ما لقيتش نمط قريب لهاد الفكرة، فبنيتها على شكل مغامرة عادية. الأفكار المعروفة (سجن، قصر، غابة، فضاء، دنجن، معبد، مستشفى، مدرسة، مصنع، أوبي) كتخرج أحسن.";

    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn primary wide";
    copyBtn.textContent = "انسخ سكريبت الماب كامل";
    copyBtn.addEventListener("click", function () { copy(script, "سكريبت الماب تنسخ ✓"); });

    var det = document.createElement("details");
    det.className = "preview";
    var sum = document.createElement("summary");
    sum.textContent = "شوف السكريبت (" + script.split("\n").length + " سطر)";
    var pre = document.createElement("pre");
    pre.textContent = script;
    det.appendChild(sum);
    det.appendChild(pre);

    card.appendChild(head);
    card.appendChild(stats);
    card.appendChild(note);
    card.appendChild(copyBtn);
    card.appendChild(det);
    elResult.appendChild(card);
  }

  document.getElementById("btn-gen").addEventListener("click", generateMap);
  elIdea.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); generateMap(); }
  });
  renderQuick();

  // ---------- service worker ----------
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
