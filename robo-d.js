var RG = window.RG;
// RoBuilder AI — Murder Mystery، سباق، ألغاز، وhybrid
RG.register({
  id: "mystery", name: "Murder Mystery", en: "Murder Mystery", icon: "🔪",
  kw: ["murder", "mystery", "قاتل", "جريمة", "تحقيق", "خيانة", "اجتماعي", "roles", "impostor", "among"],
  titles: ["القاتل الخفي", "من القاتل؟", "ليل المدينة"],
  loop: [
    "كل جولة كتوزع الأدوار بالسر: قاتل، شريف، أبرياء",
    "الأبرياء كيدورو على أدلة ويكملو المهام",
    "القاتل كيقتل بلا ما يشوفوه",
    "الشريف عندو سلاح وكيقدر يقتل — ولكن إلا غلط كيخسر",
    "الجولة كتسالي بالوقت ولا ملي كيبقى دور واحد"
  ],
  mechanics: [
    { n: "Role Assignment", h: "توزيع سري فبداية الجولة" },
    { n: "Sheriff Gun", h: "سلاح للشريف فقط" },
    { n: "Dead Body", h: "جثة كتظهر ومكتوب شكون مات" },
    { n: "Round Loop", h: "جولات مع وقت" },
    { n: "Spectator", h: "الميت كيشوف بلا ما يشارك" }
  ],
  progression: "Coins على كل جولة، كتشري بيهم Skins وأدوات.",
  winLose: "الأبرياء كيفوزو إلا بقاو ولا قتلو القاتل. القاتل كيفوز إلا قتل الجميع.",
  zones: [
    { n: "اللوبي", s: "30×30", c: "الانتظار وتوزيع الأدوار" },
    { n: "الماب", s: "120×120", c: "غرف وممرات وأدلة" },
    { n: "منصة النتيجة", s: "20×20", c: "شكون فاز" }
  ],
  explorer: [
    { p: "Workspace/Map", k: "Folder", d: "الماب" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "AssignRole، Kill، RoundState" },
    { p: "ServerScriptService/MysteryServer", k: "Script", d: "الأدوار والجولات" },
    { p: "StarterGui/MysteryHud", k: "ScreenGui", d: "الدور + الوقت" },
    { p: "ServerStorage/Roles", k: "Folder", d: "بيانات الأدوار" }
  ],
  lighting: { brightness: 0.6, clock: 0, ambient: [24, 22, 34], fog: [18, 16, 26], fogStart: 20, fogEnd: 200 },
  gui: [
    { n: "MysteryHud", w: "StarterGui", d: "الدور ديالك + الوقت" },
    { n: "RoleReveal", w: "StarterGui", d: "شاشة كتوري الدور" }
  ],
  passes: [
    { n: "VIP Skin", p: 199, d: "شكل خاص" },
    { n: "2x Coins", p: 149, d: "مضاعف" },
    { n: "Trail", p: 99, d: "أثر" }
  ],
  products: [
    { n: "500 Coins", p: 49, d: "عملات" },
    { n: "Skip Round", p: 25, d: "كيتخطى جولة" }
  ],
  toolbox: ["murder mystery", "knife", "dark map", "role", "dead body"],
  scripts: [
    {
      id: "mystery_roles", title: "توزيع الأدوار", file: "ServerScriptService/Roles.server.lua",
      place: "ServerScriptService", desc: "كيوزع قاتل واحد وشريف واحد على اللاعبين، وكيوري لكل واحد دورو.",
      code: `-- توزيع الأدوار
local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")

local remotes = RS:FindFirstChild("Remotes")
if not remotes then
	remotes = Instance.new("Folder")
	remotes.Name = "Remotes"
	remotes.Parent = RS
end
local assign = remotes:FindFirstChild("AssignRole")
if not assign then
	assign = Instance.new("RemoteEvent")
	assign.Name = "AssignRole"
	assign.Parent = remotes
end

local function assignRoles()
	local list = Players:GetPlayers()
	if #list < 2 then return end

	for i = #list, 2, -1 do
		local j = math.random(i)
		list[i], list[j] = list[j], list[i]
	end

	for idx, plr in ipairs(list) do
		local role = "Innocent"
		if idx == 1 then role = "Murderer" elseif idx == 2 then role = "Sheriff" end

		local tag = plr:FindFirstChild("Role")
		if not tag then
			tag = Instance.new("StringValue")
			tag.Name = "Role"
			tag.Parent = plr
		end
		tag.Value = role
		assign:FireClient(plr, role)
	end
end

task.spawn(function()
	while true do
		task.wait(20)
		assignRoles()
		task.wait(120)
	end
end)`
    },
    {
      id: "mystery_kill", title: "القتل والكشف", file: "ServerScriptService/KillServer.server.lua",
      place: "ServerScriptService", desc: "غير القاتل كيقدر يقتل، وكيتسجل شكون مات باش اللعبة تعرف شكون فاز.",
      code: `-- القتل
local Players = game:GetService("Players")

local alive = {}

local function refresh()
	alive = {}
	for _, plr in ipairs(Players:GetPlayers()) do
		local char = plr.Character
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if hum and hum.Health > 0 then alive[plr] = true end
	end
end

Players.PlayerAdded:Connect(function(plr)
	plr.CharacterAdded:Connect(function(char)
		local hum = char:WaitForChild("Humanoid")
		hum.Died:Connect(function()
			refresh()
			local remaining = 0
			local murdererLeft = false
			for p in pairs(alive) do
				remaining = remaining + 1
				local tag = p:FindFirstChild("Role")
				if tag and tag.Value == "Murderer" then murdererLeft = true end
			end
			if remaining > 0 and not murdererLeft then
				print("الأبرياء فازو")
			elseif remaining <= 1 then
				print("القاتل فاز")
			end
		end)
	end)
end)

-- ضربة القتل: Part سميتها Knife كتقتل ملي يقيسها القاتل
for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and obj.Name == "Knife" then
		obj.Touched:Connect(function(hit)
			local victim = Players:GetPlayerFromCharacter(hit.Parent)
			if not victim then return end
			local tag = victim:FindFirstChild("Role")
			if not tag or tag.Value ~= "Innocent" then return end
			local hum = hit.Parent:FindFirstChildOfClass("Humanoid")
			if hum then hum.Health = 0 end
		end)
	end
end`
    }
  ]
});

