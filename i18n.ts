import type {
  AdminReportType,
  CustomExercise,
  CustomMeal
} from './catalog.js';
import type {
  BmiCategoryKey,
  ExerciseCategory,
  Meal,
  MealId,
  MealTag,
  MonthlyNutritionTheme,
  PrescriptionUnit,
  RewardLevelKey
} from './plan-data.js';
import type { BiologicalSex, Habits, Measurements, ProteinGoal, RewardBadgeId } from './progress.js';
import type { PeptideCategory } from './peptides-data.js';

export type Lang = 'en' | 'es';

export function normalizeLang(value: unknown): Lang {
  if (typeof value !== 'string') return 'en';
  const normalized = value.trim().toLowerCase();
  if (normalized === 'es' || normalized === 'es-419') return 'es';
  return 'en';
}

export const DAY_NAMES_ES: Record<string, string> = {
  Monday: 'Lunes',
  Tuesday: 'Martes',
  Wednesday: 'Miércoles',
  Thursday: 'Jueves',
  Friday: 'Viernes',
  Saturday: 'Sábado',
  Sunday: 'Domingo'
};

export function localizeDay(dayName: string, lang: Lang): string {
  if (lang === 'en') return dayName;
  return DAY_NAMES_ES[dayName] ?? dayName;
}

const CATEGORY_ES: Record<ExerciseCategory, string> = {
  chest: 'Pecho',
  biceps: 'Bíceps',
  back: 'Espalda',
  triceps: 'Tríceps',
  legs: 'Piernas',
  cardioCalisthenics: 'Cardio y Calistenia'
};

const CATEGORY_EN: Record<ExerciseCategory, string> = {
  chest: 'Chest',
  biceps: 'Biceps',
  back: 'Back',
  triceps: 'Triceps',
  legs: 'Legs',
  cardioCalisthenics: 'Cardio & Calisthenics'
};

export function localizeCategory(category: ExerciseCategory, lang: Lang): string {
  return lang === 'es' ? CATEGORY_ES[category] : CATEGORY_EN[category];
}

const EQUIPMENT_ES: Record<string, string> = {
  'Free Weights': 'Pesas Libres',
  Machine: 'Máquina',
  Cables: 'Poleas',
  Calisthenics: 'Calistenia',
  'CrossFit Zone': 'Zona CrossFit',
  Exercise: 'Ejercicio'
};

export function localizeEquipment(equipment: string, lang: Lang): string {
  if (lang === 'en') return equipment;
  return EQUIPMENT_ES[equipment] ?? equipment;
}

const UNIT_ES: Record<PrescriptionUnit, string> = {
  Reps: 'Reps',
  Minutes: 'Minutos',
  Seconds: 'Segundos'
};

export function localizeUnit(unit: PrescriptionUnit, lang: Lang): string {
  if (lang === 'en') return unit;
  return UNIT_ES[unit] ?? unit;
}

const SPLIT_TYPE_ES: Record<string, string> = {
  'Day 1: Chest & Biceps': 'Día 1: Pecho y Bíceps',
  'Day 2: Back & Triceps': 'Día 2: Espalda y Tríceps',
  'Day 3: Leg Day': 'Día 3: Piernas',
  'Day 4: Cardio & Calisthenics (Full Body)': 'Día 4: Cardio y Calistenia (Cuerpo Completo)'
};

export function localizeSplitType(splitType: string, lang: Lang): string {
  if (lang === 'en') return splitType;
  return SPLIT_TYPE_ES[splitType] ?? splitType;
}

const PHASE_ES: Record<number, { title: string; focus: string }> = {
  1: {
    title: 'Fase 1: Base y Preparación Articular',
    focus: 'Prensas en máquina, remo y acondicionamiento de bajo impacto.'
  },
  2: {
    title: 'Fase 2: Volumen y Pesas Libres',
    focus: 'Incorporación de mancuernas, poleas y series de resistencia muscular.'
  },
  3: {
    title: 'Fase 3: Calistenia y Potencia Funcional',
    focus: 'Suspensión TRX, control corporal y acondicionamiento estilo CrossFit.'
  },
  4: {
    title: 'Fase 4: Fuerza Progresiva e Hipertrofia',
    focus: 'Sobrecarga en compuestos con mayor peso y descansos más ajustados.'
  },
  5: {
    title: 'Fase 5: CrossFit Adaptado y Motor Atlético',
    focus: 'Remo Concept2, Assault Bike, pesas rusas (kettlebells) y superseries.'
  },
  6: {
    title: 'Fase 6: Resistencia Máxima y Definición',
    focus: 'Superseries de alta densidad, AMRAPs y potencia funcional.'
  }
};

export function localizePhase(
  month: number,
  title: string,
  focus: string,
  lang: Lang
): { title: string; focus: string } {
  if (lang === 'en') return { title, focus };
  return PHASE_ES[month] ?? { title, focus };
}

const PRESCRIPTION_ES: Record<string, string> = {
  '4x10 (Slow Tempo)': '4x10 (Tempo lento)',
  '3x15 (Pump Set)': '3x15 (Serie de bombeo)',
  '3x15 (Endurance)': '3x15 (Resistencia)',
  '4x10 (Slow Squeeze)': '4x10 (Contracción lenta)',
  '3x12 (Drop Set)': '3x12 (Serie descendente)',
  '15 mins': '15 min',
  '20 mins': '20 min',
  '15 mins (HIIT Intervals)': '15 min (Intervalos HIIT)',
  '25 mins (Pacing)': '25 min (Ritmo constante)',
  '10 mins': '10 min',
  '10 mins (Finisher)': '10 min (Remate final)',
  '3x45 sec': '3x45 seg'
};

export function localizePrescription(details: string, lang: Lang): string {
  if (lang === 'en') return details;
  if (PRESCRIPTION_ES[details]) return PRESCRIPTION_ES[details];
  return details
    .replace(/\bmins?\b/gi, 'min')
    .replace(/\bsec\b/gi, 'seg');
}

const NUTRITION_THEME_ES: Record<number, { name: string; carb: string; mod: string }> = {
  1: {
    name: 'Reinicio Metabólico',
    carb: 'Arroz / Papa',
    mod: 'Enfoque constante en alcanzar 180 g de proteína.'
  },
  2: {
    name: 'Construcción Muscular Magra',
    carb: 'Quinua / Avena',
    mod: 'Ligera reducción de carbohidratos en días de descanso.'
  },
  3: {
    name: 'Fase Quema de Grasa',
    carb: 'Camote',
    mod: 'Reemplazo de carbohidratos densos por vegetales fibrosos en la noche.'
  },
  4: {
    name: 'Combustible de Fuerza',
    carb: 'Arroz Integral',
    mod: 'Mayor aporte de carbohidratos alrededor del entrenamiento.'
  },
  5: {
    name: 'Resistencia CrossFit',
    carb: 'Pasta / Arroz',
    mod: 'Aumento de grasas saludables para energía sostenida.'
  },
  6: {
    name: 'Definición Máxima',
    carb: 'Lentejas / Fréjol',
    mod: 'Macros estrictos priorizando las proteínas más magras.'
  }
};

export function localizeNutritionTheme(
  theme: MonthlyNutritionTheme,
  lang: Lang
): MonthlyNutritionTheme {
  if (lang === 'en') return theme;
  const translated = NUTRITION_THEME_ES[theme.m];
  return translated ? { m: theme.m, ...translated } : theme;
}

export const MEAL_TAG_LABELS: Record<Lang, Record<MealTag, string>> = {
  en: {
    signature: 'Signature',
    'high-protein': 'High-Protein',
    poultry: 'Poultry',
    beef: 'Lean Beef',
    seafood: 'Seafood',
    'dairy-eggs': 'Dairy & Eggs',
    'plant-forward': 'Plant-Forward',
    quick: 'Quick Prep',
    cheat: 'Cheat Meal'
  },
  es: {
    signature: 'Original',
    'high-protein': 'Alta Proteína',
    poultry: 'Aves',
    beef: 'Res Magra',
    seafood: 'Mariscos / Pescado',
    'dairy-eggs': 'Lácteos y Huevo',
    'plant-forward': 'Base Vegetal',
    quick: 'Prep. Rápida',
    cheat: 'Comida Libre'
  }
};

export function localizeMealTag(tag: MealTag, lang: Lang): string {
  return MEAL_TAG_LABELS[lang][tag] ?? tag;
}

const MEAL_NAMES_ES: Record<MealId, { regular: string; cheat?: string }> = {
  m1: { regular: 'Comida 1: Desayuno Alto en Proteína' },
  m2: { regular: 'Comida 2: Snack Metabólico AM' },
  m3: { regular: 'Comida 3: Almuerzo Energético' },
  m4: { regular: 'Comida 4: Post-Entreno Muscle Food' },
  m5: {
    regular: 'Comida 5: Cena Ligera de Recuperación',
    cheat: 'Comida 5: COMIDA LIBRE (REINICIO DE LEPTINA)'
  }
};

type TriStringTuple = readonly [string, string, string];

const M1_CHOICES_ES: readonly TriStringTuple[] = [
  // Lunes (0)
  [
    'Omelet de 150 g de claras + 1 huevo entero con 45 g de pechuga de pavo, espinaca, 2 rebanadas de pan integral y 100 g de arándanos.',
    'Bol de 170 g de yogur griego (0 %) + 15 g de proteína Whey de vainilla con 40 g de avena, 100 g de fresas y 15 g de almendras fileteadas.',
    'Revuelto de 180 g de tofu firme con cúrcuma y pimientos + 120 g de edamame pelado + 2 tostadas integrales con pico de gallo.'
  ],
  // Martes (1)
  [
    'Wrap de desayuno: 150 g de claras + 1 huevo entero + 40 g de pollo desmechado + 20 g de queso fresco en 1 tortilla integral + 1/2 taza de arándanos.',
    '85 g de salmón ahumado y 150 g de claras revueltas con eneldo sobre 2 tostadas integrales + 1/3 aguacate Hass + 1/2 taza de frutos rojos.',
    'Avena nocturna proteica: 40 g de avena + 35 g de proteína de arveja + 15 g de semillas de chía en 200 ml de leche de soya sin azúcar + 50 g de frutos rojos.'
  ],
  // Miércoles (2)
  [
    'Panqueques de queso cottage: 150 g de queso cottage (1 %) licuados con 40 g de avena, 100 g de claras y 1 huevo entero (1 cdta aceite) + 80 g de fresas.',
    'Revuelto de 150 g de claras + 1 huevo entero + 70 g de atún con pimientos + 160 g de papa horneada (1 cdta aceite de oliva) + 1/2 toronja.',
    'Panqueques veganos de banano: 30 g de avena + 30 g de proteína vegetal + 1/2 banano + 15 g de chía + 150 ml leche de soya + 1/2 cda mantequilla de maní.'
  ],
  // Jueves (3)
  [
    'Arepa Fit Andina: 1 arepa asada (50 g harina de maíz) rellena de 150 g de claras + 60 g de pollo desmechado + 1/3 aguacate Hass (1 cdta aceite).',
    '170 g de yogur Skyr natural (0 %) + 15 g de proteína Whey + 35 g de avena tostada + 100 g de frutos rojos + 15 g de semillas de zapallo y 5 g de chía.',
    'Tortilla de garbanzo y vegetales (35 g harina de garbanzo + 120 g tofu firme + espinaca) + 140 g de edamame pelado + 80 g de frutos rojos.'
  ],
  // Viernes (4)
  [
    'Frittata de pavo: 150 g de claras + 1 huevo entero + 45 g de pechuga de pavo + pimientos + 180 g de papas en freidora de aire (1 cdta aceite de oliva).',
    'Bol de camarón al ajillo y claras: 90 g de camarón cocido + 110 g de claras + 140 g de arroz jazmín cocido + 1/2 aguacate Hass y cebollín.',
    'Desayuno de tempeh ahumado: 110 g de tempeh dorado (tamari y páprika) + 120 g de lentejas cocidas + 1 tostada integral.'
  ],
  // Sábado (5)
  [
    'Avena proteica choco-maní: 35 g de avena + 30 g de Whey de chocolate + 100 ml de leche de soya + 16 g de mantequilla de maní + 1/2 banano.',
    'Tostada mediterránea de atún y claras: 150 g de claras + 80 g de atún + 2 tostadas integrales + 1/3 aguacate Hass (1 cdta aceite) + 1 mandarina.',
    'Bol andino de quinua y chochos: 115 g de quinua cocida + 100 g de chochos pelados + 18 g de proteína de arveja + 1/3 banano + 12 g de almendras.'
  ],
  // Domingo (6)
  [
    'Sartén dominical de lomo y claras: 75 g de lomo fino + 150 g de claras + 180 g de papas chauchas asadas + pimientos (1 cdta aceite).',
    'Parfait de Skyr y waffles: 200 g de Skyr (0 %) + 15 g de Whey + 2 waffles o tostadas integrales + 60 g de arándanos + 15 g de almendras.',
    'Shakshuka vegana de tofu y garbanzos: 160 g de tofu firme + 70 g de garbanzos + 100 g de edamame en salsa de tomate especiada + 1 tostada integral.'
  ]
];

const M2_CHOICES_ES: readonly TriStringTuple[] = [
  // Lunes (0)
  [
    'Rollitos de 110 g de pavo asado con 40 g de queso cottage + 1/3 aguacate Hass + 100 g de tomates cherry + 1 tortita de arroz.',
    '110 g de atún en agua mezclado con 50 g de yogur griego (0 %), apio, mostaza Dijon y 1.5 cdtas de aceite de oliva sobre 2 tortitas de arroz.',
    '120 g de edamame pelado + 15 g de proteína de arveja con hielo + 10 g de semillas de zapallo tostadas.'
  ],
  // Martes (1)
  [
    '2 huevos duros + 100 g de claras cocidas con pimiento + 120 g de fresas frescas.',
    'Vaso de ceviche de camarón: 100 g de camarón en caldo de tomate, limón y cebolla + 1/3 aguacate Hass + 10 g de canguil ligero.',
    'Latte frío proteico (200 ml de leche de soya sin azúcar + 20 g de proteína vegetal) + 15 g de almendras crudas + 1 tortita de arroz.'
  ],
  // Miércoles (2)
  [
    '180 g de queso cottage (1 %) con 60 g de arándanos, canela y 12 g de nueces picadas.',
    'Rollos de pepino con 100 g de salmón ahumado, 80 g de queso cottage (1 %), eneldo, 1 cdta de aceite de oliva y 1 tortita de arroz.',
    'Cevichocho Fit: 150 g de chochos pelados con tomate, cebolla paiteña, limón, cilantro y 1 cdta de aceite de oliva.'
  ],
  // Jueves (3)
  [
    '85 g de tiras de pechuga de pollo a la plancha + 1/3 aguacate Hass + 80 g de bastones de zanahoria y apio.',
    '200 g de Skyr (0 %) con 10 g de semillas de chía, 40 g de frambuesas y 12 g de mantequilla de almendras.',
    '90 g de cubos de tofu horneados + 140 g de edamame pelado con tamari, limón y tiras de pimiento.'
  ],
  // Viernes (4)
  [
    'Pudín proteico: 150 g de queso cottage (1 %) + 10 g de caseína micelar + 60 g de arándanos + 10 g de almendras y 5 g de chía.',
    '110 g de camarones cocidos al limón y ajo + 1/2 aguacate Hass + 1 tortita de arroz.',
    '90 g de tiras de seitán doradas con hierbas + 1/3 aguacate Hass + 1 tortita de arroz y mostaza Dijon.'
  ],
  // Sábado (5)
  [
    '70 g de bocados de lomo fino a la plancha + 1 huevo duro + 1/2 manzana verde.',
    'Tartar de 120 g de atún albacora con pepino, 1/3 aguacate Hass, 5 g de ajonjolí y 1 tortita de arroz.',
    'Batido Matcha-Proteína: 22 g de proteína de arveja + 1 cdta de matcha + 150 ml de leche de soya + 80 g de arándanos + 15 g de almendras.'
  ],
  // Domingo (6)
  [
    '170 g de yogur griego (0 %) + 10 g de Whey + 40 g de frambuesas + 15 g de almendras o pistachos tostados.',
    '1 huevo escalfado + 120 g de claras + 55 g de salmón ahumado sobre rúcula + 1.5 tortitas de arroz.',
    '160 g de edamame pelado + 30 g de tiras de seitán con páprika ahumada, limón y 1/2 cdta de aceite de ajonjolí.'
  ]
];

const M3_BASE_CHOICES_ES: readonly TriStringTuple[] = [
  // Lunes (0)
  [
    '155 g de pechuga de pavo al romero, vainitas al vapor y tomates cherry (1 cda de aceite de oliva)',
    '180 g de salmón al horno con eneldo, calabacín y pimientos asados',
    '160 g de tempeh dorado al jengibre y tamari, 100 g de edamame, brócoli y bok choy'
  ],
  // Martes (1)
  [
    '155 g de lomo fino salteado con pimientos, champiñones y 1 cdta de aceite de oliva',
    '190 g de camarón al ajillo a la plancha, ensalada de espinaca y tomate con 1/2 aguacate Hass (1 cdta aceite)',
    '150 g de tiras de seitán con chimichurri, 100 g de edamame y ensalada mixta con 1/2 aguacate Hass'
  ],
  // Miércoles (2)
  [
    '155 g de pechuga de pollo a las hierbas balsámicas, coliflor y zanahoria asadas (1 cda de aceite)',
    '190 g de corvina o bacalao al horno con limón y alcaparras, espárragos y 1/2 aguacate Hass (1 cdta aceite)',
    '200 g de tofu crocante al horno, 150 g de chochos pelados, hojas verdes y pepino (1 cdta aceite)'
  ],
  // Jueves (3)
  [
    '165 g de pavo molido (93/7) estilo picadillo con tomate, cebolla, aceitunas y calabacín',
    '180 g de filete de atún sellado al ajonjolí, 50 g de ensalada de edamame y 1/2 aguacate Hass',
    '150 g de tempeh con páprika ahumada, 120 g de edamame, pimientos asados y kale (1 cdta aceite)'
  ],
  // Viernes (4)
  [
    '155 g de pechuga de pollo teriyaki, arvejas chinas y zanahoria al vapor (1 cda de aceite de ajonjolí/oliva)',
    '190 g de tilapia cítrica al orégano al horno, espárragos asados y 1/2 aguacate Hass (1 cdta aceite)',
    '160 g de seitán a las hierbas, 80 g de edamame y 15 g de semillas de cáñamo sobre ensalada de espinaca y tomate'
  ],
  // Sábado (5)
  [
    '155 g de fajitas de lomo fino con pimientos, cebolla asada y 1/3 aguacate Hass',
    '195 g de bol de ceviche de camarón ecuatoriano (caldo de tomate y limón, cebolla paiteña, 1/2 aguacate, 1 cdta aceite)',
    '200 g de tofu a la plancha y 150 g de chochos con curtido de cebolla paiteña y 1/3 aguacate Hass'
  ],
  // Domingo (6)
  [
    '155 g de pavo asado a la mostaza y ajo, coles de Bruselas asadas y 1 cda de aceite de oliva',
    '175 g de salmón al horno con costra de hierbas, espinaca salteada y tomates al ajo',
    '150 g de ragú de tempeh y champiñones con 100 g de edamame y ensalada de rúcula (1 cdta aceite)'
  ]
];

const M4_CHOICES_ES: readonly TriStringTuple[] = [
  // Lunes (0)
  [
    '200 g de yogur griego (0 %) + 10 g de Whey + 100 g de fresas + 2 tortitas de arroz + 10 g de almendras fileteadas.',
    'Muffins salados de claras y atún (150 g de claras + 65 g de atún + 1 cdta aceite de oliva) + 1 banano mediano.',
    'Batido de 33 g de proteína vegetal con 150 ml de leche de soya sin azúcar, 1 banano mediano, canela y 5 g de chía.'
  ],
  // Martes (1)
  [
    'Batido de 30 g de caseína de vainilla + 1 manzana verde + 1 tortita de arroz + 10 g de almendras crudas.',
    'Ceviche tropical de 130 g de camarón y 100 g de piña (1 cdta aceite de oliva, limón) + 2 tortitas de arroz.',
    '110 g de edamame pelado + batido de 18 g de proteína de arveja + 2 tortitas de arroz con 10 g de miel o agave.'
  ],
  // Miércoles (2)
  [
    'Wrap post-entreno: 100 g de pechuga de pavo asada en 1 tortilla integral con mostaza Dijon + 1/2 manzana verde.',
    '160 g de Skyr (0 %) + 15 g de Whey + 100 g de arándanos + 10 g de chía + 1 tortita de arroz.',
    'Batido café-avena: 30 g de proteína vegetal de chocolate + 35 g de avena + 100 g de fresas + 100 ml de leche de soya + shot de café.'
  ],
  // Jueves (3)
  [
    '180 g de queso cottage (1 %) + 10 g de Whey + 150 g de piña picada + 1 tortita de arroz + 6 g de almendras.',
    '145 g de atún con limón y 1 cdta de aceite de oliva sobre 3 tortitas de arroz + 1/2 manzana verde.',
    '30 g de proteína vegetal de vainilla + 150 ml leche de soya + 1.5 dátiles Medjool + 1/2 banano + 5 g de mantequilla de maní.'
  ],
  // Viernes (4)
  [
    'Avena tibia post-entreno: 30 g de Whey + 35 g de avena rápida + 60 g de arándanos + 6 g de semillas de chía.',
    'Crepas de 120 g de claras rellenas de 150 g de yogur griego (0 %), 100 g de fresas, 1/2 banano y 8 g de mantequilla de almendras.',
    '130 g de chochos pelados + 40 g de mango + 2 tortitas de arroz + bebida helada de limón con 12 g de proteína de arveja.'
  ],
  // Sábado (5)
  [
    '95 g de pechuga de pollo a la plancha + 150 g de gajos de camote asado (1/2 cdta aceite de oliva) y mostaza Dijon.',
    '115 g de salmón ahumado + 50 g de queso cottage (1 %) sobre 2.5 tortitas de arroz con alcaparras + 1/2 manzana verde.',
    'Batido tropical vegetal: 30 g de proteína vegetal + 150 ml de leche de soya + 180 g de mango congelado + 6 g de chía.'
  ],
  // Domingo (6)
  [
    'Batido de 30 g de Whey + 1 tostada integral con 1/2 banano majado y 8 g de mantequilla de almendras.',
    '200 g de yogur griego (0 %) + 10 g de Whey + 130 g de fresas + 2 tortitas de arroz + 5 g de almendras.',
    'Batido coco-piña: 30 g de proteína de arveja + 250 ml de agua de coco + 150 g de piña congelada + 10 g de semillas de cáñamo.'
  ]
];

