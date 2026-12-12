var RG = window.RG;
// RoBuilder AI — سيموليتور، هورور، FPS
RG.register({
  id: "simulator", name: "سيموليتور / فارمينغ", en: "Simulator", icon: "⛏️",
  kw: ["سيموليتور", "محاكي", "سيموليتر", "فارم", "كليك", "simulator", "clicker", "farm", "pet", "rebirth", "زرع"],
  titles: ["محاكي الجواهر", "كليك الفضاء", "مزرعة الوحوش"],
  loop: [
    "اللاعب كيضرب الشي (حجرة، شجرة، وحش) وكيجمع موارد",
    "كيبيع الموارد وكيربح Coins",
    "كيشري حيوانات (Pets) كتزيد له الضرب والسرعة",
    "كيدير Rebirth باش يبدا من جديد بمضاعف أقوى",
    "كيفتح مناطق جديدة بمضاعفات أعلى"
  ],
  mechanics: [
    { n: "Click/Farm", h: "ProximityPrompt ولا Tool كيضرب" },
    { n: "Sell", h: "Part كتحول الموارد لفلوس" },
    { n: "Pets", h: "حيوان كيدور مورا اللاعب وكيزيد المضاعف" },
    { n: "Rebirth", h: "كترجع من الصفر بمضاعف دائم" },
    { n: "Zones", h: "مناطق كتفتح بالفلوس" }
  ],
  progression: "منطقة 1 → 2 → 3، كل واحدة فيها موارد أغلى وحيوانات أقوى. Rebirth كيزيد المضاعف.",
  winLose: "ما كاينش فوز نهائي: اللعبة كتدور على المضاعف الأعلى والمناطق.",
  zones: [
    { n: "المنطقة الأولى", s: "60×60", c: "حجرات البداية + Sell" },
    { n: "المنطقة الثانية", s: "60×60", c: "موارد أغلى، خاصك تفتحها" },
    { n: "منطقة Rebirth", s: "30×30", c: "منصة Rebirth + لائحة المضاعفات" }
  ],
  explorer: [
    { p: "Workspace/Zones", k: "Folder", d: "كل منطقة" },
    { p: "Workspace/Zones/Zone1/Ores", k: "Folder", d: "الحجرات" },
    { p: "Workspace/SellPad", k: "Part", d: "بلاصة البيع" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "HitOre، Sell، Rebirth، BuyPet" },
    { p: "ServerScriptService/SimServer", k: "Script", d: "منطق الضرب والبيع" },
    { p: "StarterGui/SimHud", k: "ScreenGui", d: "الفلوس والموارد" }
  ],
  lighting: { brightness: 2.2, clock: 15, ambient: [120, 130, 150], fog: [190, 220, 250], fogStart: 250, fogEnd: 1500 },
  gui: [
    { n: "SimHud", w: "StarterGui", d: "Coins + Resource فوق الشاشة" },
    { n: "PetInv", w: "StarterGui", d: "لائحة الحيوانات" },
    { n: "RebirthBtn", w: "StarterGui", d: "زر Rebirth" }
  ],
  passes: [
    { n: "2x Coins", p: 199, d: "مضاعف دائم" },
    { n: "Auto Farm", p: 399, d: "كيضرب بوحدو" },
    { n: "VIP Zone", p: 299, d: "منطقة خاصة" }
  ],
  products: [
    { n: "5,000 Coins", p: 99, d: "فلوس" },
    { n: "Pet نادر", p: 199, d: "حيوان مضمون" }
  ],
  toolbox: ["ore", "sell pad", "pet", "proximity prompt", "farm"],
  scripts: [
    {
      id: "sim_ore", title: "ضرب الحجرات والبيع", file: "ServerScriptService/OreServer.server.lua",
      place: "ServerScriptService", desc: "كل Part سميتها Ore كتعطي موارد ملي تتضرب، وSellPad كتحولها لفلوس.",
      code: `-- ضرب الحجرات + البيع
local Players = game:GetService("Players")

local function hookOre(ore)
	local hp = ore:GetAttribute("HP") or 5
	if not ore:GetAttribute("HP") then ore:SetAttribute("HP", hp) end
	local value = ore:GetAttribute("Value") or 5
	if not ore:GetAttribute("Value") then ore:SetAttribute("Value", value) end

	ore.Touched:Connect(function(hit)
		local hum = hit.Parent:FindFirstChildOfClass("Humanoid")
		if not hum then return end
		local plr = Players:GetPlayerFromCharacter(hit.Parent)
		if not plr then return end

		local left = (ore:GetAttribute("HP") or 5) - 1
		ore:SetAttribute("HP", left)

		local inv = plr:FindFirstChild("Inventory")
		if not inv then
			inv = Instance.new("Folder")
			inv.Name = "Inventory"
			inv.Parent = plr
		end
		local res = inv:FindFirstChild("Resource")
		if not res then
			res = Instance.new("IntValue")
			res.Name = "Resource"
			res.Parent = inv
		end
		res.Value = res.Value + (ore:GetAttribute("Value") or 5)

		if left <= 0 then
			local pos = ore.Position
			ore:Destroy()
			task.wait(3)
			local again = ore:Clone()
			again:SetAttribute("HP", 5)
			again.Position = pos
			again.Parent = workspace
			hookOre(again)
		end
	end)
end

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and obj.Name == "Ore" then hookOre(obj) end
end

-- البيع
for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and obj.Name == "SellPad" then
		obj.Touched:Connect(function(hit)
			local plr = Players:GetPlayerFromCharacter(hit.Parent)
			if not plr then return end
			local inv = plr:FindFirstChild("Inventory")
			local res = inv and inv:FindFirstChild("Resource")
			if not res or res.Value <= 0 then return end
			local stats = plr:FindFirstChild("leaderstats")
			local coins = stats and stats:FindFirstChild("Coins")
			if coins then coins.Value = coins.Value + res.Value * 2 end
			res.Value = 0
		end)
	end
end`
    },
    {
      id: "sim_rebirth", title: "Rebirth", file: "ServerScriptService/Rebirth.server.lua",
      place: "ServerScriptService", desc: "Part سميتها RebirthPad: كترجع الفلوس للصفر وكتزيد مضاعف دائم.",
      code: `-- Rebirth
local Players = game:GetService("Players")
local REQUIRED = 10000

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and obj.Name == "RebirthPad" then
		obj.Touched:Connect(function(hit)
			local plr = Players:GetPlayerFromCharacter(hit.Parent)
			if not plr then return end

			local stats = plr:FindFirstChild("leaderstats")
			local coins = stats and stats:FindFirstChild("Coins")
			if not coins or coins.Value < REQUIRED then return end

			local saves = stats:FindFirstChild("Saves")
			coins.Value = 0
			if saves then saves.Value = saves.Value + 1 end

			local mult = plr:FindFirstChild("Multiplier")
			if not mult then
				mult = Instance.new("NumberValue")
				mult.Name = "Multiplier"
				mult.Value = 1
				mult.Parent = plr
			end
			mult.Value = mult.Value + 0.5
			print(plr.Name .. " rebirth → x" .. tostring(mult.Value))
		end)
	end
end`
    }
  ]
});