// ---------------- RACING ----------------
RG.register({
  id: "racing", name: "سباق / سيارات", en: "Racing", icon: "🏎️",
  kw: ["سباق", "سيارة", "سيارات", "racing", "race", "car", "drift", "دراجة", "لوبي"],
  titles: ["سباق الليل", "طريق الموت", "أسرع واحد"],
  loop: [
    "اللاعب كيختار سيارة من اللوبي",
    "السباق كيبدا بعد عد تنازلي",
    "كيدور على الحلبة ويكمل اللفات",
    "كل لفة كتسجل الوقت",
    "اللي كيوصل الأول كيفوز وياخد فلوس"
  ],
  mechanics: [
    { n: "Vehicle Seats", h: "VehicleSeat للسيارة" },
    { n: "Checkpoints", h: "Parts كتحسب اللفات" },
    { n: "Laps", h: "3 لفات" },
    { n: "Leaderboard", h: "أسرع وقت" },
    { n: "Countdown", h: "عد تنازلي قبل البداية" }
  ],
  progression: "سيارات كتفتح بالفلوس: بطيئة → سريعة → خارقة.",
  winLose: "أول واحد كيكمل 3 لفات كيفوز. الباقي كياخدو مشاركة.",
  zones: [
    { n: "اللوبي", s: "40×40", c: "اختيار السيارة" },
    { n: "الحلبة", s: "300×300", c: "الطريق + checkpoints" },
    { n: "خط النهاية", s: "30×30", c: "منصة الفوز" }
  ],
  explorer: [
    { p: "Workspace/Track", k: "Folder", d: "الطريق" },
    { p: "Workspace/Checkpoints", k: "Folder", d: "Checkpoint1..N" },
    { p: "Workspace/Cars", k: "Folder", d: "السيارات" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "Lap، Finish، StartRace" },
    { p: "ServerScriptService/RaceServer", k: "Script", d: "اللفات والفوز" },
    { p: "StarterGui/RaceHud", k: "ScreenGui", d: "اللفة + الوقت" }
  ],
  lighting: { brightness: 1.4, clock: 19, ambient: [60, 60, 80], fog: [50, 50, 70], fogStart: 150, fogEnd: 900 },
  gui: [
    { n: "RaceHud", w: "StarterGui", d: "اللفة، الوقت، الترتيب" },
    { n: "Countdown", w: "StarterGui", d: "3، 2، 1، انطلق" }
  ],
  passes: [
    { n: "سيارة VIP", p: 399, d: "سيارة خاصة" },
    { n: "2x فلوس", p: 199, d: "مضاعف" },
    { n: "ألوان خاصة", p: 99, d: "طلاء" }
  ],
  products: [
    { n: "1,000 فلوس", p: 99, d: "فلوس" },
    { n: "Boost", p: 49, d: "دفعة سرعة" }
  ],
  toolbox: ["race track", "vehicle seat", "car", "checkpoint", "ramp"],
  scripts: [
    {
      id: "racing_laps", title: "اللفات والفوز", file: "ServerScriptService/RaceServer.server.lua",
      place: "ServerScriptService", desc: "Checkpoints كتحسب اللفات، وملي اللاعب يكمل 3 لفات كيفوز.",
      code: `-- اللفات
local Players = game:GetService("Players")
local TOTAL_LAPS = 3

local progress = {}
local needed = 0
for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "^Checkpoint") then
		needed = needed + 1
	end
end

local function onCheckpoint(prt)
	prt.Touched:Connect(function(hit)
		local seat = hit.Parent
		local car = seat and seat.Parent
		local plr = nil
		if seat and seat:IsA("VehicleSeat") then
			plr = Players:GetPlayerFromCharacter(seat.Occupant and seat.Occupant.Parent)
			if not plr and seat.Occupant then
				plr = Players:GetPlayerFromCharacter(seat.Occupant.Parent)
			end
		end
		if not plr then return end

		local p = progress[plr]
		if not p then
			p = { laps = 0, cps = 0 }
			progress[plr] = p
		end
		p.cps = p.cps + 1
		if p.cps >= needed then
			p.cps = 0
			p.laps = p.laps + 1
			if p.laps >= TOTAL_LAPS then
				print(plr.Name .. " فاز!")
				p.laps = 0
			end
		end
	end)
end

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "^Checkpoint") then onCheckpoint(obj) end
end`
    }
  ]
});

