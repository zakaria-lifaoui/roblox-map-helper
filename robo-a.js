// RoBuilder AI — المحرك: أنواع اللعب + السكريبتات المشتركة
var RG = (window.RG = window.RG || { genres: [], shared: {} });

RG.shared = {
  datastore: {
    id: "core_datastore",
    title: "حفظ اللاعب (DataStore)",
    file: "ServerScriptService/PlayerData.server.lua",
    place: "ServerScriptService",
    desc: "كيسجل Coins و Saves فـDataStore. خاصك تفعّل Studio Access to API Services باش يخدم فـStudio.",
    code: `-- حفظ بيانات اللاعب
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local store = DataStoreService:GetDataStore("PlayerData_v1")

local function load(plr)
	local ok, data = pcall(function()
		return store:GetAsync("p_" .. plr.UserId)
	end)
	if ok and data then return data end
	return { coins = 0, saves = 0 }
end

local function save(plr)
	local stats = plr:FindFirstChild("leaderstats")
	if not stats then return end
	local data = {
		coins = stats:FindFirstChild("Coins") and stats.Coins.Value or 0,
		saves = stats:FindFirstChild("Saves") and stats.Saves.Value or 0,
	}
	pcall(function() store:SetAsync("p_" .. plr.UserId, data) end)
end

Players.PlayerAdded:Connect(function(plr)
	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"
	stats.Parent = plr

	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Parent = stats

	local saves = Instance.new("IntValue")
	saves.Name = "Saves"
	saves.Parent = stats

	local data = load(plr)
	coins.Value = data.coins or 0
	saves.Value = data.saves or 0
end)

Players.PlayerRemoving:Connect(save)
game:BindToClose(function()
	for _, plr in ipairs(Players:GetPlayers()) do save(plr) end
end)`
  },

  killbrick: {
    id: "core_killbrick",
    title: "Kill Bricks (الموت ملي تقيس)",
    file: "ServerScriptService/KillBricks.server.lua",
    place: "ServerScriptService",
    desc: "أي Part سميتو فيها KillBrick كتقتل اللاعب. كتخدم مع أي نوع.",
    code: `-- كل Part فيها "KillBrick" فسميتها كتقتل
local function hook(prt)
	prt.Touched:Connect(function(hit)
		local hum = hit.Parent:FindFirstChildOfClass("Humanoid")
		if hum then hum.Health = 0 end
	end)
end

local function scan(obj)
	if obj:IsA("BasePart") and string.find(obj.Name, "KillBrick") then
		hook(obj)
	end
	for _, ch in ipairs(obj:GetChildren()) do scan(ch) end
end

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "KillBrick") then hook(obj) end
end
workspace.DescendantAdded:Connect(function(obj)
	if obj:IsA("BasePart") and string.find(obj.Name, "KillBrick") then hook(obj) end
end)`
  },

  rounds: {
    id: "core_rounds",
    title: "مدير الجولات (Round Manager)",
    file: "ServerScriptService/RoundManager.server.lua",
    place: "ServerScriptService",
    desc: "جولات مع وقت انتظار. كيخلي ReplicatedStorage/Remotes/RoundState. كتخدم مع FPS، Murder Mystery، وTower Defense.",
    code: `-- مدير الجولات
local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")

local remotes = RS:FindFirstChild("Remotes")
if not remotes then
	remotes = Instance.new("Folder")
	remotes.Name = "Remotes"
	remotes.Parent = RS
end
local state = remotes:FindFirstChild("RoundState")
if not state then
	state = Instance.new("StringValue")
	state.Name = "RoundState"
	state.Parent = remotes
end

local INTERMISSION = 15
local ROUND_TIME = 180

local function setState(s)
	state.Value = s
	print("[Round] " .. s)
end

while true do
	setState("Intermission")
	task.wait(INTERMISSION)
	setState("Playing")

	local started = os.clock()
	while os.clock() - started < ROUND_TIME do
		local alive = 0
		for _, plr in ipairs(Players:GetPlayers()) do
			local char = plr.Character
			local hum = char and char:FindFirstChildOfClass("Humanoid")
			if hum and hum.Health > 0 then alive = alive + 1 end
		end
		if alive <= 1 and #Players:GetPlayers() > 1 then break end
		task.wait(1)
	end

	setState("Ended")
	task.wait(5)
	for _, plr in ipairs(Players:GetPlayers()) do
		if plr.Character then plr:LoadCharacter() end
	end
end`
  }
};

RG.register = function (g) {
  if (!g.scripts) g.scripts = [];
  RG.genres.push(g);
};

RG.byId = function (id) {
  for (var i = 0; i < RG.genres.length; i++) if (RG.genres[i].id === id) return RG.genres[i];
  return null;
};