const M5_CHOICES_ES: readonly TriStringTuple[] = [
  // Lunes (0)
  [
    'Calabacines rellenos (200 g) con 105 g de pechuga de pavo, pimiento, 30 g de queso fresco, 1/4 aguacate y 1 cda + 1 cdta de aceite de oliva.',
    '145 g de salmón horneado al ajo y hierbas, 150 g de espárragos asados, 100 g de champiñones salteados y 1/2 aguacate Hass.',
    '150 g de tofu al ajonjolí + 60 g de seitán + 15 g de semillas de cáñamo sobre 200 g de fideos de calabacín y espárragos (1 cda aceite de oliva/ajonjolí).'
  ],
  // Martes (1)
  [
    'Tacos en lechuga de 120 g de lomo fino a la plancha con champiñones, pico de gallo, 1/2 aguacate Hass y 2 cdtas de aceite de oliva.',
    '140 g de camarones al ajillo en 1.5 cdas de aceite de oliva sobre 200 g de fideos de calabacín y tomates cherry + 1/2 aguacate Hass.',
    'Ensalada de 140 g de tempeh a la plancha y col rizada (kale) con pimientos asados, 15 g semillas de zapallo, 1/3 aguacate Hass y 2 cdtas aceite de oliva.'
  ],
  // Miércoles (2) - Comida Libre
  [
    'Hamburguesa Gourmet: 130 g de carne magra en pan brioche con 30 g de queso cheddar, cebolla caramelizada y 150 g de papas camote crocantes.',
    'Encebollado Completo: plato grande (110 g de albacora + 150 g de yuca) + 45 g de chifles + ceviche de camarón pequeño con 1/2 aguacate Hass.',
    '3 porciones de pizza artesanal masa fina Margarita y champiñones + ensalada de rúcula con 60 g de edamame, parmesano y 1 cdta de aceite de oliva.'
  ],
  // Jueves (3)
  [
    'Pechuga Caprese (105 g) sobre 200 g de láminas de calabacín con albahaca, tomate, 35 g mozzarella light y 1.5 cdas de aceite de oliva balsámico.',
    '165 g de corvina o bacalao al horno con hierbas, 150 g de coles de Bruselas asadas, 1/2 aguacate Hass y 1.25 cdas de aceite de oliva.',
    'Salteado de 180 g de tofu firme y 75 g de edamame con espinaca, champiñones, 25 g de semillas de cáñamo y 1.5 cdtas de aceite de ajonjolí.'
  ],
  // Viernes (4)
  [
    'Albóndigas de pavo a las hierbas (145 g) sobre 200 g de calabacín asado con 60 g de salsa marinara sin azúcar y 1 cda de aceite de oliva.',
    '145 g de tilapia al sartén con limón sobre 150 g de espinaca y vainitas salteadas con 1/2 aguacate Hass y 1 cda de aceite de oliva.',
    'Sartén de 130 g de seitán y champiñones con 120 g de coliflor asada, 1/3 aguacate Hass y 1.5 cdas de aceite de oliva.'
  ],
  // Sábado (5) - Comida Libre
  [
    'Parrillada Social en Quito: 150 g de picaña magra y pincho de pollo + 2 cdas de chimichurri + 180 g de papa al ajo + 1 choclo asado.',
    'Noche de Sushi: 10 piezas de rollo salmón-aguacate + 4 nigiris de salmón/atún + 90 g de ensalada de edamame + 1 cda de mayo picante.',
    'Pasta artesanal al pesto: 220 g de fettuccine con 2 cdas de pesto de albahaca, 120 g de seitán o tofu crocante y tomates secos.'
  ],
  // Domingo (6)
  [
    '115 g de pechuga de pollo a la plancha con 250 g de puré de coliflor al ajo y brócoli al vapor + 1/2 aguacate Hass + 1 cda de aceite de oliva.',
    'Pimientos rellenos (180 g) con 170 g de atún, 1/2 aguacate Hass, 20 g de queso fresco y 1 cda de aceite de oliva.',
    '120 g de tempeh ahumado y 30 g de semillas de cáñamo sobre 150 g de espinaca y calabacín salteados con 1 cdta de aceite de oliva.'
  ]
];

function resolveM3MonthlyCarbSideEs(
  month: number,
  dayIndex: number,
  isChoice4: boolean
): string {
  const isEvenDay = dayIndex % 2 === 0;
  switch (month) {
    case 1:
      return isEvenDay
        ? isChoice4
          ? '125 g de arroz blanco al vapor'
          : '180 g de arroz blanco al vapor'
        : isChoice4
          ? '170 g de papas chauchas asadas'
          : '240 g de papas chauchas asadas';
    case 2:
      return isChoice4
        ? '150 g de quinua andina cocida (poco aceite)'
        : isEvenDay
          ? '210 g de quinua andina cocida (poco aceite)'
          : '190 g de pilaf de quinua y avena (poco aceite)';
    case 3:
      return isChoice4 ? '170 g de camote asado en gajos' : '240 g de camote asado en gajos';
    case 4:
      return isChoice4 ? '170 g de arroz integral al vapor' : '240 g de arroz integral al vapor';
    case 5:
      return isEvenDay
        ? isChoice4
          ? '120 g de pasta integral'
          : '170 g de pasta integral'
        : isChoice4
          ? '130 g de arroz jazmín + 1 cdta de aceite de oliva'
          : '180 g de arroz jazmín + 1 cdta de aceite de oliva';
    case 6:
    default:
      return isEvenDay
        ? isChoice4
          ? '140 g de lentejas guisadas (preparación magra)'
          : '190 g de lentejas guisadas (preparación magra)'
        : isChoice4
          ? '130 g de fréjol negro sazonado (preparación magra)'
          : '175 g de fréjol negro sazonado (preparación magra)';
  }
}

function resolveMonthlyPhaseAccentEs(
  month: number,
  mealId: MealId,
  dayIndex: number,
  isCheat: boolean
): string {
  const isRestDay = dayIndex === 2 || dayIndex === 6;
  switch (month) {
    case 1:
      return '';
    case 2:
      if (mealId === 'm1') return 'con uvillas andinas y crocante de avena tostada';
      if (mealId === 'm2') {
        return isRestDay ? 'ajuste ligero de carbos en día de descanso' : 'con menta fresca y limón';
      }
      if (mealId === 'm4') return 'con canela y toque de avena tostada';
      if (mealId === 'm5') {
        return isCheat
          ? 'acompañado con agua mineral con gas y limón'
          : 'sazonado con romero y ajo asado';
      }
      return '';
    case 3:
      if (mealId === 'm1') return 'con cúrcuma, pimienta negra y jengibre';
      if (mealId === 'm2') return 'con ají dulce, limón y ralladura de cilantro';
      if (mealId === 'm4') return 'con canela de Ceilán y jengibre frío';
      if (mealId === 'm5') {
        return isCheat
          ? 'extra ensalada verde y 500 ml de agua antes de comer'
          : 'extra vegetales fibrosos: brócoli y espárragos al vapor (poco aceite)';
      }
      return '';
    case 4:
      if (mealId === 'm1') return 'con ajo asado, cilantro y páprika ahumada';
      if (mealId === 'm2') return 'con sazón cítrica y hierbas';
      if (mealId === 'm4') return '+ 1/2 banano y 1 tortita de arroz (combustible de fuerza)';
      if (mealId === 'm5') {
        return isCheat
          ? 'comida social de fase de fuerza post-entreno'
          : 'con páprika ahumada y vainitas salteadas';
      }
      return '';
    case 5:
      if (mealId === 'm1') return '+ 1 cdta de chía y linaza para energía sostenida';
      if (mealId === 'm2') return '+ 1 cdta de aceite de oliva extra virgen y semillas de zapallo';
      if (mealId === 'm4') return 'con pizca de sal marina y jugo cítrico con electrolitos';
      if (mealId === 'm5') {
        return isCheat
          ? 'comida de recuperación CrossFit + infusión digestiva'
          : '+ 1 cdta de aceite de oliva extra virgen y 6 g de almendras picadas';
      }
      return '';
    case 6:
    default:
      if (mealId === 'm1') return 'sellado sin aceite añadido, corte extra magro y hierbas';
      if (mealId === 'm2') return 'preparación magra de definición, sin aceite añadido';
      if (mealId === 'm4') return 'preparación limpia de definición, sin azúcares ni grasas añadidas';
      if (mealId === 'm5') {
        return isCheat
          ? 'porción controlada de definición, salsas ligeras'
          : 'a la plancha o al vapor sin aceite + doble porción de vegetales verdes';
      }
      return '';
  }
}

export function localizeMealChoice(
  meal: Meal,
  choiceIndex: number,
  month: number,
  dayIndex: number,
  lang: Lang
): { name: string; time: string; food: string; tags: MealTag[] } {
  const safeIdx =
    Number.isInteger(choiceIndex) && choiceIndex >= 0 && choiceIndex < meal.choices.length
      ? choiceIndex
      : 0;
  const selectedChoice = meal.choices[safeIdx] ?? meal.choices[0];

  if (lang === 'en') {
    return {
      name: meal.name,
      time: meal.time,
      food: selectedChoice.food,
      tags: selectedChoice.tags
    };
  }

  const nameEntry = MEAL_NAMES_ES[meal.id];
  const localizedName =
    meal.isCheat && nameEntry?.cheat ? nameEntry.cheat : (nameEntry?.regular ?? meal.name);

  if (safeIdx === 0) {
    const carbSource = NUTRITION_THEME_ES[month]?.carb ?? 'Arroz / Papa';
    let food = selectedChoice.food;
    switch (meal.id) {
      case 'm1':
        food =
          dayIndex % 2 === 0
            ? '4 claras de huevo revueltas + 1 huevo entero, 1/2 taza de avena con frutos rojos y canela.'
            : '"Desayuno Fit" en Muscle Food (panqueques de proteína o arepa de claras + café negro).';
        break;
      case 'm2':
        food =
          dayIndex < 3
            ? '150 g de yogur griego (0 % grasa) con 15 g de almendras crudas.'
            : '1 lata de atún en agua con rodajas de pepino, limón y un chorrito de aceite de oliva.';
        break;
      case 'm3':
        food =
          dayIndex === 4 || dayIndex === 6
            ? `200 g de lomo fino a la plancha, 1 taza de ${carbSource}, ensalada verde grande con aguacate.`
            : `200 g de pechuga de pollo a la plancha, 1 taza de ${carbSource}, brócoli al vapor con aceite de oliva.`;
        break;
      case 'm4':
        food =
          '"Batido de Proteína" (Whey Isolate de Muscle Food) + 1 manzana verde o 2 tortitas de arroz.';
        break;
      case 'm5':
        if (meal.isCheat) {
          food =
            dayIndex === 2
              ? 'Recompensa de mitad de semana: ¡disfruta 1 comida sin culpa! (ej. hamburguesa gourmet, 3 porciones de pizza o encebollado). Detente al 80 % de saciedad.'
              : 'Comida social de fin de semana: ¡sal a disfrutar en Quito! (ej. sushi, pasta o parrillada ecuatoriana). Toma 500 ml de agua antes de comer.';
        } else {
          food =
            dayIndex % 2 !== 0
              ? '200 g de tilapia o salmón al horno, espárragos asados, 1/2 aguacate Hass.'
              : '200 g de tiras de pechuga de pollo tipo fajita salteadas con pimientos, cebolla y guacamole (sin tortillas).';
        }
        break;
    }
    return { name: localizedName, time: meal.time, food, tags: selectedChoice.tags };
  }

  const extraIdx = safeIdx - 1;
  const safeDay = dayIndex >= 0 && dayIndex < 7 ? dayIndex : 0;

  if (meal.id === 'm3') {
    const baseEs = M3_BASE_CHOICES_ES[safeDay][extraIdx] ?? selectedChoice.food;
    const sideEs = resolveM3MonthlyCarbSideEs(month, safeDay, safeIdx === 3);
    return {
      name: localizedName,
      time: meal.time,
      food: `${baseEs} + ${sideEs}.`,
      tags: selectedChoice.tags
    };
  }

  const esCatalog =
    meal.id === 'm1'
      ? M1_CHOICES_ES
      : meal.id === 'm2'
        ? M2_CHOICES_ES
        : meal.id === 'm4'
          ? M4_CHOICES_ES
          : M5_CHOICES_ES;
  const baseEs = esCatalog[safeDay]?.[extraIdx] ?? selectedChoice.food;
  const accentEs = resolveMonthlyPhaseAccentEs(month, meal.id, safeDay, Boolean(meal.isCheat));
  const food = accentEs ? `${baseEs.replace(/\.$/, '')} · ${accentEs}.` : baseEs;

  return {
    name: localizedName,
    time: meal.time,
    food,
    tags: selectedChoice.tags
  };
}

export function localizeMeal(
  meal: Meal,
  month: number,
  dayIndex: number,
  lang: Lang
): { name: string; time: string; food: string } {
  const { name, time, food } = localizeMealChoice(meal, 0, month, dayIndex, lang);
  return { name, time, food };
}

