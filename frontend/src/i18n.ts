// UI string localisation. `en` is the complete reference set; other languages
// provide the high-traffic chrome and fall back to English via t().
export const LANGS: { code: string; label: string; rtl?: boolean }[] = [
  { code: "en", label: "English" },
  { code: "it", label: "Italiano" },
  { code: "de", label: "Deutsch" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "pt", label: "Português" },
  { code: "ro", label: "Română" },
  { code: "ru", label: "Русский" },
  { code: "pl", label: "Polski" },
  { code: "ar", label: "العربية", rtl: true },
  { code: "hi", label: "हिन्दी" },
  { code: "ur", label: "اردو", rtl: true },
  { code: "zh", label: "中文" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
];

export const isRTL = (code: string) => code === "ar" || code === "ur";

type Dict = Record<string, string>;

const en: Dict = {
  tagline: "The kitchen brain for chefs & caterers",
  story1: "Born a bottega in Verona in 1935. Professional kitchens since 1992.",
  story2: "A brigade that speaks Italian, Romanian and Moldovan — four locations and a catering operation.",
  story3: "Chef AI turns family recipes into professional technical sheets any line cook can read.",
  unesco: "In December 2025 UNESCO inscribed Italian cuisine as Intangible Cultural Heritage — the transmission of family recipes. Chef AI digitises that transmission.",
  tryDemo: "Try the demo",
  demoRecipes: "Family recipes",
  orCreate: "Or create a new sheet",
  createNew: "Create a technical sheet",
  generatorTitle: "New technical sheet",
  generatorSub: "Describe the dish in plain words and set the service parameters.",
  dishLabel: "Dish",
  dishPh: "e.g. Risotto with saffron and bone marrow",
  coversLabel: "Covers",
  serviceType: "Service type",
  plated: "Plated",
  buffet: "Buffet",
  finger: "Finger food",
  contextLabel: "Context",
  restaurant: "Restaurant",
  banqueting: "Banqueting",
  catering: "Off-site catering",
  targetCost: "Target food cost",
  allergensAvoid: "Allergens to avoid",
  generate: "Generate sheet",
  generating: "Chef AI is writing the sheet…",
  header: "Overview",
  difficulty: "Difficulty",
  sourcing: "Sourcing",
  totalTime: "Total time",
  portions: "Portions",
  ingredients: "Ingredients",
  qty: "Qty",
  cost: "Cost",
  alt: "Alternative",
  allergensPresent: "Allergens present",
  noAllergens: "No regulated allergens detected",
  equipment: "Equipment",
  fixedKitchen: "Fixed kitchen",
  mobileCatering: "Mobile / off-site",
  method: "Method",
  miseEnPlace: "Mise en place",
  cooking: "Cooking",
  haccp: "HACCP",
  coreTemp: "Core temperature",
  blastChill: "Blast chilling",
  storage: "Storage",
  regeneration: "Regeneration",
  executionSec: "Execution",
  platingSvc: "Plated service",
  buffetSvc: "Buffet service",
  container: "Container",
  holding: "Holding",
  maxExposure: "Max exposure",
  prepPlan: "D-1 / D-Day prep plan",
  rulesApplied: "Professional rules applied",
  costPerPortion: "Cost / portion",
  foodCost: "Food cost",
  sellingPrice: "Suggested price",
  translate: "Language",
  translating: "Translating the sheet…",
  print: "Print / PDF",
  retry: "Retry",
  chooseLanguage: "Choose language",
  nonLinearWarn: "Non-linear scaling — verify these quantities",
  rescale: "Live re-scale",
  familyBadge: "Heritage",
  editHint: "Tap a cost to edit",
  yes: "Yes",
  no: "No",
};

const it: Dict = { tryDemo: "Prova la demo", demoRecipes: "Ricette di famiglia", createNew: "Crea una scheda tecnica", generatorTitle: "Nuova scheda tecnica", dishLabel: "Piatto", coversLabel: "Coperti", serviceType: "Tipo di servizio", plated: "Al piatto", buffet: "Buffet", finger: "Finger food", contextLabel: "Contesto", restaurant: "Ristorante", banqueting: "Banqueting", catering: "Catering esterno", targetCost: "Food cost obiettivo", allergensAvoid: "Allergeni da evitare", generate: "Genera scheda", generating: "Chef AI sta scrivendo la scheda…", ingredients: "Ingredienti", method: "Procedimento", cost: "Costo", equipment: "Attrezzatura", difficulty: "Difficoltà", portions: "Porzioni", translate: "Lingua", print: "Stampa / PDF", retry: "Riprova", chooseLanguage: "Scegli la lingua" };
const de: Dict = { tryDemo: "Demo testen", demoRecipes: "Familienrezepte", createNew: "Technisches Datenblatt erstellen", generatorTitle: "Neues Datenblatt", dishLabel: "Gericht", coversLabel: "Gedecke", serviceType: "Servierart", plated: "Teller", buffet: "Buffet", finger: "Fingerfood", contextLabel: "Kontext", restaurant: "Restaurant", banqueting: "Bankett", catering: "Außer-Haus-Catering", targetCost: "Ziel-Wareneinsatz", allergensAvoid: "Zu meidende Allergene", generate: "Datenblatt erstellen", generating: "Chef AI schreibt…", ingredients: "Zutaten", method: "Zubereitung", cost: "Kosten", equipment: "Ausstattung", difficulty: "Schwierigkeit", portions: "Portionen", translate: "Sprache", print: "Drucken / PDF", retry: "Erneut", chooseLanguage: "Sprache wählen" };
const fr: Dict = { tryDemo: "Essayer la démo", demoRecipes: "Recettes de famille", createNew: "Créer une fiche technique", generatorTitle: "Nouvelle fiche technique", dishLabel: "Plat", coversLabel: "Couverts", serviceType: "Type de service", plated: "À l'assiette", buffet: "Buffet", finger: "Finger food", contextLabel: "Contexte", restaurant: "Restaurant", banqueting: "Banquet", catering: "Traiteur externe", targetCost: "Coût matière cible", allergensAvoid: "Allergènes à éviter", generate: "Générer la fiche", generating: "Chef AI rédige…", ingredients: "Ingrédients", method: "Méthode", cost: "Coût", equipment: "Équipement", difficulty: "Difficulté", portions: "Portions", translate: "Langue", print: "Imprimer / PDF", retry: "Réessayer", chooseLanguage: "Choisir la langue" };
const es: Dict = { tryDemo: "Probar la demo", demoRecipes: "Recetas de familia", createNew: "Crear ficha técnica", generatorTitle: "Nueva ficha técnica", dishLabel: "Plato", coversLabel: "Comensales", serviceType: "Tipo de servicio", plated: "Emplatado", buffet: "Bufé", finger: "Finger food", contextLabel: "Contexto", restaurant: "Restaurante", banqueting: "Banquete", catering: "Catering externo", targetCost: "Coste objetivo", allergensAvoid: "Alérgenos a evitar", generate: "Generar ficha", generating: "Chef AI está escribiendo…", ingredients: "Ingredientes", method: "Método", cost: "Coste", equipment: "Equipo", difficulty: "Dificultad", portions: "Raciones", translate: "Idioma", print: "Imprimir / PDF", retry: "Reintentar", chooseLanguage: "Elegir idioma" };
const pt: Dict = { tryDemo: "Testar a demo", demoRecipes: "Receitas de família", createNew: "Criar ficha técnica", generatorTitle: "Nova ficha técnica", dishLabel: "Prato", coversLabel: "Talheres", serviceType: "Tipo de serviço", plated: "Empratado", buffet: "Buffet", finger: "Finger food", contextLabel: "Contexto", restaurant: "Restaurante", banqueting: "Banquete", catering: "Catering externo", targetCost: "Custo-alvo", allergensAvoid: "Alérgenos a evitar", generate: "Gerar ficha", generating: "Chef AI está a escrever…", ingredients: "Ingredientes", method: "Método", cost: "Custo", equipment: "Equipamento", difficulty: "Dificuldade", portions: "Porções", translate: "Idioma", print: "Imprimir / PDF", retry: "Repetir", chooseLanguage: "Escolher idioma" };
const ro: Dict = { tryDemo: "Încearcă demo", demoRecipes: "Rețete de familie", createNew: "Creează fișă tehnică", generatorTitle: "Fișă tehnică nouă", dishLabel: "Preparat", coversLabel: "Porții", serviceType: "Tip de serviciu", plated: "La farfurie", buffet: "Bufet", finger: "Finger food", contextLabel: "Context", restaurant: "Restaurant", banqueting: "Banchet", catering: "Catering extern", targetCost: "Cost țintă", allergensAvoid: "Alergeni de evitat", generate: "Generează fișa", generating: "Chef AI scrie fișa…", ingredients: "Ingrediente", method: "Metodă", cost: "Cost", equipment: "Echipament", difficulty: "Dificultate", portions: "Porții", translate: "Limbă", print: "Printează / PDF", retry: "Reîncearcă", chooseLanguage: "Alege limba" };
const ru: Dict = { tryDemo: "Демо", demoRecipes: "Семейные рецепты", createNew: "Создать техкарту", generatorTitle: "Новая техкарта", dishLabel: "Блюдо", coversLabel: "Порции", serviceType: "Тип подачи", plated: "На тарелке", buffet: "Буфет", finger: "Фингер-фуд", contextLabel: "Контекст", restaurant: "Ресторан", banqueting: "Банкет", catering: "Выездной кейтеринг", targetCost: "Целевой фудкост", allergensAvoid: "Избегать аллергены", generate: "Создать", generating: "Chef AI пишет…", ingredients: "Ингредиенты", method: "Метод", cost: "Стоимость", equipment: "Оборудование", difficulty: "Сложность", portions: "Порции", translate: "Язык", print: "Печать / PDF", retry: "Повторить", chooseLanguage: "Выбрать язык" };
const pl: Dict = { tryDemo: "Wypróbuj demo", demoRecipes: "Rodzinne przepisy", createNew: "Utwórz kartę techniczną", generatorTitle: "Nowa karta techniczna", dishLabel: "Danie", coversLabel: "Porcje", serviceType: "Rodzaj serwisu", plated: "Na talerzu", buffet: "Bufet", finger: "Finger food", contextLabel: "Kontekst", restaurant: "Restauracja", banqueting: "Bankiet", catering: "Catering zewnętrzny", targetCost: "Docelowy food cost", allergensAvoid: "Alergeny do unikania", generate: "Generuj kartę", generating: "Chef AI pisze…", ingredients: "Składniki", method: "Metoda", cost: "Koszt", equipment: "Sprzęt", difficulty: "Trudność", portions: "Porcje", translate: "Język", print: "Drukuj / PDF", retry: "Ponów", chooseLanguage: "Wybierz język" };
const ar: Dict = { tryDemo: "جرّب العرض", demoRecipes: "وصفات العائلة", createNew: "إنشاء بطاقة فنية", generatorTitle: "بطاقة فنية جديدة", dishLabel: "الطبق", coversLabel: "الحصص", serviceType: "نوع الخدمة", plated: "في الطبق", buffet: "بوفيه", finger: "أطعمة خفيفة", contextLabel: "السياق", restaurant: "مطعم", banqueting: "ولائم", catering: "تموين خارجي", targetCost: "تكلفة الطعام المستهدفة", allergensAvoid: "مسببات الحساسية لتجنبها", generate: "إنشاء البطاقة", generating: "…Chef AI يكتب", ingredients: "المكونات", method: "الطريقة", cost: "التكلفة", equipment: "المعدات", difficulty: "الصعوبة", portions: "الحصص", translate: "اللغة", print: "طباعة / PDF", retry: "إعادة", chooseLanguage: "اختر اللغة" };
const hi: Dict = { tryDemo: "डेमो आज़माएँ", demoRecipes: "पारिवारिक व्यंजन", createNew: "तकनीकी शीट बनाएँ", generatorTitle: "नई तकनीकी शीट", dishLabel: "व्यंजन", coversLabel: "सर्विंग", serviceType: "सेवा प्रकार", plated: "प्लेटेड", buffet: "बुफे", finger: "फिंगर फूड", contextLabel: "संदर्भ", restaurant: "रेस्तराँ", banqueting: "बैंक्वेट", catering: "बाहरी कैटरिंग", targetCost: "लक्ष्य फूड कॉस्ट", allergensAvoid: "बचने योग्य एलर्जन", generate: "शीट बनाएँ", generating: "Chef AI लिख रहा है…", ingredients: "सामग्री", method: "विधि", cost: "लागत", equipment: "उपकरण", difficulty: "कठिनाई", portions: "हिस्से", translate: "भाषा", print: "प्रिंट / PDF", retry: "पुनः", chooseLanguage: "भाषा चुनें" };
const ur: Dict = { tryDemo: "ڈیمو آزمائیں", demoRecipes: "خاندانی ترکیبیں", createNew: "تکنیکی شیٹ بنائیں", generatorTitle: "نئی تکنیکی شیٹ", dishLabel: "ڈش", coversLabel: "سرونگ", serviceType: "سروس کی قسم", plated: "پلیٹڈ", buffet: "بوفے", finger: "فنگر فوڈ", contextLabel: "سیاق", restaurant: "ریستوران", banqueting: "ضیافت", catering: "بیرونی کیٹرنگ", targetCost: "ہدف فوڈ کاسٹ", allergensAvoid: "بچنے والے الرجن", generate: "شیٹ بنائیں", generating: "…Chef AI لکھ رہا ہے", ingredients: "اجزاء", method: "طریقہ", cost: "لاگت", equipment: "آلات", difficulty: "دشواری", portions: "حصے", translate: "زبان", print: "پرنٹ / PDF", retry: "دوبارہ", chooseLanguage: "زبان منتخب کریں" };
const zh: Dict = { tryDemo: "试用演示", demoRecipes: "家庭食谱", createNew: "创建技术表", generatorTitle: "新技术表", dishLabel: "菜品", coversLabel: "份数", serviceType: "服务类型", plated: "摆盘", buffet: "自助餐", finger: "手指食物", contextLabel: "场景", restaurant: "餐厅", banqueting: "宴会", catering: "外送餐饮", targetCost: "目标食材成本", allergensAvoid: "需避免的过敏原", generate: "生成技术表", generating: "Chef AI 正在撰写…", ingredients: "配料", method: "做法", cost: "成本", equipment: "设备", difficulty: "难度", portions: "份量", translate: "语言", print: "打印 / PDF", retry: "重试", chooseLanguage: "选择语言" };
const ja: Dict = { tryDemo: "デモを試す", demoRecipes: "家族のレシピ", createNew: "技術シートを作成", generatorTitle: "新しい技術シート", dishLabel: "料理", coversLabel: "人前", serviceType: "サービス形式", plated: "プレート", buffet: "ビュッフェ", finger: "フィンガーフード", contextLabel: "コンテキスト", restaurant: "レストラン", banqueting: "宴会", catering: "出張ケータリング", targetCost: "目標原価率", allergensAvoid: "避けるアレルゲン", generate: "シートを生成", generating: "Chef AI が作成中…", ingredients: "材料", method: "手順", cost: "コスト", equipment: "設備", difficulty: "難易度", portions: "分量", translate: "言語", print: "印刷 / PDF", retry: "再試行", chooseLanguage: "言語を選択" };
const ko: Dict = { tryDemo: "데모 체험", demoRecipes: "가족 레시피", createNew: "기술 시트 만들기", generatorTitle: "새 기술 시트", dishLabel: "요리", coversLabel: "인분", serviceType: "서비스 유형", plated: "플레이팅", buffet: "뷔페", finger: "핑거 푸드", contextLabel: "컨텍스트", restaurant: "레스토랑", banqueting: "연회", catering: "출장 케이터링", targetCost: "목표 원가율", allergensAvoid: "피할 알레르겐", generate: "시트 생성", generating: "Chef AI 작성 중…", ingredients: "재료", method: "조리법", cost: "비용", equipment: "장비", difficulty: "난이도", portions: "분량", translate: "언어", print: "인쇄 / PDF", retry: "다시", chooseLanguage: "언어 선택" };

const ALL: Record<string, Dict> = { en, it, de, fr, es, pt, ro, ru, pl, ar, hi, ur, zh, ja, ko };

export const makeT = (lang: string) => (key: string): string =>
  (ALL[lang] && ALL[lang][key]) || en[key] || key;