// ---------------- OBBY ----------------
RG.register({
  id: "obby", name: "أوبي / باركور", en: "Obby", icon: "🏁",
  kw: ["أوبي", "اوبي", "قفز", "باركور", "ستاج", "obby", "parkour", "obstacle", "jump", "stage"],
  titles: ["برج القفز", "100 ستاج", "الهاوية"],
  loop: [
    "اللاعب كيبدا فالستاج 1، والستاج الحالي مكتوب فوق الشاشة",
    "كيقفز بين الپلاتفورمات، كيتجنب الپلاتفورمات الحمرا (KillBrick) واللي كتختفي",
    "ملي كيوصل للcheckpoint كيتسجل، وإلا مات كيرجع لآخر checkpoint",
    "كيكمل الستاجات حتى للنهاية، والنهاية فيها جائزة (Coins ولا Badge)"
  ],
  mechanics: [
    { n: "Checkpoints", h: "Part فيها سكريبت كيسجل بلاصة اللاعب" },
    { n: "Kill Bricks", h: "پلاتفورمات حمرا كتقتل ملي تقيسها" },
    { n: "پلاتفورمات كتختفي", h: "كتختفي من بعد ثانية وكتعاود" },
    { n: "عداد الستاج", h: "HUD فوق الشاشة" }
  ],
  progression: "كل 10 ستاجات كتصعاب: مسافات أبعد، پلاتفورمات أضيق، وحواجز متحركة.",
  winLose: "ما كاينش خسارة حقيقية: الموت كيرجعك للcheckpoint. الفوز = الوصول لآخر ستاج.",
  zones: [
    { n: "منطقة البداية", s: "30×30", c: "Spawn + لوحة القواعد + أول 3 ستاجات" },
    { n: "الستاجات الوسطى", s: "120×40", c: "پلاتفورمات، حواجز، KillBricks" },
    { n: "ستاج النهاية", s: "30×30", c: "منصة الجائزة + لوحة النهاية" }
  ],
  explorer: [
    { p: "Workspace/Obby", k: "Folder", d: "فيه كل الستاجات" },
    { p: "Workspace/Obby/Stage1..N", k: "Folder", d: "كل ستاج بوحدو" },
    { p: "Workspace/SpawnLocation", k: "SpawnLocation", d: "بلاصة البداية" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "CheckpointReached، StageUpdate" },
    { p: "StarterGui/StageHud", k: "ScreenGui", d: "مكتوب فيها الستاج" },
    { p: "ServerScriptService/CheckpointService", k: "Script", d: "منطق الcheckpoints" }
  ],
  lighting: { brightness: 2, clock: 14, ambient: [90, 100, 120], fog: [180, 210, 240], fogStart: 200, fogEnd: 1200 },
  gui: [
    { n: "StageHud", w: "StarterGui", d: "TextLabel فوق الشاشة: «Stage 3»" },
    { n: "SkipButton", w: "StarterGui", d: "زر كيخلص Robux باش يتخطى الستاج" }
  ],
  passes: [
    { n: "Skip Stage", p: 25, d: "كيتخطى الستاج الحالي" },
    { n: "Double Jump", p: 99, d: "قفزة زايدة" },
    { n: "Trail", p: 49, d: "أثر ملون مورا اللاعب" }
  ],
  products: [
    { n: "50 Coins", p: 25, d: "عملات كتشري بها تخطي الستاج" },
    { n: "Skip 10 Stages", p: 99, d: "كيتخطى 10 ستاجات مرة وحدة" }
  ],
  toolbox: ["obby platform", "checkpoint", "kill brick", "neon part", "spawn location"],
  scripts: [
    {
      id: "obby_checkpoint", title: "Checkpoints", file: "ServerScriptService/Checkpoints.server.lua",
      place: "ServerScriptService", desc: "كيخلي PlayerSpawn ملي كيوصل اللاعب للcheckpoint.",
      code: `-- Checkpoints: كل Part سميتها Checkpoint كتسجل بلاصة اللاعب
local Players = game:GetService("Players")
local checkpoints = {}

local function hook(prt)
	prt.Touched:Connect(function(hit)
		local char = hit.Parent
		local hum = char:FindFirstChildOfClass("Humanoid")
		if not hum then return end
		local plr = Players:GetPlayerFromCharacter(char)
		if not plr then return end

		local saved = checkpoints[plr]
		if saved == prt then return end
		checkpoints[plr] = prt

		-- بدل الspawn ديال اللاعب
		local spawn = workspace:FindFirstChild("CheckpointSpawn")
		if not spawn then
			spawn = Instance.new("SpawnLocation")
			spawn.Name = "CheckpointSpawn"
			spawn.Anchored = true
			spawn.Size = Vector3.new(6, 1, 6)
			spawn.Transparency = 1
			spawn.Parent = workspace
		end
		spawn.CFrame = prt.CFrame + Vector3.new(0, 4, 0)
		prt.Color = Color3.fromRGB(80, 255, 120)
	end)
end

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "Checkpoint") then hook(obj) end
end
workspace.DescendantAdded:Connect(function(obj)
	if obj:IsA("BasePart") and string.find(obj.Name, "Checkpoint") then hook(obj) end
end)`
    },
    {
      id: "obby_vanishing", title: "پلاتفورمات كتختفي", file: "ServerScriptService/VanishingPlatforms.server.lua",
      place: "ServerScriptService", desc: "پلاتفورمات كتختفي ملي يقيسها اللاعب وكتعاود من بعد 3 ثواني.",
      code: `-- پلاتفورمات كتختفي وكتعاود
local function hook(prt)
	local busy = false
	prt.Touched:Connect(function(hit)
		if busy then return end
		if not hit.Parent:FindFirstChildOfClass("Humanoid") then return end
		busy = true
		prt.Transparency = 1
		prt.CanCollide = false
		task.wait(3)
		prt.Transparency = 0
		prt.CanCollide = true
		busy = false
	end)
end

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "Vanish") then hook(obj) end
end`
    },
    {
      id: "obby_hud", title: "عداد الستاج فوق الشاشة", file: "StarterPlayerScripts/StageHud.client.lua",
      place: "StarterPlayer > StarterPlayerScripts", desc: "كيوري رقم الستاج اللي وصل ليه اللاعب.",
      code: `-- عداد الستاج
local plr = game:GetService("Players").LocalPlayer
local RS = game:GetService("ReplicatedStorage")

local gui = Instance.new("ScreenGui")
gui.Name = "StageHud"
gui.ResetOnSpawn = false
gui.Parent = plr:WaitForChild("PlayerGui")

local label = Instance.new("TextLabel")
label.Size = UDim2.fromOffset(220, 54)
label.Position = UDim2.new(0.5, -110, 0, 14)
label.BackgroundColor3 = Color3.fromRGB(20, 20, 30)
label.BackgroundTransparency = 0.3
label.TextColor3 = Color3.fromRGB(255, 255, 255)
label.Font = Enum.Font.GothamBold
label.TextScaled = true
label.Text = "Stage 1"
label.Parent = gui

local remotes = RS:WaitForChild("Remotes", 20)
if remotes then
	local ev = remotes:WaitForChild("StageUpdate", 20)
	if ev then
		ev.OnClientEvent:Connect(function(n)
			label.Text = "Stage " .. tostring(n)
		end)
	end
end`
    }
  ]
});