export const EXERCISE_TRANSLATIONS_ES: Record<string, { name: string; note: string }> = {
  // CHEST (22)
  'Flat Barbell Bench Press': {
    name: 'Press de Banca Plano con Barra',
    note: 'Constructor clásico de pecho; mantén los omóplatos retraídos'
  },
  'Incline Barbell Bench Press': {
    name: 'Press de Banca Inclinado con Barra',
    note: 'Enfoque en pecho superior; banco a 30 grados'
  },
  'Decline Barbell Bench Press': {
    name: 'Press de Banca Declinado con Barra',
    note: 'Desarrollo del pecho inferior con mínima tensión en los hombros'
  },
  'Flat Dumbbell Bench Press': {
    name: 'Press Plano con Mancuernas',
    note: 'Permite mayor rango de movimiento y libertad articular'
  },
  'Incline Dumbbell Bench Press': {
    name: 'Press Inclinado con Mancuernas',
    note: 'Activación de la porción clavicular superior del pectoral'
  },
  'Decline Dumbbell Bench Press': {
    name: 'Press Declinado con Mancuernas',
    note: 'Enfocado en las fibras esternales inferiores'
  },
  'Machine Chest Press (Seated)': {
    name: 'Press de Pecho en Máquina (Sentado)',
    note: 'Trayectoria fija para empujar cargas altas cuidando las articulaciones'
  },
  'Incline Machine Chest Press': {
    name: 'Press Inclinado en Máquina',
    note: 'Press seguro de placas para pecho superior'
  },
  'Pec Deck / Machine Fly': {
    name: 'Pec Deck / Aperturas en Máquina',
    note: 'Aducción aislada del pecho sin intervención del tríceps'
  },
  'Cable Crossover (High to Low)': {
    name: 'Cruce en Poleas (Alto a Bajo)',
    note: 'Enfatiza la contracción inferior e interna del pectoral'
  },
  'Cable Low to High Fly': {
    name: 'Aperturas en Polea de Bajo a Alto',
    note: 'Movimiento ascendente enfocado en el pecho superior'
  },
  'Mid-Pulley Cable Chest Fly': {
    name: 'Aperturas en Polea Media',
    note: 'Tensión constante en las fibras medias del pectoral'
  },
  'Smith Machine Flat Bench Press': {
    name: 'Press Plano en Máquina Smith',
    note: 'Empuje controlado sin fatiga de estabilizadores'
  },
  'Smith Machine Incline Bench Press': {
    name: 'Press Inclinado en Máquina Smith',
    note: 'Enfoque estricto en el pecho superior'
  },
  'Flat Dumbbell Flyes': {
    name: 'Aperturas Planas con Mancuernas',
    note: 'Estiramiento profundo; mantén una ligera flexión en los codos'
  },
  'Incline Dumbbell Flyes': {
    name: 'Aperturas Inclinadas con Mancuernas',
    note: 'Estiramiento controlado del pecho superior'
  },
  'Incline Push-ups (Hands on Bench)': {
    name: 'Flexiones Inclinadas (Manos en Banco)',
    note: 'Empuje corporal seguro para las articulaciones'
  },
  'Standard Floor Push-ups': {
    name: 'Flexiones Clásicas en el Piso',
    note: 'Abdomen firme; contracción completa del pecho'
  },
  'Machine Assisted Chest Dips': {
    name: 'Fondos de Pecho en Máquina Asistida',
    note: 'Inclina el torso 30° hacia adelante para priorizar el pecho inferior'
  },
  'Svend Press (Plate Squeeze Press)': {
    name: 'Press Svend (Compresión con Disco)',
    note: 'Compresión isométrica del pecho con disco de 5 kg'
  },
  'Landmine Chest Press': {
    name: 'Press de Pecho en Landmine',
    note: 'Ángulo de empuje amigable a una o dos manos'
  },
  'Resistance Band Chest Press': {
    name: 'Press de Pecho con Banda Elástica',
    note: 'Resistencia progresiva en el punto de máxima contracción'
  },

  // BICEPS (22)
  'Standing Barbell Bicep Curl': {
    name: 'Curl de Bíceps de Pie con Barra',
    note: 'Constructor principal de masa; sin balanceo de cadera'
  },
  'Standing EZ-Bar Curl': {
    name: 'Curl de Pie con Barra Z',
    note: 'Agarre ergonómico que reduce la tensión en muñecas y antebrazos'
  },
  'Seated Incline Dumbbell Curl': {
    name: 'Curl Sentado en Banco Inclinado',
    note: 'Máximo estiramiento de la cabeza larga del bíceps'
  },
  'Standing Dumbbell Hammer Curl': {
    name: 'Curl Martillo de Pie con Mancuernas',
    note: 'Desarrolla el braquial y el grosor del antebrazo'
  },
  'Seated Alternating Dumbbell Curl': {
    name: 'Curl Alterno Sentado con Mancuernas',
    note: 'Supina el meñique hacia arriba al contraer en la cima'
  },
  'Preacher Curl (EZ-Bar)': {
    name: 'Curl Predicador (Barra Z)',
    note: 'Elimina el impulso; aislamiento estricto de la cabeza corta'
  },
  'Preacher Curl Machine': {
    name: 'Curl Predicador en Máquina',
    note: 'Tensión continua de bíceps con placas'
  },
  'Standing Cable Bicep Curl': {
    name: 'Curl de Bíceps de Pie en Polea',
    note: 'Resistencia fluida durante todo el recorrido'
  },
  'Cable Rope Hammer Curl': {
    name: 'Curl Martillo con Cuerda en Polea',
    note: 'Acondicionamiento de antebrazo y braquial'
  },
  'High Cable Overhead Curl (Hercules)': {
    name: 'Curl en Polea Alta (Hércules)',
    note: 'Contracción máxima enfocada en el pico del bíceps'
  },
  'Dumbbell Concentration Curl': {
    name: 'Curl Concentrado con Mancuerna',
    note: 'Codo apoyado firmemente en la cara interna del muslo'
  },
  'Spider Curl (Chest on Incline Bench)': {
    name: 'Curl Araña (Pecho en Banco Inclinado)',
    note: 'Alta tensión en la fase de contracción máxima'
  },
  'Reverse Grip EZ-Bar Curl': {
    name: 'Curl Invertido con Barra Z',
    note: 'Trabaja extensores del antebrazo y braquiorradial'
  },
  'Zottman Dumbbell Curl': {
    name: 'Curl Zottman con Mancuernas',
    note: 'Sube en agarre supino, rota y baja en pronación'
  },
  'Neutral Grip Cable Curl': {
    name: 'Curl en Polea con Agarre Neutro',
    note: 'Volumen de bíceps amigable para los codos'
  },
  '21s Bicep Curl (EZ-Bar)': {
    name: 'Curl 21 para Bíceps (Barra Z)',
    note: '7 reps mitad inferior, 7 mitad superior y 7 completas'
  },
  'Cross-Body Dumbbell Hammer Curl': {
    name: 'Curl Martillo Cruzado con Mancuernas',
    note: 'Enfocado en la cabeza externa del bíceps y el braquial'
  },
  'TRX Bicep Curl': {
    name: 'Curl de Bíceps en TRX',
    note: 'Curl con peso corporal usando correas de suspensión'
  },
  'Assisted Underhand Chin-ups': {
    name: 'Dominadas Supinas Asistidas',
    note: 'Sobrecarga multiarticular exigente para bíceps'
  },
  'Single-Arm Machine Preacher Curl': {
    name: 'Curl Predicador Unilateral en Máquina',
    note: 'Corrige desequilibrios de fuerza entre ambos brazos'
  },
  'Bayesian Cable Curl': {
    name: 'Curl Bayesiano en Polea',
    note: 'De espaldas a la polea para un estiramiento profundo del bíceps'
  },
  'Plate Pinch Hammer Curl': {
    name: 'Curl Martillo Pellizcando Disco',
    note: 'Integración de fuerza de agarre y antebrazo'
  },

  // BACK (22)
  'Wide-Grip Lat Pulldown Machine': {
    name: 'Jalón al Pecho Agarre Ancho en Máquina',
    note: 'Constructor de espalda en V; lleva los codos hacia la cadera'
  },
  'Close-Grip (V-Bar) Lat Pulldown': {
    name: 'Jalón al Pecho Agarre Cerrado (Triángulo)',
    note: 'Estiramiento profundo del dorsal medio y activación del trapecio inferior'
  },
  'Seated Cable Row (Neutral Grip)': {
    name: 'Remo Sentado en Polea (Agarre Neutro)',
    note: 'Da grosor a la espalda media, romboides y dorsales bajos'
  },
  'Barbell Bent-Over Row': {
    name: 'Remo Inclinado con Barra',
    note: 'Constructor integral de espalda y cadena posterior'
  },
  'One-Arm Dumbbell Row': {
    name: 'Remo a Un Brazo con Mancuerna',
    note: 'Apoyado en banco; excelente para la simetría dorsal'
  },
  'T-Bar Row Machine (Chest Supported)': {
    name: 'Remo en Máquina Barra T (Pecho Apoyado)',
    note: 'Protege la zona lumbar al remar cargas pesadas'
  },
  'Chest-Supported Machine Row': {
    name: 'Remo en Máquina con Pecho Apoyado',
    note: 'Cero carga espinal; máximo enfoque en romboides'
  },
  'Assisted Pull-up Machine (Wide Grip)': {
    name: 'Dominadas Asistidas en Máquina (Agarre Ancho)',
    note: 'Progresión de calistenia con peso corporal'
  },
  'Straight-Arm Cable Lat Pulldown': {
    name: 'Jalón con Brazos Rectos en Polea',
    note: 'Aísla los dorsales sin fatigar los bíceps'
  },
  'Face Pulls (Cable Rope to Eyeline)': {
    name: 'Face Pulls (Cuerda en Polea a la Frente)',
    note: 'Clave para la salud del hombro y deltoides posterior'
  },
  'Dumbbell Pullover': {
    name: 'Pullover con Mancuerna',
    note: 'Expande la caja torácica y estira los dorsales inferiores'
  },
  'Single-Arm High Cable Row': {
    name: 'Remo Unilateral en Polea Alta',
    note: 'Sigue la dirección natural de las fibras del dorsal'
  },
  'Reverse Grip Lat Pulldown': {
    name: 'Jalón al Pecho con Agarre Supino',
    note: 'El agarre invertido recluta las fibras bajas del dorsal'
  },
  'Meadows Landmine Row': {
    name: 'Remo Meadows en Landmine',
    note: 'Variante unilateral de remo con barra en landmine'
  },
  'Hyperextension / Back Extension Machine': {
    name: 'Hiperextensiones / Extensión Lumbar en Máquina',
    note: 'Fortalece la espalda baja y los erectores espinales'
  },
  'Smith Machine Bent-Over Row': {
    name: 'Remo Inclinado en Máquina Smith',
    note: 'Movimiento de remo guiado para mantener técnica estricta'
  },
  'Incline Dumbbell Row (Chest Supported)': {
    name: 'Remo con Mancuernas en Banco Inclinado',
    note: 'Grosor para la espalda alta y deltoides posterior'
  },
  'Dumbbell Seal Row': {
    name: 'Remo Seal con Mancuernas',
    note: 'Remo en banco elevado plano; cero impulso corporal'
  },
  'TRX Inverted Row': {
    name: 'Remo Invertido en TRX',
    note: 'Tracción horizontal en la zona CrossFit'
  },
  'Barbell Shrugs (Traps)': {
    name: 'Encogimientos con Barra (Trapecios)',
    note: 'Desarrollo pesado del trapecio superior'
  },
  'Dumbbell Shrugs (Traps)': {
    name: 'Encogimientos con Mancuernas (Trapecios)',
    note: 'Permite una alineación natural de los brazos a los lados'
  },
  'Low Cable Row (Wide Grip Bar)': {
    name: 'Remo Bajo en Polea (Barra Ancha)',
    note: 'Enfocado en espalda alta, deltoides posterior y redondo mayor'
  },

  // TRICEPS (22)
  'Cable Tricep Pushdown (Straight Bar)': {
    name: 'Extensión de Tríceps en Polea (Barra Recta)',
    note: 'Enfoque en la cabeza lateral; fija los codos junto a las costillas'
  },
  'Cable Tricep Pushdown (Rope Attachment)': {
    name: 'Extensión de Tríceps en Polea (Cuerda)',
    note: 'Abre la cuerda al final para una contracción máxima'
  },
  'Skull Crushers / Lying Extension (EZ-Bar)': {
    name: 'Rompecráneos / Extensión Acostado (Barra Z)',
    note: 'Constructor de cabeza larga; baja la barra hacia la frente o coronilla'
  },
  'Overhead Cable Tricep Extension (Rope)': {
    name: 'Extensión de Tríceps sobre la Cabeza (Cuerda)',
    note: 'Estiramiento profundo de la cabeza larga desde polea baja'
  },
  'Seated Overhead Dumbbell Extension': {
    name: 'Extensión Sentado sobre la Cabeza con Mancuerna',
    note: 'Sujeta la mancuerna con ambas manos y mantén el abdomen firme'
  },
  'Close-Grip Barbell Bench Press': {
    name: 'Press de Banca Agarre Cerrado con Barra',
    note: 'Manos al ancho de los hombros; gran sobrecarga para tríceps'
  },
  'Close-Grip Smith Machine Press': {
    name: 'Press Agarre Cerrado en Máquina Smith',
    note: 'Sobrecarga estable y segura para tríceps'
  },
  'Machine Assisted Tricep Dips': {
    name: 'Fondos de Tríceps en Máquina Asistida',
    note: 'Mantén el torso erguido para enfocar estrictamente el tríceps'
  },
  'Bench Dips (Feet on Floor)': {
    name: 'Fondos en Banco (Pies en el Piso)',
    note: 'Variación corporal de fondos amigable con las articulaciones'
  },
  'Single-Arm Reverse Grip Cable Pushdown': {
    name: 'Extensión Unilateral en Polea Agarre Supino',
    note: 'Aislamiento de la cabeza medial del tríceps'
  },
  'Dumbbell Tricep Kickbacks': {
    name: 'Patada de Tríceps con Mancuernas',
    note: 'Extiende el brazo por completo atrás y aprieta 1 segundo'
  },
  'Cable Kickbacks': {
    name: 'Patada de Tríceps en Polea',
    note: 'Variación de patada con tensión continua'
  },
  'Diamond Push-ups (Incline/Knees)': {
    name: 'Flexiones Diamante (Inclinadas o en Rodillas)',
    note: 'Manos en forma de diamante para cargar la parte interna del tríceps'
  },
  'Incline Dumbbell Skull Crushers': {
    name: 'Rompecráneos Inclinado con Mancuernas',
    note: 'Mayor estiramiento de la cabeza larga en banco a 30°'
  },
  'Tate Dumbbell Press': {
    name: 'Press Tate con Mancuernas',
    note: 'Clásico de fuerza para el bloqueo final del tríceps'
  },
  'JM Press (Smith Machine)': {
    name: 'Press JM (Máquina Smith)',
    note: 'Híbrido entre press agarre cerrado y rompecráneos'
  },
  'TRX Tricep Extension': {
    name: 'Extensión de Tríceps en TRX',
    note: 'Extensión corporal en suspensión en la zona CrossFit'
  },
  'Cross-Body Cable Tricep Extension': {
    name: 'Extensión de Tríceps Cruzada en Polea',
    note: 'Extensión unilateral en polea cruzando el torso'
  },
  'Standing Overhead EZ-Bar Extension': {
    name: 'Extensión de Pie sobre la Cabeza (Barra Z)',
    note: 'Estiramiento vertical completo del tríceps'
  },
  'Seated Machine Tricep Dip': {
    name: 'Fondos de Tríceps Sentado en Máquina',
    note: 'Fondos con placas sin pinzamiento en el hombro'
  },
  'Dip Bar Isometric Hold': {
    name: 'Sostén Isométrico en Barras Paralelas',
    note: 'Bloqueo estático para fortalecer tendones y tríceps'
  },
  'Overhead Cable Tricep Extension (Bar)': {
    name: 'Extensión de Tríceps sobre la Cabeza (Barra)',
    note: 'Empuje de tríceps sobre la cabeza con barra recta'
  },

  // LEGS (24)
  '45° Leg Press Machine (Feet High)': {
    name: 'Prensa de Piernas 45° (Pies Arriba)',
    note: 'Enfoque seguro en glúteos e isquiotibiales; rodillas alineadas con los pies'
  },
  '45° Leg Press Machine (Standard Stance)': {
    name: 'Prensa de Piernas 45° (Postura Estándar)',
    note: 'Constructor de cuádriceps sin compresión espinal con cargas pesadas'
  },
  'Seated Leg Extension Machine': {
    name: 'Extensión de Cuádriceps en Máquina',
    note: 'Aísla el cuádriceps y fortalece el tendón rotuliano'
  },
  'Lying Hamstring Curl Machine': {
    name: 'Curl Femoral Acostado en Máquina',
    note: 'Flexión estricta de rodilla para hipertrofia de isquiotibiales'
  },
  'Seated Hamstring Curl Machine': {
    name: 'Curl Femoral Sentado en Máquina',
    note: 'La flexión de cadera coloca a los isquiotibiales en mayor estiramiento'
  },
  'Romanian Deadlift (Dumbbells)': {
    name: 'Peso Muerto Rumano (Mancuernas)',
    note: 'Bisagra de cadera; estiramiento profundo de isquios y glúteos'
  },
  'Romanian Deadlift (Barbell)': {
    name: 'Peso Muerto Rumano (Barra)',
    note: 'Sobrecarga de cadena posterior con barra'
  },
  'Kettlebell Goblet Squat': {
    name: 'Sentadilla Copa con Kettlebell',
    note: 'El peso al frente favorece una postura erguida perfecta'
  },
  'Smith Machine Squat': {
    name: 'Sentadilla en Máquina Smith',
    note: 'Mecánica controlada de sentadilla para cuidar la zona lumbar'
  },
  'Hack Squat Machine': {
    name: 'Sentadilla Hack en Máquina',
    note: 'Gran estímulo de cuádriceps con apoyo total de la espalda'
  },
  'Standing Calf Raise Machine': {
    name: 'Elevación de Pantorrillas de Pie en Máquina',
    note: 'Enfocado en el músculo gastrocnemio de la pantorrilla'
  },
  'Seated Calf Raise Machine': {
    name: 'Elevación de Pantorrillas Sentado en Máquina',
    note: 'Enfocado en el sóleo (rodillas flexionadas a 90°)'
  },
  'Walking Dumbbell Lunges': {
    name: 'Zancadas Caminando con Mancuernas',
    note: 'Fuerza unilateral dinámica de piernas y equilibrio'
  },
  'Reverse Lunges (Bodyweight or DB)': {
    name: 'Zancadas hacia Atrás (Peso Corporal o Mancuernas)',
    note: 'Zancada amigable para las rodillas dando el paso hacia atrás'
  },
  'Bulgarian Split Squat (Assisted/DB)': {
    name: 'Sentadilla Búlgara (Asistida o con Mancuernas)',
    note: 'Pie trasero en banco; enorme demanda de cuádriceps y glúteos'
  },
  'Hip Abductor Machine (Outer Glutes)': {
    name: 'Máquina de Abductores (Glúteo Externo)',
    note: 'Fortalece el glúteo medio para estabilizar la rodilla'
  },
  'Hip Adductor Machine (Inner Thighs)': {
    name: 'Máquina de Aductores (Cara Interna del Muslo)',
    note: 'Fuerza y estabilización de aductores e ingle'
  },
  'Barbell / Machine Hip Thrust': {
    name: 'Empuje de Cadera (Hip Thrust) con Barra o Máquina',
    note: 'Hipertrofia directa de glúteos en extensión máxima'
  },
  'Leg Press Toe Calf Press': {
    name: 'Prensa de Pantorrillas en Prensa 45°',
    note: 'Flexión plantar del tobillo sobre la plataforma de prensa'
  },
  'Kettlebell Sumo Squat': {
    name: 'Sentadilla Sumo con Kettlebell',
    note: 'Postura amplia enfocada en aductores y glúteos'
  },
  'Step-Ups onto Low Plyo Box': {
    name: 'Subidas a Cajón Pliométrico Bajo',
    note: 'Trabajo unilateral de bajo impacto para cuádriceps y glúteos'
  },
  'Good Mornings (Light Barbell/Band)': {
    name: 'Buenos Días (Barra Ligera o Banda)',
    note: 'Bisagra de cadera para isquiotibiales y zona lumbar'
  },
  'Sled Push / Prowler (CrossFit Area)': {
    name: 'Empuje de Trineo / Prowler (Zona CrossFit)',
    note: 'Quema concéntrica de cuádriceps sin dolor articular'
  },
  'Single-Leg Hamstring Curl Machine': {
    name: 'Curl Femoral a Una Pierna en Máquina',
    note: 'Elimina asimetrías de fuerza entre ambos isquiotibiales'
  },

  // CARDIO & CALISTHENICS (24)
  'Concept2 Rower (Steady State Pace)': {
    name: 'Remo Concept2 (Ritmo Continuo)',
    note: 'Constructor cardiovascular de cuerpo completo y bajo impacto'
  },
  'Concept2 Rower (500m Sprint Intervals)': {
    name: 'Remo Concept2 (Intervalos Sprint 500 m)',
    note: 'Potencia el umbral anaeróbico de alta intensidad'
  },
  'Assault Air Bike (Fat Burn RPM)': {
    name: 'Assault Air Bike (RPM Quema Grasa)',
    note: 'Cero impacto articular; empuje y tracción superior e inferior'
  },
  'Assault Air Bike (Tabata 20s/10s)': {
    name: 'Bicicleta Assault Air Bike (Tabata 20 seg / 10 seg)',
    note: 'Máximo gasto calórico posterior en mínimo tiempo'
  },
  'Stairmaster Mountain Climber': {
    name: 'Escaladora StairMaster',
    note: 'Cardio de bajo impacto y pulso alto para glúteos y cuádriceps'
  },
  'Treadmill Incline Walk (10% Incline)': {
    name: 'Caminata en Banda con Inclinación (10 %)',
    note: 'Protege las rodillas del impacto de correr quemando ~500 kcal'
  },
  'Elliptical Cross-Trainer': {
    name: 'Elíptica Cross-Trainer',
    note: 'Deslizamiento sin impacto para construir base aeróbica'
  },
  'Jump Rope (Speed Rope Single Unders)': {
    name: 'Salto de Cuerda (Saltos Simples Rápidos)',
    note: 'Resistencia de pantorrillas, velocidad de pies y coordinación'
  },
  'Battle Ropes (Alternating Waves)': {
    name: 'Cuerdas de Batalla (Ondas Alternas)',
    note: 'Acondicionamiento cardiovascular de hombros y abdomen'
  },
  'Battle Ropes (Double Slams)': {
    name: 'Cuerdas de Batalla (Golpes Dobles)',
    note: 'Potencia explosiva de cuerpo completo'
  },
  'Russian Kettlebell Swings': {
    name: 'Swings Rusos con Kettlebell',
    note: 'Potencia de bisagra de cadera y resistencia posterior'
  },
  "Heavy Farmer's Carry (Kettlebells/DB)": {
    name: 'Paseo del Granjero Pesado (Kettlebells/Mancuernas)',
    note: 'Agarre, trapecios y abdomen cargando peso por el césped'
  },
  'Wall Balls (CrossFit Zone)': {
    name: 'Wall Balls (Zona CrossFit)',
    note: 'Resistencia integral de sentadilla y empuje'
  },
  'TRX Inverted Row (Full Body)': {
    name: 'Remo Invertido en TRX (Cuerpo Completo)',
    note: 'Entrenamiento en suspensión para espalda y abdomen'
  },
  'TRX Push-Ups / Atomic Push-ups': {
    name: 'Flexiones en TRX / Atomic Push-ups',
    note: 'Estabilidad de pecho y hombros en correas'
  },
  'TRX Knee Tucks & Mountain Climbers': {
    name: 'Encogimientos de Rodillas y Escaladores en TRX',
    note: 'Flexión abdominal en suspensión'
  },
  'Burpees (Low-Impact Step-Backs)': {
    name: 'Burpees (Bajo Impacto sin Salto)',
    note: 'Da un paso atrás en lugar de saltar para proteger las rodillas'
  },
  'Plyo Box Step-Ups (CrossFit Zone)': {
    name: 'Subidas al Cajón (Zona CrossFit)',
    note: 'Alternativa segura a los saltos al cajón con alta frecuencia cardíaca'
  },
  'Hanging Knee / Leg Raises (Pull-Up Bar)': {
    name: 'Elevación de Rodillas o Piernas Colgado (Barra)',
    note: 'Fuerza abdominal inferior y flexores de cadera'
  },
  'Forearm Plank Hold (Core Stability)': {
    name: 'Plancha Abdominal sobre Antebrazos',
    note: 'Control anti-extensión del core; mantén los glúteos apretados'
  },
  'Side Plank Hold (Left & Right)': {
    name: 'Plancha Lateral (Izquierda y Derecha)',
    note: 'Estabilidad de oblicuos y cuadrado lumbar'
  },
  'Russian Twists (Medicine Ball)': {
    name: 'Giros Rusos (Balón Medicinal)',
    note: 'Resistencia rotacional del abdomen'
  },
  'Bird-Dog Core Stability': {
    name: 'Bird-Dog (Estabilidad del Core)',
    note: 'Estabilización de abdomen y glúteos segura para la columna'
  },
  'Dead Bug Core Control': {
    name: 'Dead Bug (Control Abdominal)',
    note: 'Inclinación pélvica y activación del transverso abdominal'
  }
};

export function localizeExercise(
  name: string,
  note: string,
  lang: Lang
): { name: string; note: string } {
  if (lang === 'en') return { name, note };
  const entry = EXERCISE_TRANSLATIONS_ES[name];
  if (!entry) return { name, note };
  return {
    name: entry.name,
    note: entry.note
  };
}

export function localizeCustomExercise(
  ex: Pick<CustomExercise, 'nameEn' | 'nameEs' | 'noteEn' | 'noteEs'>,
  lang: Lang
): { name: string; note: string } {
  if (lang === 'es') {
    return {
      name: ex.nameEs.trim() || ex.nameEn,
      note: ex.noteEs.trim() || ex.noteEn
    };
  }
  return {
    name: ex.nameEn.trim() || ex.nameEs,
    note: ex.noteEn.trim() || ex.noteEs
  };
}

export function localizeCustomMeal(
  meal: Pick<CustomMeal, 'titleEn' | 'titleEs' | 'foodEn' | 'foodEs'>,
  lang: Lang
): { title: string; food: string } {
  if (lang === 'es') {
    return {
      title: meal.titleEs.trim() || meal.titleEn,
      food: meal.foodEs.trim() || meal.foodEn
    };
  }
  return {
    title: meal.titleEn.trim() || meal.titleEs,
    food: meal.foodEn.trim() || meal.foodEs
  };
}

export function formatOAuthUrlError(
  errorCode: string | null,
  authErrorProvider: string | null,
  lang: Lang = 'en'
): string | null {
  if (!errorCode && !authErrorProvider) return null;
  if (
    errorCode === 'access_denied' ||
    errorCode === 'user_cancelled_authorize' ||
    errorCode === 'cancelled'
  ) {
    return lang === 'es'
      ? 'Se canceló el inicio de sesión. Inténtalo de nuevo.'
      : 'Sign-in was canceled. Please try again.';
  }
  if (errorCode === 'unable_to_create_user' || errorCode === 'email_not_found') {
    return lang === 'es'
      ? 'Tu proveedor social no compartió un correo electrónico. Prueba otro método de acceso.'
      : 'Your social provider did not share an email address. Try another sign-in method.';
  }
  if (authErrorProvider) {
    const providerName = authErrorProvider.charAt(0).toUpperCase() + authErrorProvider.slice(1);
    return lang === 'es'
      ? `No se pudo completar el inicio de sesión con ${providerName}. Inténtalo de nuevo o usa tu correo.`
      : `Could not complete ${providerName} sign-in. Please try again or use email.`;
  }
  return lang === 'es'
    ? 'No se pudo completar el inicio de sesión social. Inténtalo de nuevo o usa tu correo.'
    : 'Could not complete social sign-in. Please try again or use email.';
}