// ---------------- HORROR ----------------
RG.register({
  id: "horror", name: "هورور / بقاء", en: "Horror", icon: "🕯️",
  kw: ["هورور", "رعب", "مخيف", "بقاء", "وحش", "horror", "scary", "survival", "monster", "flashlight"],
  titles: ["البيت المهجور", "الظل", "آخر ليلة"],
  loop: [
    "اللاعب كيبدا فالماب بضو ضعيف",
    "كيدور على مفاتيح/أدوات باش يحل الأبواب",
    "الوحش كيدور عليه، وخاصو يخبي ولا يهرب",
    "الضو كيستهلك، وخاصو يلقى بطاريات",
    "كيفتح الباب الأخير ويهرب = فوز"
  ],
  mechanics: [
    { n: "Flashlight", h: "SpotLight كيتبع الكاميرا، بطارية كتنقص" },
    { n: "Monster AI", h: "Pathfinding كيتبع أقرب لاعب" },
    { n: "Keys", h: "مفاتيح كتحل الأبواب" },
    { n: "Stamina", h: "الجري كيستهلك، والوحش أسرع منك" },
    { n: "Jumpscare", h: "صورة وصوت ملي يقيسك الوحش" }
  ],
  progression: "كل باب كيبعدك أكثر، والوحش كيولي أسرع. البطاريات كتقل.",
  winLose: "الفوز: تخرج من الباب الأخير. الخسارة: الوحش كيقتلك.",
  zones: [
    { n: "المدخل", s: "30×30", c: "Spawn + فلاش لايت + شرح" },
    { n: "الغرف", s: "4 غرف", c: "مفاتيح، بطاريات، أبواب" },
    { n: "المخرج", s: "20×20", c: "الباب الأخير + ضو برا" }
  ],
  explorer: [
    { p: "Workspace/Map", k: "Folder", d: "الغرف والممرات" },
    { p: "Workspace/Monster", k: "Model", d: "الوحش" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "Jumpscare، BatteryUpdate" },
    { p: "ServerScriptService/MonsterAI", k: "Script", d: "كيتبع اللاعب" },
    { p: "StarterPlayerScripts/Flashlight", k: "LocalScript", d: "الفلاش والبطارية" },
    { p: "StarterGui/HorrorHud", k: "ScreenGui", d: "البطارية + تلميح" }
  ],
  lighting: { brightness: 0.2, clock: 0, ambient: [12, 12, 18], fog: [8, 8, 12], fogStart: 5, fogEnd: 90 },
  gui: [
    { n: "HorrorHud", w: "StarterGui", d: "شريط البطارية + رسائل" },
    { n: "Jumpscare", w: "StarterGui", d: "ImageLabel كيبان لحظة" }
  ],
  passes: [
    { n: "Night Vision", p: 149, d: "ضو خفيف دائم" },
    { n: "Extra Battery", p: 99, d: "بطارية زايدة" },
    { n: "Skip Monster", p: 199, d: "الوحش ما كيقيسكش 30 ثانية" }
  ],
  products: [
    { n: "بطارية", p: 25, d: "بطارية كاملة" },
    { n: "مفتاح", p: 49, d: "مفتاح للباب الجاي" }
  ],
  toolbox: ["horror", "flashlight", "monster", "dark room", "battery"],
  scripts: [
    {
      id: "horror_flashlight", title: "الفلاش لايت + البطارية", file: "StarterPlayerScripts/Flashlight.client.lua",
      place: "StarterPlayer > StarterPlayerScripts", desc: "SpotLight كيتبع الكاميرا، كيتشعل بالضغط على F، والبطارية كتنقص.",
      code: `-- الفلاش لايت
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UIS = game:GetService("UserInputService")
local plr = Players.LocalPlayer
local cam = workspace.CurrentCamera

local BATTERY_MAX = 100
local DRAIN = 0.6
local battery = BATTERY_MAX
local on = true

local light = Instance.new("SpotLight")
light.Brightness = 3
light.Range = 55
light.Angle = 60
light.Face = Enum.NormalId.Front
light.Shadows = true

RunService.RenderStepped:Connect(function()
	light.Parent = cam
	light.CFrame = cam.CFrame * CFrame.new(0, 0, 0)
end)

UIS.InputBegan:Connect(function(input, gp)
	if gp then return end
	if input.KeyCode == Enum.KeyCode.F then
		on = not on
		light.Enabled = on and battery > 0
	end
end)

task.spawn(function()
	while true do
		if on and battery > 0 then
			battery = math.max(0, battery - DRAIN)
			light.Enabled = battery > 0
		end
		task.wait(0.5)
	end
end)`
    },
    {
      id: "horror_monster", title: "الوحش كيتبع اللاعب", file: "ServerScriptService/MonsterAI.server.lua",
      place: "ServerScriptService", desc: "Model اسمها Monster كتتبع أقرب لاعب بPathfinding، وملي تقيسو كتقتلو.",
      code: `-- الوحش
local Players = game:GetService("Players")
local PathfindingService = game:GetService("PathfindingService")

local monster = workspace:WaitForChild("Monster", 20)
if not monster then return end
local hum = monster:FindFirstChildOfClass("Humanoid")
local root = monster:FindFirstChild("HumanoidRootPart")
if not hum or not root then return end

local SPEED = 14

local function nearestPlayer()
	local best, dist = nil, math.huge
	for _, plr in ipairs(Players:GetPlayers()) do
		local char = plr.Character
		local hrp = char and char:FindFirstChild("HumanoidRootPart")
		local h = char and char:FindFirstChildOfClass("Humanoid")
		if hrp and h and h.Health > 0 then
			local d = (hrp.Position - root.Position).Magnitude
			if d < dist then best, dist = hrp, d end
		end
	end
	return best
end

task.spawn(function()
	while monster.Parent do
		local target = nearestPlayer()
		if target then
			local path = PathfindingService:CreatePath()
			pcall(function()
				path:ComputeAsync(root.Position, target.Position)
			end)
			if path.Status == Enum.PathStatus.Success then
				for _, wp in ipairs(path:GetWaypoints()) do
					hum:MoveTo(wp.Position)
					task.wait(0.2)
				end
			else
				hum:MoveTo(target.Position)
			end
			if (target.Position - root.Position).Magnitude < 4 then
				local th = target.Parent:FindFirstChildOfClass("Humanoid")
				if th then th.Health = 0 end
			end
		end
		task.wait(0.6)
	end
end)`
    }
  ]
});