// ---------------- PUZZLE / ESCAPE ----------------
RG.register({
  id: "puzzle", name: "ألغاز / هروب", en: "Puzzle & Escape", icon: "🧩",
  kw: ["لغز", "ألغاز", "هروب", "escape", "puzzle", "قفل", "كود", "غرفة مقفلة", "riddle"],
  titles: ["الغرفة المقفلة", "كود 4 أرقام", "الهروب الأخير"],
  loop: [
    "اللاعب كيبدا فغرفة مقفلة",
    "كيدور على أدلة وأرقام مخفية",
    "كيحط الكود فالقفل باش يفتح الباب",
    "كل غرفة فيها لغز أصعب",
    "كيخرج من الباب الأخير = فوز"
  ],
  mechanics: [
    { n: "Code Lock", h: "4 أرقام كتفتح الباب" },
    { n: "Clues", h: "Parts كتوري أرقام" },
    { n: "Keys", h: "مفاتيح للأبواب" },
    { n: "Timer", h: "وقت محدد للهروب" }
  ],
  progression: "كل غرفة فيها لغز مختلف: كود، ترتيب، ولا ألوان.",
  winLose: "الفوز: تخرج قبل الوقت. الخسارة: الوقت كيسالي.",
  zones: [
    { n: "الغرفة الأولى", s: "30×30", c: "لغز سهل + دليل" },
    { n: "الغرفة الثانية", s: "30×30", c: "كود + قفل" },
    { n: "المخرج", s: "20×20", c: "الباب الأخير" }
  ],
  explorer: [
    { p: "Workspace/Rooms", k: "Folder", d: "الغرف" },
    { p: "Workspace/Locks", k: "Folder", d: "الأقفال" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "TryCode، DoorOpen" },
    { p: "ServerScriptService/LockServer", k: "Script", d: "منطق الكود" },
    { p: "StarterGui/PuzzleHud", k: "ScreenGui", d: "الوقت + الكود" }
  ],
  lighting: { brightness: 0.9, clock: 0, ambient: [40, 38, 50], fog: [30, 28, 40], fogStart: 30, fogEnd: 250 },
  gui: [
    { n: "PuzzleHud", w: "StarterGui", d: "الوقت المتبقي" },
    { n: "CodePad", w: "StarterGui", d: "لوحة أرقام لإدخال الكود" }
  ],
  passes: [
    { n: "تلميح", p: 99, d: "تلميح لكل لغز" },
    { n: "وقت زايد", p: 149, d: "5 دقائق زايدة" },
    { n: "Skip", p: 199, d: "كيتخطى لغز" }
  ],
  products: [
    { n: "تلميح واحد", p: 25, d: "تلميح" },
    { n: "مفتاح", p: 49, d: "مفتاح" }
  ],
  toolbox: ["puzzle", "lock", "keypad", "escape room", "clue"],
  scripts: [
    {
      id: "puzzle_code", title: "قفل بالكود", file: "ServerScriptService/LockServer.server.lua",
      place: "ServerScriptService", desc: "Part سميتها Lock_1234 كتحل إلا اللاعب كتب الكود الصحيح.",
      code: `-- قفل بالكود
local Players = game:GetService("Players")

local function hook(lock)
	local code = string.gsub(lock.Name, "^Lock_", "")
	lock.Touched:Connect(function(hit)
		local plr = Players:GetPlayerFromCharacter(hit.Parent)
		if not plr then return end
		-- كتب الكود فالشات: /code 1234
		plr.Chatted:Connect(function(msg)
			if string.find(msg, code) then
				lock.Color = Color3.fromRGB(80, 220, 120)
				lock.CanCollide = false
				task.wait(2)
				lock.Transparency = 1
			end
		end)
	end)
end

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "^Lock_") then hook(obj) end
end`
    },
    {
      id: "puzzle_timer", title: "وقت الهروب", file: "ServerScriptService/EscapeTimer.server.lua",
      place: "ServerScriptService", desc: "مؤقت تنازلي، وملي كيسالي كيقتل اللاعبين.",
      code: `-- وقت الهروب
local Players = game:GetService("Players")
local MINUTES = 10

task.spawn(function()
	local left = MINUTES * 60
	while left > 0 do
		task.wait(1)
		left = left - 1
		if left == 60 then print("بقات دقيقة!") end
	end
	for _, plr in ipairs(Players:GetPlayers()) do
		local char = plr.Character
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if hum then hum.Health = 0 end
	end
end)`
    }
  ]
});