// ---------------- TYCOON ----------------
RG.register({
  id: "tycoon", name: "تايكون", en: "Tycoon", icon: "🏭",
  kw: ["تايكون", "tycoon", "مصنع", "فلوس", "dropper", "اقتصاد", "بزنس"],
  titles: ["مصنع الفلوس", "إمبراطورية الحلويات", "تايكون الفضاء"],
  loop: [
    "اللاعب كياخد بلاصة (Plot) خاصة بيه",
    "كيشري Dropper بالفلوس اللي عندو",
    "الDropper كيطيح فلوس على الConveyor، والCollector كيجمعها",
    "كيشري Upgrader باش يضاعف الربح، ومن بعد Droppers جداد",
    "الهدف: يوصل لمليون وكيشري آخر حاجة فاللعبة"
  ],
  mechanics: [
    { n: "Dropper", h: "كيطيح قطعة فلوس كل ثانية" },
    { n: "Conveyor", h: "حزام كينقل الفلوس" },
    { n: "Collector", h: "كياخد الفلوس ويزيدها فالرصيد" },
    { n: "Buy Button", h: "زر كيشري Dropper ولا Upgrader" },
    { n: "DataStore", h: "باش ما يضيعش التقدم" }
  ],
  progression: "Droppers أغلى = ربح أكبر. Upgraders كتضاعف. Plot أكبر = بلاصة أكثر.",
  winLose: "ما كاينش خسارة. الهدف هو الوصول لأعلى ربح فالساعة.",
  zones: [
    { n: "منطقة البداية", s: "40×40", c: "Spawn + شرح اللعبة + لوحة الترتيب" },
    { n: "الPlots", s: "60×60 لكل واحد", c: "بلاصة كل لاعب: Dropper، Conveyor، Collector، Buy Buttons" },
    { n: "منطقة المتجر", s: "30×30", c: "Gamepasses و Upgraders" }
  ],
  explorer: [
    { p: "Workspace/Plots", k: "Folder", d: "بلاصة كل لاعب" },
    { p: "Workspace/Plots/Plot1/Owner", k: "ObjectValue", d: "شكون صاحب البلاصة" },
    { p: "Workspace/Droppers", k: "Folder", d: "كل Dropper" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "BuyDropper، CollectCash، ClaimPlot" },
    { p: "ServerScriptService/TycoonServer", k: "Script", d: "منطق الشراء والجمع" },
    { p: "StarterGui/MoneyHud", k: "ScreenGui", d: "الفلوس فوق الشاشة" }
  ],
  lighting: { brightness: 2, clock: 13, ambient: [110, 110, 120], fog: [200, 210, 230], fogStart: 200, fogEnd: 1000 },
  gui: [
    { n: "MoneyHud", w: "StarterGui", d: "TextLabel: «$1,250»" },
    { n: "BuyMenu", w: "StarterGui", d: "لائحة Droppers بأثمنة وأزرار" }
  ],
  passes: [
    { n: "2x Money", p: 199, d: "كيضاعف كل الأرباح" },
    { n: "VIP Plot", p: 299, d: "بلاصة كبيرة" },
    { n: "Auto Collect", p: 149, d: "كيجمع الفلوس بوحدو" }
  ],
  products: [
    { n: "10,000 فلوس", p: 99, d: "فلوس زايدة" },
    { n: "Dropper خاص", p: 249, d: "Dropper ما كاينش فالمتجر" }
  ],
  toolbox: ["tycoon dropper", "conveyor", "cash part", "buy button", "plot"],
  scripts: [
    {
      id: "tycoon_dropper", title: "Dropper + Collector", file: "ServerScriptService/Droppers.server.lua",
      place: "ServerScriptService", desc: "Dropper كيطيح فلوس، والCollector كيجمعها ويزيدها فالرصيد.",
      code: `-- Dropper + Collector
local Players = game:GetService("Players")

local DROP_INTERVAL = 1
local CASH_VALUE = 10

local function makeCash(pos)
	local cash = Instance.new("Part")
	cash.Name = "Cash"
	cash.Size = Vector3.new(2, 0.6, 2)
	cash.Color = Color3.fromRGB(80, 220, 120)
	cash.Material = Enum.Material.Neon
	cash.Anchored = false
	cash.CanCollide = true
	cash.Position = pos
	cash.Parent = workspace
	cash:SetAttribute("Value", CASH_VALUE)

	task.delay(20, function()
		if cash and cash.Parent then cash:Destroy() end
	end)
	return cash
end

-- Dropper: Part اسمها Dropper، كتطيح تحت منها
for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "Dropper") then
		task.spawn(function()
			while obj.Parent do
				makeCash(obj.Position - Vector3.new(0, 2, 0))
				task.wait(DROP_INTERVAL)
			end
		end)
	end
end

-- Collector: Part سميتها Collector كتجمع الفلوس
for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "Collector") then
		obj.Touched:Connect(function(hit)
			if hit.Name ~= "Cash" then return end
			local value = hit:GetAttribute("Value") or CASH_VALUE
			local plot = obj.Parent
			local owner = plot and plot:FindFirstChild("Owner")
			local plr = owner and owner.Value
			if not plr then
				hit:Destroy()
				return
			end
			local stats = plr:FindFirstChild("leaderstats")
			local coins = stats and stats:FindFirstChild("Coins")
			if coins then coins.Value = coins.Value + value end
			hit:Destroy()
		end)
	end
end`
    },
    {
      id: "tycoon_buy", title: "زر الشراء (Buy Button)", file: "ServerScriptService/BuyButtons.server.lua",
      place: "ServerScriptService", desc: "كل Part سميتها Buy_ كتشري حاجة بالفلوس وكتظهر بعد الشراء.",
      code: `-- Buy Buttons: Buy_Dropper1 مثلا
local PRICES = {
	Dropper1 = 100,
	Dropper2 = 750,
	Dropper3 = 5000,
	Upgrader1 = 2500,
}

local function costOf(name)
	local key = string.gsub(name, "^Buy_", "")
	return PRICES[key] or 100
end

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "^Buy_") then
		local cost = costOf(obj.Name)
		local target = string.gsub(obj.Name, "^Buy_", "")
		obj.Touched:Connect(function(hit)
			local char = hit.Parent
			local hum = char:FindFirstChildOfClass("Humanoid")
			if not hum then return end
			local plr = game:GetService("Players"):GetPlayerFromCharacter(char)
			if not plr then return end

			local stats = plr:FindFirstChild("leaderstats")
			local coins = stats and stats:FindFirstChild("Coins")
			if not coins or coins.Value < cost then return end

			coins.Value = coins.Value - cost
			obj:Destroy()

			local thing = workspace:FindFirstChild(target, true)
			if thing then
				thing.Parent = obj.Parent
				thing.Transparency = 0
			end
		end)
	end
end`
    }
  ]
});