export const AUTH_TEXT = {
  en: {
    planBadge: '6M Plan',
    headerSubtitle: 'Sign in to sync your workouts, nutrition, and body analytics',
    languageLabel: 'Language',
    dismiss: 'Dismiss',
    signInTab: 'Sign In',
    signUpTab: 'Create Account',
    forgotHeading: 'Password Recovery',
    forgotTitle: 'Reset your password',
    forgotSubtitle:
      'Enter the email associated with your account and we will send a password reset link.',
    resetHeading: 'Set New Password',
    resetTitle: 'Choose a new password',
    resetSubtitle: 'Create a strong password with at least 8 characters.',
    providerLabels: {
      google: 'Continue with Google',
      apple: 'Continue with Apple',
      facebook: 'Continue with Facebook'
    },
    providerUnconfigured: (providerName: string, envHint: string) =>
      `${providerName} sign-in is not configured yet. Add ${envHint} in your server environment to enable it.`,
    redirecting: 'Redirecting…',
    orContinueWithEmail: 'or continue with email',
    emailLabel: 'Email',
    emailPlaceholder: 'you@example.com',
    passwordLabel: 'Password',
    forgotPasswordLink: 'Forgot password?',
    passwordPlaceholder: 'Enter your password',
    showPasswordAria: 'Show password',
    hidePasswordAria: 'Hide password',
    signingIn: 'Signing in…',
    signInButton: 'Sign In',
    newToApp: 'New to Muscle House Pro?',
    createAnAccount: 'Create an account',
    fullNameLabel: 'Full Name',
    fullNamePlaceholder: 'Alex Rivera',
    passwordMinLabel: 'Password (min 8 characters)',
    passwordMinPlaceholder: 'At least 8 characters',
    confirmPasswordLabel: 'Confirm Password',
    confirmPasswordPlaceholder: 'Re-enter your password',
    creatingAccount: 'Creating account…',
    createAccountButton: 'Create Account',
    alreadyHaveAccount: 'Already have an account?',
    signInLink: 'Sign in',
    forgotSentBefore: 'If an account exists for ',
    forgotSentAfter: ', password reset instructions have been sent.',
    sendingInstructions: 'Sending instructions…',
    sendResetInstructions: 'Send Reset Instructions',
    backToSignIn: 'Back to sign in',
    resetSuccessMessage:
      'Your password has been updated successfully. You can now sign in with your new password.',
    signInWithNewPassword: 'Sign in with new password',
    requestNewResetLink: 'Request New Reset Link',
    newPasswordMinLabel: 'New Password (min 8 characters)',
    confirmNewPasswordLabel: 'Confirm New Password',
    confirmNewPasswordPlaceholder: 'Re-enter your new password',
    updatingPassword: 'Updating password…',
    updatePasswordButton: 'Update Password',
    errEnterEmailPassword: 'Please enter your email and password.',
    errInvalidCredentials: 'Invalid email or password.',
    errEnterFullName: 'Please enter your full name.',
    errEnterEmail: 'Please enter your email address.',
    errInvalidEmail: 'Please enter a valid email address.',
    errPasswordLength: 'Password must be at least 8 characters.',
    errNewPasswordLength: 'New password must be at least 8 characters.',
    errPasswordsMismatch: 'Passwords do not match.',
    errCreateAccount: 'Could not create your account.',
    errUserAlreadyExists: 'An account with this email already exists.',
    errForgotRequest: 'Could not process your request. Please try again.',
    errMissingResetToken: 'Missing password reset token. Please request a new reset link.',
    errResetFailed: 'Could not reset password. The link may have expired.',
    errServerUnreachable: 'Could not reach the authentication server. Please try again.',
    errSocialStartFailed: 'Could not start social sign-in. Please try again.',
    errEmailNotVerified:
      'Please verify your email address before signing in. Check your inbox or resend the verification link below.',
    errResendVerificationFailed:
      'Could not resend the verification email. Please try again.',
    verifyEmailHeading: 'Email Verification',
    verifyEmailTitle: 'Check your inbox',
    verifyEmailBodyBefore: 'We sent a verification link to ',
    verifyEmailBodyAfter: '. Click the link in that email to confirm your account and sign in.',
    resendVerificationButton: 'Resend Verification Email',
    resendingVerification: 'Sending verification email…',
    resendVerificationSuccess:
      'Verification email sent! Please check your inbox and spam folder.',
    errResetInvalidToken:
      'This password reset link is invalid or has expired. Please request a new reset link.',
    errResetCode: (code: string) =>
      `Unable to reset password (${code}). Please request a new reset link.`,
    errResetMissingTokenUrl:
      'Missing password reset token. Please open the link from your email or request a new reset link.'
  },
  es: {
    planBadge: 'Plan 6M',
    headerSubtitle:
      'Inicia sesión para sincronizar tus entrenamientos, nutrición y análisis corporal',
    languageLabel: 'Idioma',
    dismiss: 'Cerrar',
    signInTab: 'Iniciar sesión',
    signUpTab: 'Crear cuenta',
    forgotHeading: 'Recuperación de contraseña',
    forgotTitle: 'Restablece tu contraseña',
    forgotSubtitle:
      'Ingresa el correo electrónico asociado a tu cuenta y te enviaremos un enlace para restablecer tu contraseña.',
    resetHeading: 'Nueva contraseña',
    resetTitle: 'Elige una nueva contraseña',
    resetSubtitle: 'Crea una contraseña segura de al menos 8 caracteres.',
    providerLabels: {
      google: 'Continuar con Google',
      apple: 'Continuar con Apple',
      facebook: 'Continuar con Facebook'
    },
    providerUnconfigured: (providerName: string, envHint: string) =>
      `El inicio de sesión con ${providerName} aún no está configurado. Agrega ${envHint} en las variables de entorno del servidor para habilitarlo.`,
    redirecting: 'Redirigiendo…',
    orContinueWithEmail: 'o continúa con tu correo',
    emailLabel: 'Correo electrónico',
    emailPlaceholder: 'tu@ejemplo.com',
    passwordLabel: 'Contraseña',
    forgotPasswordLink: '¿Olvidaste tu contraseña?',
    passwordPlaceholder: 'Ingresa tu contraseña',
    showPasswordAria: 'Mostrar contraseña',
    hidePasswordAria: 'Ocultar contraseña',
    signingIn: 'Iniciando sesión…',
    signInButton: 'Iniciar sesión',
    newToApp: '¿Nuevo en Muscle House Pro?',
    createAnAccount: 'Crea una cuenta',
    fullNameLabel: 'Nombre completo',
    fullNamePlaceholder: 'Alex Rivera',
    passwordMinLabel: 'Contraseña (mínimo 8 caracteres)',
    passwordMinPlaceholder: 'Al menos 8 caracteres',
    confirmPasswordLabel: 'Confirmar contraseña',
    confirmPasswordPlaceholder: 'Vuelve a ingresar tu contraseña',
    creatingAccount: 'Creando cuenta…',
    createAccountButton: 'Crear cuenta',
    alreadyHaveAccount: '¿Ya tienes una cuenta?',
    signInLink: 'Inicia sesión',
    forgotSentBefore: 'Si existe una cuenta para ',
    forgotSentAfter: ', se han enviado las instrucciones para restablecer tu contraseña.',
    sendingInstructions: 'Enviando instrucciones…',
    sendResetInstructions: 'Enviar instrucciones',
    backToSignIn: 'Volver a iniciar sesión',
    resetSuccessMessage:
      'Tu contraseña se actualizó correctamente. Ya puedes iniciar sesión con tu nueva contraseña.',
    signInWithNewPassword: 'Iniciar sesión con la nueva contraseña',
    requestNewResetLink: 'Solicitar un nuevo enlace',
    newPasswordMinLabel: 'Nueva contraseña (mínimo 8 caracteres)',
    confirmNewPasswordLabel: 'Confirmar nueva contraseña',
    confirmNewPasswordPlaceholder: 'Vuelve a ingresar tu nueva contraseña',
    updatingPassword: 'Actualizando contraseña…',
    updatePasswordButton: 'Actualizar contraseña',
    errEnterEmailPassword: 'Por favor ingresa tu correo y contraseña.',
    errInvalidCredentials: 'Correo o contraseña inválidos.',
    errEnterFullName: 'Por favor ingresa tu nombre completo.',
    errEnterEmail: 'Por favor ingresa tu correo electrónico.',
    errInvalidEmail: 'Por favor ingresa un correo electrónico válido.',
    errPasswordLength: 'La contraseña debe tener al menos 8 caracteres.',
    errNewPasswordLength: 'La nueva contraseña debe tener al menos 8 caracteres.',
    errPasswordsMismatch: 'Las contraseñas no coinciden.',
    errCreateAccount: 'No se pudo crear tu cuenta.',
    errUserAlreadyExists: 'Ya existe una cuenta con este correo electrónico.',
    errForgotRequest: 'No se pudo procesar tu solicitud. Inténtalo de nuevo.',
    errMissingResetToken: 'Falta el token de restablecimiento. Solicita un nuevo enlace.',
    errResetFailed: 'No se pudo restablecer la contraseña. El enlace pudo haber expirado.',
    errServerUnreachable: 'No se pudo conectar con el servidor de autenticación. Inténtalo de nuevo.',
    errSocialStartFailed: 'No se pudo iniciar el acceso con red social. Inténtalo de nuevo.',
    errEmailNotVerified:
      'Por favor verifica tu correo electrónico antes de iniciar sesión. Revisa tu bandeja o reenvía el enlace abajo.',
    errResendVerificationFailed:
      'No se pudo reenviar el correo de verificación. Inténtalo de nuevo.',
    verifyEmailHeading: 'Verificación de Correo',
    verifyEmailTitle: 'Revisa tu bandeja de entrada',
    verifyEmailBodyBefore: 'Enviamos un enlace de verificación a ',
    verifyEmailBodyAfter: '. Haz clic en el enlace para confirmar tu cuenta e iniciar sesión.',
    resendVerificationButton: 'Reenviar Correo de Verificación',
    resendingVerification: 'Enviando correo de verificación…',
    resendVerificationSuccess:
      '¡Correo de verificación enviado! Revisa tu bandeja de entrada y la carpeta de spam.',
    errResetInvalidToken:
      'Este enlace para restablecer la contraseña no es válido o expiró. Solicita un nuevo enlace.',
    errResetCode: (code: string) =>
      `No se pudo restablecer la contraseña (${code}). Solicita un nuevo enlace.`,
    errResetMissingTokenUrl:
      'Falta el token de restablecimiento. Abre el enlace de tu correo o solicita uno nuevo.'
  }
} as const;

