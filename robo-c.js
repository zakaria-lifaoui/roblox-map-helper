var RG = window.RG;
// RoBuilder AI — برج الدفاع، أنمي/قتال، رول بلاي
RG.register({
  id: "td", name: "برج الدفاع", en: "Tower Defense", icon: "🏰",
  kw: ["برج", "دفاع", "tower", "defense", "td", "موجات", "wave", "أبراج"],
  titles: ["دفاع القلعة", "موجات الظلام", "آخر برج"],
  loop: [
    "اللاعب كيشري أبراج ويحطها فبلاصات محددة",
    "الموجات كتجي من البداية وكتتبع طريق",
    "الأبراج كتصوّب على الأعداء وكتنقص صحتهم",
    "كل موجة كتعطي فلوس، والفلوس كتشري أبراج أقوى",
    "ملي العدو كيوصل للنهاية كتخسر صحة، وملي كتوصل للصفر كتخسر"
  ],
  mechanics: [
    { n: "Waypoints", h: "طريق محدد بالParts" },
    { n: "Tower Placement", h: "بلاصات محددة كيتحط فيها البرج" },
    { n: "Targeting", h: "البرج كيختار أقرب عدو فالمدى" },
    { n: "Waves", h: "موجات كتصعاب" },
    { n: "Upgrades", h: "كل برج عندو 3 مستويات" }
  ],
  progression: "أبراج: رخيص وسريع → غالي وقوي. Upgrades كتضاعف الضرر والمدى.",
  winLose: "الفوز: تصمد لكل الموجات. الخسارة: الصحة كتوصل للصفر.",
  zones: [
    { n: "منطقة البناء", s: "80×80", c: "بلاصات الأبراج + المتجر" },
    { n: "الطريق", s: "طويل", c: "Waypoints للعدو" },
    { n: "قاعدة اللاعب", s: "20×20", c: "آخر نقطة، فيها الصحة" }
  ],
  explorer: [
    { p: "Workspace/Path", k: "Folder", d: "Waypoints" },
    { p: "Workspace/Slots", k: "Folder", d: "بلاصات الأبراج" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "PlaceTower، Upgrade، WaveStart" },
    { p: "ServerScriptService/WaveServer", k: "Script", d: "الموجات" },
    { p: "ServerScriptService/TowerServer", k: "Script", d: "التصويب والضرر" },
    { p: "StarterGui/TDHud", k: "ScreenGui", d: "الفلوس + الموجة + الصحة" }
  ],
  lighting: { brightness: 1.8, clock: 18, ambient: [80, 80, 110], fog: [120, 130, 170], fogStart: 100, fogEnd: 700 },
  gui: [
    { n: "TDHud", w: "StarterGui", d: "فلوس، موجة، صحة" },
    { n: "TowerShop", w: "StarterGui", d: "لائحة الأبراج" }
  ],
  passes: [
    { n: "VIP Tower", p: 399, d: "برج خاص" },
    { n: "2x Coins", p: 199, d: "مضاعف" },
    { n: "Extra Life", p: 149, d: "صحة زايدة" }
  ],
  products: [
    { n: "1,000 فلوس", p: 99, d: "فلوس للبناء" },
    { n: "Skip Wave", p: 49, d: "كيتخطى موجة" }
  ],
  toolbox: ["tower", "path", "enemy", "wave", "castle"],
  scripts: [
    {
      id: "td_waves", title: "الموجات", file: "ServerScriptService/WaveServer.server.lua",
      place: "ServerScriptService", desc: "كيولد أعداء كل موجة وكتحركهم على Waypoints. العدو كينقص صحة القاعدة.",
      code: `-- موجات الأعداء
local PathfindingService = game:GetService("PathfindingService")
local RS = game:GetService("ReplicatedStorage")

local wave = 1
local ENEMIES_PER_WAVE = 5
local BASE_HEALTH = 100

local function waypoints()
	local path = workspace:FindFirstChild("Path")
	local list = {}
	if path then
		for _, wp in ipairs(path:GetChildren()) do
			if wp:IsA("BasePart") then table.insert(list, wp) end
		end
	end
	table.sort(list, function(a, b) return (a:GetAttribute("Order") or 0) < (b:GetAttribute("Order") or 0) end)
	return list
end

local function spawnEnemy()
	local model = Instance.new("Model")
	model.Name = "Enemy"

	local body = Instance.new("Part")
	body.Size = Vector3.new(2, 3, 2)
	body.Color = Color3.fromRGB(220, 70, 70)
	body.Anchored = true
	body.CanCollide = false
	body.Parent = model

	local hum = Instance.new("Humanoid")
	hum.Parent = model
	hum.MaxHealth = 20 + wave * 10
	hum.Health = hum.MaxHealth
	hum.WalkSpeed = 8 + wave

	model.PrimaryPart = body
	model.Parent = workspace

	local wps = waypoints()
	for _, wp in ipairs(wps) do
		hum:MoveTo(wp.Position)
		task.wait(0.5)
	end

	-- وصل للقاعدة
	local base = workspace:FindFirstChild("Base")
	if base then
		local hp = base:GetAttribute("Health") or BASE_HEALTH
		base:SetAttribute("Health", hp - 10)
	end
	model:Destroy()
end

while true do
	print("[Wave] " .. wave)
	for i = 1, ENEMIES_PER_WAVE + wave do
		spawnEnemy()
		task.wait(0.8)
	end
	wave = wave + 1
	task.wait(8)
end`
    },
    {
      id: "td_tower", title: "البرج كيصوّب", file: "ServerScriptService/TowerServer.server.lua",
      place: "ServerScriptService", desc: "كل Part سميتها Tower كتصوّب على أقرب عدو فالمدى وكتنقص صحتو.",
      code: `-- الأبراج
local RANGE = 40
local DAMAGE = 5
local RATE = 0.5

local function enemies()
	local list = {}
	for _, obj in ipairs(workspace:GetChildren()) do
		if obj.Name == "Enemy" and obj:FindFirstChildOfClass("Humanoid") then
			table.insert(list, obj)
		end
	end
	return list
end

for _, tower in ipairs(workspace:GetDescendants()) do
	if tower:IsA("BasePart") and tower.Name == "Tower" then
		task.spawn(function()
			while tower.Parent do
				local best, dist = nil, RANGE
				for _, e in ipairs(enemies()) do
					local hrp = e.PrimaryPart or e:FindFirstChild("HumanoidRootPart")
					if hrp then
						local d = (hrp.Position - tower.Position).Magnitude
						if d < dist then best, dist = e, d end
					end
				end
				if best then
					local hum = best:FindFirstChildOfClass("Humanoid")
					if hum then hum:TakeDamage(DAMAGE) end
				end
				task.wait(RATE)
			end
		end)
	end
end`
    }
  ]
});

