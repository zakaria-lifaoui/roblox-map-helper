// بيانات التطبيق: الأنواع، القياسات، الألوان، السكريبتات، الخطوات
window.DATA = {
  types: [
    { id: "horror", name: "غرفة رعب", icon: "🕯️", note: "ظلام، شموع، عمود، ظل على الحيط" },
    { id: "normal", name: "غرفة عادية", icon: "🧱", note: "غرفة بسيطة مضيئة بلا رعب" },
    { id: "corridor", name: "ممر", icon: "🚪", note: "مدخل من الجهتين، مصابيح فالسقف" },
    { id: "treasure", name: "غرفة كنز", icon: "💎", note: "منصة، صندوق، ضوء على الكنز" }
  ],

  sizes: [
    { id: "small", name: "صغيرة", w: 20, h: 12, gapW: 8, gapH: 8 },
    { id: "medium", name: "متوسطة", w: 30, h: 14, gapW: 8, gapH: 8 },
    { id: "large", name: "كبيرة", w: 44, h: 16, gapW: 10, gapH: 9 }
  ],

  themes: [
    { id: "purple", name: "بنفسجي", wall: [95, 85, 130], floor: [40, 35, 60], ceil: [70, 62, 100], accent: [140, 60, 255], light: [255, 200, 130], swatch: "#8b5cf6" },
    { id: "blue", name: "أزرق", wall: [70, 100, 150], floor: [30, 45, 70], ceil: [55, 80, 120], accent: [60, 190, 255], light: [200, 230, 255], swatch: "#3ba9ff" },
    { id: "red", name: "أحمر", wall: [130, 60, 60], floor: [60, 30, 30], ceil: [100, 45, 45], accent: [255, 80, 80], light: [255, 160, 120], swatch: "#ef4444" },
    { id: "green", name: "أخضر", wall: [70, 120, 90], floor: [30, 55, 45], ceil: [55, 95, 75], accent: [60, 230, 150], light: [200, 255, 220], swatch: "#34d399" },
    { id: "gold", name: "ذهبي", wall: [140, 120, 70], floor: [60, 50, 30], ceil: [110, 95, 55], accent: [255, 210, 90], light: [255, 225, 150], swatch: "#fbbf24" },
    { id: "gray", name: "رمادي", wall: [110, 110, 120], floor: [60, 60, 68], ceil: [90, 90, 100], accent: [220, 220, 230], light: [255, 255, 255], swatch: "#9ca3af" }
  ],

  scripts: [
    {
      id: "door-key",
      title: "باب كيتحل بالمفتاح",
      where: "Script · ServerScriptService",
      desc: "ملي اللاعب كيقيس المفتاح، الباب كيتحل ويولي شفاف. خاصك قطعة اسمها Door وقطعة اسمها Key.",
      code: `-- الباب كيتحل بالمفتاح
-- خاصك: Part اسمها Door، وPart اسمها Key (CanCollide = false، CanTouch = true)

local door = workspace:WaitForChild("Door")
local key = workspace:WaitForChild("Key")
local opened = false

key.Touched:Connect(function(hit)
	if opened then return end
	local hum = hit.Parent:FindFirstChildOfClass("Humanoid")
	if not hum then return end

	opened = true
	key:Destroy()

	-- الباب كيتحل بشوية
	for i = 1, 15 do
		door.Transparency = i / 15
		task.wait(0.03)
	end
	door.Transparency = 1
	door.CanCollide = false
end)`
    },
    {
      id: "key",
      title: "مفتاح كيتاخذ",
      where: "Script · ServerScriptService",
      desc: "مفتاح كيدور ويضوي، وملي اللاعب كيقيسو كيتختا. ستعملو مع سكريبت الباب.",
      code: `-- مفتاح كيدور وكيضوي وكيتاخذ
local RunService = game:GetService("RunService")
local key = workspace:WaitForChild("Key")

key.CanCollide = false
key.CanTouch = true
key.Anchored = true
key.Material = Enum.Material.Neon
key.Color = Color3.fromRGB(255, 220, 0)

local light = Instance.new("PointLight")
light.Color = Color3.fromRGB(255, 220, 0)
light.Range = 12
light.Brightness = 2
light.Parent = key

local baseY = key.Position.Y
RunService.Heartbeat:Connect(function()
	local t = tick()
	key.CFrame = CFrame.new(key.Position.X, baseY + math.sin(t * 2) * 0.4, key.Position.Z)
		* CFrame.Angles(0, t * 2, 0)
end)

key.Touched:Connect(function(hit)
	if not hit.Parent:FindFirstChildOfClass("Humanoid") then return end
	key:Destroy()
end)`
    },
    {
      id: "flicker",
      title: "لمبة كتفركش (Flicker)",
      where: "Script · ServerScriptService",
      desc: "ضو كيطفى ويشعل بشكل عشوائي. خاصك Part اسمها Lamp.",
      code: `-- لمبة كتفركش
local lamp = workspace:WaitForChild("Lamp")

lamp.Material = Enum.Material.Neon
lamp.Color = Color3.fromRGB(255, 235, 180)

local light = lamp:FindFirstChildOfClass("PointLight")
if not light then
	light = Instance.new("PointLight")
	light.Parent = lamp
end
light.Range = 40
light.Brightness = 3
light.Shadows = true
light.Color = Color3.fromRGB(255, 225, 170)

while true do
	task.wait(math.random(2, 8) / 10)
	light.Enabled = not light.Enabled
	lamp.Material = light.Enabled and Enum.Material.Neon or Enum.Material.SmoothPlastic

	-- مرات كتفركش بسرعة
	if math.random() < 0.25 then
		for i = 1, 3 do
			task.wait(0.06)
			light.Enabled = not light.Enabled
			lamp.Material = light.Enabled and Enum.Material.Neon or Enum.Material.SmoothPlastic
		end
	end
end`
    },
    {
      id: "teleport",
      title: "تيليبورت للغرفة الجاية",
      where: "Script · ServerScriptService",
      desc: "ملي اللاعب كيقيس الپلاكة كيتنقل للبلاصة اللي سميتها Room2Spawn.",
      code: `-- تيليبورت للغرفة الجاية
-- خاصك: Part اسمها TeleportPad، وPart اسمها Room2Spawn (بلاصة الوصول)

local pad = workspace:WaitForChild("TeleportPad")
local target = workspace:WaitForChild("Room2Spawn")
local cooldown = {}

pad.Touched:Connect(function(hit)
	local char = hit.Parent
	local hum = char:FindFirstChildOfClass("Humanoid")
	if not hum then return end

	local plr = game:GetService("Players"):GetPlayerFromCharacter(char)
	if not plr or cooldown[plr] then return end

	cooldown[plr] = true
	char:PivotTo(target.CFrame + Vector3.new(0, 4, 0))
	task.wait(1.5)
	cooldown[plr] = nil
end)`
    },
    {
      id: "timer",
      title: "مؤقت تنازلي",
      where: "LocalScript · StarterPlayer › StarterPlayerScripts",
      desc: "عداد فوق الشاشة كينقص من 60 حتى 0، وكيولي أحمر فآخر 10 ثواني.",
      code: `-- مؤقت تنازلي فوق الشاشة
local TOTAL = 60
local plr = game:GetService("Players").LocalPlayer

local gui = Instance.new("ScreenGui")
gui.Name = "TimerGui"
gui.ResetOnSpawn = false
gui.Parent = plr:WaitForChild("PlayerGui")

local label = Instance.new("TextLabel")
label.Size = UDim2.fromOffset(150, 54)
label.Position = UDim2.new(0.5, -75, 0, 12)
label.BackgroundColor3 = Color3.fromRGB(20, 20, 30)
label.BackgroundTransparency = 0.25
label.TextColor3 = Color3.fromRGB(255, 220, 120)
label.Font = Enum.Font.GothamBold
label.TextScaled = true
label.Text = tostring(TOTAL)
label.Parent = gui

for i = TOTAL, 0, -1 do
	label.Text = tostring(i)
	if i <= 10 then
		label.TextColor3 = Color3.fromRGB(255, 70, 70)
	end
	task.wait(1)
end
label.Text = "خلص الوقت!"`
    },
    {
      id: "sb-room",
      title: "Shadowbound: الغرفة كاملة",
      where: "Script · ServerScriptService",
      desc: "السكريبت اللي بنى غرفة Shadowbound: الحيوط، الضو، الظل، المفتاح، الباب والحاجز. كيبني الغرفة ملي كتدير Play.",
      code: `local RS = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Lighting = game:GetService("Lighting")

Lighting.Brightness = 0
Lighting.ClockTime = 0
Lighting.Ambient = Color3.fromRGB(12, 10, 25)
Lighting.OutdoorAmbient = Color3.fromRGB(12, 10, 25)

for _, v in ipairs(workspace:GetDescendants()) do
	if v:IsA("SpawnLocation") then v:Destroy() end
end

local function part(name, size, pos, color, mat)
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Position = pos
	p.Color = color
	p.Material = mat or Enum.Material.Brick
	p.Anchored = true
	p.Parent = workspace
	return p
end

local wallColor = Color3.fromRGB(95, 85, 130)
part("Floor", Vector3.new(40, 1, 40), Vector3.new(0, -0.5, 0), Color3.fromRGB(40, 35, 60), Enum.Material.Slate)
part("BackWall", Vector3.new(40, 20, 1), Vector3.new(0, 10, -20.5), wallColor)
part("LeftWall", Vector3.new(1, 20, 40), Vector3.new(-20.5, 10, 0), wallColor)
part("RightWall", Vector3.new(1, 20, 40), Vector3.new(20.5, 10, 0), wallColor)
part("FrontWall", Vector3.new(40, 20, 1), Vector3.new(0, 10, 20.5), wallColor)
part("Roof", Vector3.new(40, 1, 40), Vector3.new(0, 20.5, 0), wallColor)

local spawn = Instance.new("SpawnLocation")
spawn.Name = "RoomSpawn"
spawn.Size = Vector3.new(6, 1, 6)
spawn.Position = Vector3.new(0, 0.5, 8)
spawn.Anchored = true
spawn.Transparency = 1
spawn.Neutral = true
spawn.Parent = workspace

local lamp = part("Lamp", Vector3.new(2, 2, 2), Vector3.new(0, 10, 12), Color3.fromRGB(255, 200, 130), Enum.Material.Neon)
lamp.Shape = Enum.PartType.Ball
local ll = Instance.new("PointLight")
ll.Color = Color3.fromRGB(255, 200, 130)
ll.Brightness = 3
ll.Range = 60
ll.Shadows = true
ll.Parent = lamp

local shadow = part("Shadow", Vector3.new(3, 5, 0.4), Vector3.new(-14, 2.5, -19.6), Color3.new(0, 0, 0), Enum.Material.SmoothPlastic)
shadow.CanCollide = false
local sl = Instance.new("PointLight")
sl.Color = Color3.fromRGB(130, 70, 255)
sl.Range = 12
sl.Parent = shadow
local head = part("ShadowHead", Vector3.new(2.6, 2.6, 0.4), shadow.Position + Vector3.new(0, 3.8, 0), Color3.new(0, 0, 0), Enum.Material.SmoothPlastic)
head.Shape = Enum.PartType.Ball
head.CanCollide = false

local key = part("Key", Vector3.new(1.5, 1.5, 0.5), Vector3.new(15, 10, -19.5), Color3.fromRGB(255, 220, 0), Enum.Material.Neon)
key.CanCollide = false
local kl = Instance.new("PointLight")
kl.Color = Color3.fromRGB(255, 220, 0)
kl.Range = 10
kl.Parent = key

local door = part("Door", Vector3.new(4, 8, 0.6), Vector3.new(17, 4, -19.4), Color3.fromRGB(120, 70, 30), Enum.Material.Wood)
door.CanCollide = false
local doorOpen = false

local BX = 5
local GAP_LOW = 4 + math.random() * 10
local GAP_HIGH = GAP_LOW + 4
local function bar(name, y1, y2)
	local h = y2 - y1
	if h <= 0 then return end
	local p = part(name, Vector3.new(1, h, 0.3), Vector3.new(BX, y1 + h / 2, -19.3), Color3.fromRGB(140, 60, 255), Enum.Material.Neon)
	p.CanCollide = false
end
bar("BarrierLow", 0, GAP_LOW)
bar("BarrierHigh", GAP_HIGH, 20)

local remote = Instance.new("RemoteEvent")
remote.Name = "ShadowMove"
remote.Parent = RS
local dirX, dirY = 0, 0
remote.OnServerEvent:Connect(function(_, dx, dy)
	if type(dx) ~= "number" or type(dy) ~= "number" then return end
	dirX = math.clamp(dx, -1, 1)
	dirY = math.clamp(dy, -1, 1)
end)

local SPEED = 14
RunService.Heartbeat:Connect(function(dt)
	local pos = shadow.Position
	local x = math.clamp(pos.X + dirX * SPEED * dt, -17, 18)
	local y = math.clamp(pos.Y + dirY * SPEED * dt, 2.5, 16)
	if pos.X < BX and x >= BX - 1.5 and (y < GAP_LOW or y > GAP_HIGH) then
		x = BX - 1.5
	elseif pos.X > BX and x <= BX + 1.5 and (y < GAP_LOW or y > GAP_HIGH) then
		x = BX + 1.5
	end
	shadow.Position = Vector3.new(x, y, pos.Z)
	head.Position = shadow.Position + Vector3.new(0, 3.8, 0)

	if key.Parent and (Vector3.new(x, y, 0) - Vector3.new(key.Position.X, key.Position.Y, 0)).Magnitude < 3 then
		key:Destroy()
		doorOpen = true
		door.Transparency = 0.8
		door.Color = Color3.fromRGB(0, 255, 120)
	end
end)`
    },
    {
      id: "sb-controls",
      title: "Shadowbound: أزرار الأسهم",
      where: "LocalScript · StarterPlayer › StarterPlayerScripts",
      desc: "أربعة أزرار دائرية فالشاشة كتحرك الظل. كتخدم مع سكريبت الغرفة كاملة.",
      code: `local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")
local remote = RS:WaitForChild("ShadowMove", 15)
if not remote then return end

local gui = Instance.new("ScreenGui")
gui.Name = "ShadowControls"
gui.ResetOnSpawn = false
gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")

local function btn(text, x, y, dx, dy)
	local b = Instance.new("TextButton")
	b.Size = UDim2.fromOffset(70, 70)
	b.AnchorPoint = Vector2.new(1, 1)
	b.Position = UDim2.new(1, x, 1, y)
	b.Text = text
	b.TextSize = 36
	b.BackgroundColor3 = Color3.fromRGB(60, 30, 120)
	b.BackgroundTransparency = 0.35
	b.TextColor3 = Color3.new(1, 1, 1)
	b.Parent = gui

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(1, 0)
	corner.Parent = b

	local stroke = Instance.new("UIStroke")
	stroke.Color = Color3.fromRGB(150, 100, 255)
	stroke.Thickness = 2
	stroke.Parent = b

	b.MouseButton1Down:Connect(function() remote:FireServer(dx, dy) end)
	b.MouseButton1Up:Connect(function() remote:FireServer(0, 0) end)
	b.MouseLeave:Connect(function() remote:FireServer(0, 0) end)
end

btn("⬆", -100, -170, 0, 1)
btn("⬇", -100, -20, 0, -1)
btn("⬅", -180, -95, -1, 0)
btn("➡", -20, -95, 1, 0)`
    }
  ],

  steps: [
    { t: "حل Rustudio ودير New Experience ثم Baseplate", s: "Baseplate فارغة، ماشي قالب فيه بزاف ديال الحوايج." },
    { t: "من تاب «الماب» كتب فكرة الماب", s: "مثال: سجن مهجور، محطة فضاء، غابة فالليل. ولا اختار وحدة من الاقتراحات." },
    { t: "اختار القياس واضغط «ولّد الماب»", s: "صغير = 3 غرف، متوسط = 4، كبير = 6." },
    { t: "اضغط «انسخ سكريبت الماب كامل»", s: "السكريبت واحد فيه كلشي: الغرف، الممرات، الأبواب، المفاتيح، الإضاءة، والپروپس." },
    { t: "فـServerScriptService دير Script جديد والصق فيه السكريبت", s: "من Explorer: + جنب ServerScriptService ثم Script، دابل كليك، Select All، حذف، لصق." },
    { t: "دير Play وشوف الماب", s: "الماب كيتبنى فـPlay. فـEdit كتبان خاوية، هادشي عادي." },
    { t: "دور على المفتاح فكل غرفة وحل الباب", s: "كل باب عندو مفتاح فالغرفة اللي قبلو. آخر غرفة فيها پلاكة النهاية." },
    { t: "إلا بغيتي تبدل: بدل الفكرة ولا القياس وعاود ولّد", s: "كل مرة كيعطيك ماب جديد. وإلا بغيتي تدير بيدك، تاب «القطع» فيه كل قطعة بتفاصيلها." },
    { t: "دير File ثم Save", s: "سجل كل مرة باش ما يضيعش عليك المشروع." }
  ]
};