export const APP_TEXT = {
  en: {
    sessionExpired: 'Session expired, please sign in again.',
    checkingSession: 'Checking your session…',
    loadingProgress: 'Loading progress…',
    conflictMessage:
      'Another tab saved a newer version. Reload saved progress to continue. Edits in this tab since the last save will be discarded.',
    loadErrorMessage:
      'Could not load your progress. Check that the server is running and try again.',
    reloadSavedProgress: 'Reload saved progress',
    tryAgain: 'Try again',
    saveErrorMessage: 'Progress could not be saved. Your edits are still in this tab.',
    retrySave: 'Retry save',
    signOut: 'Sign Out',
    signOutAria: 'Sign out',
    signingOut: 'Signing out…',
    signOutError: 'Could not sign out right now. Please try again.',
    headerBadge: 'Quito • 6M Plan',
    headerSubtitle: 'Workout, nutrition, and progress tracker',
    workoutsCount: (done: number, total: number) => `${done}/${total} workouts`,
    openBodyAnalytics: 'Open Body Analytics',
    weightLabel: 'Weight',
    languageLabel: 'Language',
    downloadExcel: 'Download Excel',
    exportingExcel: 'Exporting…',
    exportExcelError: 'Could not export Excel workbook. Please try again.',
    closeExportErrorAria: 'Dismiss export error',
    navAria: 'App sections',
    tabs: {
      dashboard: 'Dashboard',
      today: 'Daily Wellness',
      gymwp: 'Workout Logger',
      nutrition: 'Macros & Meals',
      analytics: 'Body Analytics',
      peptides: 'Peptide Library',
      admin: 'Admin & Database'
    },
    setupCallout: 'Set your sex, weight & height in Body Analytics →',
    heroBadge: 'Joint-Safe Transformation Plan',
    weekLabel: (w: number) => `Week ${w}`,
    startWorkout: 'Start Workout',
    selectedWorkoutSets: 'Selected Workout Sets',
    proteinTarget: 'Protein Target',
    hydrationLabel: 'Hydration',
    hydrationTitle: 'BetterMe Hydration Tracker',
    hydrationSubtitle: 'Each glass represents 375 ml.',
    hydrationSubtitleTarget: (glasses: number, liters: number, namLiters: number) =>
      `Each glass = 375 ml · Personalized goal: ${glasses} cups (${liters.toFixed(2)} L · NAM ${namLiters.toFixed(1)} L total fluid)`,
    cupsCount: (n: number, target = 8) => `${n}/${target} Cups`,
    waterGlassAria: (n: number) => `${n} ${n === 1 ? 'glass' : 'glasses'} of water`,
    fastingTitle: '14:10 Metabolic Window',
    fastingSubtitle: 'Log the hours of your current fast.',
    fastingMode: 'Fasting Mode',
    eatingWindow: 'Eating Window',
    fastingHoursLogged: 'Fasting Hours Logged',
    fastingHoursUnit: 'hrs',
    fastingGoalSuffix: '/ 14h goal',
    switchToEating: 'Switch to Eating Window',
    startNightlyFast: 'Start Nightly Fast',
    bioHabitsTitle: 'Daily Bio-Habits & Joint Care',
    habits: {
      sleep: {
        title: '7.5+ Hours Deep Sleep',
        desc: 'Optimizes hormonal recovery & muscle retention'
      },
      mobility: {
        title: '10-Min Knee & Hip Mobility',
        desc: 'Essential pre-workout warmup for joint-safe training'
      },
      creatine: {
        title: '5g Creatine Monohydrate + Omega-3',
        desc: 'Supports muscle retention & joint inflammation'
      },
      steps: {
        title: '8,000 Low-Impact Daily Steps',
        desc: 'Burns ~400 extra kcal without cortisol spikes'
      }
    } satisfies Record<keyof Habits, { title: string; desc: string }>,
    trainingWeek: 'Training Week',
    weekOption: (week: number, month: number) =>
      `Week ${week} (${month === 3 ? 'Month 3 · Calisthenics' : `Month ${month}`})`,
    workoutSplit: 'Workout Split',
    dayShort: (d: number) => `Day ${d}`,
    pauseWorkoutTimerAria: 'Pause workout timer',
    startWorkoutTimerAria: 'Start workout timer',
    reopenWorkout: 'Reopen Workout',
    finishWorkout: 'Finish Workout',
    browseOptions: 'Browse 20+ Muscle House Options:',
    bankButtons: {
      chest: (n: number) => `Chest Bank (${n})`,
      biceps: (n: number) => `Biceps Bank (${n})`,
      back: (n: number) => `Back Bank (${n})`,
      triceps: (n: number) => `Triceps Bank (${n})`,
      legs: (n: number) => `Leg Day Bank (${n})`,
      cardioCalisthenics: (n: number) => `Cardio & Calisthenics Bank (${n})`
    } satisfies Record<ExerciseCategory, (n: number) => string>,
    liftedVolume: 'Lifted Volume',
    completedSets: 'Completed Sets',
    targetLabel: 'Target:',
    est1RM: 'Est. 1RM:',
    uncheckBeforeSwap: 'Uncheck this exercise’s logged sets before swapping',
    swapAria: (name: string) => `Swap ${name}`,
    swapExercise: 'Swap Exercise',
    formVideo: 'Form Video',
    setsRatio: (done: number, total: number) => `${done}/${total} Sets`,
    setsForAria: (name: string) => `Sets for ${name}`,
    hideSets: 'Hide',
    logSets: 'Log',
    setsWord: 'sets',
    tableSet: 'Set',
    tableTarget: 'Target',
    tableWeightKg: 'Weight (kg)',
    tableLoadLevel: 'Load / level',
    tableLog: 'Log',
    weightAria: (isReps: boolean, setNum: number) =>
      `${isReps ? 'Weight (kg)' : 'Load or level'}, set ${setNum}`,
    unitAria: (unitLabel: string, setNum: number) => `${unitLabel}, set ${setNum}`,
    logSetAria: (setNum: number, name: string) => `Log set ${setNum} for ${name}`,
    bankModalHeading: (catLabel: string) => `${catLabel} Exercise Bank`,
    shownCount: (n: number) => `${n} shown`,
    bankModalReplaceHint: (idx: number) => `Choose a replacement for exercise ${idx + 1}`,
    bankModalBrowseHint: 'Browse exercises and see how to perform them.',
    closeBankAria: 'Close exercise bank',
    searchPlaceholder: 'Filter exercises by name, machine, or grip...',
    searchAria: 'Search exercises',
    emptySearch: 'No matching exercises. Try another search or category.',
    formShort: 'Form',
    selectAria: (name: string) => `Select ${name}`,
    selectButton: 'Select',
    restTimer: 'Rest Timer',
    sub15sAria: 'Subtract 15 seconds',
    add15sAria: 'Add 15 seconds',
    skipRestAria: 'Skip rest timer',
    skip: 'Skip',
    macroTrackerTitle: 'BetterMe Macro Tracker',
    macroTrackerSubtitle: 'Check off your 5 daily meals below to update your live macro intake',
    protein: 'Protein',
    netCarbs: 'Net Carbs',
    healthyFats: 'Healthy Fats',
    nutritionWeek: 'Nutrition Week',
    weekMonthOption: (week: number, month: number) => `Week ${week} · Month ${month}`,
    dayOfWeek: 'Day of Week',
    cheatDinnerTag: '🍕 (Cheat Dinner)',
    monthlyFocusTitle: (month: number, themeName: string) => `Month ${month} Focus · ${themeName}`,
    carbSourceLabel: 'Primary Carb:',
    mealMacroP: 'P',
    mealMacroC: 'C',
    mealMacroF: 'F',
    mealLogged: '✓ Meal logged',
    logMeal: 'Log meal',
    plannedTodayLabel: (kcal: number, p: number, c: number, f: number) =>
      `Planned today: ${kcal.toLocaleString('en-US')} kcal · ${p}g P · ${c}g C · ${f}g F`,
    customizedChoicesLabel: (n: number) =>
      `${n} customized ${n === 1 ? 'meal choice' : 'meal choices'}`,
    chooseMealOptionAria: (mealName: string) => `Choose meal option for ${mealName}`,
    mealOptionLabel: (optionNumber: number) => `Option ${optionNumber}`,
    customBadge: 'Custom',
    customMealOptionBadge: 'Option 5+ (Custom)',
    customOptionLabel: (optionNumber: number, title: string) => `Option ${optionNumber} · ${title}`,
    customMealActivePill: (title: string) => `Custom · ${title}`,
    proteinCalcTitle: 'Daily Protein Intake Calculator',
    proteinCalcSubtitle: 'Evidence-based daily & per-meal target synced live with your body weight',
    proteinSyncedBadge: 'Synced with Body Analytics',
    proteinBaselineBadge: 'Baseline 180g (enter weight below or in Body Analytics)',
    proteinBaselineBadgeForSex: (defaultG: number, sex: BiologicalSex | null) =>
      sex === 'female'
        ? `Baseline ${defaultG}g (Female · enter weight below or in Body Analytics)`
        : sex === 'male'
          ? `Baseline ${defaultG}g (Male · enter weight below or in Body Analytics)`
          : `Baseline ${defaultG}g (enter weight below or in Body Analytics)`,
    proteinSexBadge: (sex: BiologicalSex | null) =>
      sex === 'male' ? 'Male profile' : sex === 'female' ? 'Female profile' : 'Sex not set',
    selectedPlanTotalLabel: (kcal: number, p: number, c: number, f: number) =>
      `Selected meals: ${kcal} kcal (${p}P · ${c}C · ${f}F)`,
    openAnalyticsShort: 'Edit profile in Body Analytics',
    proteinGoalLabel: 'Training & Body Goal',
    proteinGoals: {
      'fat-loss': {
        label: 'Fat Loss (Cut)',
        rationale:
          '2.2 g/kg/day protects lean muscle during a calorie deficit and improves satiety (Helms et al., 2014; ISSN 2017).'
      },
      recomp: {
        label: 'Body Recomposition',
        rationale:
          '2.0 g/kg/day (~0.40 g/kg per meal across 5 meals) supports losing fat while gaining lean mass (Barakat et al., 2020; Schoenfeld & Aragon, 2018).'
      },
      'muscle-gain': {
        label: 'Lean Muscle Gain',
        rationale:
          '1.8 g/kg/day exceeds the 1.62 g/kg/day resistance-training plateau while leaving room for training carbs (Morton et al., 2018; ISSN 2017).'
      },
      maintenance: {
        label: 'Maintenance & Health',
        rationale:
          '1.6 g/kg/day matches the meta-analytic threshold for maintaining strength and lean mass (Morton et al., 2018).'
      }
    } satisfies Record<ProteinGoal, { label: string; rationale: string }>,
    weightBasisLabel: 'Reference Weight Basis',
    weightBasisOptions: {
      auto: 'Auto (Smart)',
      current: 'Current Weight',
      target: 'Target Weight'
    },
    proteinRateLabel: 'Custom Protein Rate',
    resetRateDefault: 'Reset to goal default',
    dailyProteinTargetLabel: 'Daily Protein Target',
    perMealTargetLabel: 'Per-Meal MPS Target (5 meals)',
    proteinFormulaLine: (
      weightKg: number | null,
      rate: number,
      kind: 'current' | 'target' | 'baseline',
      fallbackG = 180
    ) =>
      weightKg !== null
        ? `${weightKg} kg (${kind === 'target' ? 'target weight' : 'current weight'}) × ${rate.toFixed(1)} g/kg/day`
        : `${fallbackG} g baseline · Set your weight & sex to personalize`,
    perMealFormulaLine: (perMealG: number, gPerKgMeal: number | null) =>
      gPerKgMeal !== null
        ? `${perMealG} g/meal (~${gPerKgMeal.toFixed(2)} g/kg/meal across 5 meals)`
        : `${perMealG} g/meal evenly across 5 meals`,
    slotProteinLabel: (g: number) => `Target ~${g}g P`,
    autoTargetAdjustedNotice: (currentKg: number, targetKg: number, bmi: number | null) =>
      `Smart Target Adjustment active: because ${
        bmi !== null && bmi >= 30 ? `BMI is ${bmi.toFixed(1)} (≥ 30)` : `current weight (${currentKg} kg) is >20% above target (${targetKg} kg)`
      }, protein scales to your ${targetKg} kg Target Weight so excess adipose tissue does not inflate your daily target.`,
    scienceSourcesToggle: 'Scientific References & Safety Note',
    scienceCitations: [
      'Jäger et al. (2017), ISSN Position Stand: 1.4–2.0 g/kg/day general; 2.3–3.1 g/kg FFM in energy deficit; 0.25 g/kg per meal.',
      'Morton et al. (2018), Br J Sports Med: FFM gains plateau above 1.62 g/kg/day (95% CI upper bound 2.2 g/kg/day).',
      'Helms et al. (2014), Int J Sport Nutr Exerc Metab: 2.3–3.1 g/kg FFM (~1.8–2.7 g/kg BW) preserves lean mass while cutting.',
      'Schoenfeld & Aragon (2018), J Int Soc Sports Nutr: ~0.40 g/kg/meal across 4–5 daily feedings optimizes muscle protein synthesis.'
    ],
    renalSafetyNote:
      'Healthy adults tolerate 1.4–2.7 g/kg/day safely; consult a clinician if you have pre-existing renal conditions.',
    updateWeightTitle: 'Quick Weight Sync (kg)',
    updateWeightLabel: (week: number) => `Current weight (kg) · logs Week ${week}`,
    updateWeightPlaceholder: 'e.g. 82.5',
    updateWeightButton: 'Update Weight',
    weightUpdatedBadge: 'Weight synced',
    weightRangeError: (min: number, max: number) =>
      `Body weight must be between ${min} and ${max} kg.`,
    currentWeightSummary: (currentKg: number | null, targetKg: number | null, bmi: number | null) =>
      `Current: ${currentKg !== null ? `${currentKg} kg` : '—'} · Target: ${targetKg !== null ? `${targetKg} kg` : '—'} · BMI: ${bmi !== null ? bmi.toFixed(1) : '—'}`,
    profileTitle: 'Body Profile & Targets',
    profileSubtitle:
      'Set your sex & baseline metrics to personalize BMI zones, hydration, protein & daily calories',
    savedBadge: 'Saved',
    sexLabel: 'Biological Sex',
    sexOptions: {
      male: 'Male',
      female: 'Female'
    } as const,
    sexUnsetLabel: 'Not set',
    sexShortLabel: (sex: BiologicalSex | null) =>
      sex === 'male' ? 'Male' : sex === 'female' ? 'Female' : 'Not set',
    sexToggleHelp:
      'Changes BMI optimal zone, estimated body fat %, daily hydration cups, protein rate & Mifflin-St Jeor calorie target.',
    startingWeightLabel: 'Starting Weight (kg)',
    targetWeightLabel: 'Target Weight (kg)',
    heightLabel: 'Height (cm)',
    bmiCategories: {
      underweight: 'Underweight',
      healthy: 'Healthy',
      overweight: 'Overweight',
      obese: 'Obese'
    } satisfies Record<BmiCategoryKey, string>,
    optimalBmiZoneLabel: (min: number, max: number) => `Optimal ${min.toFixed(1)}–${max.toFixed(1)}`,
    estBodyFatLabel: (pct: number | null, range: [number, number] | null) =>
      pct !== null && range
        ? `Est. Body Fat: ${pct.toFixed(1)}% (target ${range[0]}–${range[1]}%)`
        : 'Est. Body Fat: Set sex & weight',
    healthyWeightRangeLabel: (minKg: number, maxKg: number, idealKg: number | null) =>
      idealKg !== null
        ? `Healthy ${minKg}–${maxKg} kg · Ideal ~${idealKg} kg`
        : `Healthy ${minKg}–${maxKg} kg`,
    dailyDietTargetsTitle: 'Personalized Daily Intake & Hydration',
    dailyDietTargetsSubtitle:
      'Calculated live from your biological sex, current weight, height & fitness goal',
    dailyCaloriesLabel: 'Daily Calories',
    dailyHydrationLabel: 'Daily Hydration',
    bmrTdeeLine: (bmr: number | null, tdee: number | null) =>
      bmr !== null && tdee !== null
        ? `Mifflin-St Jeor BMR ${bmr} kcal · Est. TDEE ${tdee} kcal`
        : 'Set sex, weight & height above for Mifflin-St Jeor BMR/TDEE',
    startingWeightName: 'Starting weight',
    targetWeightName: 'Target weight',
    heightName: 'Height',
    profileFieldLabels: {
      startingWeight: 'Starting weight',
      targetWeight: 'Target weight',
      heightCm: 'Height'
    },
    metricRangeError: (label: string, min: number, max: number) =>
      `${label} must be between ${min} and ${max}.`,
    exampleStartWeight: 'e.g. 88.5',
    exampleTargetWeight: 'e.g. 78.0',
    exampleHeight: 'e.g. 175',
    saveProfile: 'Save Profile',
    weightChangeTitle: 'Weight Change',
    targetCardPrefix: 'Target:',
    toTargetTitle: 'To Target',
    setTarget: 'Set target',
    logWeightHint: 'Log weight',
    goalReached: 'Goal Reached!',
    currentBmiTitle: 'Current BMI',
    setHeightAndWeight: 'Set height & weight',
    planAdherenceTitle: 'Plan Adherence',
    weeklyWeightTitle: 'Weekly Weight Progression',
    weeklyWeightSubtitle: 'Weigh in every Monday morning fasted after using the restroom',
    weighInWeekAria: 'Weigh-in week',
    wk0Start: 'Wk 0 (Start)',
    wkShort: (w: number) => `Wk ${w}`,
    bodyWeightKgAria: 'Body weight (kg)',
    weightPlaceholder: 'kg (e.g. 82.5)',
    logButton: 'Log',
    noWeighInsTitle: 'No weigh-ins logged yet',
    noWeighInsSubtitle:
      'Set your starting weight in Body Profile & Targets above or log a weekly weigh-in to see your progression curve.',
    goalPrefix: 'Goal',
    startTooltip: 'Start',
    weekTooltip: (w: number) => `Week ${w}`,
    viewWeighIns: 'View weigh-ins',
    noWeighInsRecorded: 'No weigh-ins recorded yet.',
    startingWeightRow: 'Starting weight',
    measurementsTitle: 'Body Tape Measurements (cm)',
    measurementsSubtitle:
      'When building muscle and losing fat simultaneously, your waist shrinks even faster than the scale moves!',
    measurements: {
      waist: 'Waist (Navel)',
      chest: 'Chest',
      arms: 'Arms (Flexed)',
      thighs: 'Thighs'
    } satisfies Record<keyof Measurements, string>,
    decreaseAria: (label: string) => `Decrease ${label}`,
    increaseAria: (label: string) => `Increase ${label}`,
    saveMeasurementsBtn: 'Save',
    recordMeasurementsBtn: (count: number) => (count > 0 ? `Record (${count})` : 'Record'),
    measurementsSavedBadge: 'Saved to Record',
    measurementsNeedValueError: 'Enter at least one tape measurement before saving.',
    measurementRecordTitle: 'Past Measurements Record',
    measurementRecordEmpty:
      'No saved records yet. Enter your measurements above and press Save.',
    measurementRecordDateCol: 'Date',
    measurementRecordChangeCol: 'vs 1st',
    measurementRecordBaselineTag: 'Baseline',
    measurementRecordDeleteAria: (date: string) => `Delete measurement record from ${date}`,
    measurementSummaryBadge: (cmReduced: number, pct: number) =>
      cmReduced >= 0
        ? `-${cmReduced.toFixed(1)} cm (-${pct.toFixed(1)}%)`
        : `+${Math.abs(cmReduced).toFixed(1)} cm (+${Math.abs(pct).toFixed(1)}%)`,
    excelSectionTitle: 'Export Full Training & Progress Workbook',
    excelSectionSubtitle:
      'Download a 6-sheet .xlsx workbook containing your 24-week workouts, set-by-set logs, 6-month nutrition plan, weight history, and 136-exercise library.'
  },
  es: {
    sessionExpired: 'La sesión expiró. Por favor inicia sesión de nuevo.',
    checkingSession: 'Verificando tu sesión…',
    loadingProgress: 'Cargando progreso…',
    conflictMessage:
      'Otra pestaña guardó una versión más reciente. Recarga el progreso guardado para continuar. Se descartarán los cambios hechos en esta pestaña desde el último guardado.',
    loadErrorMessage:
      'No se pudo cargar tu progreso. Verifica que el servidor esté activo e inténtalo de nuevo.',
    reloadSavedProgress: 'Recargar progreso guardado',
    tryAgain: 'Intentar de nuevo',
    saveErrorMessage: 'No se pudo guardar el progreso. Tus cambios siguen en esta pestaña.',
    retrySave: 'Reintentar guardado',
    signOut: 'Cerrar sesión',
    signOutAria: 'Cerrar sesión',
    signingOut: 'Cerrando sesión…',
    signOutError: 'No se pudo cerrar sesión en este momento. Inténtalo de nuevo.',
    headerBadge: 'Quito • Plan 6M',
    headerSubtitle: 'Control de entrenamiento, nutrición y progreso',
    workoutsCount: (done: number, total: number) => `${done}/${total} entrenos`,
    openBodyAnalytics: 'Abrir Análisis Corporal',
    weightLabel: 'Peso',
    languageLabel: 'Idioma',
    downloadExcel: 'Descargar Excel',
    exportingExcel: 'Generando…',
    exportExcelError: 'No se pudo descargar el archivo Excel. Inténtalo de nuevo.',
    closeExportErrorAria: 'Cerrar error de exportación',
    navAria: 'Secciones de la aplicación',
    tabs: {
      dashboard: 'Inicio',
      today: 'Bienestar Diario',
      gymwp: 'Registro Entreno',
      nutrition: 'Macros y Comidas',
      analytics: 'Análisis Corporal',
      peptides: 'Péptidos',
      admin: 'Admin y Base de Datos'
    },
    setupCallout: 'Configura tu sexo, peso y estatura en Análisis Corporal →',
    heroBadge: 'Plan de Transformación Seguro para Articulaciones',
    weekLabel: (w: number) => `Semana ${w}`,
    startWorkout: 'Iniciar Entreno',
    selectedWorkoutSets: 'Series del Entreno',
    proteinTarget: 'Meta de Proteína',
    hydrationLabel: 'Hidratación',
    hydrationTitle: 'Control de Hidratación BetterMe',
    hydrationSubtitle: 'Cada vaso equivale a 375 ml.',
    hydrationSubtitleTarget: (glasses: number, liters: number, namLiters: number) =>
      `Cada vaso = 375 ml · Meta personalizada: ${glasses} vasos (${liters.toFixed(2)} L · NAM ${namLiters.toFixed(1)} L fluido total)`,
    cupsCount: (n: number, target = 8) => `${n}/${target} Vasos`,
    waterGlassAria: (n: number) => `${n} ${n === 1 ? 'vaso' : 'vasos'} de agua`,
    fastingTitle: 'Ventana Metabólica 14:10',
    fastingSubtitle: 'Registra las horas de tu ayuno actual.',
    fastingMode: 'En Ayuno',
    eatingWindow: 'Ventana de Comidas',
    fastingHoursLogged: 'Horas de Ayuno Registradas',
    fastingHoursUnit: 'h',
    fastingGoalSuffix: '/ meta 14h',
    switchToEating: 'Pasar a Ventana de Comidas',
    startNightlyFast: 'Iniciar Ayuno Nocturno',
    bioHabitsTitle: 'Bio-Hábitos Diarios y Cuidado Articular',
    habits: {
      sleep: {
        title: '7.5+ Horas de Sueño Profundo',
        desc: 'Optimiza la recuperación hormonal y retención muscular'
      },
      mobility: {
        title: '10 Min de Movilidad (Rodilla y Cadera)',
        desc: 'Calentamiento esencial para entrenar sin molestias articulares'
      },
      creatine: {
        title: '5g Creatina Monohidratada + Omega-3',
        desc: 'Apoya la masa muscular y reduce inflamación articular'
      },
      steps: {
        title: '8,000 Pasos Diarios de Bajo Impacto',
        desc: 'Quema ~400 kcal extra sin elevar el cortisol'
      }
    } satisfies Record<keyof Habits, { title: string; desc: string }>,
    trainingWeek: 'Semana de Entreno',
    weekOption: (week: number, month: number) =>
      `Semana ${week} (${month === 3 ? 'Mes 3 · Calistenia' : `Mes ${month}`})`,
    workoutSplit: 'Rutina por Día',
    dayShort: (d: number) => `Día ${d}`,
    pauseWorkoutTimerAria: 'Pausar cronómetro de entreno',
    startWorkoutTimerAria: 'Iniciar cronómetro de entreno',
    reopenWorkout: 'Reabrir Entreno',
    finishWorkout: 'Finalizar Entreno',
    browseOptions: 'Explorar 20+ Opciones Muscle House:',
    bankButtons: {
      chest: (n: number) => `Banco Pecho (${n})`,
      biceps: (n: number) => `Banco Bíceps (${n})`,
      back: (n: number) => `Banco Espalda (${n})`,
      triceps: (n: number) => `Banco Tríceps (${n})`,
      legs: (n: number) => `Banco Piernas (${n})`,
      cardioCalisthenics: (n: number) => `Banco Cardio y Calistenia (${n})`
    } satisfies Record<ExerciseCategory, (n: number) => string>,
    liftedVolume: 'Volumen Levantado',
    completedSets: 'Series Completadas',
    targetLabel: 'Meta:',
    est1RM: '1RM Est.:',
    uncheckBeforeSwap: 'Desmarca las series registradas de este ejercicio antes de cambiarlo',
    swapAria: (name: string) => `Cambiar ${name}`,
    swapExercise: 'Cambiar Ejercicio',
    formVideo: 'Ver Técnica',
    setsRatio: (done: number, total: number) => `${done}/${total} Series`,
    setsForAria: (name: string) => `Series de ${name}`,
    hideSets: 'Ocultar',
    logSets: 'Registrar',
    setsWord: 'series',
    tableSet: 'Serie',
    tableTarget: 'Meta',
    tableWeightKg: 'Peso (kg)',
    tableLoadLevel: 'Carga / nivel',
    tableLog: 'Listo',
    weightAria: (isReps: boolean, setNum: number) =>
      `${isReps ? 'Peso (kg)' : 'Carga o nivel'}, serie ${setNum}`,
    unitAria: (unitLabel: string, setNum: number) => `${unitLabel}, serie ${setNum}`,
    logSetAria: (setNum: number, name: string) => `Registrar serie ${setNum} de ${name}`,
    bankModalHeading: (catLabel: string) => `Banco de Ejercicios · ${catLabel}`,
    shownCount: (n: number) => `${n} mostrados`,
    bankModalReplaceHint: (idx: number) => `Elige un reemplazo para el ejercicio ${idx + 1}`,
    bankModalBrowseHint: 'Explora los ejercicios y revisa su técnica.',
    closeBankAria: 'Cerrar banco de ejercicios',
    searchPlaceholder: 'Filtrar por nombre, máquina o agarre...',
    searchAria: 'Buscar ejercicios',
    emptySearch: 'No hay ejercicios que coincidan. Prueba otra búsqueda o categoría.',
    formShort: 'Técnica',
    selectAria: (name: string) => `Elegir ${name}`,
    selectButton: 'Elegir',
    restTimer: 'Descanso',
    sub15sAria: 'Restar 15 segundos',
    add15sAria: 'Sumar 15 segundos',
    skipRestAria: 'Omitir descanso',
    skip: 'Omitir',
    macroTrackerTitle: 'Control de Macros BetterMe',
    macroTrackerSubtitle:
      'Marca tus 5 comidas diarias abajo para actualizar tu consumo en tiempo real',
    protein: 'Proteína',
    netCarbs: 'Carbohidratos',
    healthyFats: 'Grasas Saludables',
    nutritionWeek: 'Semana de Nutrición',
    weekMonthOption: (week: number, month: number) => `Semana ${week} · Mes ${month}`,
    dayOfWeek: 'Día de la Semana',
    cheatDinnerTag: '🍕 (Comida Libre)',
    monthlyFocusTitle: (month: number, themeName: string) => `Enfoque Mes ${month} · ${themeName}`,
    carbSourceLabel: 'Carbohidrato base:',
    mealMacroP: 'P',
    mealMacroC: 'C',
    mealMacroF: 'G',
    mealLogged: '✓ Comida registrada',
    logMeal: 'Registrar comida',
    plannedTodayLabel: (kcal: number, p: number, c: number, f: number) =>
      `Planificado hoy: ${kcal.toLocaleString('es-419')} kcal · ${p}g P · ${c}g C · ${f}g G`,
    customizedChoicesLabel: (n: number) =>
      `${n} ${n === 1 ? 'opción personalizada' : 'opciones personalizadas'}`,
    chooseMealOptionAria: (mealName: string) => `Elegir opción para ${mealName}`,
    mealOptionLabel: (optionNumber: number) => `Opción ${optionNumber}`,
    customBadge: 'Personalizado',
    customMealOptionBadge: 'Opción 5+ (Personalizada)',
    customOptionLabel: (optionNumber: number, title: string) => `Opción ${optionNumber} · ${title}`,
    customMealActivePill: (title: string) => `Personalizada · ${title}`,
    proteinCalcTitle: 'Calculadora Diaria de Proteína',
    proteinCalcSubtitle:
      'Meta diaria y por comida basada en evidencia, sincronizada en vivo con tu peso',
    proteinSyncedBadge: 'Sincronizado con Análisis Corporal',
    proteinBaselineBadge: 'Base 180 g (ingresa tu peso abajo o en Análisis Corporal)',
    proteinBaselineBadgeForSex: (defaultG: number, sex: BiologicalSex | null) =>
      sex === 'female'
        ? `Base ${defaultG} g (Mujer · ingresa tu peso abajo o en Análisis Corporal)`
        : sex === 'male'
          ? `Base ${defaultG} g (Hombre · ingresa tu peso abajo o en Análisis Corporal)`
          : `Base ${defaultG} g (ingresa tu peso abajo o en Análisis Corporal)`,
    proteinSexBadge: (sex: BiologicalSex | null) =>
      sex === 'male' ? 'Perfil Hombre' : sex === 'female' ? 'Perfil Mujer' : 'Sexo sin definir',
    selectedPlanTotalLabel: (kcal: number, p: number, c: number, f: number) =>
      `Comidas elegidas: ${kcal} kcal (${p}P · ${c}C · ${f}G)`,
    openAnalyticsShort: 'Editar perfil en Análisis Corporal',
    proteinGoalLabel: 'Objetivo de Entreno y Composición',
    proteinGoals: {
      'fat-loss': {
        label: 'Pérdida de Grasa (Definición)',
        rationale:
          '2.2 g/kg/día protege la masa muscular en déficit calórico y aumenta la saciedad (Helms et al., 2014; ISSN 2017).'
      },
      recomp: {
        label: 'Recomposición Corporal',
        rationale:
          '2.0 g/kg/día (~0.40 g/kg por comida en 5 tomas) impulsa la pérdida de grasa y la síntesis muscular simultánea (Barakat et al., 2020; Schoenfeld y Aragon, 2018).'
      },
      'muscle-gain': {
        label: 'Ganancia Muscular Magra',
        rationale:
          '1.8 g/kg/día supera el umbral óptimo de 1.62 g/kg/día en entrenamiento de fuerza sin desplazar los carbohidratos de energía (Morton et al., 2018; ISSN 2017).'
      },
      maintenance: {
        label: 'Mantenimiento y Salud',
        rationale:
          '1.6 g/kg/día coincide con el punto óptimo de la evidencia para sostener fuerza y masa magra (Morton et al., 2018).'
      }
    } satisfies Record<ProteinGoal, { label: string; rationale: string }>,
    weightBasisLabel: 'Base de Peso de Referencia',
    weightBasisOptions: {
      auto: 'Auto (Inteligente)',
      current: 'Peso Actual',
      target: 'Peso Meta'
    },
    proteinRateLabel: 'Tasa Personalizada de Proteína',
    resetRateDefault: 'Restaurar tasa sugerida',
    dailyProteinTargetLabel: 'Meta Diaria de Proteína',
    perMealTargetLabel: 'Meta MPS por Comida (5 tomas)',
    proteinFormulaLine: (
      weightKg: number | null,
      rate: number,
      kind: 'current' | 'target' | 'baseline',
      fallbackG = 180
    ) =>
      weightKg !== null
        ? `${weightKg} kg (${kind === 'target' ? 'peso meta' : 'peso actual'}) × ${rate.toFixed(1)} g/kg/día`
        : `Base de ${fallbackG} g · Configura tu peso y sexo para personalizar`,
    perMealFormulaLine: (perMealG: number, gPerKgMeal: number | null) =>
      gPerKgMeal !== null
        ? `${perMealG} g/comida (~${gPerKgMeal.toFixed(2)} g/kg/comida en 5 tomas)`
        : `${perMealG} g/comida distribuidos en 5 tomas`,
    slotProteinLabel: (g: number) => `Meta ~${g}g P`,
    autoTargetAdjustedNotice: (currentKg: number, targetKg: number, bmi: number | null) =>
      `Ajuste Inteligente activo: como ${
        bmi !== null && bmi >= 30
          ? `tu IMC es ${bmi.toFixed(1)} (≥ 30)`
          : `tu peso actual (${currentKg} kg) supera en >20 % tu meta (${targetKg} kg)`
      }, calculamos la proteína sobre tu Peso Meta (${targetKg} kg) para que el tejido adiposo extra no sobrestime tu meta diaria.`,
    scienceSourcesToggle: 'Referencias Científicas y Seguridad Renal',
    scienceCitations: [
      'Jäger et al. (2017), Posición ISSN: 1.4–2.0 g/kg/día general; 2.3–3.1 g/kg de masa libre de grasa en déficit; 0.25 g/kg por comida.',
      'Morton et al. (2018), Br J Sports Med: ganancias de masa magra se estabilizan sobre 1.62 g/kg/día (IC 95 % hasta 2.2 g/kg/día).',
      'Helms et al. (2014), Int J Sport Nutr Exerc Metab: 2.3–3.1 g/kg FFM (~1.8–2.7 g/kg peso corporal) preserva músculo en definición.',
      'Schoenfeld y Aragon (2018), J Int Soc Sports Nutr: ~0.40 g/kg por comida en 4–5 tomas diarias optimiza la síntesis proteica.'
    ],
    renalSafetyNote:
      'Es seguro en adultos con función renal sana (1.4–2.7 g/kg/día); consulta a un médico si tienes enfermedad renal.',
    updateWeightTitle: 'Actualización Rápida de Peso (kg)',
    updateWeightLabel: (week: number) => `Peso actual (kg) · registra Semana ${week}`,
    updateWeightPlaceholder: 'ej. 82.5',
    updateWeightButton: 'Actualizar Peso',
    weightUpdatedBadge: 'Peso sincronizado',
    weightRangeError: (min: number, max: number) =>
      `El peso corporal debe estar entre ${min} y ${max} kg.`,
    currentWeightSummary: (currentKg: number | null, targetKg: number | null, bmi: number | null) =>
      `Actual: ${currentKg !== null ? `${currentKg} kg` : '—'} · Meta: ${targetKg !== null ? `${targetKg} kg` : '—'} · IMC: ${bmi !== null ? bmi.toFixed(1) : '—'}`,
    profileTitle: 'Perfil Corporal y Metas',
    profileSubtitle:
      'Configura tu sexo y medidas base para personalizar zona de IMC, hidratación, proteína y calorías diarias',
    savedBadge: 'Guardado',
    sexLabel: 'Sexo Biológico',
    sexOptions: {
      male: 'Hombre',
      female: 'Mujer'
    } as const,
    sexUnsetLabel: 'Sin definir',
    sexShortLabel: (sex: BiologicalSex | null) =>
      sex === 'male' ? 'Hombre' : sex === 'female' ? 'Mujer' : 'Sin definir',
    sexToggleHelp:
      'Ajusta la zona óptima de IMC, grasa corporal estimada %, vasos diarios, tasa de proteína y meta calórica Mifflin-St Jeor.',
    startingWeightLabel: 'Peso Inicial (kg)',
    targetWeightLabel: 'Peso Meta (kg)',
    heightLabel: 'Estatura (cm)',
    bmiCategories: {
      underweight: 'Bajo peso',
      healthy: 'Saludable',
      overweight: 'Sobrepeso',
      obese: 'Obesidad'
    } satisfies Record<BmiCategoryKey, string>,
    optimalBmiZoneLabel: (min: number, max: number) => `Óptimo ${min.toFixed(1)}–${max.toFixed(1)}`,
    estBodyFatLabel: (pct: number | null, range: [number, number] | null) =>
      pct !== null && range
        ? `Grasa Est.: ${pct.toFixed(1)}% (meta ${range[0]}–${range[1]}%)`
        : 'Grasa Est.: Configura sexo y peso',
    healthyWeightRangeLabel: (minKg: number, maxKg: number, idealKg: number | null) =>
      idealKg !== null
        ? `Saludable ${minKg}–${maxKg} kg · Ideal ~${idealKg} kg`
        : `Saludable ${minKg}–${maxKg} kg`,
    dailyDietTargetsTitle: 'Ingesta Diaria e Hidratación Personalizadas',
    dailyDietTargetsSubtitle:
      'Calculado en vivo según tu sexo biológico, peso actual, estatura y objetivo físico',
    dailyCaloriesLabel: 'Calorías Diarias',
    dailyHydrationLabel: 'Hidratación Diaria',
    bmrTdeeLine: (bmr: number | null, tdee: number | null) =>
      bmr !== null && tdee !== null
        ? `TMB Mifflin-St Jeor ${bmr} kcal · Gasto est. ${tdee} kcal`
        : 'Configura sexo, peso y estatura arriba para TMB/GET Mifflin-St Jeor',
    startingWeightName: 'Peso inicial',
    targetWeightName: 'Peso meta',
    heightName: 'Estatura',
    profileFieldLabels: {
      startingWeight: 'Peso inicial',
      targetWeight: 'Peso meta',
      heightCm: 'Estatura'
    },
    metricRangeError: (label: string, min: number, max: number) =>
      `${label} debe estar entre ${min} y ${max}.`,
    exampleStartWeight: 'ej. 88.5',
    exampleTargetWeight: 'ej. 78.0',
    exampleHeight: 'ej. 175',
    saveProfile: 'Guardar Perfil',
    weightChangeTitle: 'Cambio de Peso',
    targetCardPrefix: 'Meta:',
    toTargetTitle: 'Por Bajar',
    setTarget: 'Fijar meta',
    logWeightHint: 'Registra peso',
    goalReached: '¡Meta Lograda!',
    currentBmiTitle: 'IMC Actual',
    setHeightAndWeight: 'Fija estatura y peso',
    planAdherenceTitle: 'Adherencia al Plan',
    weeklyWeightTitle: 'Progresión Semanal de Peso',
    weeklyWeightSubtitle: 'Pésate cada lunes en ayunas al despertar después de ir al baño',
    weighInWeekAria: 'Semana de pesaje',
    wk0Start: 'Sem 0 (Inicio)',
    wkShort: (w: number) => `Sem ${w}`,
    bodyWeightKgAria: 'Peso corporal (kg)',
    weightPlaceholder: 'kg (ej. 82.5)',
    logButton: 'Registrar',
    noWeighInsTitle: 'Aún no hay pesajes registrados',
    noWeighInsSubtitle:
      'Configura tu peso inicial arriba o registra un pesaje semanal para ver tu curva de progreso.',
    goalPrefix: 'Meta',
    startTooltip: 'Inicio',
    weekTooltip: (w: number) => `Semana ${w}`,
    viewWeighIns: 'Ver pesajes',
    noWeighInsRecorded: 'Todavía no hay pesajes registrados.',
    startingWeightRow: 'Peso inicial',
    measurementsTitle: 'Medidas Corporales con Cinta (cm)',
    measurementsSubtitle:
      'Al ganar músculo y perder grasa al mismo tiempo, ¡tu cintura se reduce incluso más rápido que la báscula!',
    measurements: {
      waist: 'Cintura (Ombligo)',
      chest: 'Pecho',
      arms: 'Brazos (Flexionados)',
      thighs: 'Muslos'
    } satisfies Record<keyof Measurements, string>,
    decreaseAria: (label: string) => `Reducir ${label}`,
    increaseAria: (label: string) => `Aumentar ${label}`,
    saveMeasurementsBtn: 'Guardar',
    recordMeasurementsBtn: (count: number) => (count > 0 ? `Record (${count})` : 'Record'),
    measurementsSavedBadge: 'Guardado en Record',
    measurementsNeedValueError: 'Ingresa al menos una medida con cinta antes de guardar.',
    measurementRecordTitle: 'Record de Medidas Pasadas',
    measurementRecordEmpty:
      'Aún no hay registros guardados. Ingresa tus medidas arriba y presiona Guardar.',
    measurementRecordDateCol: 'Fecha',
    measurementRecordChangeCol: 'vs 1ª',
    measurementRecordBaselineTag: 'Base',
    measurementRecordDeleteAria: (date: string) => `Eliminar registro de medidas del ${date}`,
    measurementSummaryBadge: (cmReduced: number, pct: number) =>
      cmReduced >= 0
        ? `-${cmReduced.toFixed(1)} cm (-${pct.toFixed(1)}%)`
        : `+${Math.abs(cmReduced).toFixed(1)} cm (+${Math.abs(pct).toFixed(1)}%)`,
    excelSectionTitle: 'Exportar Libro Completo en Excel',
    excelSectionSubtitle:
      'Descarga un archivo .xlsx de 6 hojas con tus 24 semanas de entrenamiento, detalle de series, plan de nutrición de 6 meses, historial de peso y biblioteca de 136 ejercicios.'
  }
} as const;