// ---------------- ANIME / BATTLEGROUNDS ----------------
RG.register({
  id: "anime", name: "أنمي / قتال", en: "Anime & Battlegrounds", icon: "⚔️",
  kw: ["أنمي", "انمي", "قتال", "battlegrounds", "anime", "fighting", "combo", "قوة", "شخصية", "مهارة"],
  titles: ["ساحة الأنمي", "معركة الظلال", "قوة الأسطورة"],
  loop: [
    "اللاعب كيختار شخصية (Character) عندها مهارات مختلفة",
    "كيتقاتل مع لاعبين آخرين فالساحة",
    "كل ضربة كتعطي Ki/Chakra، والمهارات كتستهلكو",
    "ملي كيفوز كيربح XP وفلوس",
    "الفلوس كتشري مهارات وشخصيات جديدة"
  ],
  mechanics: [
    { n: "Combo System", h: "3 ضربات متتابعة" },
    { n: "Skills", h: "زر لكل مهارة مع Cooldown" },
    { n: "Blocking/Dash", h: "Q كيدافع، Shift كيتحرك بسرعة" },
    { n: "VFX/SFX", h: "تأثير على كل مهارة" },
    { n: "Character Select", h: "لائحة شخصيات" }
  ],
  progression: "مستويات: كل مستوى كيفتح مهارة. الشخصيات كتشري بالفلوس ولا Robux.",
  winLose: "قتال 1 ضد 1 ولا فرق. اللي كيبقى واقف كيربح.",
  zones: [
    { n: "الساحة", s: "100×100", c: "أرضية مستوية + غطاء" },
    { n: "منطقة الانتظار", s: "30×30", c: "Character Select" },
    { n: "منصة التتويج", s: "15×15", c: "الفائز كيبان هنا" }
  ],
  explorer: [
    { p: "Workspace/Arena", k: "Folder", d: "الساحة" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "Skill، Hit، CharacterSelect" },
    { p: "ReplicatedStorage/Characters", k: "Folder", d: "بيانات الشخصيات" },
    { p: "ServerScriptService/CombatServer", k: "Script", d: "الضرر والمهارات" },
    { p: "StarterGui/AnimeHud", k: "ScreenGui", d: "الصحة، Ki، المهارات" },
    { p: "StarterPlayerScripts/Skills", k: "LocalScript", d: "أزرار المهارات" }
  ],
  lighting: { brightness: 1.6, clock: 17, ambient: [90, 80, 120], fog: [140, 110, 180], fogStart: 120, fogEnd: 800 },
  gui: [
    { n: "AnimeHud", w: "StarterGui", d: "الصحة + Ki + أزرار المهارات" },
    { n: "CharacterSelect", w: "StarterGui", d: "لائحة الشخصيات" }
  ],
  passes: [
    { n: "شخصية خاصة", p: 399, d: "شخصية VIP" },
    { n: "2x XP", p: 199, d: "مضاعف" },
    { n: "تأثير خاص", p: 149, d: "VFX خاص" }
  ],
  products: [
    { n: "1,000 فلوس", p: 99, d: "فلوس" },
    { n: "مهارة مؤقتة", p: 49, d: "مهارة لجولة" }
  ],
  toolbox: ["anime", "sword", "arena", "vfx", "combat"],
  scripts: [
    {
      id: "anime_skills", title: "المهارات والضرر", file: "ServerScriptService/Skills.server.lua",
      place: "ServerScriptService", desc: "كيستقبل المهارة من الكليان، كيتحقق من الCooldown، وكيضر أقرب خصم قدام اللاعب.",
      code: `-- المهارات
local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")

local remotes = RS:FindFirstChild("Remotes")
if not remotes then
	remotes = Instance.new("Folder")
	remotes.Name = "Remotes"
	remotes.Parent = RS
end
local skill = remotes:FindFirstChild("Skill")
if not skill then
	skill = Instance.new("RemoteEvent")
	skill.Name = "Skill"
	skill.Parent = remotes
end

local SKILLS = {
	Punch = { damage = 10, cooldown = 0.4, range = 8 },
	Kick = { damage = 18, cooldown = 1.2, range = 10 },
	Ultimate = { damage = 45, cooldown = 8, range = 16 },
}

local last = {}

skill.OnServerEvent:Connect(function(plr, name)
	local data = SKILLS[name]
	if not data then return end

	local now = os.clock()
	local key = plr.UserId .. "_" .. name
	if last[key] and now - last[key] < data.cooldown then return end
	last[key] = now

	local char = plr.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if not hrp then return end

	for _, other in ipairs(Players:GetPlayers()) do
		if other ~= plr then
			local oc = other.Character
			local ohrp = oc and oc:FindFirstChild("HumanoidRootPart")
			local ohum = oc and oc:FindFirstChildOfClass("Humanoid")
			if ohrp and ohum and ohum.Health > 0 then
				local delta = ohrp.Position - hrp.Position
				if delta.Magnitude < data.range and delta.Unit:Dot(hrp.CFrame.LookVector) > 0.3 then
					ohum:TakeDamage(data.damage)
				end
			end
		end
	end
end)`
    },
    {
      id: "anime_ui", title: "أزرار المهارات", file: "StarterPlayerScripts/SkillButtons.client.lua",
      place: "StarterPlayer > StarterPlayerScripts", desc: "ثلاثة أزرار فالشاشة، كل واحد كيرسل المهارة للسيرفر.",
      code: `-- أزرار المهارات
local RS = game:GetService("ReplicatedStorage")
local plr = game:GetService("Players").LocalPlayer

local remotes = RS:WaitForChild("Remotes", 20)
local skill = remotes and remotes:WaitForChild("Skill", 20)
if not skill then return end

local gui = Instance.new("ScreenGui")
gui.Name = "SkillGui"
gui.ResetOnSpawn = false
gui.Parent = plr:WaitForChild("PlayerGui")

local names = { "Punch", "Kick", "Ultimate" }
for i, name in ipairs(names) do
	local b = Instance.new("TextButton")
	b.Size = UDim2.fromOffset(84, 84)
	b.AnchorPoint = Vector2.new(1, 1)
	b.Position = UDim2.new(1, -20 - (i - 1) * 92, 1, -24)
	b.Text = name
	b.TextScaled = true
	b.BackgroundColor3 = Color3.fromRGB(70, 40, 120)
	b.BackgroundTransparency = 0.25
	b.TextColor3 = Color3.new(1, 1, 1)
	b.Font = Enum.Font.GothamBold
	b.Parent = gui

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(1, 0)
	corner.Parent = b

	b.MouseButton1Click:Connect(function()
		skill:FireServer(name)
	end)
end`
    }
  ]
});

