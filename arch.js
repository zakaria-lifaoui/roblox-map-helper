// الأنماط (archetypes) للمابات: كلمات مفتاحية + ألوان + مواد + إضاءة + پروپس
window.ARCH = [
  {
    id: "prison", name: "سجن", en: "Prison",
    kw: ["سجن", "حبس", "زنزان", "سجين", "معتقل", "محبس", "prison", "jail", "cell", "warden"],
    wall: [92, 96, 104], floor: [58, 60, 66], ceil: [74, 78, 86], accent: [230, 90, 60], light: [220, 200, 160],
    matWall: "Concrete", matFloor: "Pavement", matProp: "Metal", matAccent: "Metal",
    light2: { brightness: 0.6, clock: 0, ambient: [30, 32, 38], fog: [26, 28, 34], fogStart: 20, fogEnd: 220 },
    props: ["bars", "crate", "lamp", "pillar"],
    blurb: "زنزانات، حيوط خرسانة، قضبان، وضو خفيف"
  },
  {
    id: "mansion", name: "قصر مهجور", en: "Mansion",
    kw: ["قصر", "منزل", "فيلا", "بيت", "شقة", "mansion", "house", "villa", "manor", "home"],
    wall: [96, 74, 62], floor: [58, 44, 38], ceil: [80, 62, 52], accent: [220, 180, 90], light: [255, 190, 120],
    matWall: "WoodPlanks", matFloor: "Marble", matProp: "Wood", matAccent: "Fabric",
    light2: { brightness: 0.8, clock: 0, ambient: [34, 26, 24], fog: [30, 24, 22], fogStart: 25, fogEnd: 260 },
    props: ["pillar", "torch", "statue", "desk"],
    blurb: "باركيه، حيوط خشب، شمعدان، وتماثيل"
  },
  {
    id: "forest", name: "غابة فالليل", en: "Night forest",
    kw: ["غابة", "شجر", "شجرة", "برية", "forest", "woods", "jungle", "tree"],
    wall: [58, 74, 52], floor: [46, 60, 42], ceil: [40, 52, 40], accent: [120, 200, 120], light: [150, 210, 170],
    matWall: "Wood", matFloor: "Ground", matProp: "Wood", matAccent: "LeafyGrass",
    light2: { brightness: 0.5, clock: 0, ambient: [20, 30, 24], fog: [18, 28, 24], fogStart: 10, fogEnd: 140 },
    props: ["tree", "rock", "torch", "rock"],
    blurb: "أشجار، صخور، ضباب خفيف، وضو قمر"
  },
  {
    id: "space", name: "محطة فضاء", en: "Space station",
    kw: ["فضاء", "محطة", "مركبة", "سفينة", "كوكب", "قمر", "نجوم", "space", "station", "ship", "sci", "orbit"],
    wall: [180, 186, 198], floor: [120, 126, 140], ceil: [150, 156, 170], accent: [80, 200, 255], light: [200, 240, 255],
    matWall: "Metal", matFloor: "DiamondPlate", matProp: "SmoothPlastic", matAccent: "Neon",
    light2: { brightness: 1.1, clock: 0, ambient: [40, 44, 56], fog: [10, 12, 20], fogStart: 60, fogEnd: 400 },
    props: ["console", "pipe", "crate", "lamp"],
    blurb: "معدن، أضواء نيون زرقاء، ولوحات تحكم"
  },
  {
    id: "obby", name: "أوبي (قفز)", en: "Obby",
    kw: ["أوبي", "اوبي", "قفز", "حواجز", "سباق", "تحدي", "obby", "parkour", "jump", "obstacle"],
    wall: [90, 140, 220], floor: [60, 90, 160], ceil: [70, 110, 190], accent: [255, 210, 70], light: [255, 245, 220],
    matWall: "SmoothPlastic", matFloor: "SmoothPlastic", matProp: "Neon", matAccent: "Neon",
    light2: { brightness: 1.4, clock: 14, ambient: [90, 100, 120], fog: [150, 180, 220], fogStart: 100, fogEnd: 600 },
    props: ["crate", "lamp", "pillar"],
    pit: true,
    blurb: "حُفر بين الغرف، پلاتفورمات كتقفز عليها"
  },
  {
    id: "dungeon", name: "دنجن / كهف", en: "Dungeon",
    kw: ["دنجن", "قبو", "كهف", "مغارة", "سراديب", "تحت الأرض", "حجر", "dungeon", "cave", "crypt", "catacomb", "underground"],
    wall: [78, 74, 70], floor: [52, 48, 46], ceil: [64, 60, 56], accent: [255, 140, 60], light: [255, 170, 90],
    matWall: "Cobblestone", matFloor: "Slate", matProp: "Rock", matAccent: "Neon",
    light2: { brightness: 0.4, clock: 0, ambient: [18, 16, 18], fog: [14, 12, 14], fogStart: 8, fogEnd: 120 },
    props: ["torch", "rock", "statue", "pillar"],
    blurb: "حجر، مشاعل، وصخور"
  },
  {
    id: "temple", name: "معبد قديم", en: "Temple",
    kw: ["معبد", "هرم", "آثار", "اثار", "فرعون", "رمل", "صحراء", "temple", "pyramid", "ruins", "egypt", "desert"],
    wall: [168, 148, 108], floor: [132, 116, 86], ceil: [150, 132, 98], accent: [255, 200, 90], light: [255, 220, 150],
    matWall: "Sandstone", matFloor: "Sand", matProp: "Sandstone", matAccent: "Neon",
    light2: { brightness: 1.2, clock: 13, ambient: [80, 70, 50], fog: [190, 170, 130], fogStart: 40, fogEnd: 400 },
    props: ["pillar", "statue", "torch", "rock"],
    blurb: "حجر رملي، أعمدة، وتماثيل"
  },
  {
    id: "hospital", name: "مستشفى", en: "Hospital",
    kw: ["مستشفى", "مشفى", "عيادة", "طبيب", "مرض", "hospital", "clinic", "ward", "medical"],
    wall: [200, 205, 210], floor: [150, 170, 175], ceil: [220, 224, 228], accent: [230, 70, 70], light: [235, 245, 255],
    matWall: "SmoothPlastic", matFloor: "CeramicTiles", matProp: "SmoothPlastic", matAccent: "Neon",
    light2: { brightness: 1.3, clock: 12, ambient: [70, 76, 80], fog: [200, 210, 215], fogStart: 50, fogEnd: 350 },
    props: ["bed", "desk", "lamp", "crate"],
    blurb: "أبيض، بلاط، أسرّة، وضو قوي"
  },
  {
    id: "school", name: "مدرسة", en: "School",
    kw: ["مدرسة", "ثانوية", "جامعة", "قسم", "قاعة", "تلاميذ", "school", "classroom", "college"],
    wall: [176, 170, 150], floor: [110, 100, 90], ceil: [196, 190, 170], accent: [70, 140, 90], light: [240, 240, 220],
    matWall: "Plaster", matFloor: "WoodPlanks", matProp: "Wood", matAccent: "Neon",
    light2: { brightness: 1.2, clock: 11, ambient: [70, 70, 64], fog: [190, 190, 180], fogStart: 60, fogEnd: 380 },
    props: ["desk", "lamp", "crate", "pillar"],
    blurb: "طاولات، سبورة، وضو عادي"
  },
  {
    id: "factory", name: "مصنع مهجور", en: "Factory",
    kw: ["مصنع", "مستودع", "ورشة", "ماكينات", "factory", "warehouse", "workshop", "plant"],
    wall: [104, 104, 98], floor: [70, 70, 66], ceil: [88, 88, 82], accent: [255, 150, 40], light: [255, 200, 130],
    matWall: "CorrodedMetal", matFloor: "Concrete", matProp: "Metal", matAccent: "Neon",
    light2: { brightness: 0.7, clock: 0, ambient: [28, 28, 26], fog: [30, 30, 28], fogStart: 20, fogEnd: 220 },
    props: ["crate", "pipe", "barrel", "lamp"],
    blurb: "معدن صدأ، صناديق، ومواسير"
  }
];

// نمط احتياطي ملي ما كاينش تطابق
window.ARCH_FALLBACK = {
  id: "generic", name: "مغامرة", en: "Adventure",
  kw: [],
  wall: [96, 88, 120], floor: [52, 48, 66], ceil: [74, 68, 92], accent: [170, 120, 255], light: [255, 210, 160],
  matWall: "Brick", matFloor: "Slate", matProp: "Wood", matAccent: "Neon",
  light2: { brightness: 0.7, clock: 0, ambient: [26, 24, 34], fog: [22, 20, 30], fogStart: 20, fogEnd: 220 },
  props: ["pillar", "crate", "torch", "rock"],
  blurb: "غرف متصلة، مفاتيح، وأبواب"
};

// تطبيع النص العربي/اللاتيني باش المطابقة تخدم
window.normalizeIdea = function (s) {
  if (!s) return "";
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")   // تشكيل + تطويل
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ؤئ]/g, "ء")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
};