export const EXCEL_TEXT = {
  en: {
    sheetNames: {
      overview: 'Overview',
      workouts: 'Workout Plan & Logs',
      sets: 'Set-by-Set Logs',
      nutrition: '6-Month Nutrition',
      weight: 'Weight & Measurements',
      library: 'Exercise Library'
    },
    yes: 'Yes',
    no: 'No',
    notSet: 'Not set',
    customCategory: 'Custom / Other',
    overview: {
      headers: ['Metric', 'Value'],
      userName: 'User Name',
      email: 'Email',
      exportedAt: 'Exported At (UTC)',
      language: 'Language',
      languageValue: 'English (EN)',
      sex: 'Biological Sex',
      sexMale: 'Male',
      sexFemale: 'Female',
      sexUnset: 'Not Set',
      startingWeight: 'Starting Weight (kg)',
      currentWeight: 'Current Weight (kg)',
      targetWeight: 'Target Weight (kg)',
      weightChange: 'Weight Change (kg)',
      remainingToTarget: 'Remaining to Target (kg)',
      height: 'Height (cm)',
      bmi: 'BMI',
      estimatedBodyFat: 'Est. Body Fat (%)',
      workoutsCompleted: 'Workouts Completed',
      adherence: 'Adherence (%)',
      totalCompletedSets: 'Total Completed Sets',
      totalLiftedVolume: 'Total Lifted Volume (kg)',
      exerciseSwapsCount: 'Exercise Swaps Count',
      mealsLoggedCount: 'Meals Logged Count',
      proteinGoal: 'Protein Goal',
      proteinGoalLabels: {
        'fat-loss': 'Fat Loss (Cut)',
        recomp: 'Body Recomposition',
        'muscle-gain': 'Lean Muscle Gain',
        maintenance: 'Maintenance & Health'
      } satisfies Record<ProteinGoal, string>,
      dailyProteinTarget: 'Daily Protein Target (g)',
      dailyCalorieTarget: 'Daily Calorie Target (kcal)',
      dailyCarbsTarget: 'Daily Carbs Target (g)',
      dailyFatsTarget: 'Daily Fats Target (g)',
      proteinRate: 'Protein Rate (g/kg/day)',
      perMealProteinTarget: 'Per-Meal Protein Target (g/meal)',
      effectiveBodyWeight: 'Effective Body Weight Used (kg)',
      customizedMealChoicesCount: 'Customized Meal Choices Count',
      dailyHydrationTarget: 'Daily Hydration Target',
      latestHydration: 'Latest Hydration',
      hydrationDateNone: 'No date logged',
      fastingStatus: 'Fasting Status',
      fastingActive: 'Fasting Mode',
      fastingInactive: 'Eating Window',
      fastingHours: 'Fasting Hours',
      habitSleep: 'Habit: 7.5+ Hours Deep Sleep',
      habitMobility: 'Habit: 10-Min Knee & Hip Mobility',
      habitCreatine: 'Habit: 5g Creatine + Omega-3',
      habitSteps: 'Habit: 8,000 Daily Steps',
      waist: 'Waist Measurement (cm)',
      chest: 'Chest Measurement (cm)',
      arms: 'Arms Measurement (cm)',
      thighs: 'Thighs Measurement (cm)',
      rewardPoints: 'Reward Points (XP)',
      rewardLevel: 'Reward Level',
      rewardLevelLabels: {
        rookie: 'Rookie',
        consistent: 'Consistent',
        'iron-athlete': 'Iron Athlete',
        elite: 'Elite',
        legend: 'Legend'
      } satisfies Record<RewardLevelKey, string>,
      currentStreak: 'Current Streak (days)',
      bestStreak: 'Best Streak (days)',
      badgesUnlocked: 'Badges Unlocked',
      dailyClaimedDays: 'Daily Claimed Days'
    },
    workouts: {
      headers: [
        'Month',
        'Phase',
        'Week',
        'Day',
        'Split',
        'Workout Completed',
        'Exercise #',
        'Planned Exercise',
        'Active Exercise',
        'Swapped',
        'Category',
        'Equipment',
        'Prescription Target',
        'Sets Completed',
        'Planned Sets',
        'Set Details',
        'Exercise Volume (kg)',
        'Est. 1RM (kg)'
      ]
    },
    sets: {
      headers: [
        'Week',
        'Day',
        'Exercise',
        'Equipment',
        'Set #',
        'Weight / Load',
        'Reps / Target',
        'Unit',
        'Done',
        'Volume (kg)',
        'Est. 1RM (kg)'
      ],
      emptyInfo: 'No set logs recorded yet.',
      slotFallback: (slotNum: number) => `Slot ${slotNum}`
    },
    nutrition: {
      headers: [
        'Month',
        'Theme',
        'Monthly Focus',
        'Week',
        'Day',
        'Time',
        'Meal Name',
        'Cheat Meal',
        'Selected Option',
        'Active Tags',
        'Active Dish',
        'Calories (kcal)',
        'Protein (g)',
        'Carbs (g)',
        'Fats (g)',
        'Meal Logged',
        'Option 1 (Signature)',
        'Option 2',
        'Option 3',
        'Option 4'
      ]
    },
    weight: {
      weighInHeaders: [
        'Week #',
        'Label',
        'Weight (kg)',
        'Change vs Start (kg)',
        'Target Weight (kg)',
        'BMI'
      ],
      week0Label: 'Starting Weight (Week 0)',
      weekNLabel: (week: number) => `Week ${week}`,
      noWeighInsInfo: 'No weigh-ins recorded yet.',
      measurementsSectionHeader: ['Body Tape Measurement', 'Value (cm)', 'Target / Notes'],
      measurements: {
        waist: 'Waist (Navel)',
        chest: 'Chest',
        arms: 'Arms (Flexed)',
        thighs: 'Thighs'
      } satisfies Record<keyof Measurements, string>
    },
    library: {
      headers: ['Category', 'Exercise Name', 'Equipment', 'Coaching Note', 'YouTube Tutorial URL']
    }
  },
  es: {
    sheetNames: {
      overview: 'Resumen',
      workouts: 'Plan y Entreno',
      sets: 'Detalle de Series',
      nutrition: 'Nutrición 6 Meses',
      weight: 'Peso y Medidas',
      library: 'Biblioteca Ejercicios'
    },
    yes: 'Sí',
    no: 'No',
    notSet: 'Sin definir',
    customCategory: 'Personalizado / Otro',
    overview: {
      headers: ['Métrica', 'Valor'],
      userName: 'Nombre de Usuario',
      email: 'Correo Electrónico',
      exportedAt: 'Fecha de Exportación (UTC)',
      language: 'Idioma',
      languageValue: 'Español LATAM (ES)',
      sex: 'Sexo Biológico',
      sexMale: 'Hombre',
      sexFemale: 'Mujer',
      sexUnset: 'Sin Definir',
      startingWeight: 'Peso Inicial (kg)',
      currentWeight: 'Peso Actual (kg)',
      targetWeight: 'Peso Meta (kg)',
      weightChange: 'Cambio de Peso (kg)',
      remainingToTarget: 'Restante para la Meta (kg)',
      height: 'Estatura (cm)',
      bmi: 'IMC',
      estimatedBodyFat: 'Grasa Corporal Est. (%)',
      workoutsCompleted: 'Entrenos Completados',
      adherence: 'Adherencia (%)',
      totalCompletedSets: 'Total de Series Completadas',
      totalLiftedVolume: 'Volumen Total Levantado (kg)',
      exerciseSwapsCount: 'Cantidad de Cambios de Ejercicio',
      mealsLoggedCount: 'Comidas Registradas',
      proteinGoal: 'Meta de Proteína (Objetivo)',
      proteinGoalLabels: {
        'fat-loss': 'Pérdida de Grasa (Definición)',
        recomp: 'Recomposición Corporal',
        'muscle-gain': 'Ganancia Muscular Magra',
        maintenance: 'Mantenimiento y Salud'
      } satisfies Record<ProteinGoal, string>,
      dailyProteinTarget: 'Meta Diaria de Proteína (g)',
      dailyCalorieTarget: 'Meta Calórica Diaria (kcal)',
      dailyCarbsTarget: 'Meta Diaria Carbohidratos (g)',
      dailyFatsTarget: 'Meta Diaria Grasas (g)',
      proteinRate: 'Tasa de Proteína (g/kg/día)',
      perMealProteinTarget: 'Meta de Proteína por Comida (g/comida)',
      effectiveBodyWeight: 'Peso Corporal de Referencia (kg)',
      customizedMealChoicesCount: 'Opciones de Comida Personalizadas',
      dailyHydrationTarget: 'Meta Diaria de Hidratación',
      latestHydration: 'Última Hidratación',
      hydrationDateNone: 'Sin fecha registrada',
      fastingStatus: 'Estado de Ayuno',
      fastingActive: 'En Ayuno',
      fastingInactive: 'Ventana de Comidas',
      fastingHours: 'Horas de Ayuno',
      habitSleep: 'Hábito: 7.5+ Horas de Sueño Profundo',
      habitMobility: 'Hábito: 10 Min de Movilidad (Rodilla y Cadera)',
      habitCreatine: 'Hábito: 5g Creatina + Omega-3',
      habitSteps: 'Hábito: 8,000 Pasos Diarios',
      waist: 'Medida de Cintura (cm)',
      chest: 'Medida de Pecho (cm)',
      arms: 'Medida de Brazos (cm)',
      thighs: 'Medida de Muslos (cm)',
      rewardPoints: 'Puntos de Recompensa (XP)',
      rewardLevel: 'Nivel de Recompensa',
      rewardLevelLabels: {
        rookie: 'Novato',
        consistent: 'Constante',
        'iron-athlete': 'Atleta de Hierro',
        elite: 'Élite',
        legend: 'Leyenda'
      } satisfies Record<RewardLevelKey, string>,
      currentStreak: 'Racha Actual (días)',
      bestStreak: 'Mejor Racha (días)',
      badgesUnlocked: 'Insignias Desbloqueadas',
      dailyClaimedDays: 'Días Diarios Reclamados'
    },
    workouts: {
      headers: [
        'Mes',
        'Fase',
        'Semana',
        'Día',
        'Rutina',
        'Entreno Completado',
        'Ejercicio #',
        'Ejercicio Planificado',
        'Ejercicio Activo',
        'Cambiado',
        'Categoría',
        'Equipo',
        'Meta Prescrita',
        'Series Completadas',
        'Series Planificadas',
        'Detalle de Series',
        'Volumen del Ejercicio (kg)',
        '1RM Est. (kg)'
      ]
    },
    sets: {
      headers: [
        'Semana',
        'Día',
        'Ejercicio',
        'Equipo',
        'Serie #',
        'Peso / Carga',
        'Reps / Meta',
        'Unidad',
        'Completada',
        'Volumen (kg)',
        '1RM Est. (kg)'
      ],
      emptyInfo: 'Todavía no hay series registradas.',
      slotFallback: (slotNum: number) => `Espacio ${slotNum}`
    },
    nutrition: {
      headers: [
        'Mes',
        'Enfoque',
        'Indicación del Mes',
        'Semana',
        'Día',
        'Hora',
        'Comida',
        'Comida Libre',
        'Opción Elegida',
        'Etiquetas Activas',
        'Menú Activo',
        'Calorías (kcal)',
        'Proteína (g)',
        'Carbohidratos (g)',
        'Grasas (g)',
        'Comida Registrada',
        'Opción 1 (Original)',
        'Opción 2',
        'Opción 3',
        'Opción 4'
      ]
    },
    weight: {
      weighInHeaders: [
        'Semana #',
        'Etiqueta',
        'Peso (kg)',
        'Cambio vs Inicio (kg)',
        'Peso Meta (kg)',
        'IMC'
      ],
      week0Label: 'Peso Inicial (Semana 0)',
      weekNLabel: (week: number) => `Semana ${week}`,
      noWeighInsInfo: 'Todavía no hay pesajes registrados.',
      measurementsSectionHeader: ['Medida Corporal', 'Valor (cm)', 'Notas / Referencia'],
      measurements: {
        waist: 'Cintura (Ombligo)',
        chest: 'Pecho',
        arms: 'Brazos (Flexionados)',
        thighs: 'Muslos'
      } satisfies Record<keyof Measurements, string>
    },
    library: {
      headers: ['Categoría', 'Nombre del Ejercicio', 'Equipo', 'Nota Técnica', 'Enlace Tutorial YouTube']
    }
  }
} as const;