// ---------------- FPS ----------------
RG.register({
  id: "fps", name: "FPS / تصويب", en: "FPS", icon: "🎯",
  kw: ["fps", "شوتينغ", "تصويب", "سلاح", "بندقية", "قناص", "shooter", "gun", "shooting", "pvp", "حرب"],
  titles: ["حرب الشوارع", "ساحة القناصة", "فريق أحمر ضد أزرق"],
  loop: [
    "اللاعب كيختار فريق (أحمر ولا أزرق)",
    "كيبدا الجولة، وكياخد سلاح من اللودأوت",
    "كيصوّب على الخصوم، وكل قتلة كتعطيه نقطة",
    "ملي كيموت كيرجع بعد 5 ثواني",
    "الفريق اللي كيوصل لأول 50 نقطة كيفوز"
  ],
  mechanics: [
    { n: "Raycast Shooting", h: "الضربة كتحسب بالشعاع ماشي بالرصاصة" },
    { n: "Ammo + Reload", h: "المخزن كيتفرغ، R كيعمر" },
    { n: "Teams", h: "فرق Roblox الرسمية" },
    { n: "Killfeed", h: "شكون قتل شكون فوق الشاشة" },
    { n: "Rounds", h: "جولات مع وقت" }
  ],
  progression: "أسلحة كتفتح بالنقاط: مسدس → بندقية → قناص.",
  winLose: "الفريق اللي كيوصل للنقاط المطلوبة كيفوز. الجولة كتعاود بوحدها.",
  zones: [
    { n: "قاعدة حمرا", s: "40×40", c: "Spawn أحمر + لودأوت" },
    { n: "قاعدة زرقا", s: "40×40", c: "Spawn أزرق + لودأوت" },
    { n: "الساحة", s: "120×120", c: "غطاء، صناديق، ممرات" }
  ],
  explorer: [
    { p: "Teams", k: "Team", d: "Red و Blue" },
    { p: "Workspace/Map", k: "Folder", d: "الساحة والغطاء" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "Fire، Hit، Killfeed" },
    { p: "ServerScriptService/CombatServer", k: "Script", d: "منطق الضرب والنقاط" },
    { p: "StarterPack/Pistol", k: "Tool", d: "السلاح" },
    { p: "StarterGui/CombatHud", k: "ScreenGui", d: "الذخيرة + Killfeed" }
  ],
  lighting: { brightness: 2, clock: 12, ambient: [110, 115, 130], fog: [170, 190, 210], fogStart: 200, fogEnd: 900 },
  gui: [
    { n: "CombatHud", w: "StarterGui", d: "ذخيرة + صحة + Killfeed" },
    { n: "ScoreBoard", w: "StarterGui", d: "نقاط الفرق" }
  ],
  passes: [
    { n: "VIP Weapon", p: 299, d: "سلاح خاص" },
    { n: "2x XP", p: 199, d: "نقاط مضاعفة" },
    { n: "Extra Armor", p: 149, d: "صحة زايدة" }
  ],
  products: [
    { n: "سلاح مؤقت", p: 49, d: "سلاح لجولة وحدة" },
    { n: "صحة كاملة", p: 25, d: "كيتمرجح دغيا" }
  ],
  toolbox: ["gun", "fps map", "crate", "spawn", "crosshair"],
  scripts: [
    {
      id: "fps_gun", title: "سلاح بالRaycast", file: "StarterPack/Pistol/Shoot.client.lua",
      place: "StarterPack > Pistol (Tool) > LocalScript", desc: "كيصوّب بالشعاع من الكاميرا، عندو ذخيرة وReload، وكيرسل الضربة للسيرفر.",
      code: `-- سلاح: ذخيرة + Raycast
local Players = game:GetService("Players")
local UIS = game:GetService("UserInputService")
local RS = game:GetService("ReplicatedStorage")

local tool = script.Parent
local plr = Players.LocalPlayer
local cam = workspace.CurrentCamera

local AMMO = 12
local ammo = AMMO
local RELOAD = 1.5
local DAMAGE = 25
local RANGE = 300

local remotes = RS:WaitForChild("Remotes", 20)
local fireRemote = remotes and remotes:WaitForChild("Fire", 20)

local canFire = true

local function shoot()
	if not canFire then return end
	if ammo <= 0 then return end
	canFire = false
	ammo = ammo - 1

	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { plr.Character, tool }

	local result = workspace:Raycast(cam.CFrame.Position, cam.CFrame.LookVector * RANGE, params)
	if result and result.Instance then
		local model = result.Instance:FindFirstAncestorOfClass("Model")
		local victim = model and Players:GetPlayerFromCharacter(model)
		if victim and fireRemote then
			fireRemote:FireServer(victim, DAMAGE)
		end
	end
	task.wait(0.12)
	canFire = true
end

UIS.InputBegan:Connect(function(input, gp)
	if gp then return end
	if input.UserInputType == Enum.UserInputType.MouseButton1 and tool.Parent == plr.Character then
		shoot()
	elseif input.KeyCode == Enum.KeyCode.R then
		ammo = 0
		task.wait(RELOAD)
		ammo = AMMO
	end
end)`
    },
    {
      id: "fps_damage", title: "الضرر والنقاط (سيرفر)", file: "ServerScriptService/CombatServer.server.lua",
      place: "ServerScriptService", desc: "كيستقبل الضربة من السلاح، كينقص الصحة، وكيزيد النقطة للفريق.",
      code: `-- الضرر والنقاط
local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")

local remotes = RS:FindFirstChild("Remotes")
if not remotes then
	remotes = Instance.new("Folder")
	remotes.Name = "Remotes"
	remotes.Parent = RS
end
local fire = remotes:FindFirstChild("Fire")
if not fire then
	fire = Instance.new("RemoteEvent")
	fire.Name = "Fire"
	fire.Parent = remotes
end

local cooldown = {}

fire.OnServerEvent:Connect(function(shooter, victim, damage)
	if not shooter or not victim then return end
	local now = os.clock()
	if cooldown[shooter] and now - cooldown[shooter] < 0.08 then return end
	cooldown[shooter] = now

	local char = victim.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not hum or hum.Health <= 0 then return end
	hum:TakeDamage(damage)

	if hum.Health <= 0 then
		local stats = shooter:FindFirstChild("leaderstats")
		local kills = stats and stats:FindFirstChild("Kills")
		if kills then kills.Value = kills.Value + 1 end
		print(shooter.Name .. " قتل " .. victim.Name)
	end
end)`
    }
  ]
});