// ---------------- HYBRID / AUTO ----------------
RG.register({
  id: "hybrid", name: "خليط / أي فكرة", en: "Hybrid / Custom", icon: "✨",
  kw: [],
  titles: ["ماب خاص", "تجربة جديدة", "فكرتك"],
  loop: [
    "اللاعب كيبدا فمنطقة البداية",
    "كيدور على الماب ويكمل الهدف (مفاتيح، قفز، ولا قتال)",
    "كيجمع فلوس ويفتح مناطق",
    "كيختار طريقو حسب نوع اللعب",
    "الهدف النهائي: يوصل لآخر منطقة"
  ],
  mechanics: [
    { n: "أبواب ومفاتيح", h: "سلسلة مفاتيح" },
    { n: "پلاتفورمات", h: "قفز بين المنصات" },
    { n: "پروپس", h: "عناصر حسب الجو" },
    { n: "نهاية", h: "پلاكة فوز" }
  ],
  progression: "منطقة بعد منطقة، كل وحدة فيها تحدي جديد.",
  winLose: "الفوز: توصل للنهاية. الخسارة: الموت كيرجعك للسبون.",
  zones: [
    { n: "البداية", s: "30×30", c: "Spawn + شرح" },
    { n: "الوسط", s: "غرف", c: "اللغز الرئيسي" },
    { n: "النهاية", s: "20×20", c: "پلاكة الفوز" }
  ],
  explorer: [
    { p: "Workspace/Map", k: "Folder", d: "الغرف والممرات" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "الأحداث" },
    { p: "ServerScriptService/GameServer", k: "Script", d: "منطق اللعبة" },
    { p: "StarterGui/Hud", k: "ScreenGui", d: "الواجهة" }
  ],
  lighting: { brightness: 0.8, clock: 0, ambient: [30, 28, 40], fog: [24, 22, 34], fogStart: 20, fogEnd: 220 },
  gui: [
    { n: "Hud", w: "StarterGui", d: "الفلوس والهدف" }
  ],
  passes: [
    { n: "VIP", p: 199, d: "ميزات خاصة" },
    { n: "2x فلوس", p: 149, d: "مضاعف" }
  ],
  products: [
    { n: "500 فلوس", p: 49, d: "فلوس" }
  ],
  toolbox: ["map", "props", "key", "door", "platform"],
  scripts: []
});