export const ADMIN_TEXT = {
  en: {
    panelBadge: 'Internal PostgreSQL & Admin CMS',
    panelTitle: 'Admin Console & Database Reports',
    panelSubtitle:
      'Inspect live PostgreSQL database metrics, export structured Excel workbooks across all user modules, and manage custom exercises and meal options.',
    refreshAll: 'Refresh Data',
    refreshing: 'Refreshing…',
    loadingAdmin: 'Loading admin workspace…',
    loadError:
      'Could not load admin workspace data. Check your permissions and server connection.',
    retryLoad: 'Retry',
    subTabsAria: 'Admin sections',
    subTabs: {
      users: 'Database & Users',
      exercises: 'Exercises Manager',
      meals: 'Meals Manager'
    },
    kpiEngine: 'Database Engine',
    kpiDbConnected: 'Connected',
    kpiDbOffline: 'Offline',
    kpiTotalUsers: 'Registered Users',
    kpiUsersWithProgress: (n: number) => `${n} with saved progress`,
    kpiWorkoutsLogged: 'Workouts Logged',
    kpiSetsCompletedSub: (sets: number) => `${sets.toLocaleString('en-US')} completed sets`,
    kpiMealsLogged: 'Meals Logged',
    kpiWeightEntriesSub: (entries: number) => `${entries.toLocaleString('en-US')} weigh-in entries`,
    kpiCustomExercises: 'Custom Exercises',
    kpiCustomMeals: 'Custom Meals',
    kpiActiveOfTotalSub: (active: number, total: number) => `${active} active / ${total} total`,
    reportsTitle: 'Internal Database & Excel Reports Menu',
    reportsSubtitle:
      'Download bilingual (.xlsx) workbooks generated directly from live PostgreSQL records.',
    reportLangLabel: 'Report Language',
    reportLangOptions: {
      en: 'English',
      es: 'Español LATAM'
    } satisfies Record<Lang, string>,
    downloadFullDbBtn: 'Download Full Database (.xlsx)',
    downloadReportBtn: 'Download Excel (.xlsx)',
    downloadingReportBtn: 'Generating .xlsx…',
    rowEstimateLabel: (rows: number) => `~${rows.toLocaleString('en-US')} rows`,
    reportSuccessMsg: (reportTitle: string, reportLang: Lang) =>
      `Downloaded "${reportTitle}" (${reportLang === 'es' ? 'Español LATAM' : 'English'}).`,
    reports: {
      'full-database': {
        title: 'Full Database Snapshot',
        description:
          '8-sheet workbook covering database KPIs, users directory, workouts, nutrition & protein, body metrics, engagement, and custom catalog.'
      },
      'users-directory': {
        title: 'Users Directory',
        description:
          'Every registered account with sex, weights, BMI, est. body fat %, calorie/protein/hydration targets, adherence %, and meals logged.'
      },
      'workouts-adherence': {
        title: 'Workouts & Adherence',
        description:
          'Per-user workout totals, adherence %, completed sets, lifted volume (kg), swaps, plus a granular set-by-set logs sheet.'
      },
      'nutrition-protein': {
        title: 'Nutrition & Protein',
        description:
          'Sex-adjusted calories, protein/carbs/fats targets, effective weight, meals logged, custom choices, hydration goal & fasting.'
      },
      'body-analytics': {
        title: 'Body Analytics & Weight',
        description:
          'Sex, weights, weight change, BMI, est. body fat %, tape measurements (cm), plus every user’s weekly weigh-in log rows.'
      },
      'activity-rewards': {
        title: 'Activity & Engagement',
        description:
          'User engagement snapshot with join date, last progress update, days since last activity, completed workouts, meals, and daily score.'
      },
      catalog: {
        title: 'Full Exercise & Meal Catalog',
        description:
          'All 136 built-in exercises plus custom exercises, custom meals, and the 6-month training/nutrition schedule overview.'
      }
    } satisfies Record<AdminReportType, { title: string; description: string }>,
    recentDownloadsTitle: 'Recent Report Downloads',
    noRecentDownloads: 'No admin Excel reports have been downloaded yet.',
    downloadCols: {
      report: 'Report',
      lang: 'Lang',
      rows: 'Rows',
      admin: 'Admin',
      downloadedAt: 'Downloaded At'
    },
    actionErrorFallback: 'Could not complete the request. Please try again.',
    usersDirectoryTitle: 'Users Directory',
    usersSearchPlaceholder: 'Search by name, email, or auth provider…',
    usersSearchAria: 'Search users directory',
    usersCountLabel: (shown: number, total: number) => `${shown} of ${total} users`,
    noUsersMatch: 'No users match your search.',
    noUsersYet: 'No registered users yet.',
    userCols: {
      user: 'User',
      authLang: 'Auth & Lang',
      joined: 'Joined',
      weights: 'Weights (Start / Cur / Target)',
      heightBmi: 'Height, Sex & BMI',
      protein: 'Protein & Calorie Targets',
      measurements: 'Tape (W / C / A / T)',
      workouts: 'Workouts & Adherence',
      meals: 'Meals Logged',
      wellness: 'Hydration & Fasting',
      activity: 'Login & Activity',
      rewards: 'Rewards & Streak',
      lastUpdated: 'Progress Updated'
    },
    sexOptions: {
      male: 'Male',
      female: 'Female',
      unset: 'Sex unset'
    } as const,
    estBfShort: (pct: number) => `BF ~${pct.toFixed(1)}%`,
    kcalShort: (kcal: number) => `${kcal} kcal`,
    verifiedBadge: 'Verified',
    unverifiedBadge: 'Unverified',
    revisionBadge: (rev: number) => `Rev ${rev}`,
    noProgressYet: 'No progress yet',
    glassesUnit: 'glasses',
    fastingLabel: 'Fasting',
    eatingLabel: 'Eating Window',
    setsShort: 'sets',
    swapsShort: 'swaps',
    customChoicesShort: 'custom',
    loginsCountLabel: (n: number) => `${n} ${n === 1 ? 'login' : 'logins'}`,
    daysWithoutLoginShort: (n: number) => (n === 0 ? 'Active today' : `${n}d no login`),
    daysAwayShort: (n: number) => `Away ${n}d before`,
    daysWithoutInfoShort: (n: number | null) =>
      n === null ? 'No info yet' : n === 0 ? 'Logged today' : `${n}d no info`,
    xpShort: (xp: number) => `${xp} XP`,
    streakShort: (cur: number, best: number) => `${cur}d streak (best ${best}d)`,
    badgesShort: (count: number, total: number) => `${count}/${total} badges`,
    exercisesTitle: 'Custom Exercises Manager',
    exercisesSubtitle:
      'Create, edit, toggle active status, or delete custom exercises. Active entries hydrate the Workout Swapper & Exercise Library.',
    createExerciseHeading: 'Add Custom Exercise',
    editExerciseHeading: 'Edit Custom Exercise',
    exerciseFields: {
      category: 'Muscle Category',
      equipment: 'Equipment',
      nameEn: 'Exercise Name (EN)',
      nameEs: 'Exercise Name (ES LATAM)',
      noteEn: 'Coaching Note (EN)',
      noteEs: 'Coaching Note (ES LATAM)',
      isActive: 'Active (visible in workout library)'
    },
    exercisePlaceholders: {
      nameEn: 'e.g. Bayesian Cable Fly',
      nameEs: 'e.g. Apertura Bayesiana en Polea',
      noteEn: 'Cue elbows, tempo, or joint safety notes...',
      noteEs: 'Indicación técnica en español (opcional; usa EN por defecto)'
    },
    exerciseValidation: {
      nameEnRequired: 'English exercise name is required.',
      nameNoPipe: 'Exercise names cannot contain the "|" character.',
      nameTooLong: (max: number) => `Exercise name must be at most ${max} characters.`,
      noteTooLong: (max: number) => `Coaching note must be at most ${max} characters.`
    },
    createExerciseBtn: 'Create Exercise',
    saveChangesBtn: 'Save Changes',
    cancelEditBtn: 'Cancel Edit',
    savingBtn: 'Saving…',
    editBtn: 'Edit',
    activateBtn: 'Activate',
    deactivateBtn: 'Deactivate',
    deleteBtn: 'Delete',
    confirmDeleteBtn: 'Confirm Delete',
    cancelBtn: 'Cancel',
    activeBadge: 'Active',
    inactiveBadge: 'Inactive',
    sourceApp: 'App',
    noExercises: 'No custom exercises yet. Create one using the form above.',
    exerciseCreatedMsg: 'Custom exercise created.',
    exerciseUpdatedMsg: 'Custom exercise updated.',
    exerciseDeletedMsg: 'Custom exercise deleted.',
    mealsTitle: 'Custom Meals Manager',
    mealsSubtitle:
      'Manage Option 5+ custom meal choices scoped to a specific month/day or available across all weeks.',
    createMealHeading: 'Add Custom Meal Option',
    editMealHeading: 'Edit Custom Meal Option',
    mealFields: {
      month: 'Month Scope',
      dayOfWeek: 'Day of Week Scope',
      mealSlot: 'Meal Slot',
      titleEn: 'Option Title (EN)',
      titleEs: 'Option Title (ES LATAM)',
      foodEn: 'Dish Description (EN)',
      foodEs: 'Dish Description (ES LATAM)',
      protein: 'Protein (g)',
      carbs: 'Carbs (g)',
      fats: 'Fats (g)',
      kcal: 'Calories (kcal)',
      recalcKcal: 'Auto-calc (4P+4C+9F)',
      tags: 'Tags',
      isCheat: 'Cheat Meal / Leptin Reset',
      isActive: 'Active (visible in Macros & Meals)'
    },
    mealPlaceholders: {
      titleEn: 'e.g. Quito Trout & Quinoa Bowl',
      titleEs: 'e.g. Bol de Trucha y Quinua',
      foodEn: '200g Grilled Trout, 150g cooked quinoa, avocado & steamed broccoli.',
      foodEs: '200 g de trucha a la plancha, 150 g de quinua, aguacate y brócoli al vapor.'
    },
    allMonthsOption: 'All Months (1–6)',
    monthOptionLabel: (m: number) => `Month ${m}`,
    allDaysOption: 'All Days (Mon–Sun)',
    mealSlotLabels: {
      m1: 'Meal 1 · Breakfast',
      m2: 'Meal 2 · AM Snack',
      m3: 'Meal 3 · Power Lunch',
      m4: 'Meal 4 · Post-Workout',
      m5: 'Meal 5 · Dinner / Cheat'
    } satisfies Record<MealId, string>,
    mealValidation: {
      titleEnRequired: 'English meal title is required.',
      titleTooLong: (max: number) => `Meal title must be at most ${max} characters.`,
      foodEnRequired: 'English dish description is required.',
      foodTooLong: (max: number) => `Dish description must be at most ${max} characters.`,
      macroRange: (label: string, max: number) => `${label} must be a number between 0 and ${max}.`
    },
    createMealBtn: 'Create Meal Option',
    noMeals: 'No custom meals yet. Create one using the form above.',
    mealCreatedMsg: 'Custom meal option created.',
    mealUpdatedMsg: 'Custom meal option updated.',
    mealDeletedMsg: 'Custom meal option deleted.',
    cheatBadge: 'Cheat Meal',
    customBadge: 'Custom'
  },
  es: {
    panelBadge: 'PostgreSQL Interno y CMS Admin',
    panelTitle: 'Consola Admin y Reportes de Base de Datos',
    panelSubtitle:
      'Consulta métricas en vivo de PostgreSQL, descarga reportes Excel estructurados por módulo y administra ejercicios y opciones de comida personalizadas.',
    refreshAll: 'Actualizar Datos',
    refreshing: 'Actualizando…',
    loadingAdmin: 'Cargando panel de administración…',
    loadError:
      'No se pudieron cargar los datos de administración. Verifica tus permisos y la conexión con el servidor.',
    retryLoad: 'Reintentar',
    subTabsAria: 'Secciones de administración',
    subTabs: {
      users: 'Base de Datos y Usuarios',
      exercises: 'Gestor de Ejercicios',
      meals: 'Gestor de Comidas'
    },
    kpiEngine: 'Motor de Base',
    kpiDbConnected: 'Conectada',
    kpiDbOffline: 'Desconectada',
    kpiTotalUsers: 'Usuarios Registrados',
    kpiUsersWithProgress: (n: number) => `${n} con progreso guardado`,
    kpiWorkoutsLogged: 'Entrenos Registrados',
    kpiSetsCompletedSub: (sets: number) => `${sets.toLocaleString('es-419')} series completadas`,
    kpiMealsLogged: 'Comidas Registradas',
    kpiWeightEntriesSub: (entries: number) => `${entries.toLocaleString('es-419')} pesajes registrados`,
    kpiCustomExercises: 'Ejercicios Propios',
    kpiCustomMeals: 'Comidas Propias',
    kpiActiveOfTotalSub: (active: number, total: number) => `${active} activos / ${total} total`,
    reportsTitle: 'Menú de Base de Datos Interna y Reportes Excel',
    reportsSubtitle:
      'Descarga libros bilingües (.xlsx) generados directamente desde los registros en PostgreSQL.',
    reportLangLabel: 'Idioma del Reporte',
    reportLangOptions: {
      en: 'English',
      es: 'Español LATAM'
    } satisfies Record<Lang, string>,
    downloadFullDbBtn: 'Descargar Base Completa (.xlsx)',
    downloadReportBtn: 'Descargar Excel (.xlsx)',
    downloadingReportBtn: 'Generando .xlsx…',
    rowEstimateLabel: (rows: number) => `~${rows.toLocaleString('es-419')} filas`,
    reportSuccessMsg: (reportTitle: string, reportLang: Lang) =>
      `Descargado "${reportTitle}" (${reportLang === 'es' ? 'Español LATAM' : 'English'}).`,
    reports: {
      'full-database': {
        title: 'Base de Datos Completa',
        description:
          'Libro de 8 hojas con resumen KPI, directorio de usuarios, entrenos, nutrición y proteína, métricas corporales, actividad y catálogo propio.'
      },
      'users-directory': {
        title: 'Directorio de Usuarios',
        description:
          'Cada cuenta con sexo, pesos, IMC, grasa est. %, metas calórica/proteica/hidratación, adherencia % y comidas registradas.'
      },
      'workouts-adherence': {
        title: 'Entrenos y Adherencia',
        description:
          'Totales de entrenos, adherencia %, series completadas, volumen levantado (kg), cambios de ejercicio y hoja con el detalle de cada serie.'
      },
      'nutrition-protein': {
        title: 'Nutrición y Proteína',
        description:
          'Calorías y macros según sexo, peso de referencia, comidas registradas, opciones personalizadas, meta de hidratación y ayuno.'
      },
      'body-analytics': {
        title: 'Métricas Corporales y Peso',
        description:
          'Sexo, pesos, cambio de peso, IMC, grasa est. %, medidas con cinta (cm) y hoja con todos los pesajes semanales registrados.'
      },
      'activity-rewards': {
        title: 'Actividad y Compromiso',
        description:
          'Resumen de actividad por usuario con fecha de registro, última actualización, días sin actividad, entrenos, comidas y estimación diaria.'
      },
      catalog: {
        title: 'Catálogo Completo (Ejercicios y Comidas)',
        description:
          'Los 136 ejercicios integrados más ejercicios personalizados, comidas propias y resumen del plan de 6 meses.'
      }
    } satisfies Record<AdminReportType, { title: string; description: string }>,
    recentDownloadsTitle: 'Descargas Recientes de Reportes',
    noRecentDownloads: 'Todavía no se han descargado reportes Excel desde administración.',
    downloadCols: {
      report: 'Reporte',
      lang: 'Idioma',
      rows: 'Filas',
      admin: 'Admin',
      downloadedAt: 'Descargado el'
    },
    actionErrorFallback: 'No se pudo completar la operación. Inténtalo de nuevo.',
    usersDirectoryTitle: 'Directorio de Usuarios',
    usersSearchPlaceholder: 'Buscar por nombre, correo o proveedor…',
    usersSearchAria: 'Buscar en el directorio de usuarios',
    usersCountLabel: (shown: number, total: number) => `${shown} de ${total} usuarios`,
    noUsersMatch: 'Ningún usuario coincide con tu búsqueda.',
    noUsersYet: 'Todavía no hay usuarios registrados.',
    userCols: {
      user: 'Usuario',
      authLang: 'Acceso e Idioma',
      joined: 'Registro',
      weights: 'Pesos (Ini / Act / Meta)',
      heightBmi: 'Estatura, Sexo e IMC',
      protein: 'Meta Proteína y Calorías',
      measurements: 'Medidas (C / P / B / M)',
      workouts: 'Entrenos y Adherencia',
      meals: 'Comidas Reg.',
      wellness: 'Hidratación y Ayuno',
      activity: 'Acceso y Actividad',
      rewards: 'Recompensas y Racha',
      lastUpdated: 'Último Progreso'
    },
    sexOptions: {
      male: 'Hombre',
      female: 'Mujer',
      unset: 'Sexo sin def.'
    } as const,
    estBfShort: (pct: number) => `GC ~${pct.toFixed(1)}%`,
    kcalShort: (kcal: number) => `${kcal} kcal`,
    verifiedBadge: 'Verificado',
    unverifiedBadge: 'Sin verificar',
    revisionBadge: (rev: number) => `Rev ${rev}`,
    noProgressYet: 'Sin progreso aún',
    glassesUnit: 'vasos',
    fastingLabel: 'En Ayuno',
    eatingLabel: 'Ventana Comida',
    setsShort: 'series',
    swapsShort: 'cambios',
    customChoicesShort: 'pers.',
    loginsCountLabel: (n: number) => `${n} ${n === 1 ? 'acceso' : 'accesos'}`,
    daysWithoutLoginShort: (n: number) => (n === 0 ? 'Activo hoy' : `${n}d sin entrar`),
    daysAwayShort: (n: number) => `${n}d ausente antes`,
    daysWithoutInfoShort: (n: number | null) =>
      n === null ? 'Sin info aún' : n === 0 ? 'Registrado hoy' : `${n}d sin registro`,
    xpShort: (xp: number) => `${xp} XP`,
    streakShort: (cur: number, best: number) => `Racha ${cur}d (máx ${best}d)`,
    badgesShort: (count: number, total: number) => `${count}/${total} insignias`,
    exercisesTitle: 'Gestor de Ejercicios Personalizados',
    exercisesSubtitle:
      'Crea, edita, activa o elimina ejercicios personalizados. Los activos aparecen en Cambiar Ejercicio y Biblioteca.',
    createExerciseHeading: 'Agregar Ejercicio Personalizado',
    editExerciseHeading: 'Editar Ejercicio Personalizado',
    exerciseFields: {
      category: 'Grupo Muscular',
      equipment: 'Equipo',
      nameEn: 'Nombre del Ejercicio (EN)',
      nameEs: 'Nombre del Ejercicio (ES LATAM)',
      noteEn: 'Nota Técnica (EN)',
      noteEs: 'Nota Técnica (ES LATAM)',
      isActive: 'Activo (visible en biblioteca)'
    },
    exercisePlaceholders: {
      nameEn: 'ej. Bayesian Cable Fly',
      nameEs: 'ej. Apertura Bayesiana en Polea',
      noteEn: 'Indicaciones en inglés de técnica o agarre...',
      noteEs: 'Indicación técnica en español (opcional; usa EN por defecto)'
    },
    exerciseValidation: {
      nameEnRequired: 'El nombre del ejercicio en inglés es obligatorio.',
      nameNoPipe: 'El nombre no puede contener el carácter "|".',
      nameTooLong: (max: number) => `El nombre debe tener como máximo ${max} caracteres.`,
      noteTooLong: (max: number) => `La nota técnica debe tener como máximo ${max} caracteres.`
    },
    createExerciseBtn: 'Crear Ejercicio',
    saveChangesBtn: 'Guardar Cambios',
    cancelEditBtn: 'Cancelar Edición',
    savingBtn: 'Guardando…',
    editBtn: 'Editar',
    activateBtn: 'Activar',
    deactivateBtn: 'Desactivar',
    deleteBtn: 'Eliminar',
    confirmDeleteBtn: 'Confirmar Eliminación',
    cancelBtn: 'Cancelar',
    activeBadge: 'Activo',
    inactiveBadge: 'Inactivo',
    sourceApp: 'App',
    noExercises: 'Aún no hay ejercicios personalizados. Crea uno usando el formulario de arriba.',
    exerciseCreatedMsg: 'Ejercicio personalizado creado.',
    exerciseUpdatedMsg: 'Ejercicio personalizado actualizado.',
    exerciseDeletedMsg: 'Ejercicio personalizado eliminado.',
    mealsTitle: 'Gestor de Comidas Personalizadas',
    mealsSubtitle:
      'Administra opciones extra (Opción 5+) asignadas a un mes/día específico o disponibles para todas las semanas.',
    createMealHeading: 'Agregar Opción de Comida Personalizada',
    editMealHeading: 'Editar Opción de Comida Personalizada',
    mealFields: {
      month: 'Alcance de Mes',
      dayOfWeek: 'Alcance de Día',
      mealSlot: 'Turno de Comida',
      titleEn: 'Título de Opción (EN)',
      titleEs: 'Título de Opción (ES LATAM)',
      foodEn: 'Descripción del Plato (EN)',
      foodEs: 'Descripción del Plato (ES LATAM)',
      protein: 'Proteína (g)',
      carbs: 'Carbohidratos (g)',
      fats: 'Grasas (g)',
      kcal: 'Calorías (kcal)',
      recalcKcal: 'Autocalcular (4P+4C+9G)',
      tags: 'Etiquetas',
      isCheat: 'Comida Libre / Reinicio Leptina',
      isActive: 'Activa (visible en Macros y Comidas)'
    },
    mealPlaceholders: {
      titleEn: 'ej. Quito Trout & Quinoa Bowl',
      titleEs: 'ej. Bol de Trucha y Quinua',
      foodEn: '200g Grilled Trout, 150g cooked quinoa, avocado & steamed broccoli.',
      foodEs: '200 g de trucha a la plancha, 150 g de quinua, aguacate y brócoli al vapor.'
    },
    allMonthsOption: 'Todos los Meses (1–6)',
    monthOptionLabel: (m: number) => `Mes ${m}`,
    allDaysOption: 'Todos los Días (Lun–Dom)',
    mealSlotLabels: {
      m1: 'Comida 1 · Desayuno',
      m2: 'Comida 2 · Snack AM',
      m3: 'Comida 3 · Almuerzo',
      m4: 'Comida 4 · Post-Entreno',
      m5: 'Comida 5 · Cena / Libre'
    } satisfies Record<MealId, string>,
    mealValidation: {
      titleEnRequired: 'El título de la comida en inglés es obligatorio.',
      titleTooLong: (max: number) => `El título debe tener como máximo ${max} caracteres.`,
      foodEnRequired: 'La descripción en inglés es obligatoria.',
      foodTooLong: (max: number) => `La descripción debe tener como máximo ${max} caracteres.`,
      macroRange: (label: string, max: number) => `${label} debe ser un número entre 0 y ${max}.`
    },
    createMealBtn: 'Crear Opción de Comida',
    noMeals: 'Aún no hay comidas personalizadas. Crea una usando el formulario de arriba.',
    mealCreatedMsg: 'Opción de comida creada.',
    mealUpdatedMsg: 'Opción de comida actualizada.',
    mealDeletedMsg: 'Opción de comida eliminada.',
    cheatBadge: 'Comida Libre',
    customBadge: 'Personalizada'
  }
} as const;

