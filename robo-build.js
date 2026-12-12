// RoBuilder AI — بناء الblueprint من الفكرة + الأنواع
window.RB = (function () {
  function n(x) { return String(Math.round(x * 100) / 100); }
  function v3(a) { return "Vector3.new(" + a.map(n).join(", ") + ")"; }
  function rgb(a) { return "Color3.fromRGB(" + a.map(function (v) { return Math.max(0, Math.min(255, Math.round(v))); }).join(", ") + ")"; }
  function clean(s) { return String(s || "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").slice(0, 60); }

  var STYLES = {
    dark: { id: "dark", name: "مظلم", mul: 0.55, bright: 0.45, fog: 0.55 },
    bright: { id: "bright", name: "ملون", mul: 1.2, bright: 1.35, fog: 1.3 },
    real: { id: "real", name: "واقعي", mul: 0.92, bright: 1, fog: 1 },
    cartoon: { id: "cartoon", name: "كرتوني", mul: 1.35, bright: 1.5, fog: 1.2 }
  };

  var SIZES = { simple: "small", medium: "medium", advanced: "large" };

  // ألوان ومواد كل نوع
  var PALETTES = {
    obby:      { wall: [90, 140, 220], floor: [60, 90, 160], ceil: [70, 110, 190], accent: [255, 210, 70], light: [255, 245, 220], mw: "SmoothPlastic", mf: "SmoothPlastic", mp: "Neon", ma: "Neon" },
    tycoon:    { wall: [110, 140, 110], floor: [70, 90, 70], ceil: [90, 115, 90], accent: [255, 200, 80], light: [255, 235, 190], mw: "Concrete", mf: "DiamondPlate", mp: "Metal", ma: "Neon" },
    simulator: { wall: [130, 100, 180], floor: [80, 60, 110], ceil: [100, 80, 140], accent: [80, 230, 200], light: [220, 210, 255], mw: "Grass", mf: "Ground", mp: "Slate", ma: "Neon" },
    horror:    { wall: [70, 66, 62], floor: [42, 40, 38], ceil: [56, 52, 50], accent: [200, 60, 50], light: [255, 190, 120], mw: "Brick", mf: "WoodPlanks", mp: "Wood", ma: "Neon" },
    fps:       { wall: [140, 132, 110], floor: [96, 92, 78], ceil: [120, 114, 96], accent: [230, 170, 60], light: [255, 240, 210], mw: "Concrete", mf: "Pavement", mp: "Metal", ma: "Neon" },
    td:        { wall: [90, 100, 130], floor: [60, 66, 86], ceil: [76, 84, 108], accent: [90, 200, 255], light: [200, 230, 255], mw: "Slate", mf: "Concrete", mp: "Rock", ma: "Neon" },
    anime:     { wall: [120, 90, 180], floor: [70, 50, 110], ceil: [95, 70, 145], accent: [255, 110, 200], light: [255, 220, 250], mw: "Marble", mf: "Marble", mp: "SmoothPlastic", ma: "Neon" },
    rp:        { wall: [190, 170, 140], floor: [120, 105, 90], ceil: [170, 155, 130], accent: [90, 170, 230], light: [255, 245, 225], mw: "Plaster", mf: "WoodPlanks", mp: "Wood", ma: "Neon" },
    mystery:   { wall: [80, 70, 80], floor: [50, 44, 52], ceil: [66, 58, 68], accent: [220, 60, 60], light: [255, 210, 170], mw: "Brick", mf: "Slate", mp: "Wood", ma: "Neon" },
    racing:    { wall: [70, 70, 78], floor: [40, 40, 46], ceil: [56, 56, 62], accent: [255, 170, 40], light: [255, 240, 200], mw: "Concrete", mf: "Asphalt", mp: "Metal", ma: "Neon" },
    puzzle:    { wall: [110, 92, 74], floor: [70, 58, 46], ceil: [92, 78, 62], accent: [255, 210, 120], light: [255, 230, 190], mw: "WoodPlanks", mf: "Wood", mp: "Wood", ma: "Neon" },
    hybrid:    { wall: [96, 88, 120], floor: [52, 48, 66], ceil: [74, 68, 92], accent: [170, 120, 255], light: [255, 210, 160], mw: "Brick", mf: "Slate", mp: "Wood", ma: "Neon" }
  };


  function pickGenres(idea) {
    var norm = window.normalizeIdea(idea);
    var words = norm.split(" ");
    var scored = window.RG.genres.map(function (g) {
      var s = 0;
      (g.kw || []).forEach(function (k) {
        var kn = window.normalizeIdea(k);
        if (!kn) return;
        if (kn.indexOf(" ") >= 0 ? norm.indexOf(kn) >= 0 : words.indexOf(kn) >= 0) s += kn.length >= 5 ? 3 : 2;
      });
      return { g: g, s: s };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; });

    if (!scored.length) return { ids: ["hybrid"], matched: false };
    var top = scored[0].s;
    var ids = scored.filter(function (x) { return x.s >= top * 0.8; }).slice(0, 2).map(function (x) { return x.g.id; });
    return { ids: ids, matched: true };
  }

  function tint(rgbArr, style) {
    return rgbArr.map(function (v) { return v * style.mul; });
  }

  function build(idea, genreIds, complexity, styleId, detailId) {
    var style = STYLES[styleId] || STYLES.dark;
    var ids = (genreIds && genreIds.length) ? genreIds : pickGenres(idea).ids;
    var genres = ids.map(function (id) { return window.RG.byId(id); }).filter(Boolean);
    if (!genres.length) genres = [window.RG.byId("hybrid")];
    var main = genres[0];
    var extra = genres.slice(1);

    var sizeId = SIZES[complexity] || "medium";
    var map = window.GEN.generate(idea + " " + main.en, sizeId);

    var P = PALETTES[main.id] || PALETTES.hybrid;
    var colors = {
      wall: tint(P.wall, style), floor: tint(P.floor, style), ceil: tint(P.ceil, style),
      accent: tint(P.accent, style), light: P.light
    };
    var mats = { wall: P.mw, floor: P.mf, prop: P.mp, accent: P.ma };
    var lit = main.lighting;
    var lighting = {
      brightness: Math.round(lit.brightness * style.bright * 100) / 100,
      clock: lit.clock,
      ambient: lit.ambient,
      fog: lit.fog,
      fogStart: lit.fogStart,
      fogEnd: Math.round(lit.fogEnd * style.fog)
    };

    // السكريبتات: الخاصة بالنوع + المشتركة
    var scripts = [];
    genres.forEach(function (g) {
      (g.scripts || []).forEach(function (s) { scripts.push(s); });
    });
    if (complexity !== "simple") {
      scripts.push(window.RG.shared.datastore);
    }
    if (complexity === "advanced") {
      scripts.push(window.RG.shared.killbrick);
      if (main.id === "fps" || main.id === "mystery" || main.id === "td") scripts.push(window.RG.shared.rounds);
    }

    // الExplorer: من الأنواع + عناصر عامة
    var explorer = [];
    explorer.push({ p: "ReplicatedStorage/Remotes", k: "Folder", d: "RemoteEvents ديال اللعبة" });
    explorer.push({ p: "ServerScriptService", k: "Script", d: "سكريبت البناء (تاب 4) + سكريبتات اللعبة" });
    main.explorer.forEach(function (e) { explorer.push(e); });
    extra.forEach(function (g) {
      g.explorer.slice(0, 2).forEach(function (e) { explorer.push(e); });
    });

    var design = {
      titles: main.titles.concat(extra.length ? [extra[0].titles[0] + " × " + main.titles[0]] : []),
      loop: main.loop,
      mechanics: main.mechanics.concat(extra.length ? extra[0].mechanics.slice(0, 2) : []),
      progression: main.progression,
      winLose: main.winLose,
      genres: genres.map(function (g) { return g.name; })
    };

    var passes = main.passes.slice();
    var products = main.products.slice();
    if (extra.length) {
      extra[0].passes.slice(0, 1).forEach(function (x) { passes.push({ n: x.n + " (" + extra[0].name + ")", p: x.p, d: x.d }); });
    }

    var bp = {
      idea: idea, genres: genres, main: main, sizeId: sizeId, style: style,
      detail: detailId || "medium",
      map: map, colors: colors, mats: mats, lighting: lighting,
      design: design, explorer: explorer, scripts: scripts,
      zones: main.zones, gui: main.gui, passes: passes, products: products,
      toolbox: main.toolbox.concat(extra.length ? extra[0].toolbox.slice(0, 2) : []),
      complexity: complexity
    };
    bp.builderScript = builderScript(bp);
    return bp;
  }

  // ---------------- سكريبت البناء (تاب 4) ----------------
  function builderScript(bp) {
    var L = [];
    function p(s) { L.push(s); }
    var map = bp.map;

    p("-- ============================================================");
    p("-- " + bp.main.name + " · " + bp.style.name + " · " + map.sizeLabel);
    p("-- الفكرة: " + clean(bp.idea || bp.main.name));
    p("-- سكريبت البناء: حطو فـServerScriptService كـ Script ثم دير Play");
    p("-- كيبني: الفولدرات، الRemoteEvents، الغرف، الممرات، الأبواب، المفاتيح، الپروپس،");
    p("-- والأشياء الخاصة ب" + bp.main.name + ".");
    p("-- ============================================================");
    p("");
    p("local Lighting = game:GetService(\"Lighting\")");
    p("local Players = game:GetService(\"Players\")");
    p("local RS = game:GetService(\"ReplicatedStorage\")");
    p("");
    p("-- ===== الجو =====");
    p("Lighting.Brightness = " + n(bp.lighting.brightness));
    p("Lighting.ClockTime = " + n(bp.lighting.clock));
    p("Lighting.Ambient = " + rgb(bp.lighting.ambient));
    p("Lighting.OutdoorAmbient = " + rgb(bp.lighting.ambient));
    p("Lighting.GlobalShadows = true");
    p("Lighting.FogColor = " + rgb(bp.lighting.fog));
    p("Lighting.FogStart = " + n(bp.lighting.fogStart));
    p("Lighting.FogEnd = " + n(bp.lighting.fogEnd));
    p("");
    p("-- ===== الفولدرات و الRemotes =====");
    p("local mapFolder = Instance.new(\"Folder\")");
    p("mapFolder.Name = \"Map\"");
    p("mapFolder.Parent = workspace");
    p("");
    p("local remotes = RS:FindFirstChild(\"Remotes\")");
    p("if not remotes then");
    p("\tremotes = Instance.new(\"Folder\")");
    p("\tremotes.Name = \"Remotes\"");
    p("\tremotes.Parent = RS");
    p("end");
    var remoteNames = remoteList(bp);
    remoteNames.forEach(function (rn) {
      p("if not remotes:FindFirstChild(\"" + rn + "\") then");
      p("\tlocal ev = Instance.new(\"RemoteEvent\")");
      p("\tev.Name = \"" + rn + "\"");
      p("\tev.Parent = remotes");
      p("end");
    });
    p("");
    p("-- ===== الألوان والمواد =====");
    p("local COL = {");
    p("\twall = " + rgb(bp.colors.wall) + ",");
    p("\tfloor = " + rgb(bp.colors.floor) + ",");
    p("\tceil = " + rgb(bp.colors.ceil) + ",");
    p("\taccent = " + rgb(bp.colors.accent) + ",");
    p("\tlight = " + rgb(bp.colors.light) + ",");
    p("\tkey = Color3.fromRGB(255, 220, 0)");
    p("}");
    p("local MAT = {");
    p("\twall = Enum.Material." + bp.mats.wall + ",");
    p("\tfloor = Enum.Material." + bp.mats.floor + ",");
    p("\tprop = Enum.Material." + bp.mats.prop + ",");
    p("\taccent = Enum.Material." + bp.mats.accent);
    p("}");
    p("");
    p("-- ===== بيانات الماب =====");
    p("local MAP = {");
    p("\tcorridorW = " + map.corridorW + ",");
    p("\tgapH = " + map.gapH + ",");
    p("\trooms = {");
    map.rooms.forEach(function (r) {
      p("\t\t{x = " + n(r.x) + ", z = " + n(r.z) + ", w = " + n(r.w) + ", d = " + n(r.d) + ", h = " + n(r.h) + "},");
    });
    p("\t},");
    p("\tcorridors = {");
    map.corridors.forEach(function (c) {
      if (c.axis === "x") p("\t\t{axis = \"x\", x1 = " + n(c.x1) + ", x2 = " + n(c.x2) + ", z = " + n(c.z) + ", w = " + n(c.w) + ", h = " + n(c.h) + ", pit = " + (c.pit ? "true" : "false") + "},");
      else p("\t\t{axis = \"z\", z1 = " + n(c.z1) + ", z2 = " + n(c.z2) + ", x = " + n(c.x) + ", w = " + n(c.w) + ", h = " + n(c.h) + ", pit = " + (c.pit ? "true" : "false") + "},");
    });
    p("\t},");
    p("\tdoors = {");
    map.doors.forEach(function (d) {
      p("\t\t{axis = \"" + d.axis + "\", x = " + n(d.x) + ", z = " + n(d.z) + ", w = " + n(d.w) + ", h = " + n(d.h) + "},");
    });
    p("\t},");
    p("\tkeys = {");
    map.keys.forEach(function (k) {
      p("\t\t{x = " + n(k.x) + ", y = " + n(k.y) + ", z = " + n(k.z) + ", door = " + (k.door + 1) + "},");
    });
    p("\t},");
    p("\tprops = {");
    map.props.forEach(function (pr) {
      p("\t\t{kind = \"" + pr.kind + "\", x = " + n(pr.x) + ", z = " + n(pr.z) + ", room = " + (pr.room + 1) + "},");
    });
    p("\t},");
    p("\tfinish = {x = " + n(map.finish.x) + ", z = " + n(map.finish.z) + "}");
    p("}");
    p("");
    p(window.LUA.BUILDER);
    p("");
    p(decorBlock(bp));
    p("-- ===== كل شي كيتحط فالفولدر =====");
    p("for _, obj in ipairs(workspace:GetChildren()) do");
    p("\tif obj:IsA(\"BasePart\") and obj.Name ~= \"Baseplate\" and obj.Parent == workspace then");
    p("\t\tobj.Parent = mapFolder");
    p("\tend");
    p("end");
    p("");
    p(genreObjects(bp));
    p("");
    p("print(\"[" + bp.main.en + "] الماب تبنى: \" .. #MAP.rooms .. \" غرفة\")");
    return L.join("\n");
  }

  function decorBlock(bp) {
    var dec = window.RB.decor(bp);
    var L = [];
    L.push("-- ===== تفاصيل: " + (window.RB.DENSITY[bp.detail] || { name: "متوسط" }).name + " (" + dec.parts.length + " قطعة) =====");
    L.push("local DECOR = {");
    dec.parts.forEach(function (d) {
      var row = "	{n=\"" + d.name + "\", s={" + d.size.map(n).join(",") + "}, p={" + d.pos.map(n).join(",") +
        "}, c={" + d.color.map(function (v) { return Math.max(0, Math.min(255, Math.round(v))); }).join(",") +
        "}, m=\"" + d.material + "\", sh=\"" + d.shape + "\", rot=\"" + (d.rot || "") + "\", tr=" + n(d.transparency) +
        ", col=" + (d.canCollide ? "true" : "false");
      if (d.light) row += ", lr=" + Math.round(d.light.range) + ", lb=" + n(d.light.brightness);
      row += "},";
      L.push(row);
    });
    L.push("}");
    L.push("");
    L.push("for _, d in ipairs(DECOR) do");
    L.push("\tlocal prt = Instance.new(\"Part\")");
    L.push("\tprt.Name = d.n");
    L.push("\tprt.Size = Vector3.new(d.s[1], d.s[2], d.s[3])");
    L.push("\tprt.Position = Vector3.new(d.p[1], d.p[2], d.p[3])");
    L.push("\tprt.Color = Color3.fromRGB(d.c[1], d.c[2], d.c[3])");
    L.push("\tprt.Material = Enum.Material[d.m]");
    L.push("\tprt.Anchored = true");
    L.push("\tprt.CanCollide = d.col");
    L.push("\tprt.Transparency = d.tr");
    L.push("\tif d.sh == \"Cylinder\" then");
    L.push("\t\tprt.Shape = Enum.PartType.Cylinder");
    L.push("\t\tif d.rot == \"z90\" then prt.CFrame = CFrame.new(prt.Position) * CFrame.Angles(0, 0, math.rad(90)) end");
    L.push("\t\tif d.rot == \"y90\" then prt.CFrame = CFrame.new(prt.Position) * CFrame.Angles(0, math.rad(90), 0) end");
    L.push("\telseif d.sh == \"Ball\" then");
    L.push("\t\tprt.Shape = Enum.PartType.Ball");
    L.push("\tend");
    L.push("\tprt.Parent = mapFolder");
    L.push("\tif d.lr then");
    L.push("\t\tlocal li = Instance.new(\"PointLight\")");
    L.push("\t\tli.Color = Color3.fromRGB(d.c[1], d.c[2], d.c[3])");
    L.push("\t\tli.Range = d.lr");
    L.push("\t\tli.Brightness = d.lb");
    L.push("\t\tli.Parent = prt");
    L.push("\tend");
    L.push("end");
    return L.join("\n");
  }

  function remoteList(bp) {
    var base = ["GameEvent"];
    var id = bp.main.id;
    if (id === "obby") base = ["StageUpdate", "CheckpointReached"];
    if (id === "tycoon") base = ["BuyDropper", "CollectCash", "ClaimPlot"];
    if (id === "simulator") base = ["HitOre", "Sell", "Rebirth"];
    if (id === "horror") base = ["Jumpscare", "BatteryUpdate"];
    if (id === "fps") base = ["Fire", "Hit", "Killfeed"];
    if (id === "td") base = ["PlaceTower", "Upgrade", "WaveStart"];
    if (id === "anime") base = ["Skill", "Hit", "CharacterSelect"];
    if (id === "rp") base = ["BuyHouse", "SetJob", "SpawnCar"];
    if (id === "mystery") base = ["AssignRole", "Kill", "RoundState"];
    if (id === "racing") base = ["Lap", "Finish", "StartRace"];
    if (id === "puzzle") base = ["TryCode", "DoorOpen"];
    return base;
  }

  // ---------------- أشياء خاصة بكل نوع ----------------
  function genreObjects(bp) {
    var id = bp.main.id;
    var rooms = bp.map.rooms;
    var L = [];
    function p(s) { L.push(s); }

    p("-- ===== أشياء " + bp.main.name + " =====");
    p("local function pad(name, pos, color, size)");
    p("\tlocal prt = Instance.new(\"Part\")");
    p("\tprt.Name = name");
    p("\tprt.Size = size or Vector3.new(8, 1, 8)");
    p("\tprt.Position = pos");
    p("\tprt.Color = color");
    p("\tprt.Material = Enum.Material.Neon");
    p("\tprt.Anchored = true");
    p("\tprt.Parent = mapFolder");
    p("\treturn prt");
    p("end");
    p("");

    if (id === "obby") {
      p("-- Checkpoints فكل غرفة");
      rooms.forEach(function (r, i) {
        if (i === 0) return;
        p("pad(\"Checkpoint" + i + "\", " + v3([r.x, 0.5, r.z]) + ", COL.accent, Vector3.new(10, 1, 10))");
      });
      p("");
      p("-- KillBricks فالممرات");
      bp.map.corridors.forEach(function (c, i) {
        if (i % 2 !== 0) return;
        if (c.axis === "x") p("pad(\"KillBrick" + i + "\", " + v3([(c.x1 + c.x2) / 2, 0.5, c.z]) + ", Color3.fromRGB(255, 60, 60), Vector3.new(6, 1, 6))");
        else p("pad(\"KillBrick" + i + "\", " + v3([c.x, 0.5, (c.z1 + c.z2) / 2]) + ", Color3.fromRGB(255, 60, 60), Vector3.new(6, 1, 6))");
      });
    } else if (id === "tycoon") {
      var r0 = rooms[0];
      p("-- بلاصة اللاعب: Dropper + Conveyor + Collector");
      p("local plot = Instance.new(\"Folder\")");
      p("plot.Name = \"Plot1\"");
      p("plot.Parent = mapFolder");
      p("local owner = Instance.new(\"ObjectValue\")");
      p("owner.Name = \"Owner\"");
      p("owner.Parent = plot");
      p("pad(\"Dropper\", " + v3([r0.x - 6, 8, r0.z]) + ", COL.accent, Vector3.new(4, 4, 4)).Parent = plot");
      p("local conv = Instance.new(\"Part\")");
      p("conv.Name = \"Conveyor\"");
      p("conv.Size = Vector3.new(4, 0.4, 24)");
      p("conv.Position = " + v3([r0.x - 6, 1, r0.z]) + "");
      p("conv.Anchored = true");
      p("conv.Color = Color3.fromRGB(60, 60, 70)");
      p("conv.Material = Enum.Material.DiamondPlate");
      p("conv.Parent = plot");
      p("pad(\"Collector\", " + v3([r0.x - 6, 0.6, r0.z + 13]) + ", Color3.fromRGB(80, 220, 120), Vector3.new(8, 1, 6)).Parent = plot");
      p("pad(\"Buy_Dropper1\", " + v3([r0.x + 8, 1, r0.z]) + ", COL.accent, Vector3.new(4, 4, 1)).Parent = plot");
      p("pad(\"Buy_Dropper2\", " + v3([r0.x + 8, 1, r0.z + 8]) + ", COL.accent, Vector3.new(4, 4, 1)).Parent = plot");
    } else if (id === "simulator") {
      p("-- حجرات فكل غرفة + بلاصة البيع");
      rooms.forEach(function (r, i) {
        p("for k = 1, 3 do");
        p("\tlocal ore = pad(\"Ore\", " + v3([r.x, 2, r.z]) + " + Vector3.new((k - 2) * 8, 0, " + n(6 + i * 2) + "), COL.accent, Vector3.new(5, 5, 5))");
        p("\tore.Material = Enum.Material.Slate");
        p("\tore:SetAttribute(\"HP\", 5)");
        p("\tore:SetAttribute(\"Value\", " + (5 + i * 5) + ")");
        p("end");
      });
      p("pad(\"SellPad\", " + v3([rooms[0].x, 0.5, rooms[0].z - 8]) + ", Color3.fromRGB(80, 220, 120), Vector3.new(10, 1, 10))");
      p("pad(\"RebirthPad\", " + v3([rooms[0].x + 10, 0.5, rooms[0].z - 8]) + ", Color3.fromRGB(255, 200, 60), Vector3.new(8, 1, 8))");
    } else if (id === "horror") {
      p("-- الوحش");
      p("local monster = Instance.new(\"Model\")");
      p("monster.Name = \"Monster\"");
      p("local body = Instance.new(\"Part\")");
      p("body.Name = \"Body\"");
      p("body.Size = Vector3.new(2.4, 4.4, 1.4)");
      p("body.Position = " + v3([rooms[rooms.length - 1].x, 2.5, rooms[rooms.length - 1].z]) + "");
      p("body.Color = Color3.fromRGB(20, 20, 25)");
      p("body.Anchored = false");
      p("body.Parent = monster");
      p("local hum = Instance.new(\"Humanoid\")");
      p("hum.Parent = monster");
      p("monster.PrimaryPart = body");
      p("monster.Parent = mapFolder");
      p("pad(\"Battery\", " + v3([rooms[1] ? rooms[1].x : 0, 1, rooms[1] ? rooms[1].z : 0]) + ", Color3.fromRGB(120, 220, 255), Vector3.new(2, 2, 2))");
    } else if (id === "fps") {
      p("-- قاعدتين + غطاء");
      var first = rooms[0], last = rooms[rooms.length - 1];
      p("local redSpawn = Instance.new(\"SpawnLocation\")");
      p("redSpawn.Name = \"RedSpawn\"");
      p("redSpawn.Size = Vector3.new(8, 1, 8)");
      p("redSpawn.Position = " + v3([first.x, 0.5, first.z]) + "");
      p("redSpawn.Color = Color3.fromRGB(200, 60, 60)");
      p("redSpawn.Anchored = true");
      p("redSpawn.Parent = mapFolder");
      p("local blueSpawn = Instance.new(\"SpawnLocation\")");
      p("blueSpawn.Name = \"BlueSpawn\"");
      p("blueSpawn.Size = Vector3.new(8, 1, 8)");
      p("blueSpawn.Position = " + v3([last.x, 0.5, last.z]) + "");
      p("blueSpawn.Color = Color3.fromRGB(60, 120, 220)");
      p("blueSpawn.Anchored = true");
      p("blueSpawn.Parent = mapFolder");
      p("for i, r in ipairs(MAP.rooms) do");
      p("\tfor k = 1, 3 do");
      p("\t\tlocal c = Instance.new(\"Part\")");
      p("\t\tc.Name = \"Cover\"");
      p("\t\tc.Size = Vector3.new(4, 4, 4)");
      p("\t\tc.Position = Vector3.new(r.x + (k - 2) * 9, 2, r.z + 7)");
      p("\t\tc.Color = COL.wall");
      p("\t\tc.Material = Enum.Material.Concrete");
      p("\t\tc.Anchored = true");
      p("\t\tc.Parent = mapFolder");
      p("\tend");
      p("end");
    } else if (id === "td") {
      p("-- الطريق، القاعدة، وبلاصات الأبراج");
      p("local path = Instance.new(\"Folder\")");
      p("path.Name = \"Path\"");
      p("path.Parent = mapFolder");
      p("for i, r in ipairs(MAP.rooms) do");
      p("\tlocal wp = pad(\"Waypoint\", Vector3.new(r.x, 0.5, r.z), COL.accent, Vector3.new(6, 1, 6))");
      p("\twp.Parent = path");
      p("\twp:SetAttribute(\"Order\", i)");
      p("end");
      p("local base = pad(\"Base\", " + v3([rooms[rooms.length - 1].x, 0.5, rooms[rooms.length - 1].z]) + ", Color3.fromRGB(255, 90, 90), Vector3.new(14, 1, 14))");
      p("base:SetAttribute(\"Health\", 100)");
      p("for i, r in ipairs(MAP.rooms) do");
      p("\tfor k = 1, 4 do");
      p("\t\tlocal slot = pad(\"TowerSlot\", Vector3.new(r.x + (k - 2.5) * 7, 0.5, r.z - 6), COL.accent, Vector3.new(5, 1, 5))");
      p("\t\tslot.Transparency = 0.5");
      p("\tend");
      p("end");
    } else if (id === "anime") {
      p("-- ساحة القتال");
      p("local arena = Instance.new(\"Part\")");
      p("arena.Name = \"Arena\"");
      p("arena.Size = Vector3.new(120, 2, 120)");
      p("arena.Position = " + v3([rooms[0].x, -1, rooms[0].z]) + "");
      p("arena.Color = COL.floor");
      p("arena.Material = MAT.floor");
      p("arena.Anchored = true");
      p("arena.Parent = mapFolder");
      p("for i = 1, 6 do");
      p("\tlocal p2 = Instance.new(\"Part\")");
      p("\tp2.Name = \"Pillar\"");
      p("\tp2.Size = Vector3.new(3, 16, 3)");
      p("\tp2.Position = Vector3.new(" + n(rooms[0].x) + " + math.cos(i) * 30, 8, " + n(rooms[0].z) + " + math.sin(i) * 30)");
      p("\tp2.Color = COL.wall");
      p("\tp2.Material = MAT.wall");
      p("\tp2.Anchored = true");
      p("\tp2.Parent = mapFolder");
      p("end");
    } else if (id === "rp") {
      p("-- بيوت + وظائف");
      rooms.forEach(function (r, i) {
        p("pad(\"HouseDoor\", " + v3([r.x, 4, r.z]) + ", Color3.fromRGB(150, 100, 60), Vector3.new(4, 8, 1))");
        if (i === 0) {
          p("pad(\"Job_Doctor\", " + v3([r.x + 10, 0.5, r.z]) + ", Color3.fromRGB(80, 180, 255), Vector3.new(6, 1, 6))");
          p("pad(\"Job_Police\", " + v3([r.x - 10, 0.5, r.z]) + ", Color3.fromRGB(80, 120, 255), Vector3.new(6, 1, 6))");
          p("pad(\"Job_Cashier\", " + v3([r.x, 0.5, r.z + 12]) + ", Color3.fromRGB(255, 200, 80), Vector3.new(6, 1, 6))");
        }
      });
    } else if (id === "mystery") {
      p("-- سكين للقاتل");
      p("local knife = pad(\"Knife\", " + v3([rooms[0].x + 6, 1, rooms[0].z]) + ", Color3.fromRGB(220, 220, 230), Vector3.new(1, 4, 0.4))");
      p("knife.Material = Enum.Material.Metal");
      p("knife.CanCollide = false");
      p("knife.Transparency = 1");
    } else if (id === "racing") {
      p("-- حلبة: checkpoints على شكل دايرة");
      p("for i = 1, 8 do");
      p("\tlocal ang = (i / 8) * math.pi * 2");
      p("\tpad(\"Checkpoint\" .. i, Vector3.new(" + n(rooms[0].x) + " + math.cos(ang) * 70, 0.5, " + n(rooms[0].z) + " + math.sin(ang) * 70), COL.accent, Vector3.new(12, 1, 12))");
      p("end");
    } else if (id === "puzzle") {
      p("-- أقفال وأدلة");
      p("pad(\"Lock_1234\", " + v3([rooms[0].x + 12, 4, rooms[0].z]) + ", Color3.fromRGB(200, 90, 90), Vector3.new(3, 6, 1))");
      p("if MAP.rooms[2] then");
      p("\tpad(\"Lock_4321\", Vector3.new(MAP.rooms[2].x + 12, 4, MAP.rooms[2].z), Color3.fromRGB(200, 90, 90), Vector3.new(3, 6, 1))");
      p("end");
      p("pad(\"Clue\", " + v3([rooms[0].x - 8, 1, rooms[0].z + 6]) + ", Color3.fromRGB(255, 240, 150), Vector3.new(2, 0.4, 3))");
    } else {
      p("-- پروپس عامة: البناء كيخلي الغرف والممرات جاهزة");
    }
    return L.join("\n");
  }

  return { build: build, pickGenres: pickGenres, STYLES: STYLES };
})();
