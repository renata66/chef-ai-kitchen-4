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
  heroTitle: "The recipe,\nmade professional.",
  story1: "In food since 1935: the founder sold cheese by bicycle, courtyard by courtyard. The delicatessen came to Verona in 1982, the professional kitchens in 1992.",
  story2: "Today, four locations and a catering operation.",
  story3: "Chef AI turns family recipes into professional technical sheets any cook can read — in any language.",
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
  catStarter: "Starter",
  catFirst: "First course",
  catMain: "Main course",
  catDessert: "Dessert",
  catFinger: "Finger food",
  recipeBook: "Recipe book",
  eventMode: "Event mode",
  allergenChecker: "Allergen checker",
  tools: "Tools",
  newCreations: "New creations",
  search: "Search recipes",
  duplicate: "Duplicate",
  open: "Open",
  noSaved: "Your created sheets will appear here.",
  save: "Save",
  saved: "Saved",
  share: "Share",
  sharing: "Preparing link…",
  copyLink: "Copy link",
  linkCopied: "Link copied",
  selectSheets: "Select sheets for the event",
  addToEvent: "Add",
  inEvent: "In event",
  shoppingList: "Consolidated shopping list",
  equipmentChecklist: "Equipment checklist",
  prepTimeline: "D-1 / D-Day prep timeline",
  totalEventCost: "Total event cost",
  emptyEvent: "Add sheets to build the event.",
  buildEvent: "Build event plan",
  eventCovers: "Covers",
  allergenInput: "Ingredients or menu",
  allergenPlaceholder: "Paste ingredients, or a menu with one dish per line, e.g.\nBigoli al ragù: egg pasta, beef, celery, red wine",
  checkAllergens: "Check allergens",
  analyzing: "Analysing allergens…",
  crossContamination: "Cross-contamination risk",
  allergenMatrix: "Allergen matrix",
  disclaimer: "Support tool only — final validation is the operator's responsibility.",
  detected: "Detected allergens",
  footer: "Built by a family food business — Verona, Italy, since 1935 — for the Fabrizio Romano Builder's Contest",
};

