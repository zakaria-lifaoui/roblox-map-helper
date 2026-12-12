// RoBuilder AI — الواجهة: التوليد، التابات، التصدير، السجل
(function () {
  "use strict";
  var state = { genres: [], complexity: "medium", style: "dark", detail: "medium", bp: null, tab: "design" };
  var CFG = "robo_cfg_v1", HIST = "robo_hist_v1";

  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var toastEl = el("toast"), toastTimer = null;
  function toast(msg, err) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = "toast show" + (err ? " err" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = "toast"; }, 1900);
  }
  function copy(text, ok) {
    function done() { toast(ok || "تنسخ ✓"); }
    function fb() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.top = "-1000px";
      document.body.appendChild(ta); ta.select();
      var good = false;
      try { good = document.execCommand("copy"); } catch (e) { good = false; }
      document.body.removeChild(ta);
      if (good) done(); else toast("ما قدرتش ننسخ. ضغط مطول وانسخ بيدك.", true);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fb);
    else fb();
  }

  // ---------- شيبس ----------
  function chip(label, active, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.setAttribute("aria-pressed", active ? "true" : "false");
    b.textContent = label;
    b.addEventListener("click", onClick);
    return b;
  }

  function renderControls() {
    var g = el("r-genres");
    g.innerHTML = "";
    g.appendChild(chip("تلقائي (حسب الفكرة)", state.genres.length === 0, function () {
      state.genres = []; renderControls(); saveCfg();
    }));
    window.RG.genres.forEach(function (genre) {
      g.appendChild(chip(genre.name, state.genres.indexOf(genre.id) >= 0, function () {
        var i = state.genres.indexOf(genre.id);
        if (i >= 0) state.genres.splice(i, 1);
        else {
          state.genres.push(genre.id);
          if (state.genres.length > 2) state.genres.shift();
        }
        renderControls(); saveCfg();
      }));
    });

    var c = el("r-complex");
    c.innerHTML = "";
    [["simple", "بسيط"], ["medium", "متوسط"], ["advanced", "متقدم"]].forEach(function (p) {
      c.appendChild(chip(p[1], state.complexity === p[0], function () {
        state.complexity = p[0]; renderControls(); saveCfg();
      }));
    });

    var det = el("r-detail");
    det.innerHTML = "";
    [["light", "خفيف"], ["medium", "متوسط"], ["rich", "غني"]].forEach(function (p) {
      det.appendChild(chip(p[1], state.detail === p[0], function () {
        state.detail = p[0]; renderControls(); saveCfg();
      }));
    });

    var s = el("r-style");
    s.innerHTML = "";
    [["dark", "مظلم"], ["bright", "ملون"], ["real", "واقعي"], ["cartoon", "كرتوني"]].forEach(function (p) {
      s.appendChild(chip(p[1], state.style === p[0], function () {
        state.style = p[0]; renderControls(); saveCfg();
      }));
    });
  }

  function saveCfg() {
    try { localStorage.setItem(CFG, JSON.stringify({ g: state.genres, c: state.complexity, s: state.style, d: state.detail })); } catch (e) {}
  }
  function loadCfg() {
    try {
      var v = JSON.parse(localStorage.getItem(CFG) || "null");
      if (v) { state.genres = v.g || []; state.complexity = v.c || "medium"; state.style = v.s || "dark"; state.detail = v.d || "medium"; }
    } catch (e) {}
  }

  // ---------- التوليد ----------
  function generate() {
    var idea = (el("r-idea").value || "").trim();
    if (!idea) { toast("كتب فكرة اللعبة الأول", true); return; }
    var bp;
    try {
      bp = window.RB.build(idea, state.genres, state.complexity, state.style, state.detail);
    } catch (e) {
      toast("وقع مشكل فالتوليد: " + e.message, true);
      return;
    }
    state.bp = bp;
    state.tab = "builder";
    renderBlueprint();
    pushHistory(bp, idea);
    el("bp-out").scrollIntoView({ behavior: "smooth", block: "start" });
    runAi(bp, idea);
  }

  var SECTIONS = [
    ["design", "التصميم"],
    ["explorer", "Explorer"],
    ["scripts", "السكريبتات"],
    ["builder", "سكريبت البناء"],
    ["map", "الخريطة والإضاءة"],
    ["money", "الأرباح"]
  ];

  function renderBlueprint() {
    var bp = state.bp;
    var out = el("bp-out");
    out.innerHTML = "";
    if (!bp) return;

    var head = document.createElement("div");
    head.className = "panel bp-head";
    head.innerHTML = "<h2>" + esc(bp.design.titles[0]) + "</h2>" +
      "<div class=\"tags\">" + bp.design.genres.map(function (n) { return "<span class=\"tag\">" + esc(n) + "</span>"; }).join("") +
      "<span class=\"tag alt\">" + esc(bp.style.name) + "</span>" +
      "<span class=\"tag alt\">" + esc(bp.map.sizeLabel) + "</span>" +
      "<span class=\"tag alt\">تفاصيل: " + esc((window.RB.DENSITY[bp.detail] || {}).name || "") + "</span></div>" +
      "<p class=\"hint\">" + esc(bp.idea) + "</p>";
    out.appendChild(head);

    var dec = window.RB.decor ? window.RB.decor(bp) : { parts: [] };
    var base = bp.map.rooms.length * 8 + bp.map.corridors.length * 4 +
      Math.round(bp.map.props.length * 1.6) + bp.map.doors.length + bp.map.keys.length + 8;
    var stats = document.createElement("div");
    stats.className = "panel stats";
    [
      [bp.map.rooms.length, "غرفة"],
      [bp.map.corridors.length, "ممر"],
      [bp.map.doors.length, "باب + مفتاح"],
      [bp.map.props.length, "پروپ"],
      [dec.parts.length, "ديكور"],
      [base + dec.parts.length, "قطعة"]
    ].forEach(function (s) {
      var d = document.createElement("div");
      d.className = "stat";
      d.innerHTML = "<b dir=\"ltr\">" + s[0] + "</b><span>" + s[1] + "</span>";
      stats.appendChild(d);
    });
    out.appendChild(stats);

    var strip = document.createElement("div");
    strip.className = "secstrip";
    SECTIONS.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "secchip" + (state.tab === s[0] ? " active" : "");
      b.textContent = s[1];
      b.addEventListener("click", function () { state.tab = s[0]; renderBlueprint(); });
      strip.appendChild(b);
    });
    out.appendChild(strip);

    var body = document.createElement("div");
    body.id = "bp-body";
    out.appendChild(body);

    if (state.tab === "design") body.appendChild(renderDesign(bp));
    if (state.tab === "explorer") body.appendChild(renderExplorer(bp));
    if (state.tab === "scripts") body.appendChild(renderScripts(bp));
    if (state.tab === "builder") body.appendChild(renderBuilder(bp));
    if (state.tab === "map") body.appendChild(renderMapInfo(bp));
    if (state.tab === "money") body.appendChild(renderMoney(bp));

    var actions = document.createElement("div");
    actions.className = "panel export";
    var exp = document.createElement("button");
    exp.type = "button";
    exp.className = "btn primary wide";
    exp.textContent = "صدّر المشروع كامل (.zip)";
    exp.addEventListener("click", function () { exportZip(bp); });
    var rbx = document.createElement("button");
    rbx.type = "button";
    rbx.className = "btn wide";
    rbx.textContent = "صدّر ملف Roblox (.rbxlx)";
    rbx.addEventListener("click", function () {
      try {
        var size = window.RBXLX.download(bp);
        toast("تحمل ملف .rbxlx (" + Math.round(size / 1024) + " KB) ✓");
      } catch (e) { toast("ما قدرتش نصنع الملف: " + e.message, true); }
    });
    var all = document.createElement("button");
    all.type = "button";
    all.className = "btn wide";
    all.textContent = "انسخ كل السكريبتات";
    all.addEventListener("click", function () {
      var txt = bp.scripts.map(function (s) { return "-- ===== " + s.file + " =====\n" + s.code; }).join("\n\n");
      copy(txt, "السكريبتات تنسخو ✓");
    });
    actions.appendChild(exp);
    actions.appendChild(rbx);
    actions.appendChild(all);
    out.appendChild(actions);
  }

  function block(title, html) {
    var d = document.createElement("div");
    d.className = "panel";
    d.innerHTML = "<h2 class=\"panel-title\">" + esc(title) + "</h2>" + html;
    return d;
  }

  function renderDesign(bp) {
    var d = bp.design;
    var html = "";
    html += "<h3 class=\"sub\">أسماء مقترحة</h3><div class=\"tags\">" + d.titles.map(function (t) { return "<span class=\"tag\">" + esc(t) + "</span>"; }).join("") + "</div>";
    html += "<h3 class=\"sub\">حلقة اللعب</h3><ol class=\"steps-list\">" + d.loop.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>";
    html += "<h3 class=\"sub\">الميكانيكيات</h3><div class=\"mech\">" + d.mechanics.map(function (m) {
      return "<div class=\"mech-row\"><b>" + esc(m.n) + "</b><span>" + esc(m.h) + "</span></div>";
    }).join("") + "</div>";
    html += "<h3 class=\"sub\">التقدم</h3><p class=\"body\">" + esc(d.progression) + "</p>";
    html += "<h3 class=\"sub\">الفوز والخسارة</h3><p class=\"body\">" + esc(d.winLose) + "</p>";
    if (d.ideas && d.ideas.length) {
      html += "<h3 class=\"sub\">أفكار زيادة (AI)</h3><ul class=\"steps-list\">" + d.ideas.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    }
    return block("تصميم اللعبة", html);
  }

  function renderExplorer(bp) {
    var rows = bp.explorer.map(function (e) {
      return "<div class=\"tree-row\"><code>" + esc(e.p) + "</code><span class=\"kind\">" + esc(e.k) + "</span><span class=\"note\">" + esc(e.d) + "</span></div>";
    }).join("");
    return block("شجرة الExplorer", "<p class=\"hint\">هادي الفولدرات والInstances اللي خاصك تكون عندك. سكريبت البناء كيصنع بزاف منها بوحدو.</p>" + rows);
  }

  function renderScripts(bp) {
    var wrap = document.createElement("div");
    var head = document.createElement("div");
    head.className = "panel";
    head.innerHTML = "<h2 class=\"panel-title\">السكريبتات (" + bp.scripts.length + ")</h2>" +
      "<p class=\"hint\">كل سكريبت فيه بلاصتو. الصقو فـScript جديد فديك البلاصة.</p>";
    wrap.appendChild(head);
    bp.scripts.forEach(function (s) {
      var card = document.createElement("div");
      card.className = "script";
      var h = document.createElement("header");
      h.innerHTML = "<div><h3>" + esc(s.title) + "</h3><div class=\"where\">" + esc(s.place) + "</div>" +
        "<div class=\"desc\">" + esc(s.desc) + "</div></div>";
      var pre = document.createElement("pre");
      pre.textContent = s.code;
      var foot = document.createElement("div");
      foot.className = "foot";
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn primary";
      b.textContent = "انسخ";
      b.addEventListener("click", function () { copy(s.code, "تنسخ ✓"); });
      var f = document.createElement("span");
      f.className = "fname";
      f.textContent = s.file;
      foot.appendChild(b);
      foot.appendChild(f);
      card.appendChild(h);
      card.appendChild(pre);
      card.appendChild(foot);
      wrap.appendChild(card);
    });
    return wrap;
  }

  function renderBuilder(bp) {
    var wrap = document.createElement("div");
    var p = document.createElement("div");
    p.className = "panel";
    p.innerHTML = "<h2 class=\"panel-title\">سكريبت البناء (سكريبت واحد)</h2>" +
      "<p class=\"hint\">هاد السكريبت كيبني كلشي فـPlay: الفولدرات، الRemotes، الغرف، الممرات، الأبواب، المفاتيح، والپروپس. " +
      "حطو فـServerScriptService كـ Script عادي. ماشي Command Bar — Rustudio ما فيهاش.</p>" +
      "<p class=\"hint\">ولا حمل ملف <b>rbxlx</b> من تحت: فيه الماب والسكريبتات جاهزين، بلا ما تلصق حتى حاجة. الملف متحقق منو بنيويا، ولكن ما تحلش فـStudio عندنا.</p>";
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn primary wide";
    b.textContent = "انسخ سكريبت البناء (" + bp.builderScript.split("\n").length + " سطر)";
    b.addEventListener("click", function () { copy(bp.builderScript, "سكريبت البناء تنسخ ✓"); });
    p.appendChild(b);
    wrap.appendChild(p);

    var det = document.createElement("details");
    det.className = "panel preview";
    det.innerHTML = "<summary>شوف السكريبت</summary>";
    var pre = document.createElement("pre");
    pre.textContent = bp.builderScript;
    det.appendChild(pre);
    wrap.appendChild(det);
    return wrap;
  }

  function renderMapInfo(bp) {
    var wrap = document.createElement("div");
    var zones = bp.zones.map(function (z) {
      return "<div class=\"zone\"><b>" + esc(z.n) + "</b><span class=\"size\">" + esc(z.s) + "</span><p>" + esc(z.c) + "</p></div>";
    }).join("");
    wrap.appendChild(block("المناطق", zones));

    var L = bp.lighting;
    var lit = "<div class=\"mech\">" +
      "<div class=\"mech-row\"><b>Brightness</b><span>" + L.brightness + "</span></div>" +
      "<div class=\"mech-row\"><b>ClockTime</b><span>" + L.clock + "</span></div>" +
      "<div class=\"mech-row\"><b>Ambient</b><span>Color3.fromRGB(" + L.ambient.join(", ") + ")</span></div>" +
      "<div class=\"mech-row\"><b>FogColor</b><span>Color3.fromRGB(" + L.fog.join(", ") + ")</span></div>" +
      "<div class=\"mech-row\"><b>FogStart / FogEnd</b><span>" + L.fogStart + " / " + L.fogEnd + "</span></div>" +
      "</div>";
    wrap.appendChild(block("إعدادات الإضاءة (Lighting)", lit + "<p class=\"hint\">سكريبت البناء كيحطهم بوحدو. هادو إلا بغيتي تبدلهم بيدك.</p>"));

    var gui = bp.gui.map(function (g) {
      return "<div class=\"mech-row\"><b>" + esc(g.n) + "</b><span>" + esc(g.w) + " — " + esc(g.d) + "</span></div>";
    }).join("");
    wrap.appendChild(block("واجهة اللاعب (StarterGui)", "<div class=\"mech\">" + gui + "</div>"));
    return wrap;
  }

  function renderMoney(bp) {
    var wrap = document.createElement("div");
    var passes = bp.passes.map(function (p) {
      return "<div class=\"price-row\"><b>" + esc(p.n) + "</b><span class=\"r\">" + p.p + " R$</span><p>" + esc(p.d) + "</p></div>";
    }).join("");
    var prods = bp.products.map(function (p) {
      return "<div class=\"price-row\"><b>" + esc(p.n) + "</b><span class=\"r\">" + p.p + " R$</span><p>" + esc(p.d) + "</p></div>";
    }).join("");
    wrap.appendChild(block("Gamepasses", passes + "<p class=\"hint\">Gamepass = شراء مرة وحدة. كيتصنع من Create ← Passes فصفحة اللعبة.</p>"));
    wrap.appendChild(block("Developer Products", prods + "<p class=\"hint\">Developer Product = كيتشري بزاف من المرات (فلوس، تعزيزات).</p>"));
    var kw = bp.toolbox.map(function (k) { return "<span class=\"tag\">" + esc(k) + "</span>"; }).join("");
    wrap.appendChild(block("كلمات البحث فـToolbox", "<div class=\"tags\">" + kw + "</div><p class=\"hint\">استعمل هادو فـToolbox باش تلقى موديلات جاهزة تزيدها للماب.</p>"));
    return wrap;
  }

  // ---------- السجل ----------
  function pushHistory(bp, idea) {
    try {
      var list = JSON.parse(localStorage.getItem(HIST) || "[]");
      list.unshift({
        t: Date.now(), idea: idea, title: bp.design.titles[0],
        genres: bp.genres.map(function (g) { return g.id; }),
        complexity: bp.complexity, style: bp.style.id
      });
      localStorage.setItem(HIST, JSON.stringify(list.slice(0, 15)));
      renderHistory();
    } catch (e) {}
  }

  function renderHistory() {
    var box = el("history-list");
    if (!box) return;
    var list = [];
    try { list = JSON.parse(localStorage.getItem(HIST) || "[]"); } catch (e) {}
    box.innerHTML = "";
    if (!list.length) {
      box.innerHTML = "<p class=\"hint\">ما كاين حتى مشروع محفوظ. ولّد ماب وغادي يبان هنا.</p>";
      return;
    }
    list.forEach(function (h) {
      var row = document.createElement("div");
      row.className = "hist-row";
      var d = new Date(h.t);
      row.innerHTML = "<b>" + esc(h.title) + "</b><span class=\"meta\">" + esc(h.idea) + " · " +
        d.toLocaleDateString("ar-MA") + "</span>";
      var go = document.createElement("button");
      go.type = "button";
      go.className = "btn small";
      go.textContent = "عاود";
      go.addEventListener("click", function () {
        el("r-idea").value = h.idea;
        state.genres = h.genres || [];
        state.complexity = h.complexity || "medium";
        state.style = h.style || "dark";
        renderControls();
        showTab("gen");
        generate();
      });
      row.appendChild(go);
      box.appendChild(row);
    });
  }

  // ---------- ZIP ----------
  var CRC_TABLE = (function () {
    var t = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function u16(v) { return [v & 255, (v >> 8) & 255]; }
  function u32(v) { return [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]; }

  function makeZip(files) {
    var enc = new TextEncoder();
    var locals = [], centrals = [], offset = 0;
    files.forEach(function (f) {
      var nameBytes = enc.encode(f.name);
      var data = f.data;
      var crc = crc32(data);
      var lh = [].concat([0x50, 0x4b, 0x03, 0x04], u16(20), u16(0), u16(0), u16(0), u16(0),
        u32(crc), u32(data.length), u32(data.length), u16(nameBytes.length), u16(0));
      locals.push(new Uint8Array(lh), nameBytes, data);
      var ch = [].concat([0x50, 0x4b, 0x01, 0x02], u16(20), u16(20), u16(0), u16(0), u16(0), u16(0),
        u32(crc), u32(data.length), u32(data.length), u16(nameBytes.length), u16(0), u16(0), u16(0), u16(0),
        u32(0), u32(offset));
      centrals.push(new Uint8Array(ch), nameBytes);
      offset += 30 + nameBytes.length + data.length;
    });
    var cdSize = centrals.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new Uint8Array([].concat([0x50, 0x4b, 0x05, 0x06], u16(0), u16(0),
      u16(files.length), u16(files.length), u32(cdSize), u32(offset), u16(0)));
    var all = locals.concat(centrals, [end]);
    var total = all.reduce(function (a, b) { return a + b.length; }, 0);
    var out = new Uint8Array(total);
    var pos = 0;
    all.forEach(function (a) { out.set(a, pos); pos += a.length; });
    return out;
  }

  function exportZip(bp) {
    var enc = new TextEncoder();
    var files = [];
    var slug = (bp.main.id + "-" + bp.style.id).replace(/[^a-z0-9\-]/gi, "");
    files.push({ name: "README.md", data: enc.encode(readme(bp)) });
    files.push({ name: "builder.lua", data: enc.encode(bp.builderScript) });
    bp.scripts.forEach(function (s) {
      var clean = s.file.replace(/[^\w.\-\/]/g, "_");
      files.push({ name: "scripts/" + clean, data: enc.encode(s.code) });
    });
    files.push({ name: "blueprint.json", data: enc.encode(JSON.stringify({
      idea: bp.idea, genres: bp.genres.map(function (g) { return g.id; }),
      complexity: bp.complexity, style: bp.style.id,
      design: bp.design, explorer: bp.explorer, zones: bp.zones,
      lighting: bp.lighting, gui: bp.gui, passes: bp.passes, products: bp.products, toolbox: bp.toolbox
    }, null, 2)) });
    var bytes = makeZip(files);
    var blob = new Blob([bytes], { type: "application/zip" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "robuilder-" + slug + ".zip";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast("تصدر الملف ✓");
  }

  function readme(bp) {
    var L = [];
    L.push("# " + bp.design.titles[0]);
    L.push("");
    L.push("الفكرة: " + bp.idea);
    L.push("النوع: " + bp.design.genres.join(" + "));
    L.push("الستايل: " + bp.style.name);
    L.push("");
    L.push("## كيفاش تخدم");
    L.push("1. حل Rustudio، دير New Experience ثم Baseplate.");
    L.push("2. فـServerScriptService زيد Script، ولصق فيه `builder.lua`، ومن بعد دير Play.");
    L.push("3. لصق كل سكريبت من فولدر `scripts/` فالبلاصة المكتوبة فاسمو (الاسم كيوري البلاصة).");
    L.push("4. دير File ثم Save.");
    L.push("");
    L.push("## حلقة اللعب");
    bp.design.loop.forEach(function (x, i) { L.push((i + 1) + ". " + x); });
    L.push("");
    L.push("## Explorer");
    bp.explorer.forEach(function (e) { L.push("- `" + e.p + "` (" + e.k + ") — " + e.d); });
    L.push("");
    L.push("## الأرباح");
    bp.passes.forEach(function (p) { L.push("- Gamepass: " + p.n + " — " + p.p + " R$ — " + p.d); });
    bp.products.forEach(function (p) { L.push("- Product: " + p.n + " — " + p.p + " R$ — " + p.d); });
    L.push("");
    L.push("ملاحظة: هاد الblueprint تولد بمحرك قوالب (ماشي AI). الأنواع المعروفة كتخرج مزيان، والخليط الغريب كيخرج تقريبي.");
    return L.join("\n");
  }


  // ---------- AI ----------
  function aiStatus(msg, kind) {
    var box = el("ai-status");
    if (!box) return;
    box.style.display = "block";
    box.className = "note-box" + (kind === "warn" ? " warn" : "");
    box.textContent = msg;
  }

  function fillModels(models, current) {
    var sel = el("ai-model");
    if (!sel) return;
    sel.innerHTML = "";
    (models || []).forEach(function (m) {
      var o = document.createElement("option");
      o.value = m; o.textContent = m;
      if (m === current) o.selected = true;
      sel.appendChild(o);
    });
    if (!sel.options.length && current) {
      var o2 = document.createElement("option");
      o2.value = current; o2.textContent = current;
      sel.appendChild(o2);
    }
  }

  function runAi(bp, idea) {
    var c = window.RoboAI.cfg();
    if (!c.key) {
      bp.aiUsed = false;
      aiStatus(window.RoboAI.message({ kind: "nokey" }), "warn");
      return;
    }
    aiStatus("كنسالي AI (" + (c.model || "?") + ")...", "");
    window.RoboAI.enrich(bp, idea).then(function (res) {
      bp.aiUsed = !!res.used;
      if (res.used) {
        aiStatus("AI خدام: التصميم تكتب بـ" + res.model + ". السكريبتات والماب من محرك التطبيق.", "");
        renderBlueprint();
      } else {
        aiStatus(window.RoboAI.message(res.error), "warn");
      }
    });
  }

  function initAi() {
    var c = window.RoboAI.cfg();
    if (c.model) fillModels([], c.model);
    if (c.key) aiStatus("مفتاح محفوظ فهاد المتصفح. الموديل: " + (c.model || "?"), "");

    el("ai-save").addEventListener("click", function () {
      var key = (el("ai-key").value || "").trim();
      if (!key) { aiStatus("حط المفتاح الأول.", "warn"); return; }
      aiStatus("كنتحقق من المفتاح...", "");
      window.RoboAI.verify(key).then(function (res) {
        if (!res.ok) {
          aiStatus("المفتاح ما خدمش: " + window.RoboAI.message(res.error).replace("بلا AI: ", ""), "warn");
          return;
        }
        window.RoboAI.saveCfg({ key: key, model: res.model });
        fillModels(res.models.filter(function (m) { return /generateContent/.test(m) || true; }), res.model);
        el("ai-key").value = "";
        aiStatus("المفتاح خدام ✓ الموديل: " + res.model + ". دابا ولّد مشروع وغادي يتكتب بالAI.", "");
      });
    });

    el("ai-clear").addEventListener("click", function () {
      window.RoboAI.clearKey();
      el("ai-key").value = "";
      fillModels([], null);
      aiStatus("تحيد المفتاح. التطبيق غادي يخدم بمحرك القوالب.", "warn");
    });

    el("ai-model").addEventListener("change", function () {
      var cur = window.RoboAI.cfg();
      if (!cur.key) { aiStatus("حط المفتاح الأول باش تختار موديل.", "warn"); return; }
      cur.model = el("ai-model").value;
      window.RoboAI.saveCfg(cur);
      aiStatus("الموديل تبدل لـ" + cur.model + ".", "");
    });
  }

  // ---------- تابات ----------
  function showTab(name) {
    document.querySelectorAll(".tab").forEach(function (s) { s.classList.remove("active"); });
    var t = el("tab-" + name);
    if (t) t.classList.add("active");
    document.querySelectorAll(".tabbtn").forEach(function (b) {
      b.classList.toggle("active", b.dataset.tab === name);
    });
    window.scrollTo(0, 0);
  }

  function init() {
    loadCfg();
    renderControls();
    el("r-gen").addEventListener("click", generate);
    el("r-idea").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); generate(); }
    });
    document.querySelectorAll(".tabbtn").forEach(function (b) {
      b.addEventListener("click", function () { showTab(b.dataset.tab); });
    });
    renderHistory();
    initAi();
  }

  window.RoboUI = { init: init, generate: generate, showTab: showTab, exportZip: exportZip };
  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