// ---------------- ROLEPLAY ----------------
RG.register({
  id: "rp", name: "رول بلاي / هانغ آوت", en: "Roleplay", icon: "🏠",
  kw: ["رول", "رول بلاي", "rp", "roleplay", "بيت", "وظيفة", "سيارة", "hangout", "مدينة", "شخصية"],
  titles: ["مدينة الأحلام", "حياتي الجديدة", "حي السلام"],
  loop: [
    "اللاعب كيختار بيت ولا بلاصة وكيسكن فيها",
    "كيختار وظيفة (طبيب، بوليس، بائع) وكيربح فلوس",
    "كيشري أثاث وموبيليا لبيتو",
    "كيتفاعل مع اللاعبين الآخرين فالسيتي",
    "كيفتح بيوت أغلى وسيارات"
  ],
  mechanics: [
    { n: "House System", h: "كل لاعب عندو بيت، كيدخل بالباب" },
    { n: "Jobs", h: "وظائف كتعطي فلوس بالوقت" },
    { n: "Morphs", h: "شخصيات كتلبس" },
    { n: "Vehicles", h: "سيارات كتسبون" },
    { n: "Furniture", h: "أثاث كتشريه وكتحطو" }
  ],
  progression: "بيت صغير → بيت كبير → قصر. وظائف أعلى = فلوس أكثر.",
  winLose: "ما كاينش فوز. اللعبة على السوشيال والتراكم.",
  zones: [
    { n: "الساحة العامة", s: "80×80", c: "Spawn + متجر + وظائف" },
    { n: "البيوت", s: "40×40 لكل بيت", c: "بيت كل لاعب" },
    { n: "الشارع", s: "طويل", c: "سيارات + إشارات" }
  ],
  explorer: [
    { p: "Workspace/Houses", k: "Folder", d: "البيوت" },
    { p: "Workspace/Jobs", k: "Folder", d: "بلاصات الوظائف" },
    { p: "ReplicatedStorage/Remotes", k: "Folder", d: "BuyHouse، SetJob، SpawnCar" },
    { p: "ServerScriptService/RPServer", k: "Script", d: "البيوت والوظائف" },
    { p: "StarterGui/RPHud", k: "ScreenGui", d: "الفلوس + الوظيفة" },
    { p: "StarterPlayerScripts/Morphs", k: "LocalScript", d: "تبديل الشخصية" }
  ],
  lighting: { brightness: 2.2, clock: 15, ambient: [130, 130, 140], fog: [200, 210, 230], fogStart: 300, fogEnd: 1600 },
  gui: [
    { n: "RPHud", w: "StarterGui", d: "فلوس + وظيفة" },
    { n: "MorphMenu", w: "StarterGui", d: "لائحة الشخصيات" }
  ],
  passes: [
    { n: "بيت كبير", p: 399, d: "بيت VIP" },
    { n: "سيارة خاصة", p: 299, d: "سيارة VIP" },
    { n: "2x راتب", p: 199, d: "مضاعف" }
  ],
  products: [
    { n: "5,000 فلوس", p: 99, d: "فلوس" },
    { n: "أثاث", p: 49, d: "قطعة أثاث" }
  ],
  toolbox: ["house", "furniture", "car", "city", "job"],
  scripts: [
    {
      id: "rp_jobs", title: "الوظائف والراتب", file: "ServerScriptService/Jobs.server.lua",
      place: "ServerScriptService", desc: "Part سميتها Job_Doctor مثلا كتعطي وظيفة وراتب كل 30 ثانية.",
      code: `-- الوظائف
local Players = game:GetService("Players")

local SALARIES = { Doctor = 50, Police = 40, Cashier = 25, Mechanic = 35 }
local PAY_EVERY = 30

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "^Job_") then
		local job = string.gsub(obj.Name, "^Job_", "")
		obj.Touched:Connect(function(hit)
			local plr = Players:GetPlayerFromCharacter(hit.Parent)
			if not plr then return end
			local tag = plr:FindFirstChild("Job")
			if not tag then
				tag = Instance.new("StringValue")
				tag.Name = "Job"
				tag.Parent = plr
			end
			tag.Value = job
		end)
	end
end

task.spawn(function()
	while true do
		task.wait(PAY_EVERY)
		for _, plr in ipairs(Players:GetPlayers()) do
			local tag = plr:FindFirstChild("Job")
			if tag and SALARIES[tag.Value] then
				local stats = plr:FindFirstChild("leaderstats")
				local coins = stats and stats:FindFirstChild("Coins")
				if coins then coins.Value = coins.Value + SALARIES[tag.Value] end
			end
		end
	end
end)`
    },
    {
      id: "rp_house", title: "البيوت", file: "ServerScriptService/Houses.server.lua",
      place: "ServerScriptService", desc: "Part سميتها HouseDoor كتخلي اللاعب يدخل بيتو، وكتحمي الباب.",
      code: `-- البيوت
local Players = game:GetService("Players")
local PRICE = 500
local owners = {}

for _, obj in ipairs(workspace:GetDescendants()) do
	if obj:IsA("BasePart") and string.find(obj.Name, "HouseDoor") then
		local house = obj.Parent
		obj.Touched:Connect(function(hit)
			local plr = Players:GetPlayerFromCharacter(hit.Parent)
			if not plr then return end

			if not owners[house] then
				local stats = plr:FindFirstChild("leaderstats")
				local coins = stats and stats:FindFirstChild("Coins")
				if not coins or coins.Value < PRICE then return end
				coins.Value = coins.Value - PRICE
				owners[house] = plr
				obj.Color = Color3.fromRGB(80, 200, 120)
				return
			end

			if owners[house] == plr then
				obj.CanCollide = false
				task.wait(2)
				obj.CanCollide = true
			end
		end)
	end
end

Players.PlayerRemoving:Connect(function(plr)
	for house, owner in pairs(owners) do
		if owner == plr then owners[house] = nil end
	end
end)`
    }
  ]
});