const it: Dict = { catStarter: "Antipasto", catFirst: "Primo", catMain: "Secondo", catDessert: "Dolce", catFinger: "Finger food", sourcing: "Approvvigionamento", totalTime: "Tempo totale", nonLinearWarn: "Scalatura non lineare — verifica queste quantità", allergensPresent: "Allergeni presenti", noAllergens: "Nessun allergene regolamentato rilevato", miseEnPlace: "Mise en place", cooking: "Cottura", haccp: "HACCP", coreTemp: "Temperatura al cuore", blastChill: "Abbattimento", storage: "Conservazione", regeneration: "Rigenerazione", executionSec: "Esecuzione", platingSvc: "Servizio al piatto", buffetSvc: "Servizio buffet", fixedKitchen: "Cucina fissa", mobileCatering: "Mobile / esterno", prepPlan: "Piano di preparazione D-1 / Giorno G", rulesApplied: "Regole professionali applicate", costPerPortion: "Costo / porzione", foodCost: "Food cost", sellingPrice: "Prezzo suggerito", familyBadge: "Eredità", header: "Panoramica", heroTitle: "La ricetta,\nresa professionale.", tagline: "Il cervello di cucina per chef e catering", story1: "Nell'alimentare dal 1935: il fondatore vendeva il formaggio in bicicletta, corte per corte. La gastronomia a Verona arriva nel 1982, le cucine professionali nel 1992.", story2: "Oggi quattro sedi e un'attività di catering.", story3: "Chef AI trasforma le ricette di famiglia in schede tecniche professionali, leggibili da ogni cuoco — in ogni lingua.", unesco: "Nel dicembre 2025 l'UNESCO ha iscritto la cucina italiana tra i Patrimoni Culturali Immateriali — la trasmissione delle ricette di famiglia. Chef AI digitalizza quella trasmissione.", tryDemo: "Prova la demo", demoRecipes: "Ricette di famiglia", createNew: "Crea una scheda tecnica", generatorTitle: "Nuova scheda tecnica", dishLabel: "Piatto", coversLabel: "Coperti", serviceType: "Tipo di servizio", plated: "Al piatto", buffet: "Buffet", finger: "Finger food", contextLabel: "Contesto", restaurant: "Ristorante", banqueting: "Banqueting", catering: "Catering esterno", targetCost: "Food cost obiettivo", allergensAvoid: "Allergeni da evitare", generate: "Genera scheda", generating: "Chef AI sta scrivendo la scheda…", ingredients: "Ingredienti", method: "Procedimento", cost: "Costo", equipment: "Attrezzatura", difficulty: "Difficoltà", portions: "Porzioni", translate: "Lingua", print: "Stampa / PDF", retry: "Riprova", chooseLanguage: "Scegli la lingua", rescale: "Riscala dal vivo", editHint: "Tocca un costo per modificarlo", recipeBook: "Ricettario", eventMode: "Modalità evento", allergenChecker: "Verifica allergeni", tools: "Strumenti", newCreations: "Nuove creazioni", search: "Cerca ricette", duplicate: "Duplica", open: "Apri", share: "Condividi", sharing: "Preparo il link…", copyLink: "Copia link", linkCopied: "Link copiato", noSaved: "Le schede create appariranno qui.", selectSheets: "Seleziona le schede per l'evento", addToEvent: "Aggiungi", inEvent: "Nell'evento", shoppingList: "Lista della spesa consolidata", equipmentChecklist: "Checklist attrezzatura", prepTimeline: "Timeline D-1 / D-Day", totalEventCost: "Costo totale evento", emptyEvent: "Aggiungi schede per costruire l'evento.", buildEvent: "Crea piano evento", eventCovers: "Coperti", allergenInput: "Ingredienti o menù", checkAllergens: "Verifica allergeni", analyzing: "Analisi allergeni…", crossContamination: "Rischio contaminazione crociata", allergenMatrix: "Matrice allergeni", disclaimer: "Strumento di supporto — la validazione finale è responsabilità dell'operatore.", detected: "Allergeni rilevati", footer: "Realizzato da un'azienda alimentare di famiglia — Verona, Italia, dal 1935 — per il Fabrizio Romano Builder's Contest" };
const de: Dict = { story1: "Im Lebensmittelhandel seit 1935: Der Gründer verkaufte Käse mit dem Fahrrad, Hof für Hof. Das Feinkostgeschäft kam 1982 nach Verona, die Profiküchen 1992.", story2: "Heute vier Standorte und ein Catering-Betrieb.", story3: "Chef AI verwandelt Familienrezepte in professionelle technische Datenblätter, lesbar für jeden Koch — in jeder Sprache.", unesco: "Im Dezember 2025 nahm die UNESCO die italienische Küche in das immaterielle Kulturerbe auf — die Weitergabe von Familienrezepten. Chef AI digitalisiert diese Weitergabe.", heroTitle: "Das Rezept,\nprofessionell gemacht.", tagline: "Das Küchenhirn für Köche & Caterer", tryDemo: "Demo testen", demoRecipes: "Familienrezepte", createNew: "Technisches Datenblatt erstellen", generatorTitle: "Neues Datenblatt", dishLabel: "Gericht", coversLabel: "Gedecke", serviceType: "Servierart", plated: "Teller", buffet: "Buffet", finger: "Fingerfood", contextLabel: "Kontext", restaurant: "Restaurant", banqueting: "Bankett", catering: "Außer-Haus-Catering", targetCost: "Ziel-Wareneinsatz", allergensAvoid: "Zu meidende Allergene", generate: "Datenblatt erstellen", generating: "Chef AI schreibt…", ingredients: "Zutaten", method: "Zubereitung", cost: "Kosten", equipment: "Ausstattung", difficulty: "Schwierigkeit", portions: "Portionen", translate: "Sprache", print: "Drucken / PDF", retry: "Erneut", chooseLanguage: "Sprache wählen" };
const fr: Dict = { story1: "Dans l'alimentaire depuis 1935 : le fondateur vendait le fromage à vélo, cour après cour. L'épicerie fine arrive à Vérone en 1982, les cuisines professionnelles en 1992.", story2: "Aujourd'hui, quatre établissements et une activité de traiteur.", story3: "Chef AI transforme les recettes de famille en fiches techniques professionnelles, lisibles par tout cuisinier — dans toutes les langues.", unesco: "En décembre 2025, l'UNESCO a inscrit la cuisine italienne au patrimoine culturel immatériel — la transmission des recettes de famille. Chef AI numérise cette transmission.", heroTitle: "La recette,\nrendue professionnelle.", tagline: "Le cerveau de cuisine pour chefs et traiteurs", tryDemo: "Essayer la démo", demoRecipes: "Recettes de famille", createNew: "Créer une fiche technique", generatorTitle: "Nouvelle fiche technique", dishLabel: "Plat", coversLabel: "Couverts", serviceType: "Type de service", plated: "À l'assiette", buffet: "Buffet", finger: "Finger food", contextLabel: "Contexte", restaurant: "Restaurant", banqueting: "Banquet", catering: "Traiteur externe", targetCost: "Coût matière cible", allergensAvoid: "Allergènes à éviter", generate: "Générer la fiche", generating: "Chef AI rédige…", ingredients: "Ingrédients", method: "Méthode", cost: "Coût", equipment: "Équipement", difficulty: "Difficulté", portions: "Portions", translate: "Langue", print: "Imprimer / PDF", retry: "Réessayer", chooseLanguage: "Choisir la langue" };
const es: Dict = { heroTitle: "La receta,\nhecha profesional.", tagline: "El cerebro de cocina para chefs y catering", story1: "En la alimentación desde 1935: el fundador vendía el queso en bicicleta, patio por patio. La delicatessen llega a Verona en 1982, las cocinas profesionales en 1992.", story2: "Hoy, cuatro locales y un servicio de catering.", story3: "Chef AI convierte las recetas de familia en fichas técnicas profesionales, legibles por cualquier cocinero — en cualquier idioma.", unesco: "En diciembre de 2025 la UNESCO inscribió la cocina italiana como Patrimonio Cultural Inmaterial — la transmisión de las recetas de familia. Chef AI digitaliza esa transmisión.", tryDemo: "Probar la demo", demoRecipes: "Recetas de familia", createNew: "Crear ficha técnica", generatorTitle: "Nueva ficha técnica", dishLabel: "Plato", coversLabel: "Comensales", serviceType: "Tipo de servicio", plated: "Emplatado", buffet: "Bufé", finger: "Finger food", contextLabel: "Contexto", restaurant: "Restaurante", banqueting: "Banquete", catering: "Catering externo", targetCost: "Coste objetivo", allergensAvoid: "Alérgenos a evitar", generate: "Generar ficha", generating: "Chef AI está escribiendo…", ingredients: "Ingredientes", method: "Método", cost: "Coste", equipment: "Equipo", difficulty: "Dificultad", portions: "Raciones", translate: "Idioma", print: "Imprimir / PDF", retry: "Reintentar", chooseLanguage: "Elegir idioma" };
const pt: Dict = { story1: "No ramo alimentar desde 1935: o fundador vendia queijo de bicicleta, pátio a pátio. A charcutaria chega a Verona em 1982, as cozinhas profissionais em 1992.", story2: "Hoje, quatro unidades e uma operação de catering.", story3: "O Chef AI transforma receitas de família em fichas técnicas profissionais, legíveis por qualquer cozinheiro — em qualquer idioma.", unesco: "Em dezembro de 2025 a UNESCO inscreveu a cozinha italiana como Patrimônio Cultural Imaterial — a transmissão das receitas de família. O Chef AI digitaliza essa transmissão.", heroTitle: "A receita,\ntornada profissional.", tagline: "O cérebro da cozinha para chefs e catering", tryDemo: "Testar a demo", demoRecipes: "Receitas de família", createNew: "Criar ficha técnica", generatorTitle: "Nova ficha técnica", dishLabel: "Prato", coversLabel: "Talheres", serviceType: "Tipo de serviço", plated: "Empratado", buffet: "Buffet", finger: "Finger food", contextLabel: "Contexto", restaurant: "Restaurante", banqueting: "Banquete", catering: "Catering externo", targetCost: "Custo-alvo", allergensAvoid: "Alérgenos a evitar", generate: "Gerar ficha", generating: "Chef AI está a escrever…", ingredients: "Ingredientes", method: "Método", cost: "Custo", equipment: "Equipamento", difficulty: "Dificuldade", portions: "Porções", translate: "Idioma", print: "Imprimir / PDF", retry: "Repetir", chooseLanguage: "Escolher idioma" };
const ro: Dict = { catStarter: "Antreu", catFirst: "Primul fel", catMain: "Fel principal", catDessert: "Desert", catFinger: "Finger food", story1: "În domeniul alimentar din 1935: fondatorul vindea brânză cu bicicleta, curte cu curte. Gastronomia ajunge la Verona în 1982, bucătăriile profesionale în 1992.", story2: "Astăzi, patru locații și o activitate de catering.", story3: "Chef AI transformă rețetele de familie în fișe tehnice profesionale, pe care le poate citi orice bucătar — în orice limbă.", unesco: "În decembrie 2025 UNESCO a înscris bucătăria italiană în Patrimoniul Cultural Imaterial — transmiterea rețetelor de familie. Chef AI digitalizează această transmitere.", rescale: "Rescalare live", editHint: "Atinge un cost pentru a-l edita", nonLinearWarn: "Scalare neliniară — verifică aceste cantități", sourcing: "Aprovizionare", totalTime: "Timp total", allergensPresent: "Alergeni prezenți", noAllergens: "Niciun alergen reglementat detectat", miseEnPlace: "Mise en place", cooking: "Gătire", haccp: "HACCP", coreTemp: "Temperatură în centru", blastChill: "Răcire rapidă", storage: "Depozitare", regeneration: "Regenerare", executionSec: "Execuție", platingSvc: "Serviciu la farfurie", buffetSvc: "Serviciu bufet", fixedKitchen: "Bucătărie fixă", mobileCatering: "Mobil / extern", prepPlan: "Plan de pregătire D-1 / Ziua Z", rulesApplied: "Reguli profesionale aplicate", costPerPortion: "Cost / porție", foodCost: "Food cost", sellingPrice: "Preț sugerat", familyBadge: "Moștenire", header: "Prezentare", tools: "Instrumente", recipeBook: "Carte de rețete", eventMode: "Mod eveniment", allergenChecker: "Verificare alergeni", newCreations: "Creații noi", search: "Caută rețete", duplicate: "Duplică", demoRecipes: "Rețete de familie", heroTitle: "Rețeta,\nfăcută profesională.", tagline: "Creierul de bucătărie pentru bucătari și catering", tryDemo: "Încearcă demo", createNew: "Creează fișă tehnică", generatorTitle: "Fișă tehnică nouă", dishLabel: "Preparat", coversLabel: "Porții", serviceType: "Tip de serviciu", plated: "La farfurie", buffet: "Bufet", finger: "Finger food", contextLabel: "Context", restaurant: "Restaurant", banqueting: "Banchet", catering: "Catering extern", targetCost: "Cost țintă", allergensAvoid: "Alergeni de evitat", generate: "Generează fișa", generating: "Chef AI scrie fișa…", ingredients: "Ingrediente", method: "Metodă", cost: "Cost", equipment: "Echipament", difficulty: "Dificultate", portions: "Porții", translate: "Limbă", print: "Printează / PDF", retry: "Reîncearcă", chooseLanguage: "Alege limba" };
const ru: Dict = { story1: "В продуктовом деле с 1935 года: основатель продавал сыр на велосипеде, двор за двором. Гастрономия появилась в Вероне в 1982-м, профессиональные кухни — в 1992-м.", story2: "Сегодня — четыре точки и кейтеринг.", story3: "Chef AI превращает семейные рецепты в профессиональные технические карты, понятные любому повару — на любом языке.", unesco: "В декабре 2025 года ЮНЕСКО внесла итальянскую кухню в список нематериального культурного наследия — передачу семейных рецептов. Chef AI оцифровывает эту передачу.", heroTitle: "Рецепт —\nпо-профессиональному.", tagline: "Кухонный мозг для поваров и кейтеринга", tryDemo: "Демо", demoRecipes: "Семейные рецепты", createNew: "Создать техкарту", generatorTitle: "Новая техкарта", dishLabel: "Блюдо", coversLabel: "Порции", serviceType: "Тип подачи", plated: "На тарелке", buffet: "Буфет", finger: "Фингер-фуд", contextLabel: "Контекст", restaurant: "Ресторан", banqueting: "Банкет", catering: "Выездной кейтеринг", targetCost: "Целевой фудкост", allergensAvoid: "Избегать аллергены", generate: "Создать", generating: "Chef AI пишет…", ingredients: "Ингредиенты", method: "Метод", cost: "Стоимость", equipment: "Оборудование", difficulty: "Сложность", portions: "Порции", translate: "Язык", print: "Печать / PDF", retry: "Повторить", chooseLanguage: "Выбрать язык" };
const pl: Dict = { story1: "W branży spożywczej od 1935 roku: założyciel sprzedawał ser na rowerze, dziedziniec po dziedzińcu. Delikatesy pojawiły się w Weronie w 1982 roku, profesjonalne kuchnie w 1992.", story2: "Dziś cztery lokale i działalność cateringowa.", story3: "Chef AI zamienia rodzinne przepisy w profesjonalne karty techniczne, czytelne dla każdego kucharza — w każdym języku.", unesco: "W grudniu 2025 roku UNESCO wpisało kuchnię włoską na listę niematerialnego dziedzictwa kulturowego — przekazywanie rodzinnych przepisów. Chef AI cyfryzuje ten przekaz.", heroTitle: "Przepis,\nprofesjonalnie.", tagline: "Kuchenny mózg dla kucharzy i cateringu", tryDemo: "Wypróbuj demo", demoRecipes: "Rodzinne przepisy", createNew: "Utwórz kartę techniczną", generatorTitle: "Nowa karta techniczna", dishLabel: "Danie", coversLabel: "Porcje", serviceType: "Rodzaj serwisu", plated: "Na talerzu", buffet: "Bufet", finger: "Finger food", contextLabel: "Kontekst", restaurant: "Restauracja", banqueting: "Bankiet", catering: "Catering zewnętrzny", targetCost: "Docelowy food cost", allergensAvoid: "Alergeny do unikania", generate: "Generuj kartę", generating: "Chef AI pisze…", ingredients: "Składniki", method: "Metoda", cost: "Koszt", equipment: "Sprzęt", difficulty: "Trudność", portions: "Porcje", translate: "Język", print: "Drukuj / PDF", retry: "Ponów", chooseLanguage: "Wybierz język" };
const ar: Dict = { catStarter: "مقبلات", catFirst: "طبق أول", catMain: "طبق رئيسي", catDessert: "حلوى", catFinger: "أطعمة خفيفة", sourcing: "التوريد", totalTime: "الوقت الكلي", nonLinearWarn: "قياس غير خطي — تحقق من هذه الكميات", allergensPresent: "مسببات الحساسية الموجودة", noAllergens: "لم يتم رصد مسببات حساسية منظمة", executionSec: "التنفيذ", heroTitle: "الوصفة،\nباحتراف.", tagline: "العقل المطبخي للطهاة وخدمات الطعام", story1: "في مجال الأغذية منذ 1935: كان المؤسس يبيع الجبن على الدراجة، فناءً بعد فناء. وصل متجر المأكولات الفاخرة إلى فيرونا عام 1982، والمطابخ الاحترافية عام 1992.", story2: "اليوم، أربعة مواقع ونشاط لخدمات الطعام.", story3: "يحوّل Chef AI وصفات العائلة إلى بطاقات فنية احترافية يقرأها أي طاهٍ — بأي لغة.", unesco: "في ديسمبر 2025 أدرجت اليونسكو المطبخ الإيطالي ضمن التراث الثقافي غير المادي — نقل وصفات العائلة. يرقمن Chef AI هذا النقل.", tryDemo: "جرّب العرض", demoRecipes: "وصفات العائلة", createNew: "إنشاء بطاقة فنية", generatorTitle: "بطاقة فنية جديدة", dishLabel: "الطبق", coversLabel: "الحصص", serviceType: "نوع الخدمة", plated: "في الطبق", buffet: "بوفيه", finger: "أطعمة خفيفة", contextLabel: "السياق", restaurant: "مطعم", banqueting: "ولائم", catering: "تموين خارجي", targetCost: "تكلفة الطعام المستهدفة", allergensAvoid: "مسببات الحساسية لتجنبها", generate: "إنشاء البطاقة", generating: "…Chef AI يكتب", ingredients: "المكونات", method: "الطريقة", cost: "التكلفة", equipment: "المعدات", difficulty: "الصعوبة", portions: "الحصص", translate: "اللغة", print: "طباعة / PDF", retry: "إعادة", chooseLanguage: "اختر اللغة", rescale: "إعادة الحساب مباشرة", editHint: "انقر على التكلفة للتعديل", recipeBook: "دفتر الوصفات", eventMode: "وضع الفعالية", allergenChecker: "فاحص المواد المسببة للحساسية", tools: "الأدوات", newCreations: "إبداعات جديدة", search: "ابحث عن وصفات", duplicate: "تكرار", open: "فتح", share: "مشاركة", sharing: "…تجهيز الرابط", copyLink: "نسخ الرابط", linkCopied: "تم نسخ الرابط", noSaved: "ستظهر البطاقات التي أنشأتها هنا.", selectSheets: "اختر البطاقات للفعالية", addToEvent: "إضافة", inEvent: "في الفعالية", shoppingList: "قائمة تسوق موحدة", equipmentChecklist: "قائمة المعدات", prepTimeline: "الجدول الزمني للتحضير", totalEventCost: "التكلفة الإجمالية للفعالية", emptyEvent: "أضف بطاقات لبناء الفعالية.", buildEvent: "إنشاء خطة الفعالية", eventCovers: "الحصص", allergenInput: "المكونات أو القائمة", checkAllergens: "فحص المواد المسببة للحساسية", analyzing: "…جارٍ التحليل", crossContamination: "خطر التلوث المتبادل", allergenMatrix: "مصفوفة المواد المسببة للحساسية", disclaimer: "أداة مساعدة فقط — التحقق النهائي مسؤولية المشغّل.", detected: "المواد المسببة للحساسية المكتشفة", footer: "صُنع بواسطة شركة أغذية عائلية — فيرونا، إيطاليا، منذ 1935" };
const hi: Dict = { story1: "1935 से खाद्य व्यवसाय में: संस्थापक साइकिल पर, आँगन-दर-आँगन पनीर बेचते थे। वेरोना में डेलिकेटेसन 1982 में आया, पेशेवर रसोई 1992 में।", story2: "आज चार ठिकाने और एक कैटरिंग व्यवसाय।", story3: "Chef AI पारिवारिक व्यंजनों को पेशेवर तकनीकी शीट में बदलता है, जिसे हर रसोइया पढ़ सके — हर भाषा में।", unesco: "दिसंबर 2025 में यूनेस्को ने इतालवी व्यंजन को अमूर्त सांस्कृतिक विरासत के रूप में अंकित किया — पारिवारिक व्यंजनों का हस्तांतरण। Chef AI इस हस्तांतरण को डिजिटल बनाता है।", heroTitle: "पकवान,\nपेशेवर अंदाज़ में।", tagline: "शेफ और कैटरिंग के लिए किचन का दिमाग", tryDemo: "डेमो आज़माएँ", demoRecipes: "पारिवारिक व्यंजन", createNew: "तकनीकी शीट बनाएँ", generatorTitle: "नई तकनीकी शीट", dishLabel: "व्यंजन", coversLabel: "सर्विंग", serviceType: "सेवा प्रकार", plated: "प्लेटेड", buffet: "बुफे", finger: "फिंगर फूड", contextLabel: "संदर्भ", restaurant: "रेस्तराँ", banqueting: "बैंक्वेट", catering: "बाहरी कैटरिंग", targetCost: "लक्ष्य फूड कॉस्ट", allergensAvoid: "बचने योग्य एलर्जन", generate: "शीट बनाएँ", generating: "Chef AI लिख रहा है…", ingredients: "सामग्री", method: "विधि", cost: "लागत", equipment: "उपकरण", difficulty: "कठिनाई", portions: "हिस्से", translate: "भाषा", print: "प्रिंट / PDF", retry: "पुनः", chooseLanguage: "भाषा चुनें" };
const ur: Dict = { story1: "1935 سے غذائی کاروبار میں: بانی سائیکل پر، صحن در صحن پنیر بیچتے تھے۔ ورونا میں ڈیلی کیٹیسن 1982 میں آیا، پیشہ ور کچن 1992 میں۔", story2: "آج چار مقامات اور ایک کیٹرنگ کاروبار۔", story3: "Chef AI خاندانی ترکیبوں کو پیشہ ورانہ تکنیکی شیٹس میں بدلتا ہے، جو ہر باورچی پڑھ سکے — ہر زبان میں۔", unesco: "دسمبر 2025 میں یونیسکو نے اطالوی کھانوں کو غیر مادی ثقافتی ورثے کے طور پر شامل کیا — خاندانی ترکیبوں کی منتقلی۔ Chef AI اس منتقلی کو ڈیجیٹل بناتا ہے۔", heroTitle: "ترکیب،\nپیشہ ورانہ انداز میں۔", tagline: "شیفز اور کیٹرنگ کے لیے کچن کا دماغ", tryDemo: "ڈیمو آزمائیں", demoRecipes: "خاندانی ترکیبیں", createNew: "تکنیکی شیٹ بنائیں", generatorTitle: "نئی تکنیکی شیٹ", dishLabel: "ڈش", coversLabel: "سرونگ", serviceType: "سروس کی قسم", plated: "پلیٹڈ", buffet: "بوفے", finger: "فنگر فوڈ", contextLabel: "سیاق", restaurant: "ریستوران", banqueting: "ضیافت", catering: "بیرونی کیٹرنگ", targetCost: "ہدف فوڈ کاسٹ", allergensAvoid: "بچنے والے الرجن", generate: "شیٹ بنائیں", generating: "…Chef AI لکھ رہا ہے", ingredients: "اجزاء", method: "طریقہ", cost: "لاگت", equipment: "آلات", difficulty: "دشواری", portions: "حصے", translate: "زبان", print: "پرنٹ / PDF", retry: "دوبارہ", chooseLanguage: "زبان منتخب کریں" };
const zh: Dict = { story1: "自1935年经营食品：创始人骑着自行车，一个院子一个院子地卖奶酪。1982年在维罗纳开设熟食店，1992年建立专业厨房。", story2: "如今拥有四家门店和一项餐饮外烩业务。", story3: "Chef AI 将家传食谱转化为专业技术表，任何厨师都能读懂——以任何语言。", unesco: "2025年12月，联合国教科文组织将意大利美食列入非物质文化遗产——家传食谱的传承。Chef AI 将这种传承数字化。", heroTitle: "家传食谱，\n专业呈现。", tagline: "为厨师与餐饮服务的厨房大脑", tryDemo: "试用演示", demoRecipes: "家庭食谱", createNew: "创建技术表", generatorTitle: "新技术表", dishLabel: "菜品", coversLabel: "份数", serviceType: "服务类型", plated: "摆盘", buffet: "自助餐", finger: "手指食物", contextLabel: "场景", restaurant: "餐厅", banqueting: "宴会", catering: "外送餐饮", targetCost: "目标食材成本", allergensAvoid: "需避免的过敏原", generate: "生成技术表", generating: "Chef AI 正在撰写…", ingredients: "配料", method: "做法", cost: "成本", equipment: "设备", difficulty: "难度", portions: "份量", translate: "语言", print: "打印 / PDF", retry: "重试", chooseLanguage: "选择语言" };
const ja: Dict = { story1: "1935年から食の世界へ。創業者は自転車でチーズを売り歩きました。ヴェローナに食料品店を構えたのは1982年、プロの厨房は1992年。", story2: "現在は4店舗とケータリング事業を展開。", story3: "Chef AI は家族のレシピをプロの技術シートに変換し、どんな料理人でも読めます——どんな言語でも。", unesco: "2025年12月、ユネスコはイタリア料理を無形文化遺産に登録しました——家族のレシピの継承です。Chef AI はその継承をデジタル化します。", heroTitle: "レシピを、\nプロ仕様に。", tagline: "シェフとケータリングのためのキッチンの頭脳", tryDemo: "デモを試す", demoRecipes: "家族のレシピ", createNew: "技術シートを作成", generatorTitle: "新しい技術シート", dishLabel: "料理", coversLabel: "人前", serviceType: "サービス形式", plated: "プレート", buffet: "ビュッフェ", finger: "フィンガーフード", contextLabel: "コンテキスト", restaurant: "レストラン", banqueting: "宴会", catering: "出張ケータリング", targetCost: "目標原価率", allergensAvoid: "避けるアレルゲン", generate: "シートを生成", generating: "Chef AI が作成中…", ingredients: "材料", method: "手順", cost: "コスト", equipment: "設備", difficulty: "難易度", portions: "分量", translate: "言語", print: "印刷 / PDF", retry: "再試行", chooseLanguage: "言語を選択" };
const ko: Dict = { story1: "1935년부터 식품업에 종사: 창업자는 자전거로 마당마다 치즈를 팔았습니다. 1982년 베로나에 식료품점을, 1992년 전문 주방을 열었습니다.", story2: "오늘날 네 곳의 매장과 케이터링 사업을 운영합니다.", story3: "Chef AI는 가족 레시피를 전문 기술 시트로 바꿔, 어떤 요리사도 읽을 수 있습니다 — 어떤 언어로든.", unesco: "2025년 12월 유네스코는 이탈리아 요리를 무형문화유산으로 등재했습니다 — 가족 레시피의 전승입니다. Chef AI는 그 전승을 디지털화합니다.", heroTitle: "레시피를,\n전문가답게.", tagline: "셰프와 케이터링을 위한 주방의 두뇌", tryDemo: "데모 체험", demoRecipes: "가족 레시피", createNew: "기술 시트 만들기", generatorTitle: "새 기술 시트", dishLabel: "요리", coversLabel: "인분", serviceType: "서비스 유형", plated: "플레이팅", buffet: "뷔페", finger: "핑거 푸드", contextLabel: "컨텍스트", restaurant: "레스토랑", banqueting: "연회", catering: "출장 케이터링", targetCost: "목표 원가율", allergensAvoid: "피할 알레르겐", generate: "시트 생성", generating: "Chef AI 작성 중…", ingredients: "재료", method: "조리법", cost: "비용", equipment: "장비", difficulty: "난이도", portions: "분량", translate: "언어", print: "인쇄 / PDF", retry: "다시", chooseLanguage: "언어 선택" };

const ALL: Record<string, Dict> = { en, it, de, fr, es, pt, ro, ru, pl, ar, hi, ur, zh, ja, ko };

export const makeT = (lang: string) => (key: string): string =>
  (ALL[lang] && ALL[lang][key]) || en[key] || key;