export const DASHBOARD_TEXT = {
  en: {
    heroBadge: 'Daily Command Center',
    welcomeTitle: (name: string) => (name.trim() ? `Welcome back, ${name.trim()}` : 'Welcome back'),
    welcomeSubtitle: (week: number, splitType: string) =>
      `Week ${week} · ${splitType} — Track your daily tasks, streak, and XP rewards.`,
    currentPlanBadge: (week: number, month: number) => `Week ${week} · Month ${month}`,
    quickStartWorkout: 'Open Workout Logger',
    quickOpenNutrition: 'Log Meals & Macros',
    setupProfileBanner:
      'Set your starting weight, target weight & height in Body Analytics to personalize your targets →',
    loginActivityTitle: 'Login Consistency',
    daysWithoutLoginLabel: 'Days Without Logging In',
    activeTodayBadge: 'Active Today',
    daySingular: '1 day',
    daysPlural: (n: number) => `${n} days`,
    awayBeforeLoginBadge: (n: number) =>
      `Welcome back after ${n} ${n === 1 ? 'day' : 'days'} away`,
    totalLoginsLabel: (n: number) => `${n} total ${n === 1 ? 'login' : 'logins'}`,
    lastLoginLabel: 'Last Login',
    neverLoggedLabel: 'First active session',
    loadingActivity: 'Syncing activity…',
    activityUnavailable: 'Could not load activity stats right now.',
    retryActivity: 'Retry',
    infoTrackingTitle: 'Data Registration Streak',
    daysWithoutInfoLabel: 'Days Without Registering Info',
    loggedTodayBadge: 'Logged Today',
    noDataRegisteredBadge: 'No data registered yet',
    inactivityWarningBadge: (n: number) => `${n} days since last log — check in today!`,
    lastRegisteredLabel: 'Last Registered Info',
    logTodayCta: 'Log Today’s Info',
    startLoggingCta: 'Log First Entry',
    completionTitle: 'Daily Completion Meter',
    completionSubtitle: (week: number, dayName: string, splitType: string) =>
      `Tracking Week ${week} · ${dayName} · ${splitType}`,
    percentCompletedLabel: (pct: number) => `${pct}% Completed`,
    percentLeftLabel: (pct: number) => `${pct}% Left to Complete`,
    tasksLeftSummary: (remaining: number, total: number) =>
      `${remaining} of ${total} daily tasks left`,
    allTasksDoneSummary: 'All 4 daily tasks complete!',
    weightBadge: '25% weight',
    pillarComplete: 'Complete',
    pillars: {
      hydration: {
        title: 'Hydration',
        progressText: (completed: number, target: number) => `${completed}/${target} cups`,
        remainingText: (remaining: number, target = 8) =>
          remaining === 0
            ? `${target}/${target} cups done`
            : `${remaining} ${remaining === 1 ? 'cup' : 'cups'} left`
      },
      habits: {
        title: 'Daily Habits',
        progressText: (completed: number, target: number) => `${completed}/${target} habits`,
        remainingText: (remaining: number) =>
          remaining === 0 ? 'All 4 habits done' : `${remaining} ${remaining === 1 ? 'habit' : 'habits'} left`
      },
      meals: {
        title: 'Daily Meals',
        progressText: (completed: number, target: number) => `${completed}/${target} meals`,
        remainingText: (remaining: number) =>
          remaining === 0 ? 'All 5 meals logged' : `${remaining} ${remaining === 1 ? 'meal' : 'meals'} left`
      },
      workout: {
        title: 'Workout',
        doneText: 'Done',
        setsText: (completed: number, target: number) =>
          target > 0 ? `${completed} of ${target} sets` : '0 sets',
        remainingText: (workoutDone: boolean, remaining: number) =>
          workoutDone
            ? 'Workout finished'
            : remaining > 0
              ? `${remaining} ${remaining === 1 ? 'set' : 'sets'} left`
              : 'Finish workout'
      }
    },
    dailyRewardTitle: 'Daily Completion Reward',
    claimRewardButton: 'Claim +100 XP Daily Reward',
    rewardClaimedButton: 'Daily Reward Claimed (+100 XP)',
    rewardLockedHint: (remainingPercent: number, remainingPillars: number) =>
      `Complete the remaining ${remainingPercent}% (${remainingPillars} ${
        remainingPillars === 1 ? 'task' : 'tasks'
      }) to unlock your +100 XP reward.`,
    rewardCelebration: (xp: number, badgeCount: number) =>
      `Reward claimed! +${xp} XP earned${
        badgeCount > 0
          ? ` (+${badgeCount} new ${badgeCount === 1 ? 'badge' : 'badges'} unlocked!)`
          : '!'
      }`,
    kpiSectionTitle: 'Daily & 6-Month Summary',
    kpiAdherenceTitle: '6-Month Adherence',
    kpiAdherenceSub: (done: number, total: number) => `${done} of ${total} workouts`,
    kpiProteinTitle: 'Daily Protein Progress',
    kpiProteinSub: (targetG: number, refKg: number | null) =>
      refKg !== null
        ? `Target ${targetG}g · ${refKg} kg sync`
        : `Target ${targetG}g · baseline`,
    kpiBodyTitle: 'Weight, Target & BMI',
    kpiToTarget: (kg: number) => `${kg.toFixed(1)} kg to target`,
    kpiGoalReached: 'Goal Reached!',
    kpiSetBodyProfile: 'Set sex, weight & height',
    kpiBmiPrefix: 'BMI',
    kpiEstBfPrefix: 'Est. BF',
    kpiSexPrefix: 'Profile',
    kpiSexLabels: { male: 'Male', female: 'Female', unset: 'Unset' } as const,
    kpiCaloriesTarget: (kcal: number) => `${kcal} kcal/day`,
    bmiCategories: {
      underweight: 'Underweight',
      healthy: 'Healthy',
      overweight: 'Overweight',
      obese: 'Obese'
    } satisfies Record<BmiCategoryKey, string>,
    kpiWellnessTitle: 'Hydration & Fasting',
    kpiFastingLine: (active: boolean, hours: number) =>
      `${active ? 'Fasting Mode' : 'Eating Window'} · ${hours}h / 14h`,
    bodyProgressSectionTitle: 'Weight & Measurements Reduction Progress',
    weightProgressCardTitle: 'Weight Goal Progress',
    weightProgressSubtitle: (startKg: number, curKg: number, targetKg: number) =>
      `${startKg} → ${curKg} kg · Target ${targetKg} kg`,
    weightChangeLine: (changeKg: number, redPct: number | null) =>
      `${changeKg > 0 ? '+' : ''}${changeKg.toFixed(1)} kg${
        redPct !== null && redPct > 0 ? ` (${redPct.toFixed(1)}% weight reduced)` : ''
      }`,
    weightProgressEmpty:
      'Set your starting & target weight in Body Analytics to track your progress %.',
    measurementsProgressCardTitle: 'Tape Measurements Reduction',
    measurementsProgressDetail: (cmReduced: number, entries: number, waistChange: number | null) =>
      `${cmReduced >= 0 ? `-${cmReduced.toFixed(1)}` : `+${Math.abs(cmReduced).toFixed(1)}`} cm total · ${entries} records${
        waistChange !== null ? ` · Waist ${waistChange > 0 ? '+' : ''}${waistChange.toFixed(1)} cm` : ''
      }`,
    measurementsProgressNeedMore: (entries: number) =>
      entries === 0
        ? 'Save your first tape measurements in Body Analytics to track cm reduction.'
        : '1 record saved. Save a new measurement later to see your % reduction.',
    viewRecordCta: 'View Record →',
    rewardsShowcaseTitle: 'Reward Level, Streaks & Badges',
    totalXpLabel: 'Total XP',
    xpUnit: 'XP',
    pointsToNextLabel: (points: number, nextLevelName: string) =>
      `${points} XP to ${nextLevelName}`,
    maxRankReached: 'Maximum rank reached!',
    currentStreakLabel: 'Current Streak',
    bestStreakLabel: 'Best Streak',
    claimedDaysLabel: 'Claimed Days',
    streakDaysValue: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`,
    badgesUnlockedSummary: (count: number, total: number) =>
      `${count} / ${total} Badges Unlocked`,
    unlockedTag: 'Unlocked',
    lockedTag: 'Locked',
    levels: {
      rookie: 'Rookie',
      consistent: 'Consistent',
      'iron-athlete': 'Iron Athlete',
      elite: 'Elite',
      legend: 'Legend'
    } satisfies Record<RewardLevelKey, string>,
    badges: {
      'first-day-complete': {
        title: 'First Full Day',
        desc: 'Reach 100% daily completion and claim your first reward.'
      },
      'hydration-hero': {
        title: 'Hydration Hero',
        desc: 'Hit 100% of your personalized daily hydration goal on a claimed day.'
      },
      'habit-master': {
        title: 'Habit Master',
        desc: 'Check off all 4 daily bio-habits in a claimed day.'
      },
      'macro-pro': {
        title: 'Macro Pro',
        desc: 'Log all 5 daily meals in a claimed day.'
      },
      'iron-finisher': {
        title: 'Iron Finisher',
        desc: 'Complete your workout session in a claimed day.'
      },
      'streak-3': {
        title: '3-Day Streak',
        desc: 'Claim 100% completion 3 consecutive calendar days.'
      },
      'streak-7': {
        title: '7-Day Streak',
        desc: 'Claim 100% completion 7 consecutive calendar days.'
      },
      'points-500': {
        title: '500 XP Club',
        desc: 'Accumulate at least 500 total reward XP.'
      }
    } satisfies Record<RewardBadgeId, { title: string; desc: string }>
  },
  es: {
    heroBadge: 'Centro de Control Diario',
    welcomeTitle: (name: string) => (name.trim() ? `¡Hola de nuevo, ${name.trim()}!` : '¡Bienvenido de nuevo!'),
    welcomeSubtitle: (week: number, splitType: string) =>
      `Semana ${week} · ${splitType} — Controla tus tareas diarias, racha y puntos XP.`,
    currentPlanBadge: (week: number, month: number) => `Semana ${week} · Mes ${month}`,
    quickStartWorkout: 'Abrir Entreno',
    quickOpenNutrition: 'Registrar Comidas',
    setupProfileBanner:
      'Configura tu peso inicial, peso meta y estatura en Análisis Corporal para personalizar tus metas →',
    loginActivityTitle: 'Frecuencia de Acceso',
    daysWithoutLoginLabel: 'Días Sin Iniciar Sesión',
    activeTodayBadge: 'Activo Hoy',
    daySingular: '1 día',
    daysPlural: (n: number) => `${n} días`,
    awayBeforeLoginBadge: (n: number) =>
      `Volviste tras ${n} ${n === 1 ? 'día' : 'días'} fuera`,
    totalLoginsLabel: (n: number) => `${n} ${n === 1 ? 'inicio' : 'inicios'} en total`,
    lastLoginLabel: 'Último Acceso',
    neverLoggedLabel: 'Primera sesión activa',
    loadingActivity: 'Sincronizando actividad…',
    activityUnavailable: 'No se pudo cargar tu actividad en este momento.',
    retryActivity: 'Reintentar',
    infoTrackingTitle: 'Registro de Progreso',
    daysWithoutInfoLabel: 'Días Sin Registrar Info',
    loggedTodayBadge: 'Registrado Hoy',
    noDataRegisteredBadge: 'Sin datos registrados aún',
    inactivityWarningBadge: (n: number) => `${n} días sin registrar — ¡retoma hoy!`,
    lastRegisteredLabel: 'Último Registro',
    logTodayCta: 'Registrar Datos Hoy',
    startLoggingCta: 'Registrar Primer Dato',
    completionTitle: 'Medidor de Progreso Diario',
    completionSubtitle: (week: number, dayName: string, splitType: string) =>
      `Seguimiento Semana ${week} · ${dayName} · ${splitType}`,
    percentCompletedLabel: (pct: number) => `${pct}% Completado`,
    percentLeftLabel: (pct: number) => `${pct}% Faltante`,
    tasksLeftSummary: (remaining: number, total: number) =>
      `${remaining} de ${total} pilares pendientes`,
    allTasksDoneSummary: '¡Los 4 pilares diarios completados!',
    weightBadge: 'Peso 25%',
    pillarComplete: 'Completo',
    pillars: {
      hydration: {
        title: 'Hidratación',
        progressText: (completed: number, target: number) => `${completed}/${target} vasos`,
        remainingText: (remaining: number, target = 8) =>
          remaining === 0
            ? `${target}/${target} vasos listos`
            : `Faltan ${remaining} ${remaining === 1 ? 'vaso' : 'vasos'}`
      },
      habits: {
        title: 'Hábitos Diarios',
        progressText: (completed: number, target: number) => `${completed}/${target} hábitos`,
        remainingText: (remaining: number) =>
          remaining === 0 ? '4 hábitos listos' : `Faltan ${remaining} ${remaining === 1 ? 'hábito' : 'hábitos'}`
      },
      meals: {
        title: 'Comidas del Día',
        progressText: (completed: number, target: number) => `${completed}/${target} comidas`,
        remainingText: (remaining: number) =>
          remaining === 0 ? '5 comidas registradas' : `Faltan ${remaining} ${remaining === 1 ? 'comida' : 'comidas'}`
      },
      workout: {
        title: 'Entreno',
        doneText: 'Listo',
        setsText: (completed: number, target: number) =>
          target > 0 ? `${completed} de ${target} series` : '0 series',
        remainingText: (workoutDone: boolean, remaining: number) =>
          workoutDone
            ? 'Entreno finalizado'
            : remaining > 0
              ? `Faltan ${remaining} ${remaining === 1 ? 'serie' : 'series'}`
              : 'Finalizar entreno'
      }
    },
    dailyRewardTitle: 'Recompensa Diaria',
    claimRewardButton: 'Reclamar +100 XP Diarios',
    rewardClaimedButton: 'Recompensa Reclamada (+100 XP)',
    rewardLockedHint: (remainingPercent: number, remainingPillars: number) =>
      `Completa el ${remainingPercent}% faltante (${remainingPillars} ${
        remainingPillars === 1 ? 'pilar' : 'pilares'
      }) para desbloquear +100 XP.`,
    rewardCelebration: (xp: number, badgeCount: number) =>
      `¡Recompensa reclamada! +${xp} XP ganados${
        badgeCount > 0
          ? ` (+${badgeCount} ${badgeCount === 1 ? 'insignia nueva' : 'insignias nuevas'})`
          : '!'
      }`,
    kpiSectionTitle: 'Resumen Diario y Plan 6 Meses',
    kpiAdherenceTitle: 'Adherencia 6 Meses',
    kpiAdherenceSub: (done: number, total: number) => `${done} de ${total} entrenos`,
    kpiProteinTitle: 'Proteína Diaria Sincronizada',
    kpiProteinSub: (targetG: number, refKg: number | null) =>
      refKg !== null
        ? `Meta ${targetG} g · ${refKg} kg`
        : `Meta ${targetG} g · base`,
    kpiBodyTitle: 'Peso, Meta e IMC',
    kpiToTarget: (kg: number) => `Faltan ${kg.toFixed(1)} kg`,
    kpiGoalReached: '¡Meta Lograda!',
    kpiSetBodyProfile: 'Configura sexo, peso y talla',
    kpiBmiPrefix: 'IMC',
    kpiEstBfPrefix: 'Grasa est.',
    kpiSexPrefix: 'Perfil',
    kpiSexLabels: { male: 'Hombre', female: 'Mujer', unset: 'Sin definir' } as const,
    kpiCaloriesTarget: (kcal: number) => `${kcal} kcal/día`,
    bmiCategories: {
      underweight: 'Bajo peso',
      healthy: 'Saludable',
      overweight: 'Sobrepeso',
      obese: 'Obesidad'
    } satisfies Record<BmiCategoryKey, string>,
    kpiWellnessTitle: 'Hidratación y Ayuno',
    kpiFastingLine: (active: boolean, hours: number) =>
      `${active ? 'En Ayuno' : 'Ventana Comida'} · ${hours}h / 14h`,
    bodyProgressSectionTitle: 'Avance en Reducción de Peso y Medidas',
    weightProgressCardTitle: 'Progreso en Reducción de Peso',
    weightProgressSubtitle: (startKg: number, curKg: number, targetKg: number) =>
      `${startKg} → ${curKg} kg · Meta ${targetKg} kg`,
    weightChangeLine: (changeKg: number, redPct: number | null) =>
      `${changeKg > 0 ? '+' : ''}${changeKg.toFixed(1)} kg${
        redPct !== null && redPct > 0 ? ` (${redPct.toFixed(1)}% de peso reducido)` : ''
      }`,
    weightProgressEmpty:
      'Configura tu peso inicial y meta en Análisis Corporal para ver tu % de avance.',
    measurementsProgressCardTitle: 'Reducción de Medidas con Cinta',
    measurementsProgressDetail: (cmReduced: number, entries: number, waistChange: number | null) =>
      `${cmReduced >= 0 ? `-${cmReduced.toFixed(1)}` : `+${Math.abs(cmReduced).toFixed(1)}`} cm en total · ${entries} registros${
        waistChange !== null ? ` · Cintura ${waistChange > 0 ? '+' : ''}${waistChange.toFixed(1)} cm` : ''
      }`,
    measurementsProgressNeedMore: (entries: number) =>
      entries === 0
        ? 'Guarda tus primeras medidas con cinta en Análisis Corporal para ver tu reducción.'
        : '1 registro guardado. Guarda una nueva medición luego para calcular tu % de reducción.',
    viewRecordCta: 'Ver Record →',
    rewardsShowcaseTitle: 'Nivel, Rachas e Insignias',
    totalXpLabel: 'XP Total',
    xpUnit: 'XP',
    pointsToNextLabel: (points: number, nextLevelName: string) =>
      `Faltan ${points} XP para ${nextLevelName}`,
    maxRankReached: '¡Rango máximo alcanzado!',
    currentStreakLabel: 'Racha Actual',
    bestStreakLabel: 'Mejor Racha',
    claimedDaysLabel: 'Días Reclamados',
    streakDaysValue: (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`,
    badgesUnlockedSummary: (count: number, total: number) =>
      `${count} / ${total} Insignias Desbloqueadas`,
    unlockedTag: 'Desbloqueada',
    lockedTag: 'Bloqueada',
    levels: {
      rookie: 'Novato',
      consistent: 'Constante',
      'iron-athlete': 'Atleta de Hierro',
      elite: 'Élite',
      legend: 'Leyenda'
    } satisfies Record<RewardLevelKey, string>,
    badges: {
      'first-day-complete': {
        title: 'Primer Día Completo',
        desc: 'Alcanza el 100 % diario y reclama tu primera recompensa.'
      },
      'hydration-hero': {
        title: 'Héroe de Hidratación',
        desc: 'Completa el 100 % de tu meta diaria de hidratación en un día reclamado.'
      },
      'habit-master': {
        title: 'Maestro de Hábitos',
        desc: 'Marca los 4 bio-hábitos diarios en un día reclamado.'
      },
      'macro-pro': {
        title: 'Pro de Macros',
        desc: 'Registra las 5 comidas del día en un día reclamado.'
      },
      'iron-finisher': {
        title: 'Finalizador de Hierro',
        desc: 'Completa tu sesión de entrenamiento en un día reclamado.'
      },
      'streak-3': {
        title: 'Racha de 3 Días',
        desc: 'Reclama el 100 % diario durante 3 días seguidos.'
      },
      'streak-7': {
        title: 'Racha de 7 Días',
        desc: 'Reclama el 100 % diario durante 7 días seguidos.'
      },
      'points-500': {
        title: 'Club 500 XP',
        desc: 'Acumula al menos 500 puntos XP en total.'
      }
    } satisfies Record<RewardBadgeId, { title: string; desc: string }>
  }
} as const;

export const PEPTIDES_TEXT = {
  en: {
    badge: 'Reference Catalog · Educational Only',
    title: 'Peptide Reference Library',
    subtitle:
      'Browse 73 cataloged compounds with categories, listed presentations, editorial protocol labels, and source PubMed/PMC research links.',
    disclaimerTitle: 'Educational Reference · Clinical Review Required',
    disclaimerBody:
      'This library is for informational and editorial reference only and is not medical advice. Dosing instructions and preparation/reconstitution steps are excluded. Listed research links come directly from the source catalog and have not been independently verified.',
    kpiTotal: 'Compounds',
    kpiCategories: 'Categories',
    kpiNew: 'Marked New',
    kpiWithResearch: 'With Studies',
    searchPlaceholder: 'Search peptide, category, presentation, or description…',
    searchAria: 'Search peptide library',
    clearFilters: 'Clear filters',
    filterAll: 'All',
    filterNewOnly: 'New',
    filterWithLinks: 'With Research Links',
    resultsCount: (shown: number, total: number) => `Showing ${shown} of ${total} entries`,
    noResults: 'No peptides match your current search or filter.',
    newBadge: 'NEW',
    noPresentations: 'No presentation listed',
    studiesCount: (n: number) => (n === 1 ? '1 study link' : `${n} study links`),
    noListedLinks: 'No direct links listed',
    viewDetails: 'View Reference Card',
    closeModalAria: 'Close peptide details',
    closeButton: 'Close',
    summaryHeading: 'Catalog Summary (Original Spanish)',
    presentationsHeading: 'Listed Presentations',
    protocolHeading: 'Protocol Metadata (Editorial Review)',
    protocolStatusBadge: 'Requires Clinical Review',
    protocolLabel: 'Publisher Label',
    protocolSectionsLabel: 'Catalog Sections (Dosing & Prep Excluded)',
    protocolExcludedNote:
      'Dosing instructions and reconstitution/preparation steps are intentionally omitted pending clinical review.',
    researchHeading: 'Listed Research Links',
    researchDisclaimer:
      'Links are preserved as listed by the source catalog. Paper identity, relevance, and conclusions have not been independently verified.',
    unresolvedLinksNote: (count: number) =>
      `${count} additional unresolved or generic search ${count === 1 ? 'link' : 'links'} noted in source.`,
    noResearchLinksDetail: 'No direct publication URLs were listed for this entry in the source catalog.',
    sourcePageLink: 'Open Source Reference Page',
    categories: {
      Adelgazamiento: 'Weight Management',
      'Anti-aging': 'Anti-Aging',
      Antioxidante: 'Antioxidant',
      Biorregulador: 'Bioregulator',
      Cardiovascular: 'Cardiovascular',
      Estética: 'Aesthetics',
      'GH / Secretagogos': 'GH / Secretagogues',
      Hormonal: 'Hormonal',
      Inmunidad: 'Immunity',
      Metabolismo: 'Metabolism',
      Neuroprotección: 'Neuroprotection',
      Nootrópicos: 'Nootropics',
      Performance: 'Performance',
      Recuperación: 'Recovery',
      Sexual: 'Sexual Health',
      'Sueño / Recuperación': 'Sleep / Recovery'
    } satisfies Record<PeptideCategory, string>
  },
  es: {
    badge: 'Catálogo de Referencia · Solo Educativo',
    title: 'Biblioteca de Referencia de Péptidos',
    subtitle:
      'Explora 73 compuestos catalogados con categorías, presentaciones listadas, etiquetas editoriales de protocolo y enlaces de investigación.',
    disclaimerTitle: 'Referencia Educativa · Requiere Revisión Clínica',
    disclaimerBody:
      'Esta biblioteca es únicamente informativa y de revisión editorial; no constituye consejo médico. Se excluyen instrucciones de dosificación y pasos de reconstitución/preparación. Los enlaces científicos provienen de la fuente original y no han sido verificados de forma independiente.',
    kpiTotal: 'Compuestos',
    kpiCategories: 'Categorías',
    kpiNew: 'Nuevos',
    kpiWithResearch: 'Con Estudios',
    searchPlaceholder: 'Buscar péptido, categoría, presentación o descripción…',
    searchAria: 'Buscar en la biblioteca de péptidos',
    clearFilters: 'Limpiar filtros',
    filterAll: 'Todos',
    filterNewOnly: 'Nuevos',
    filterWithLinks: 'Con Enlaces de Estudio',
    resultsCount: (shown: number, total: number) => `Mostrando ${shown} de ${total} fichas`,
    noResults: 'Ningún péptido coincide con tu búsqueda o filtro actual.',
    newBadge: 'NUEVO',
    noPresentations: 'Sin presentación listada',
    studiesCount: (n: number) => (n === 1 ? '1 enlace científico' : `${n} enlaces científicos`),
    noListedLinks: 'Sin enlaces directos listados',
    viewDetails: 'Ver Ficha de Referencia',
    closeModalAria: 'Cerrar detalle de péptido',
    closeButton: 'Cerrar',
    summaryHeading: 'Resumen del Catálogo',
    presentationsHeading: 'Presentaciones Listadas',
    protocolHeading: 'Metadatos de Protocolo (Revisión Editorial)',
    protocolStatusBadge: 'Requiere Revisión Clínica',
    protocolLabel: 'Etiqueta de la Fuente',
    protocolSectionsLabel: 'Secciones del Catálogo (Sin Dosis ni Preparación)',
    protocolExcludedNote:
      'Las instrucciones de dosificación y los pasos de reconstitución/preparación se omiten intencionalmente hasta contar con revisión clínica.',
    researchHeading: 'Enlaces de Investigación Listados',
    researchDisclaimer:
      'Los enlaces se conservan tal como aparecen en el catálogo fuente. Su identidad, relevancia y conclusiones no han sido verificadas de forma independiente.',
    unresolvedLinksNote: (count: number) =>
      `${count} ${count === 1 ? 'enlace adicional sin resolver o genérico reportado' : 'enlaces adicionales sin resolver o genéricos reportados'} en la fuente.`,
    noResearchLinksDetail: 'No se listaron enlaces directos a publicaciones para esta ficha en el catálogo fuente.',
    sourcePageLink: 'Abrir Ficha en la Fuente',
    categories: {
      Adelgazamiento: 'Adelgazamiento',
      'Anti-aging': 'Anti-aging',
      Antioxidante: 'Antioxidante',
      Biorregulador: 'Biorregulador',
      Cardiovascular: 'Cardiovascular',
      Estética: 'Estética',
      'GH / Secretagogos': 'GH / Secretagogos',
      Hormonal: 'Hormonal',
      Inmunidad: 'Inmunidad',
      Metabolismo: 'Metabolismo',
      Neuroprotección: 'Neuroprotección',
      Nootrópicos: 'Nootrópicos',
      Performance: 'Performance',
      Recuperación: 'Recuperación',
      Sexual: 'Sexual',
      'Sueño / Recuperación': 'Sueño / Recuperación'
    } satisfies Record<PeptideCategory, string>
  }
} as const;
