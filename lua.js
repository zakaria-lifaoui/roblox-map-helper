// مولّد سكريبت Lua واحد كيبني الماب كامل
window.LUA = (function () {
  function n(x) { return String(Math.round(x * 100) / 100); }
  function v3(a) { return "Vector3.new(" + a.map(n).join(", ") + ")"; }
  function rgb(a) { return "Color3.fromRGB(" + a.join(", ") + ")"; }
  function clean(s) { return String(s || "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").slice(0, 70); }

  function build(map) {
    var a = map.arch;
    var L = [];
    function p(s) { L.push(s); }

    p("-- ============================================================");
    p("-- " + map.name + " · ماب كامل (" + map.sizeLabel + ")");
    p("-- الفكرة: " + clean(map.idea || map.name));
    p("-- مولّد من «مساعد المابات» · حطو فـServerScriptService كـ Script");
    p("-- من بعد دير Play: كلشي كيتبنى بوحدو");
    p("-- ============================================================");
    p("");
    p("local Lighting = game:GetService(\"Lighting\")");
    p("local Players = game:GetService(\"Players\")");
    p("");
    p("-- ===== الجو والإضاءة =====");
    p("Lighting.Brightness = " + n(a.light2.brightness));
    p("Lighting.ClockTime = " + n(a.light2.clock));
    p("Lighting.Ambient = " + rgb(a.light2.ambient));
    p("Lighting.OutdoorAmbient = " + rgb(a.light2.ambient));
    p("Lighting.GlobalShadows = true");
    p("Lighting.FogColor = " + rgb(a.light2.fog));
    p("Lighting.FogStart = " + n(a.light2.fogStart));
    p("Lighting.FogEnd = " + n(a.light2.fogEnd));
    p("");
    p("-- ===== الألوان والمواد =====");
    p("local COL = {");
    p("\twall = " + rgb(a.wall) + ",");
    p("\tfloor = " + rgb(a.floor) + ",");
    p("\tceil = " + rgb(a.ceil) + ",");
    p("\taccent = " + rgb(a.accent) + ",");
    p("\tlight = " + rgb(a.light) + ",");
    p("\tkey = Color3.fromRGB(255, 220, 0)");
    p("}");
    p("local MAT = {");
    p("\twall = Enum.Material." + a.matWall + ",");
    p("\tfloor = Enum.Material." + a.matFloor + ",");
    p("\tprop = Enum.Material." + a.matProp + ",");
    p("\taccent = Enum.Material." + a.matAccent);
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
    p(BUILDER);
    return L.join("\n");
  }

  // الجزء الثابت: كيبني كلشي من MAP
  var BUILDER = [
    "-- ===== أدوات البناء =====",
    "local WALL_T = 1",
    "",
    "local function part(name, size, pos, color, mat, parent)",
    "\tlocal prt = Instance.new(\"Part\")",
    "\tprt.Name = name",
    "\tprt.Size = size",
    "\tprt.Position = pos",
    "\tprt.Color = color",
    "\tprt.Material = mat",
    "\tprt.Anchored = true",
    "\tprt.Parent = parent or workspace",
    "\treturn prt",
    "end",
    "",
    "-- الفراغات فحيط الغرفة (فين كيدخل الممر)",
    "local function gapsFor(r, side)",
    "\tlocal g = {}",
    "\tfor _, c in ipairs(MAP.corridors) do",
    "\t\tif side == \"+x\" or side == \"-x\" then",
    "\t\t\tif c.axis == \"x\" and math.abs(c.z - r.z) < 2 then",
    "\t\t\t\tlocal edge = (side == \"+x\") and (r.x + r.w / 2) or (r.x - r.w / 2)",
    "\t\t\t\tif math.abs(c.x1 - edge) < 2 or math.abs(c.x2 - edge) < 2 then",
    "\t\t\t\t\ttable.insert(g, c.z - r.z)",
    "\t\t\t\tend",
    "\t\t\tend",
    "\t\telse",
    "\t\t\tif c.axis == \"z\" and math.abs(c.x - r.x) < 2 then",
    "\t\t\t\tlocal edge = (side == \"+z\") and (r.z + r.d / 2) or (r.z - r.d / 2)",
    "\t\t\t\tif math.abs(c.z1 - edge) < 2 or math.abs(c.z2 - edge) < 2 then",
    "\t\t\t\t\ttable.insert(g, c.x - r.x)",
    "\t\t\t\tend",
    "\t\t\tend",
    "\t\tend",
    "\tend",
    "\treturn g",
    "end",
    "",
    "local function buildWall(r, side, offsets, idx)",
    "\tlocal horiz = (side == \"-z\" or side == \"+z\")",
    "\tlocal len = horiz and r.w or r.d",
    "\tlocal center = horiz and r.x or r.z",
    "\tlocal fixed = horiz and (r.z + ((side == \"+z\") and (r.d / 2 + WALL_T / 2) or -(r.d / 2 + WALL_T / 2)))",
    "\t\tor (r.x + ((side == \"+x\") and (r.w / 2 + WALL_T / 2) or -(r.w / 2 + WALL_T / 2)))",
    "",
    "\tlocal gaps = {}",
    "\tfor _, off in ipairs(offsets) do",
    "\t\ttable.insert(gaps, {c = center + off, w = MAP.corridorW})",
    "\tend",
    "\ttable.sort(gaps, function(a, b) return a.c < b.c end)",
    "",
    "\tlocal function seg(a0, a1)",
    "\t\tlocal l = a1 - a0",
    "\t\tif l <= 0.1 then return end",
    "\t\tlocal mid = (a0 + a1) / 2",
    "\t\tif horiz then",
    "\t\t\tpart(\"Wall_\" .. idx, Vector3.new(l, r.h, WALL_T), Vector3.new(mid, r.h / 2, fixed), COL.wall, MAT.wall)",
    "\t\telse",
    "\t\t\tpart(\"Wall_\" .. idx, Vector3.new(WALL_T, r.h, l), Vector3.new(fixed, r.h / 2, mid), COL.wall, MAT.wall)",
    "\t\tend",
    "\tend",
    "",
    "\tlocal start = center - len / 2",
    "\tlocal cursor = start",
    "\tfor _, g in ipairs(gaps) do",
    "\t\tlocal s0 = g.c - g.w / 2",
    "\t\tlocal s1 = g.c + g.w / 2",
    "\t\tif s0 > cursor then seg(cursor, s0) end",
    "\t\tlocal lh = r.h - MAP.gapH",
    "\t\tif lh > 0 then",
    "\t\t\tif horiz then",
    "\t\t\t\tpart(\"Lintel_\" .. idx, Vector3.new(g.w, lh, WALL_T), Vector3.new(g.c, MAP.gapH + lh / 2, fixed), COL.wall, MAT.wall)",
    "\t\t\telse",
    "\t\t\t\tpart(\"Lintel_\" .. idx, Vector3.new(WALL_T, lh, g.w), Vector3.new(fixed, MAP.gapH + lh / 2, g.c), COL.wall, MAT.wall)",
    "\t\t\tend",
    "\t\tend",
    "\t\tcursor = s1",
    "\tend",
    "\tif cursor < start + len then seg(cursor, start + len) end",
    "end",
    "",
    "local function buildRoom(r, idx)",
    "\tpart(\"Floor_\" .. idx, Vector3.new(r.w, 1, r.d), Vector3.new(r.x, -0.5, r.z), COL.floor, MAT.floor)",
    "\tpart(\"Ceiling_\" .. idx, Vector3.new(r.w, 1, r.d), Vector3.new(r.x, r.h + 0.5, r.z), COL.ceil, MAT.wall)",
    "\tbuildWall(r, \"-z\", gapsFor(r, \"-z\"), idx)",
    "\tbuildWall(r, \"+z\", gapsFor(r, \"+z\"), idx)",
    "\tbuildWall(r, \"-x\", gapsFor(r, \"-x\"), idx)",
    "\tbuildWall(r, \"+x\", gapsFor(r, \"+x\"), idx)",
    "",
    "\t-- ضو فوسط الغرفة",
    "\tlocal lamp = part(\"Lamp_\" .. idx, Vector3.new(1.6, 1.6, 1.6), Vector3.new(r.x, r.h - 1.5, r.z), COL.light, Enum.Material.Neon)",
    "\tlamp.Shape = Enum.PartType.Ball",
    "\tlocal light = Instance.new(\"PointLight\")",
    "\tlight.Color = COL.light",
    "\tlight.Range = math.max(r.w, r.d) * 1.4",
    "\tlight.Brightness = 1.6",
    "\tlight.Shadows = true",
    "\tlight.Parent = lamp",
    "end",
    "",
    "local voids = {}",
    "",
    "local function buildCorridor(c, idx)",
    "\tlocal len, mid",
    "\tif c.axis == \"x\" then len = c.x2 - c.x1; mid = (c.x1 + c.x2) / 2",
    "\telse len = c.z2 - c.z1; mid = (c.z1 + c.z2) / 2 end",
    "",
    "\tif not c.pit then",
    "\t\tif c.axis == \"x\" then",
    "\t\t\tpart(\"CorridorFloor_\" .. idx, Vector3.new(len, 1, c.w), Vector3.new(mid, -0.5, c.z), COL.floor, MAT.floor)",
    "\t\telse",
    "\t\t\tpart(\"CorridorFloor_\" .. idx, Vector3.new(c.w, 1, len), Vector3.new(c.x, -0.5, mid), COL.floor, MAT.floor)",
    "\t\tend",
    "\tend",
    "",
    "\tif c.axis == \"x\" then",
    "\t\tpart(\"CorridorCeil_\" .. idx, Vector3.new(len, 1, c.w), Vector3.new(mid, c.h + 0.5, c.z), COL.ceil, MAT.wall)",
    "\t\tpart(\"CorridorWall_\" .. idx, Vector3.new(len, c.h, 1), Vector3.new(mid, c.h / 2, c.z - c.w / 2 - 0.5), COL.wall, MAT.wall)",
    "\t\tpart(\"CorridorWall_\" .. idx, Vector3.new(len, c.h, 1), Vector3.new(mid, c.h / 2, c.z + c.w / 2 + 0.5), COL.wall, MAT.wall)",
    "\telse",
    "\t\tpart(\"CorridorCeil_\" .. idx, Vector3.new(c.w, 1, len), Vector3.new(c.x, c.h + 0.5, mid), COL.ceil, MAT.wall)",
    "\t\tpart(\"CorridorWall_\" .. idx, Vector3.new(1, c.h, len), Vector3.new(c.x - c.w / 2 - 0.5, c.h / 2, mid), COL.wall, MAT.wall)",
    "\t\tpart(\"CorridorWall_\" .. idx, Vector3.new(1, c.h, len), Vector3.new(c.x + c.w / 2 + 0.5, c.h / 2, mid), COL.wall, MAT.wall)",
    "\tend",
    "",
    "\tif c.pit then",
    "\t\tlocal count = math.max(2, math.floor(len / 11))",
    "\t\tfor k = 1, count do",
    "\t\t\tlocal t = k / (count + 1)",
    "\t\t\tlocal px = (c.axis == \"x\") and (c.x1 + len * t) or c.x",
    "\t\t\tlocal pz = (c.axis == \"z\") and (c.z1 + len * t) or c.z",
    "\t\t\tpart(\"Platform_\" .. idx .. \"_\" .. k, Vector3.new(6, 1, 6), Vector3.new(px, 0, pz), COL.accent, MAT.accent)",
    "\t\tend",
    "\t\t-- أرضية الموت",
    "\t\tlocal void",
    "\t\tif c.axis == \"x\" then",
    "\t\t\tvoid = part(\"Void_\" .. idx, Vector3.new(len, 1, c.w), Vector3.new(mid, -60, c.z), COL.floor, MAT.floor)",
    "\t\telse",
    "\t\t\tvoid = part(\"Void_\" .. idx, Vector3.new(c.w, 1, len), Vector3.new(c.x, -60, mid), COL.floor, MAT.floor)",
    "\t\tend",
    "\t\tvoid.Transparency = 1",
    "\t\tvoid.CanCollide = false",
    "\t\ttable.insert(voids, void)",
    "\tend",
    "end",
    "",
    "local function buildProp(kind, x, z, r, i)",
    "\tlocal y0 = 0",
    "\tif kind == \"pillar\" then",
    "\t\tpart(\"Pillar_\" .. i, Vector3.new(2, r.h, 2), Vector3.new(x, r.h / 2, z), COL.wall, MAT.prop)",
    "\telseif kind == \"crate\" then",
    "\t\tpart(\"Crate_\" .. i, Vector3.new(3, 3, 3), Vector3.new(x, 1.5, z), COL.accent, MAT.prop)",
    "\telseif kind == \"barrel\" then",
    "\t\tlocal b = part(\"Barrel_\" .. i, Vector3.new(2.4, 3, 2.4), Vector3.new(x, 1.5, z), COL.accent, MAT.prop)",
    "\t\tb.Shape = Enum.PartType.Cylinder",
    "\t\tb.CFrame = CFrame.new(x, 1.5, z) * CFrame.Angles(0, 0, math.rad(90))",
    "\telseif kind == \"torch\" then",
    "\t\tpart(\"Torch_\" .. i, Vector3.new(0.6, 2.2, 0.6), Vector3.new(x, 2.4, z), COL.prop or COL.wall, MAT.prop)",
    "\t\tlocal flame = part(\"Flame_\" .. i, Vector3.new(0.9, 0.9, 0.9), Vector3.new(x, 3.7, z), COL.light, Enum.Material.Neon)",
    "\t\tflame.Shape = Enum.PartType.Ball",
    "\t\tlocal fl = Instance.new(\"PointLight\")",
    "\t\tfl.Color = COL.light",
    "\t\tfl.Range = 18",
    "\t\tfl.Brightness = 2",
    "\t\tfl.Parent = flame",
    "\telseif kind == \"tree\" then",
    "\t\tlocal trunk = part(\"Trunk_\" .. i, Vector3.new(2, 12, 2), Vector3.new(x, 6, z), Color3.fromRGB(90, 66, 44), Enum.Material.Wood)",
    "\t\ttrunk.Shape = Enum.PartType.Cylinder",
    "\t\ttrunk.CFrame = CFrame.new(x, 6, z) * CFrame.Angles(0, 0, math.rad(90))",
    "\t\tpart(\"Leaves_\" .. i, Vector3.new(9, 7, 9), Vector3.new(x, 14, z), COL.accent, Enum.Material.LeafyGrass)",
    "\telseif kind == \"rock\" then",
    "\t\tpart(\"Rock_\" .. i, Vector3.new(3.5, 2.4, 3.2), Vector3.new(x, 1.2, z), COL.wall, Enum.Material.Rock)",
    "\telseif kind == \"statue\" then",
    "\t\tpart(\"Statue_\" .. i, Vector3.new(2, 5, 2), Vector3.new(x, 2.5, z), COL.wall, MAT.prop)",
    "\t\tlocal head = part(\"StatueHead_\" .. i, Vector3.new(1.6, 1.6, 1.6), Vector3.new(x, 5.8, z), COL.wall, MAT.prop)",
    "\t\thead.Shape = Enum.PartType.Ball",
    "\telseif kind == \"desk\" then",
    "\t\tpart(\"Desk_\" .. i, Vector3.new(4.5, 0.4, 2.2), Vector3.new(x, 2.4, z), COL.accent, MAT.prop)",
    "\t\tpart(\"DeskLeg_\" .. i, Vector3.new(3.6, 2.2, 0.4), Vector3.new(x, 1.1, z), COL.wall, MAT.prop)",
    "\telseif kind == \"bed\" then",
    "\t\tpart(\"Bed_\" .. i, Vector3.new(2.6, 0.7, 5), Vector3.new(x, 1.2, z), COL.accent, Enum.Material.Fabric)",
    "\t\tpart(\"Pillow_\" .. i, Vector3.new(2, 0.4, 1.2), Vector3.new(x, 1.7, z - 1.7), Color3.fromRGB(240, 240, 245), Enum.Material.Fabric)",
    "\telseif kind == \"console\" then",
    "\t\tpart(\"Console_\" .. i, Vector3.new(3.4, 1, 2), Vector3.new(x, 1.2, z), COL.wall, MAT.prop)",
    "\t\tpart(\"Screen_\" .. i, Vector3.new(3, 1.6, 0.2), Vector3.new(x, 2.6, z - 0.9), COL.accent, Enum.Material.Neon)",
    "\telseif kind == \"pipe\" then",
    "\t\tlocal pipe = part(\"Pipe_\" .. i, Vector3.new(1.8, 16, 1.8), Vector3.new(x, r.h - 2, z), COL.wall, MAT.prop)",
    "\t\tpipe.Shape = Enum.PartType.Cylinder",
    "\t\tpipe.CFrame = CFrame.new(x, r.h - 2, z) * CFrame.Angles(0, math.rad(90), 0)",
    "\telseif kind == \"bars\" then",
    "\t\tfor b = 1, 4 do",
    "\t\t\tpart(\"Bar_\" .. i .. \"_\" .. b, Vector3.new(0.35, 5, 0.35), Vector3.new(x + (b - 2.5) * 1.1, 2.5, z), Color3.fromRGB(120, 124, 130), Enum.Material.Metal)",
    "\t\tend",
    "\telseif kind == \"lamp\" then",
    "\t\tlocal lp = part(\"LampProp_\" .. i, Vector3.new(1.4, 1.4, 1.4), Vector3.new(x, r.h - 1.2, z), COL.light, Enum.Material.Neon)",
    "\t\tlp.Shape = Enum.PartType.Ball",
    "\t\tlocal li = Instance.new(\"PointLight\")",
    "\t\tli.Color = COL.light",
    "\t\tli.Range = 26",
    "\t\tli.Brightness = 1.8",
    "\t\tli.Parent = lp",
    "\tend",
    "end",
    "",
    "-- ===== البناء =====",
    "for i, r in ipairs(MAP.rooms) do",
    "\tbuildRoom(r, i)",
    "end",
    "for i, c in ipairs(MAP.corridors) do",
    "\tbuildCorridor(c, i)",
    "end",
    "for i, pr in ipairs(MAP.props) do",
    "\tlocal r = MAP.rooms[pr.room] or MAP.rooms[1]",
    "\tbuildProp(pr.kind, pr.x, pr.z, r, i)",
    "end",
    "",
    "-- ===== الأبواب =====\n",
    "local doorParts = {}",
    "for i, d in ipairs(MAP.doors) do",
    "\tlocal size, pos",
    "\tif d.axis == \"x\" then",
    "\t\tsize = Vector3.new(0.8, d.h, d.w)",
    "\telse",
    "\t\tsize = Vector3.new(d.w, d.h, 0.8)",
    "\tend",
    "\tpos = Vector3.new(d.x, d.h / 2, d.z)",
    "\tlocal dp = part(\"Door_\" .. i, size, pos, COL.accent, Enum.Material.Metal)",
    "\tdp.CanCollide = true",
    "\tdoorParts[i] = dp",
    "end",
    "",
    "-- ===== المفاتيح =====\n",
    "local keyParts = {}",
    "for i, k in ipairs(MAP.keys) do",
    "\tlocal kp = part(\"Key_\" .. i, Vector3.new(1.6, 1.6, 0.5), Vector3.new(k.x, k.y, k.z), COL.key, Enum.Material.Neon)",
    "\tkp.CanCollide = false",
    "\tkp.CanTouch = true",
    "\tlocal kl = Instance.new(\"PointLight\")",
    "\tkl.Color = COL.key",
    "\tkl.Range = 12",
    "\tkl.Brightness = 2",
    "\tkl.Parent = kp",
    "\tkeyParts[i] = kp",
    "end",
    "",
    "-- المفتاح كيفتح الباب ديالو",
    "for i, k in ipairs(MAP.keys) do",
    "\tlocal kp = keyParts[i]",
    "\tlocal dp = doorParts[k.door]",
    "\tif kp and dp then",
    "\t\tlocal opened = false",
    "\t\tkp.Touched:Connect(function(hit)",
    "\t\t\tif opened then return end",
    "\t\t\tif not hit.Parent:FindFirstChildOfClass(\"Humanoid\") then return end",
    "\t\t\topened = true",
    "\t\t\tkp:Destroy()",
    "\t\t\tfor t = 1, 10 do",
    "\t\t\t\tdp.Transparency = t / 10",
    "\t\t\t\ttask.wait(0.03)",
    "\t\t\tend",
    "\t\t\tdp.Transparency = 1",
    "\t\t\tdp.CanCollide = false",
    "\t\tend)",
    "\tend",
    "end",
    "",
    "-- ===== الموت فالحفرة =====",
    "for _, v in ipairs(voids) do",
    "\tv.Touched:Connect(function(hit)",
    "\t\tlocal hum = hit.Parent:FindFirstChildOfClass(\"Humanoid\")",
    "\t\tif hum then hum.Health = 0 end",
    "\tend)",
    "end",
    "",
    "-- ===== السبون =====\n",
    "local first = MAP.rooms[1]",
    "local spawn = Instance.new(\"SpawnLocation\")",
    "spawn.Name = \"MapSpawn\"",
    "spawn.Size = Vector3.new(6, 1, 6)",
    "spawn.Position = Vector3.new(first.x, 0.5, first.z)",
    "spawn.Anchored = true",
    "spawn.Transparency = 1",
    "spawn.Neutral = true",
    "spawn.Parent = workspace",
    "",
    "-- ===== النهاية =====\n",
    "local finishPad = part(\"Finish\", Vector3.new(8, 1, 8), Vector3.new(MAP.finish.x, 0.5, MAP.finish.z), COL.accent, Enum.Material.Neon)",
    "finishPad.CanCollide = false",
    "local finished = {}",
    "finishPad.Touched:Connect(function(hit)",
    "\tlocal char = hit.Parent",
    "\tlocal hum = char:FindFirstChildOfClass(\"Humanoid\")",
    "\tif not hum then return end",
    "\tlocal plr = Players:GetPlayerFromCharacter(char)",
    "\tif not plr or finished[plr] then return end",
    "\tfinished[plr] = true",
    "\tlocal billboard = Instance.new(\"BillboardGui\")",
    "\tbillboard.Size = UDim2.fromOffset(280, 90)",
    "\tbillboard.StudsOffset = Vector3.new(0, 8, 0)",
    "\tbillboard.AlwaysOnTop = true",
    "\tbillboard.Parent = finishPad",
    "\tlocal label = Instance.new(\"TextLabel\")",
    "\tlabel.Size = UDim2.fromScale(1, 1)",
    "\tlabel.BackgroundTransparency = 1",
    "\tlabel.Font = Enum.Font.GothamBold",
    "\tlabel.TextScaled = true",
    "\tlabel.TextColor3 = Color3.fromRGB(120, 255, 180)",
    "\tlabel.Text = \"خلصتي الماب ✓\"",
    "\tlabel.Parent = billboard",
    "\ttask.wait(3)",
    "\tbillboard:Destroy()",
    "\tchar:PivotTo(CFrame.new(first.x, 3, first.z))",
    "\tfinished[plr] = nil",
    "end)",
    "",
    "print(\"" + "" + "الماب تبنى: \" .. #MAP.rooms .. \" غرفة، \" .. #MAP.doors .. \" باب\")"
  ].join("\n");

  return { build: build };
})();
