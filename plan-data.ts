import { CUSTOM_MEAL_SELECTION_PREFIX, parseCustomMealId } from './catalog.js';
import type { CustomMeal } from './catalog.js';
import {
  BIOLOGICAL_SEXES,
  DAYS_OF_WEEK,
  MAX_REWARD_POINTS,
  MAX_REWARD_STREAK,
  PROTEIN_GOALS,
  VALID_REWARD_BADGE_IDS,
  emptyProfile,
  emptyWellness,
  isValidIsoDate
} from './progress.js';
import type {
  BiologicalSex,
  MealSelectionValue,
  Progress,
  ProteinGoal,
  RewardBadgeId,
  RewardState
} from './progress.js';

export { BIOLOGICAL_SEXES, PROTEIN_GOALS };
export type { BiologicalSex, ProteinGoal };

// --- COMPREHENSIVE 20+ EXERCISES PER BODY PART LIBRARY (MUSCLE HOUSE FIT GYM QUITO) ---
export const EXERCISE_BANK = {
  chest: [
    { name: 'Flat Barbell Bench Press', type: 'Free Weights', note: 'Classic chest builder; keep shoulder blades pinched' },
    { name: 'Incline Barbell Bench Press', type: 'Free Weights', note: 'Upper chest focus; 30-degree bench angle' },
    { name: 'Decline Barbell Bench Press', type: 'Free Weights', note: 'Lower chest development with minimal shoulder strain' },
    { name: 'Flat Dumbbell Bench Press', type: 'Free Weights', note: 'Allows greater range of motion and joint freedom' },
    { name: 'Incline Dumbbell Bench Press', type: 'Free Weights', note: 'Upper clavicular head activation' },
    { name: 'Decline Dumbbell Bench Press', type: 'Free Weights', note: 'Targets lower sternal fibers' },
    { name: 'Machine Chest Press (Seated)', type: 'Machine', note: 'Fixed path for high-load joint-safe pressing' },
    { name: 'Incline Machine Chest Press', type: 'Machine', note: 'Pin-loaded upper chest safety press' },
    { name: 'Pec Deck / Machine Fly', type: 'Machine', note: 'Isolated chest adduction without tricep involvement' },
    { name: 'Cable Crossover (High to Low)', type: 'Cables', note: 'Emphasizes lower and inner chest contraction' },
    { name: 'Cable Low to High Fly', type: 'Cables', note: 'Scooping motion targeting upper chest' },
    { name: 'Mid-Pulley Cable Chest Fly', type: 'Cables', note: 'Constant tension across mid-pectoral fibers' },
    { name: 'Smith Machine Flat Bench Press', type: 'Machine', note: 'Controlled pressing without stabilizer fatigue' },
    { name: 'Smith Machine Incline Bench Press', type: 'Machine', note: 'Strict upper chest targeting' },
    { name: 'Flat Dumbbell Flyes', type: 'Free Weights', note: 'Deep stretch; maintain slight elbow bend' },
    { name: 'Incline Dumbbell Flyes', type: 'Free Weights', note: 'Upper chest stretch under control' },
    { name: 'Incline Push-ups (Hands on Bench)', type: 'Calisthenics', note: 'Joint-safe bodyweight chest press' },
    { name: 'Standard Floor Push-ups', type: 'Calisthenics', note: 'Core locked; full chest contraction' },
    { name: 'Machine Assisted Chest Dips', type: 'Machine', note: 'Lean forward 30° to bias lower chest' },
    { name: 'Svend Press (Plate Squeeze Press)', type: 'Free Weights', note: 'Isometric chest squeeze with 5kg plate' },
    { name: 'Landmine Chest Press', type: 'Free Weights', note: 'Unilateral or bilateral friendly pressing angle' },
    { name: 'Resistance Band Chest Press', type: 'Calisthenics', note: 'Accommodating resistance at peak contraction' }
  ],
  biceps: [
    { name: 'Standing Barbell Bicep Curl', type: 'Free Weights', note: 'Primary mass builder; strictly no hip swing' },
    { name: 'Standing EZ-Bar Curl', type: 'Free Weights', note: 'Ergonomic wrist grip reduces forearm strain' },
    { name: 'Seated Incline Dumbbell Curl', type: 'Free Weights', note: 'Maximum stretch on the bicep long head' },
    { name: 'Standing Dumbbell Hammer Curl', type: 'Free Weights', note: 'Builds brachialis and forearm thickness' },
    { name: 'Seated Alternating Dumbbell Curl', type: 'Free Weights', note: 'Supinate pinky upward at peak contraction' },
    { name: 'Preacher Curl (EZ-Bar)', type: 'Free Weights', note: 'Eliminates momentum; strict short head isolation' },
    { name: 'Preacher Curl Machine', type: 'Machine', note: 'Pin-loaded continuous bicep tension' },
    { name: 'Standing Cable Bicep Curl', type: 'Cables', note: 'Smooth resistance through the full curve' },
    { name: 'Cable Rope Hammer Curl', type: 'Cables', note: 'Forearm and brachialis conditioning' },
    { name: 'High Cable Overhead Curl (Hercules)', type: 'Cables', note: 'Peak contraction curl targeting bicep height' },
    { name: 'Dumbbell Concentration Curl', type: 'Free Weights', note: 'Elbow braced against inner thigh' },
    { name: 'Spider Curl (Chest on Incline Bench)', type: 'Free Weights', note: 'High tension at peak contraction' },
    { name: 'Reverse Grip EZ-Bar Curl', type: 'Free Weights', note: 'Forearm extensors and brachioradialis' },
    { name: 'Zottman Dumbbell Curl', type: 'Free Weights', note: 'Curl up normal, rotate and lower overhand' },
    { name: 'Neutral Grip Cable Curl', type: 'Cables', note: 'Elbow-friendly bicep volume' },
    { name: '21s Bicep Curl (EZ-Bar)', type: 'Free Weights', note: '7 lower half, 7 upper half, 7 full reps' },
    { name: 'Cross-Body Dumbbell Hammer Curl', type: 'Free Weights', note: 'Targets outer bicep head and brachialis' },
    { name: 'TRX Bicep Curl', type: 'Calisthenics', note: 'Bodyweight curl utilizing suspension straps' },
    { name: 'Assisted Underhand Chin-ups', type: 'Machine', note: 'Heavy multi-joint bicep overload' },
    { name: 'Single-Arm Machine Preacher Curl', type: 'Machine', note: 'Fixes left/right arm strength imbalances' },
    { name: 'Bayesian Cable Curl', type: 'Cables', note: 'Facing away from cable for deep bicep stretch' },
    { name: 'Plate Pinch Hammer Curl', type: 'Free Weights', note: 'Grip strength and forearm integration' }
  ],
  back: [
    { name: 'Wide-Grip Lat Pulldown Machine', type: 'Machine', note: 'V-taper builder; pull elbows to hips' },
    { name: 'Close-Grip (V-Bar) Lat Pulldown', type: 'Machine', note: 'Deep mid-lat stretch and lower trap activation' },
    { name: 'Seated Cable Row (Neutral Grip)', type: 'Cables', note: 'Thickens mid-back, rhomboids, and lower lats' },
    { name: 'Barbell Bent-Over Row', type: 'Free Weights', note: 'Full posterior chain and back builder' },
    { name: 'One-Arm Dumbbell Row', type: 'Free Weights', note: 'Braced on bench; great for back symmetry' },
    { name: 'T-Bar Row Machine (Chest Supported)', type: 'Machine', note: 'Protects lower back while rowing heavier loads' },
    { name: 'Chest-Supported Machine Row', type: 'Machine', note: 'Zero spinal load; maximum rhomboid focus' },
    { name: 'Assisted Pull-up Machine (Wide Grip)', type: 'Machine', note: 'Progressive bodyweight calisthenic building' },
    { name: 'Straight-Arm Cable Lat Pulldown', type: 'Cables', note: 'Isolates lats without bicep fatigue' },
    { name: 'Face Pulls (Cable Rope to Eyeline)', type: 'Cables', note: 'Vital for shoulder health and rear deltoids' },
    { name: 'Dumbbell Pullover', type: 'Free Weights', note: 'Expands ribcage and stretches lower lats' },
    { name: 'Single-Arm High Cable Row', type: 'Cables', note: 'Follows natural lat fiber direction' },
    { name: 'Reverse Grip Lat Pulldown', type: 'Machine', note: 'Underhand grip recruits lower lat fibers' },
    { name: 'Meadows Landmine Row', type: 'Free Weights', note: 'Unilateral landmine rowing variation' },
    { name: 'Hyperextension / Back Extension Machine', type: 'Machine', note: 'Strengthens lower back and erector spinae' },
    { name: 'Smith Machine Bent-Over Row', type: 'Machine', note: 'Guided rowing motion for strict form' },
    { name: 'Incline Dumbbell Row (Chest Supported)', type: 'Free Weights', note: 'Upper back and rear delt thickness' },
    { name: 'Dumbbell Seal Row', type: 'Free Weights', note: 'Elevated flat bench row; no body momentum' },
    { name: 'TRX Inverted Row', type: 'Calisthenics', note: 'CrossFit zone horizontal pull' },
    { name: 'Barbell Shrugs (Traps)', type: 'Free Weights', note: 'Heavy upper trapezius development' },
    { name: 'Dumbbell Shrugs (Traps)', type: 'Free Weights', note: 'Allows natural arm alignment on side' },
    { name: 'Low Cable Row (Wide Grip Bar)', type: 'Cables', note: 'Upper back, rear delts, and teres major' }
  ],
  triceps: [
    { name: 'Cable Tricep Pushdown (Straight Bar)', type: 'Cables', note: 'Lateral head focus; lock elbows at ribs' },
    { name: 'Cable Tricep Pushdown (Rope Attachment)', type: 'Cables', note: 'Spread rope apart at bottom for peak contraction' },
    { name: 'Skull Crushers / Lying Extension (EZ-Bar)', type: 'Free Weights', note: 'Long head builder; lower bar to forehead/crown' },
    { name: 'Overhead Cable Tricep Extension (Rope)', type: 'Cables', note: 'Deep long head stretch from low pulley' },
    { name: 'Seated Overhead Dumbbell Extension', type: 'Free Weights', note: 'Cup dumbbell with both hands; keep core tight' },
    { name: 'Close-Grip Barbell Bench Press', type: 'Free Weights', note: 'Hands shoulder-width apart; huge tricep overload' },
    { name: 'Close-Grip Smith Machine Press', type: 'Machine', note: 'Safe, stable pressing overload for triceps' },
    { name: 'Machine Assisted Tricep Dips', type: 'Machine', note: 'Keep torso upright to focus strictly on triceps' },
    { name: 'Bench Dips (Feet on Floor)', type: 'Calisthenics', note: 'Joint-friendly bodyweight dip variation' },
    { name: 'Single-Arm Reverse Grip Cable Pushdown', type: 'Cables', note: 'Medial tricep head isolation' },
    { name: 'Dumbbell Tricep Kickbacks', type: 'Free Weights', note: 'Extend arm fully back; squeeze for 1 second' },
    { name: 'Cable Kickbacks', type: 'Cables', note: 'Continuous tension kickback variation' },
    { name: 'Diamond Push-ups (Incline/Knees)', type: 'Calisthenics', note: 'Hands in diamond shape for inner tricep load' },
    { name: 'Incline Dumbbell Skull Crushers', type: 'Free Weights', note: 'Enhanced long head stretch on 30° incline' },
    { name: 'Tate Dumbbell Press', type: 'Free Weights', note: 'Powerlifting staple for tricep lockout strength' },
    { name: 'JM Press (Smith Machine)', type: 'Machine', note: 'Hybrid between close-grip bench and skull crusher' },
    { name: 'TRX Tricep Extension', type: 'Calisthenics', note: 'CrossFit zone suspension bodyweight extension' },
    { name: 'Cross-Body Cable Tricep Extension', type: 'Cables', note: 'Unilateral cable extension across torso' },
    { name: 'Standing Overhead EZ-Bar Extension', type: 'Free Weights', note: 'Full vertical stretch on the tricep complex' },
    { name: 'Seated Machine Tricep Dip', type: 'Machine', note: 'Pin-loaded seated dip with zero shoulder pinch' },
    { name: 'Dip Bar Isometric Hold', type: 'Calisthenics', note: 'Static lockout hold building tendon strength' },
    { name: 'Overhead Cable Tricep Extension (Bar)', type: 'Cables', note: 'Straight bar overhead tricep press' }
  ],
  legs: [
    { name: '45° Leg Press Machine (Feet High)', type: 'Machine', note: 'Joint-safe glute and hamstring focus; knees track over toes' },
    { name: '45° Leg Press Machine (Standard Stance)', type: 'Machine', note: 'Quad builder without spinal compression under heavier loads' },
    { name: 'Seated Leg Extension Machine', type: 'Machine', note: 'Isolates the quadriceps and strengthens patellar tendon' },
    { name: 'Lying Hamstring Curl Machine', type: 'Machine', note: 'Strict knee flexion for hamstring hypertrophy' },
    { name: 'Seated Hamstring Curl Machine', type: 'Machine', note: 'Hip flexion angle places hamstrings under higher stretch' },
    { name: 'Romanian Deadlift (Dumbbells)', type: 'Free Weights', note: 'Hinge at hips; deep stretch in hamstrings and glutes' },
    { name: 'Romanian Deadlift (Barbell)', type: 'Free Weights', note: 'Posterior chain overload with barbell' },
    { name: 'Kettlebell Goblet Squat', type: 'Free Weights', note: 'Counterbalance weight enforces perfect upright posture' },
    { name: 'Smith Machine Squat', type: 'Machine', note: 'Controlled squatting mechanics to protect lower back' },
    { name: 'Hack Squat Machine', type: 'Machine', note: 'Heavy quad stimulus with full back support' },
    { name: 'Standing Calf Raise Machine', type: 'Machine', note: 'Targets gastrocnemius calf muscle' },
    { name: 'Seated Calf Raise Machine', type: 'Machine', note: 'Targets soleus calf muscle (knees bent 90°)' },
    { name: 'Walking Dumbbell Lunges', type: 'Free Weights', note: 'Dynamic unilateral leg strength and balance' },
    { name: 'Reverse Lunges (Bodyweight or DB)', type: 'Free Weights', note: 'Knee-friendly lunge stepping backward' },
    { name: 'Bulgarian Split Squat (Assisted/DB)', type: 'Free Weights', note: 'Rear foot on bench; immense quad and glute demand' },
    { name: 'Hip Abductor Machine (Outer Glutes)', type: 'Machine', note: 'Strengthens gluteus medius for knee tracking' },
    { name: 'Hip Adductor Machine (Inner Thighs)', type: 'Machine', note: 'Groin and adductor strength and stabilization' },
    { name: 'Barbell / Machine Hip Thrust', type: 'Free Weights', note: 'Direct glute hypertrophy at peak hip extension' },
    { name: 'Leg Press Toe Calf Press', type: 'Machine', note: 'Ankle plantar flexion on leg press carriage' },
    { name: 'Kettlebell Sumo Squat', type: 'Free Weights', note: 'Wide stance targeting adductors and glutes' },
    { name: 'Step-Ups onto Low Plyo Box', type: 'Calisthenics', note: 'Low-impact unilateral quad and glute work' },
    { name: 'Good Mornings (Light Barbell/Band)', type: 'Free Weights', note: 'Hamstring and lower back hinge' },
    { name: 'Sled Push / Prowler (CrossFit Area)', type: 'CrossFit Zone', note: 'Concentric-only quad burn with zero joint soreness' },
    { name: 'Single-Leg Hamstring Curl Machine', type: 'Machine', note: 'Eliminates hamstring strength discrepancies' }
  ],
  cardioCalisthenics: [
    { name: 'Concept2 Rower (Steady State Pace)', type: 'CrossFit Zone', note: 'Full-body low-impact cardiovascular builder' },
    { name: 'Concept2 Rower (500m Sprint Intervals)', type: 'CrossFit Zone', note: 'High-intensity anaerobic lactic threshold booster' },
    { name: 'Assault Air Bike (Fat Burn RPM)', type: 'CrossFit Zone', note: 'Zero joint impact; upper and lower body push-pull' },
    { name: 'Assault Air Bike (Tabata 20s/10s)', type: 'CrossFit Zone', note: 'Maximum calorie afterburn in minimal time' },
    { name: 'Stairmaster Mountain Climber', type: 'Machine', note: 'Low impact, high heart rate glute/quad cardio' },
    { name: 'Treadmill Incline Walk (10% Incline)', type: 'Machine', note: 'Saves knees from running impact while burning ~500 kcal' },
    { name: 'Elliptical Cross-Trainer', type: 'Machine', note: 'Zero impact glide for aerobic base building' },
    { name: 'Jump Rope (Speed Rope Single Unders)', type: 'Calisthenics', note: 'Calf endurance, foot speed, and coordination' },
    { name: 'Battle Ropes (Alternating Waves)', type: 'CrossFit Zone', note: 'Shoulder and core cardio conditioning' },
    { name: 'Battle Ropes (Double Slams)', type: 'CrossFit Zone', note: 'Explosive full-body power output' },
    { name: 'Russian Kettlebell Swings', type: 'CrossFit Zone', note: 'Hip hinge power and posterior chain stamina' },
    { name: "Heavy Farmer's Carry (Kettlebells/DB)", type: 'CrossFit Zone', note: 'Grip, traps, and core carry across the turf' },
    { name: 'Wall Balls (CrossFit Zone)', type: 'CrossFit Zone', note: 'Full-body squat and press endurance' },
    { name: 'TRX Inverted Row (Full Body)', type: 'Calisthenics', note: 'Bodyweight back and core suspension training' },
    { name: 'TRX Push-Ups / Atomic Push-ups', type: 'Calisthenics', note: 'Chest and shoulder stability on straps' },
    { name: 'TRX Knee Tucks & Mountain Climbers', type: 'Calisthenics', note: 'Core flexion while suspended' },
    { name: 'Burpees (Low-Impact Step-Backs)', type: 'Calisthenics', note: 'Step back instead of jumping to protect knees' },
    { name: 'Plyo Box Step-Ups (CrossFit Zone)', type: 'CrossFit Zone', note: 'Safe alternative to box jumps with high heart rate' },
    { name: 'Hanging Knee / Leg Raises (Pull-Up Bar)', type: 'Calisthenics', note: 'Lower abdominal and hip flexor strength' },
    { name: 'Forearm Plank Hold (Core Stability)', type: 'Calisthenics', note: 'Anti-extension core brace; keep glutes squeezed' },
    { name: 'Side Plank Hold (Left & Right)', type: 'Calisthenics', note: 'Obliques and quadratus lumborum stability' },
    { name: 'Russian Twists (Medicine Ball)', type: 'Calisthenics', note: 'Rotational core stamina' },
    { name: 'Bird-Dog Core Stability', type: 'Calisthenics', note: 'Spine-safe core and glute stabilization' },
    { name: 'Dead Bug Core Control', type: 'Calisthenics', note: 'Pelvic tilt and transverse abdominis activation' }
  ]
};

export type ExerciseEntry = { name: string; type: string; note: string };
export type ExerciseCategory = keyof typeof EXERCISE_BANK;
export type WorkoutDay = { day: number; type: string; restSec: number; exercises: string[] };
export type WorkoutWeek = { week: number; month: number; days: WorkoutDay[] };
export type WorkoutPhase = { month: number; title: string; focus: string };
export type MealId = 'm1' | 'm2' | 'm3' | 'm4' | 'm5';
export type MealTag =
  | 'signature'
  | 'high-protein'
  | 'poultry'
  | 'beef'
  | 'seafood'
  | 'dairy-eggs'
  | 'plant-forward'
  | 'quick'
  | 'cheat';
export type MealChoice = {
  choiceIndex: -1 | 0 | 1 | 2 | 3;
  kcal: number;
  p: number;
  c: number;
  f: number;
  food: string;
  tags: MealTag[];
  isCheat?: boolean;
  customMealId?: string;
  customRef?: string;
};
export type Meal = {
  id: MealId;
  name: string;
  time: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
  food: string;
  isCheat?: boolean;
  tags?: MealTag[];
  choices: [MealChoice, MealChoice, MealChoice, MealChoice];
};
export type MonthlyNutritionTheme = { m: number; name: string; carb: string; mod: string };
export type NutritionDay = { dayName: string; meals: Meal[] };
export type NutritionMonth = { month: number; theme: MonthlyNutritionTheme; days: NutritionDay[] };
export type PrescriptionUnit = 'Reps' | 'Minutes' | 'Seconds';
export type WeightBasis = 'auto' | 'current' | 'target';

export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  chest: 'Chest',
  biceps: 'Biceps',
  back: 'Back',
  triceps: 'Triceps',
  legs: 'Legs',
  cardioCalisthenics: 'Cardio & Calisthenics'
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as ExerciseCategory[];

export const EXERCISE_METADATA = new Map<
  string,
  { category: ExerciseCategory; equipment: string; note: string }
>(
  CATEGORIES.flatMap(category =>
    EXERCISE_BANK[category].map(
      exercise => [exercise.name, { category, equipment: exercise.type, note: exercise.note }] as const
    )
  )
);

export function exerciseTarget(name: string, preferred: string): string {
  const exercise = name.toLowerCase();
  if (/plank hold|battle ropes|farmer.s carry/.test(exercise)) return '3x45 sec';
  if (/rower|air bike|stairmaster|treadmill|elliptical|jump rope/.test(exercise)) {
    return /\bmin/.test(preferred) ? preferred : '10 mins';
  }
  const sets = preferred.match(/^\d+x\d+(\s*(?:sec|s\b))?/i);
  return sets && !sets[1] ? preferred : '3x12';
}

export function parsePrescription(
  name: string,
  details: string,
  month: number
): { setsCount: number; targetReps: number; defaultWeight: number; unit: PrescriptionUnit } {
  const prescription = details.match(/^(\d+)\s*x\s*(\d+)(?:\s*(sec|s\b))?/i);
  const minutes = details.match(/^(\d+)\s*min/i);
  const setsCount = prescription ? Number(prescription[1]) : 1;
  const targetReps = Number(prescription?.[2] ?? minutes?.[1] ?? 12);
  const unit: PrescriptionUnit = minutes ? 'Minutes' : prescription?.[3] ? 'Seconds' : 'Reps';

  const n = name.toLowerCase();
  let defaultWeight = 0;
  if (unit === 'Reps') {
    if (n.includes('leg press')) defaultWeight = 60 + (month - 1) * 10;
    else if (n.includes('chest press') || n.includes('lat pulldown') || n.includes('seated cable row') || n.includes('smith')) defaultWeight = 35 + (month - 1) * 5;
    else if (n.includes('leg extension') || n.includes('hamstring') || n.includes('calf') || n.includes('pec deck')) defaultWeight = 25 + (month - 1) * 5;
    else if (/\b(dumbbell|db|kettlebell|kb)\b/.test(n)) defaultWeight = 12 + (month - 1) * 2;
    else if (n.includes('cable') || n.includes('tricep') || n.includes('curl') || n.includes('face pull')) defaultWeight = 15 + (month - 1) * 2.5;
  }
  return { setsCount, targetReps, defaultWeight, unit };
}

// --- DATABASE: 6-MONTH WORKOUT PLAN STRUCTURED INTO 4-DAY SPLIT ---
// Day 1: Chest and Biceps
// Day 2: Back and Triceps
// Day 3: Leg Day
// Day 4: Cardio and Calisthenics (Full Body)
export function generateWorkoutData(): { phases: WorkoutPhase[]; data: WorkoutWeek[] } {
  const data: WorkoutWeek[] = [];
  const phases: WorkoutPhase[] = [
    { month: 1, title: 'Phase 1: Foundation & Joint Prep', focus: 'Machine-based pressing, rowing and low-impact conditioning.' },
    { month: 2, title: 'Phase 2: Volume & Free Weights', focus: 'Incorporating dumbbells, cables and high-rep stamina sets.' },
    { month: 3, title: 'Phase 3: Calisthenics & Functional Power', focus: 'TRX suspension, bodyweight control and CrossFit conditioning.' },
    { month: 4, title: 'Phase 4: Progressive Strength & Hypertrophy', focus: 'Compound overload with heavier weights and tighter rest intervals.' },
    { month: 5, title: 'Phase 5: CrossFit Scaled & Athletic Engine', focus: 'Concept2 rowers, assault bikes, kettlebells and supersets.' },
    { month: 6, title: 'Phase 6: Peak Stamina & Maximum Shred', focus: 'High-density supersets, AMRAPs and functional power.' }
  ];

  for (let m = 1; m <= 6; m++) {
    for (let w = 1; w <= 4; w++) {
      const overallWeek = w + (m - 1) * 4;
      const weekData: WorkoutWeek = { week: overallWeek, month: m, days: [] };

      // Progressive rep and set schemes rotating weekly
      const isW1 = w === 1;
      const isW2 = w === 2;
      const isW3 = w === 3;
      const repsUpper = isW1 ? '3x12' : isW2 ? '4x12' : isW3 ? '4x10 (Slow Tempo)' : '3x15 (Pump Set)';
      const repsLower = isW1 ? '3x12' : isW2 ? '4x12' : isW3 ? '4x10 (Slow Tempo)' : '3x15 (Endurance)';
      const repsArm = isW1 ? '3x12' : isW2 ? '3x15' : isW3 ? '4x10 (Slow Squeeze)' : '3x12 (Drop Set)';
      const repsCardio = isW1 ? '15 mins' : isW2 ? '20 mins' : isW3 ? '15 mins (HIIT Intervals)' : '25 mins (Pacing)';

      // Cycle through 20+ exercise bank smoothly so each week is distinct
      const cIdx = (overallWeek * 2) % EXERCISE_BANK.chest.length;
      const biIdx = (overallWeek * 2) % EXERCISE_BANK.biceps.length;
      const bkIdx = (overallWeek * 2) % EXERCISE_BANK.back.length;
      const triIdx = (overallWeek * 2) % EXERCISE_BANK.triceps.length;
      const lgIdx = (overallWeek * 3) % EXERCISE_BANK.legs.length;
      const cdIdx = (overallWeek * 3) % EXERCISE_BANK.cardioCalisthenics.length;

      // Safe circular accessor
      const getEx = (arr: { name: string }[], index: number) => arr[(index + arr.length) % arr.length].name;
      const conditioning = (offset: number, target: string) => {
        const name = getEx(EXERCISE_BANK.cardioCalisthenics, cdIdx + offset);
        return `${name} | ${exerciseTarget(name, target)}`;
      };

      weekData.days = [
        // DAY 1: CHEST AND BICEPS
        {
          day: 1,
          type: 'Day 1: Chest & Biceps',
          restSec: 75,
          exercises: [
            `${getEx(EXERCISE_BANK.chest, cIdx)} | ${repsUpper}`,
            `${getEx(EXERCISE_BANK.chest, cIdx + 1)} | ${repsUpper}`,
            `${getEx(EXERCISE_BANK.chest, cIdx + 2)} | ${repsUpper}`,
            `${getEx(EXERCISE_BANK.biceps, biIdx)} | ${repsArm}`,
            `${getEx(EXERCISE_BANK.biceps, biIdx + 1)} | ${repsArm}`,
            `${getEx(EXERCISE_BANK.biceps, biIdx + 2)} | ${repsArm}`
          ]
        },
        // DAY 2: BACK AND TRICEPS
        {
          day: 2,
          type: 'Day 2: Back & Triceps',
          restSec: 75,
          exercises: [
            `${getEx(EXERCISE_BANK.back, bkIdx)} | ${repsUpper}`,
            `${getEx(EXERCISE_BANK.back, bkIdx + 1)} | ${repsUpper}`,
            `${getEx(EXERCISE_BANK.back, bkIdx + 2)} | ${repsUpper}`,
            `${getEx(EXERCISE_BANK.triceps, triIdx)} | ${repsArm}`,
            `${getEx(EXERCISE_BANK.triceps, triIdx + 1)} | ${repsArm}`,
            `${getEx(EXERCISE_BANK.triceps, triIdx + 2)} | ${repsArm}`
          ]
        },
        // DAY 3: LEG DAY
        {
          day: 3,
          type: 'Day 3: Leg Day',
          restSec: 90,
          exercises: [
            `${getEx(EXERCISE_BANK.legs, lgIdx)} | ${repsLower}`,
            `${getEx(EXERCISE_BANK.legs, lgIdx + 1)} | ${repsLower}`,
            `${getEx(EXERCISE_BANK.legs, lgIdx + 2)} | ${repsLower}`,
            `${getEx(EXERCISE_BANK.legs, lgIdx + 3)} | ${repsLower}`,
            `${getEx(EXERCISE_BANK.legs, lgIdx + 4)} | 3x15`
          ]
        },
        // DAY 4: CARDIO & CALISTHENICS (FULL BODY)
        {
          day: 4,
          type: 'Day 4: Cardio & Calisthenics (Full Body)',
          restSec: 60,
          exercises: [
            conditioning(0, repsCardio),
            conditioning(1, '3x15'),
            conditioning(2, '3x12'),
            conditioning(3, '3x12'),
            conditioning(4, '10 mins (Finisher)')
          ]
        }
      ];

      data.push(weekData);
    }
  }
  return { phases, data };
}

export const PROTEIN_GOAL_CONFIG: Record<
  ProteinGoal,
  {
    defaultMultiplier: number;
    minMultiplier: number;
    maxMultiplier: number;
  }
> = {
  'fat-loss': { defaultMultiplier: 2.2, minMultiplier: 1.8, maxMultiplier: 2.7 },
  recomp: { defaultMultiplier: 2.0, minMultiplier: 1.6, maxMultiplier: 2.4 },
  'muscle-gain': { defaultMultiplier: 1.8, minMultiplier: 1.6, maxMultiplier: 2.2 },
  maintenance: { defaultMultiplier: 1.6, minMultiplier: 1.4, maxMultiplier: 2.0 }
};

export const SEX_PROTEIN_GOAL_CONFIG: Record<
  BiologicalSex,
  Record<
    ProteinGoal,
    {
      defaultMultiplier: number;
      minMultiplier: number;
      maxMultiplier: number;
    }
  >
> = {
  male: PROTEIN_GOAL_CONFIG,
  female: {
    'fat-loss': { defaultMultiplier: 2.0, minMultiplier: 1.6, maxMultiplier: 2.5 },
    recomp: { defaultMultiplier: 1.8, minMultiplier: 1.5, maxMultiplier: 2.2 },
    'muscle-gain': { defaultMultiplier: 1.65, minMultiplier: 1.4, maxMultiplier: 2.0 },
    maintenance: { defaultMultiplier: 1.45, minMultiplier: 1.3, maxMultiplier: 1.8 }
  }
};

export const HYDRATION_GLASS_ML = 375;

export function getProteinGoalConfig(sex: BiologicalSex | null = null) {
  return sex === 'female' ? SEX_PROTEIN_GOAL_CONFIG.female : SEX_PROTEIN_GOAL_CONFIG.male;
}

const MEAL_PROTEIN_PROPORTIONS: Record<MealId, number> = {
  m1: 0.21,
  m2: 0.14,
  m3: 0.29,
  m4: 0.16,
  m5: 0.2
};

export function customMealToChoice(customMeal: CustomMeal): MealChoice {
  return {
    choiceIndex: -1,
    kcal: customMeal.kcal,
    p: customMeal.p,
    c: customMeal.c,
    f: customMeal.f,
    food: customMeal.foodEn,
    tags: [...customMeal.tags],
    ...(customMeal.isCheat ? { isCheat: true } : {}),
    customMealId: customMeal.id,
    customRef: `${CUSTOM_MEAL_SELECTION_PREFIX}${customMeal.id}`
  };
}

export function getSelectedMealChoice(
  meal: Meal,
  mealKey: string,
  mealSelections?: Record<string, MealSelectionValue>,
  customMeals?: readonly CustomMeal[]
): MealChoice {
  const rawSelection = mealSelections?.[mealKey];
  if (typeof rawSelection === 'string') {
    const customId = parseCustomMealId(rawSelection);
    if (customId && customMeals && customMeals.length > 0) {
      const matched = customMeals.find(item => item.id === customId && item.isActive);
      if (matched) {
        return customMealToChoice(matched);
      }
    }
    return meal.choices[0];
  }
  const idx =
    typeof rawSelection === 'number' &&
    Number.isInteger(rawSelection) &&
    rawSelection >= 0 &&
    rawSelection < meal.choices.length
      ? rawSelection
      : 0;
  return meal.choices[idx] ?? meal.choices[0];
}

export function getEffectiveBodyWeightKg(
  progress: Pick<Progress, 'profile' | 'weightLogs'>
): number | null {
  if (progress.weightLogs.length > 0) {
    const sorted = [...progress.weightLogs].sort((a, b) => a.week - b.week);
    const latest = sorted[sorted.length - 1];
    if (latest && Number.isFinite(latest.weight) && latest.weight > 0) {
      return latest.weight;
    }
  }
  const start = progress.profile.startingWeight;
  return typeof start === 'number' && Number.isFinite(start) && start > 0 ? start : null;
}

export type BmiCategoryKey = 'underweight' | 'healthy' | 'overweight' | 'obese';

export type CalculateBmiAnalysisInput = {
  progress?: Pick<Progress, 'profile' | 'weightLogs'>;
  currentWeightKg?: number | null;
  heightCm?: number | null;
  sex?: BiologicalSex | null;
};

export type BmiAnalysisResult = {
  bmi: number | null;
  category: BmiCategoryKey | null;
  sex: BiologicalSex | null;
  currentWeightKg: number | null;
  heightCm: number | null;
  optimalBmiRange: [number, number];
  healthyWeightMinKg: number | null;
  healthyWeightMaxKg: number | null;
  idealWeightKg: number | null;
  estimatedBodyFatPct: number | null;
  healthyBodyFatRange: [number, number] | null;
};

export type CalculateDailyHydrationInput = {
  progress?: Pick<Progress, 'profile' | 'weightLogs'>;
  currentWeightKg?: number | null;
  heightCm?: number | null;
  sex?: BiologicalSex | null;
};

export type DailyHydrationResult = {
  glasses: number;
  glassMl: number;
  targetLiters: number;
  mlPerKg: number;
  namTotalWaterLiters: number;
  sex: BiologicalSex | null;
  currentWeightKg: number | null;
  heightCm: number | null;
  hasPersonalizedWeight: boolean;
};

export type CalculateDailyProteinInput = {
  progress?: Pick<Progress, 'profile' | 'weightLogs'> & { proteinGoal?: ProteinGoal };
  currentWeightKg?: number | null;
  targetWeightKg?: number | null;
  heightCm?: number | null;
  sex?: BiologicalSex | null;
  goal?: ProteinGoal;
  weightBasis?: WeightBasis;
  customMultiplier?: number | null;
};

export type DailyProteinResult = {
  goal: ProteinGoal;
  sex: BiologicalSex | null;
  weightBasis: WeightBasis;
  dailyProteinG: number;
  perMealProteinG: number;
  multiplierUsed: number;
  minMultiplier: number;
  maxMultiplier: number;
  currentWeightKg: number | null;
  targetWeightKg: number | null;
  referenceWeightKg: number | null;
  referenceWeightKind: 'current' | 'target' | 'baseline';
  bmi: number | null;
  isAutoTargetAdjusted: boolean;
  hasWeightProfile: boolean;
  gPerKgPerMeal: number | null;
  slotProteinG: Record<MealId, number>;
};

export type DailyDietTargetsResult = {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  bmr: number | null;
  tdee: number | null;
  goal: ProteinGoal;
  sex: BiologicalSex | null;
  hasPersonalizedMetrics: boolean;
  protein: DailyProteinResult;
};

function sanitizePositiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function resolveSex(
  explicit: BiologicalSex | null | undefined,
  progress?: Pick<Progress, 'profile'>
): BiologicalSex | null {
  if (explicit === 'male' || explicit === 'female') return explicit;
  if (explicit === null) return null;
  const fromProgress = progress?.profile.sex ?? null;
  return fromProgress === 'male' || fromProgress === 'female' ? fromProgress : null;
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Computes WHO IMC/BMI along with sex-specific optimal ranges, Devine ideal reference weight,
 * and Deurenberg body-fat estimation (reference adult age 30).
 */
export function calculateBmiAnalysis(input: CalculateBmiAnalysisInput = {}): BmiAnalysisResult {
  const sex = resolveSex(input.sex, input.progress);
  const currentWeightKg = sanitizePositiveNumber(
    input.currentWeightKg !== undefined
      ? input.currentWeightKg
      : input.progress
        ? getEffectiveBodyWeightKg(input.progress)
        : null
  );
  const heightCm = sanitizePositiveNumber(
    input.heightCm !== undefined ? input.heightCm : input.progress?.profile.heightCm ?? null
  );

  const optimalBmiRange: [number, number] =
    sex === 'male' ? [20.0, 24.9] : sex === 'female' ? [18.5, 23.9] : [18.5, 24.9];
  const healthyMaxBmiForWeight = sex === 'male' ? 25.0 : sex === 'female' ? 24.0 : 24.9;
  const healthyBodyFatRange: [number, number] | null =
    sex === 'male' ? [10, 20] : sex === 'female' ? [18, 28] : null;

  const heightMeters = heightCm !== null ? heightCm / 100 : null;
  const rawBmi =
    currentWeightKg !== null && heightMeters !== null
      ? currentWeightKg / Math.pow(heightMeters, 2)
      : null;
  const bmi = rawBmi !== null ? round1(rawBmi) : null;

  let category: BmiCategoryKey | null = null;
  if (rawBmi !== null) {
    if (rawBmi < 18.5) category = 'underweight';
    else if (rawBmi < 25.0) category = 'healthy';
    else if (rawBmi < 30.0) category = 'overweight';
    else category = 'obese';
  }

  const healthyWeightMinKg =
    heightMeters !== null ? round1(optimalBmiRange[0] * Math.pow(heightMeters, 2)) : null;
  const healthyWeightMaxKg =
    heightMeters !== null ? round1(healthyMaxBmiForWeight * Math.pow(heightMeters, 2)) : null;

  const idealWeightKg =
    heightCm === null || sex === null
      ? null
      : sex === 'male'
        ? round1(Math.max(45, 50 + 2.3 * (heightCm / 2.54 - 60)))
        : round1(Math.max(40, 45.5 + 2.3 * (heightCm / 2.54 - 60)));

  const estimatedBodyFatPct =
    rawBmi === null || sex === null
      ? null
      : sex === 'male'
        ? round1(clampNumber(1.2 * rawBmi - 9.3, 5, 55))
        : round1(clampNumber(1.2 * rawBmi + 1.5, 12, 60));

  return {
    bmi,
    category,
    sex,
    currentWeightKg,
    heightCm,
    optimalBmiRange,
    healthyWeightMinKg,
    healthyWeightMaxKg,
    idealWeightKg,
    estimatedBodyFatPct,
    healthyBodyFatRange
  };
}

/**
 * Computes daily fluid intake in 375 ml cups and liters calibrated by biological sex,
 * body weight, and height against National Academies beverage Adequate Intake references.
 */
export function calculateDailyHydration(
  input: CalculateDailyHydrationInput = {}
): DailyHydrationResult {
  const sex = resolveSex(input.sex, input.progress);
  const currentWeightKg = sanitizePositiveNumber(
    input.currentWeightKg !== undefined
      ? input.currentWeightKg
      : input.progress
        ? getEffectiveBodyWeightKg(input.progress)
        : null
  );
  const heightCm = sanitizePositiveNumber(
    input.heightCm !== undefined ? input.heightCm : input.progress?.profile.heightCm ?? null
  );

  const mlPerKg = sex === 'female' ? 31 : sex === 'male' ? 36 : 34;
  const refHeight = sex === 'female' ? 163 : sex === 'male' ? 175 : 170;
  const minGlasses = sex === 'female' ? 5 : 6;
  const maxGlasses = sex === 'female' ? 10 : 12;
  const minLiters = minGlasses * (HYDRATION_GLASS_ML / 1000);
  const maxLiters = maxGlasses * (HYDRATION_GLASS_ML / 1000);

  let glasses: number;
  let hasPersonalizedWeight = false;

  if (currentWeightKg !== null) {
    hasPersonalizedWeight = true;
    const heightAdjustMl =
      heightCm !== null ? clampNumber((heightCm - refHeight) * 6, -150, 200) : 0;
    const rawLiters = (currentWeightKg * mlPerKg + heightAdjustMl) / 1000;
    const clampedLiters = clampNumber(rawLiters, minLiters, maxLiters);
    glasses = clampNumber(
      Math.round(clampedLiters / (HYDRATION_GLASS_ML / 1000)),
      minGlasses,
      maxGlasses
    );
  } else {
    glasses = sex === 'female' ? 6 : 8;
  }

  const targetLiters = Math.round(glasses * (HYDRATION_GLASS_ML / 1000) * 100) / 100;
  const namTotalWaterLiters = sex === 'female' ? 2.7 : 3.7;

  return {
    glasses,
    glassMl: HYDRATION_GLASS_ML,
    targetLiters,
    mlPerKg,
    namTotalWaterLiters,
    sex,
    currentWeightKg,
    heightCm,
    hasPersonalizedWeight
  };
}

/**
 * Calculates daily and per-meal protein targets using sex-aware, evidence-based g/kg/day rates
 * (ISSN 2017, Morton et al. 2018, Helms et al. 2014, Schoenfeld & Aragon 2018).
 * Automatically uses Target Weight on 'auto' when BMI >= 30 or current weight exceeds
 * target by >20% on fat-loss/recomp goals so excess adipose tissue does not inflate targets.
 */
export function calculateDailyProtein(input: CalculateDailyProteinInput = {}): DailyProteinResult {
  const goal: ProteinGoal = input.goal ?? input.progress?.proteinGoal ?? 'recomp';
  const sex = resolveSex(input.sex, input.progress);
  const weightBasis: WeightBasis = input.weightBasis ?? 'auto';
  const config = getProteinGoalConfig(sex)[goal];

  const rawMultiplier =
    typeof input.customMultiplier === 'number' && Number.isFinite(input.customMultiplier)
      ? input.customMultiplier
      : config.defaultMultiplier;
  const multiplierUsed =
    Math.round(
      Math.min(config.maxMultiplier, Math.max(config.minMultiplier, rawMultiplier)) * 100
    ) / 100;

  const currentWeightKg = sanitizePositiveNumber(
    input.currentWeightKg !== undefined
      ? input.currentWeightKg
      : input.progress
        ? getEffectiveBodyWeightKg(input.progress)
        : null
  );
  const targetWeightKg = sanitizePositiveNumber(
    input.targetWeightKg !== undefined
      ? input.targetWeightKg
      : input.progress?.profile.targetWeight ?? null
  );
  const heightCm = sanitizePositiveNumber(
    input.heightCm !== undefined ? input.heightCm : input.progress?.profile.heightCm ?? null
  );

  const rawBmi =
    currentWeightKg !== null && heightCm !== null
      ? currentWeightKg / Math.pow(heightCm / 100, 2)
      : null;
  const bmi = rawBmi !== null ? round1(rawBmi) : null;

  let referenceWeightKg: number | null = null;
  let referenceWeightKind: 'current' | 'target' | 'baseline' = 'baseline';
  let isAutoTargetAdjusted = false;
  let hasWeightProfile = false;

  if (weightBasis === 'target') {
    if (targetWeightKg !== null) {
      referenceWeightKg = targetWeightKg;
      referenceWeightKind = 'target';
      hasWeightProfile = true;
    } else if (currentWeightKg !== null) {
      referenceWeightKg = currentWeightKg;
      referenceWeightKind = 'current';
      hasWeightProfile = true;
    }
  } else if (weightBasis === 'current') {
    if (currentWeightKg !== null) {
      referenceWeightKg = currentWeightKg;
      referenceWeightKind = 'current';
      hasWeightProfile = true;
    } else if (targetWeightKg !== null) {
      referenceWeightKg = targetWeightKg;
      referenceWeightKind = 'target';
      hasWeightProfile = true;
    }
  } else {
    const shouldAutoAdjust =
      currentWeightKg !== null &&
      targetWeightKg !== null &&
      targetWeightKg >= 45 &&
      (goal === 'fat-loss' || goal === 'recomp') &&
      ((rawBmi !== null && rawBmi >= 30) || currentWeightKg > targetWeightKg * 1.2);

    if (shouldAutoAdjust) {
      referenceWeightKg = targetWeightKg;
      referenceWeightKind = 'target';
      isAutoTargetAdjusted = true;
      hasWeightProfile = true;
    } else if (currentWeightKg !== null) {
      referenceWeightKg = currentWeightKg;
      referenceWeightKind = 'current';
      hasWeightProfile = true;
    } else if (targetWeightKg !== null) {
      referenceWeightKg = targetWeightKg;
      referenceWeightKind = 'target';
      hasWeightProfile = true;
    }
  }

  const fallbackDailyProteinG = sex === 'female' ? 135 : 180;
  const dailyProteinG =
    referenceWeightKg !== null ? Math.round(referenceWeightKg * multiplierUsed) : fallbackDailyProteinG;
  const perMealProteinG = Math.round(dailyProteinG / 5);
  const gPerKgPerMeal =
    referenceWeightKg !== null
      ? Math.round(((dailyProteinG / 5) / referenceWeightKg) * 100) / 100
      : null;

  const m1 = Math.round(dailyProteinG * MEAL_PROTEIN_PROPORTIONS.m1);
  const m2 = Math.round(dailyProteinG * MEAL_PROTEIN_PROPORTIONS.m2);
  const m3 = Math.round(dailyProteinG * MEAL_PROTEIN_PROPORTIONS.m3);
  const m4 = Math.round(dailyProteinG * MEAL_PROTEIN_PROPORTIONS.m4);
  const m5 = dailyProteinG - (m1 + m2 + m3 + m4);

  return {
    goal,
    sex,
    weightBasis,
    dailyProteinG,
    perMealProteinG,
    multiplierUsed,
    minMultiplier: config.minMultiplier,
    maxMultiplier: config.maxMultiplier,
    currentWeightKg,
    targetWeightKg,
    referenceWeightKg,
    referenceWeightKind,
    bmi,
    isAutoTargetAdjusted,
    hasWeightProfile,
    gPerKgPerMeal,
    slotProteinG: { m1, m2, m3, m4, m5 }
  };
}

/**
 * Calculates daily calorie and macronutrient targets calibrated by sex, body weight,
 * height, and training goal via Mifflin-St Jeor (reference age 30, 1.55x activity factor).
 */
export function calculateDailyDietTargets(
  input: CalculateDailyProteinInput = {}
): DailyDietTargetsResult {
  const protein = calculateDailyProtein(input);
  const sex = protein.sex;
  const goal = protein.goal;
  const weightKg = protein.currentWeightKg ?? protein.targetWeightKg;
  const heightCm = sanitizePositiveNumber(
    input.heightCm !== undefined ? input.heightCm : input.progress?.profile.heightCm ?? null
  );

  let bmr: number | null = null;
  let tdee: number | null = null;
  let rawKcal: number;

  if (weightKg !== null) {
    if (heightCm !== null) {
      const sexOffset = sex === 'female' ? -161 : 5;
      bmr = Math.round(10 * weightKg + 6.25 * heightCm - 150 + sexOffset);
      tdee = Math.round(bmr * 1.55);
    } else {
      tdee = Math.round(weightKg * (sex === 'female' ? 26 : 30));
    }

    switch (goal) {
      case 'fat-loss':
        rawKcal = Math.max(sex === 'female' ? 1250 : 1500, Math.round(tdee * 0.82));
        break;
      case 'recomp':
        rawKcal = Math.max(sex === 'female' ? 1350 : 1600, Math.round(tdee * 0.92));
        break;
      case 'maintenance':
        rawKcal = Math.max(sex === 'female' ? 1400 : 1700, tdee);
        break;
      case 'muscle-gain':
        rawKcal = Math.max(sex === 'female' ? 1550 : 1900, Math.round(tdee * 1.1));
        break;
    }
  } else {
    rawKcal = sex === 'female' ? 1750 : 2200;
  }

  const proteinG = protein.dailyProteinG;
  const minFatsG = sex === 'female' ? 45 : 50;
  const fatShare = sex === 'female' ? 0.28 : 0.25;
  const targetFatsG = Math.round((rawKcal * fatShare) / 9);
  const maxFatsForMinCarbs = Math.floor((rawKcal - proteinG * 4 - 80 * 4) / 9);
  const cappedMaxFats = Math.max(25, maxFatsForMinCarbs);
  const fatsG = clampNumber(
    targetFatsG,
    Math.min(minFatsG, cappedMaxFats),
    cappedMaxFats
  );
  const carbsG = Math.max(80, Math.round((rawKcal - proteinG * 4 - fatsG * 9) / 4));
  const kcal = proteinG * 4 + carbsG * 4 + fatsG * 9;

  return {
    kcal,
    proteinG,
    carbsG,
    fatsG,
    bmr,
    tdee,
    goal,
    sex,
    hasPersonalizedMetrics: weightKg !== null,
    protein
  };
}

type BaseChoiceSeed = {
  p: number;
  c: number;
  f: number;
  food: string;
  tags: MealTag[];
};

type TriChoiceTuple = [BaseChoiceSeed, BaseChoiceSeed, BaseChoiceSeed];

const M1_CHOICES_EN: readonly TriChoiceTuple[] = [
  // Mon (0)
  [
    {
      p: 41,
      c: 41,
      f: 12,
      food: '150g Egg Whites + 1 Whole Egg Omelet with 45g diced Turkey Breast, spinach, 2 slices Whole-Grain Toast & 100g Blueberries.',
      tags: ['poultry', 'dairy-eggs', 'high-protein']
    },
    {
      p: 39,
      c: 43,
      f: 12,
      food: '170g Greek Yogurt (0%) + 15g Vanilla Whey Isolate bowl with 40g Rolled Oats, 100g Strawberries & 15g Sliced Almonds.',
      tags: ['dairy-eggs']
    },
    {
      p: 38,
      c: 43,
      f: 16,
      food: '180g Turmeric Firm Tofu Scramble with bell peppers + 120g Shelled Edamame + 2 slices Whole-Grain Toast with pico de gallo.',
      tags: ['plant-forward']
    }
  ],
  // Tue (1)
  [
    {
      p: 41,
      c: 41,
      f: 14,
      food: 'Breakfast Wrap: 150g Egg Whites + 1 Whole Egg + 40g Shredded Chicken + 20g Queso Fresco in 1 Whole-Wheat Tortilla + 1/2 cup Blueberries.',
      tags: ['poultry', 'dairy-eggs', 'high-protein']
    },
    {
      p: 39,
      c: 43,
      f: 13,
      food: '85g Smoked Salmon & 150g Scrambled Egg Whites with dill on 2 slices Whole-Grain Toast + 1/3 Hass Avocado + 1/2 cup Berries.',
      tags: ['seafood', 'dairy-eggs']
    },
    {
      p: 40,
      c: 43,
      f: 12,
      food: 'Overnight Pro-Oats: 40g Rolled Oats + 35g Vanilla Pea Protein + 15g Chia Seeds soaked in 200ml Unsweetened Soy Milk + 50g Berries.',
      tags: ['plant-forward', 'quick', 'high-protein']
    }
  ],
  // Wed (2)
  [
    {
      p: 42,
      c: 39,
      f: 14,
      food: 'Cottage Cheese Pancakes: 150g Cottage Cheese (1%) blended with 40g Oats, 100g Egg Whites, 1 Whole Egg (1 tsp oil) + 80g Strawberries.',
      tags: ['dairy-eggs', 'high-protein']
    },
    {
      p: 41,
      c: 43,
      f: 11,
      food: '150g Egg Whites + 1 Whole Egg + 70g Flaked Tuna Scramble with peppers + 160g Crispy Baked Potatoes (1 tsp olive oil) + 1/2 Grapefruit.',
      tags: ['seafood', 'dairy-eggs', 'high-protein']
    },
    {
      p: 37,
      c: 44,
      f: 14,
      food: 'Plant Protein Banana Pancakes: 30g Rolled Oats + 30g Soy/Pea Protein + 1/2 Banana + 15g Chia + 150ml Soy Milk + 1/2 tbsp Peanut Butter.',
      tags: ['plant-forward']
    }
  ],
  // Thu (3)
  [
    {
      p: 40,
      c: 43,
      f: 15,
      food: 'Andean Fit Arepa: 1 Grilled Corn Arepa (50g cornmeal) stuffed with 150g Egg Whites + 60g Shredded Chicken + 1/3 Hass Avocado (1 tsp oil).',
      tags: ['poultry', 'dairy-eggs', 'high-protein']
    },
    {
      p: 39,
      c: 44,
      f: 12,
      food: '170g Plain Skyr (0%) + 15g Whey Isolate + 35g Toasted Oats + 100g Mixed Berries + 15g Pumpkin Seeds & 5g Chia.',
      tags: ['dairy-eggs']
    },
    {
      p: 35,
      c: 44,
      f: 15,
      food: 'Chickpea-Flour Veggie Omelet (35g chickpea flour + 120g Firm Tofu + spinach) + 140g Shelled Edamame + 80g Mixed Berries.',
      tags: ['plant-forward']
    }
  ],
  // Fri (4)
  [
    {
      p: 41,
      c: 43,
      f: 12,
      food: 'Turkey Frittata: 150g Egg Whites + 1 Whole Egg + 45g Lean Turkey Breast + bell peppers + 180g Air-Fried Potatoes (1 tsp olive oil).',
      tags: ['poultry', 'dairy-eggs', 'high-protein']
    },
    {
      p: 39,
      c: 46,
      f: 11,
      food: 'Garlic Shrimp & Egg-White Rice Bowl: 90g Cooked Shrimp + 110g Egg Whites + 140g Cooked Jasmine Rice + 1/2 Hass Avocado & scallions.',
      tags: ['seafood', 'dairy-eggs']
    },
    {
      p: 36,
      c: 46,
      f: 13,
      food: 'Smoked Tempeh Breakfast Plate: 110g Pan-Seared Tempeh (tamari-paprika) + 120g Cooked Lentils + 1 slice Whole-Grain Toast.',
      tags: ['plant-forward']
    }
  ],
  // Sat (5)
  [
    {
      p: 38,
      c: 43,
      f: 13,
      food: 'Choco-Peanut Pro-Oats: 35g Rolled Oats + 30g Chocolate Whey Isolate + 100ml Unsweetened Soy Milk + 16g Peanut Butter + 1/2 Banana.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 39,
      c: 43,
      f: 14,
      food: 'Mediterranean Tuna & Egg-White Toast: 150g Egg Whites + 80g Tuna + 2 slices Whole-Grain Toast + 1/3 Hass Avocado (1 tsp olive oil) + 1 Mandarin.',
      tags: ['seafood', 'dairy-eggs']
    },
    {
      p: 37,
      c: 44,
      f: 12,
      food: 'Andean Quinoa & Chocho Bowl: 115g Cooked Quinoa + 100g Peeled Lupini Beans (Chochos) + 18g Pea Protein + 1/3 Banana + 12g Almonds.',
      tags: ['plant-forward']
    }
  ],
  // Sun (6)
  [
    {
      p: 43,
      c: 42,
      f: 12,
      food: 'Sunday Steak & Egg-White Skillet: 75g Lean Sirloin (Lomo Fino) + 150g Egg Whites + 180g Roasted Baby Potatoes + peppers (1 tsp oil).',
      tags: ['beef', 'dairy-eggs', 'high-protein']
    },
    {
      p: 42,
      c: 44,
      f: 11,
      food: 'Skyr Waffle Parfait: 200g Nonfat Skyr + 15g Whey Isolate + 2 Whole-Grain Waffles/Toast + 60g Blueberries + 15g Almonds.',
      tags: ['dairy-eggs', 'high-protein']
    },
    {
      p: 35,
      c: 45,
      f: 15,
      food: 'Chickpea & Tofu Shakshuka: 160g Firm Tofu + 70g Chickpeas + 100g Edamame in spiced tomato sauce + 1 slice Whole-Grain Toast.',
      tags: ['plant-forward']
    }
  ]
];

const M2_CHOICES_EN: readonly TriChoiceTuple[] = [
  // Mon (0)
  [
    {
      p: 29,
      c: 16,
      f: 9,
      food: '110g Roasted Turkey Roll-Ups with 40g Cottage Cheese + 1/3 Hass Avocado + 100g Cherry Tomatoes + 1 Rice Cake.',
      tags: ['poultry', 'quick']
    },
    {
      p: 28,
      c: 16,
      f: 9,
      food: '110g Canned Tuna mixed with 50g Greek Yogurt (0%), celery, Dijon & 1.5 tsp Olive Oil on 2 Rice Cakes.',
      tags: ['seafood', 'quick']
    },
    {
      p: 29,
      c: 12,
      f: 11,
      food: '120g Shelled Edamame + 15g Vanilla Pea Protein shaken over ice + 10g Roasted Pumpkin Seeds.',
      tags: ['plant-forward', 'quick']
    }
  ],
  // Tue (1)
  [
    {
      p: 24,
      c: 11,
      f: 11,
      food: '2 Hard-Boiled Eggs + 100g Egg-White Bites with bell pepper + 120g Fresh Strawberries.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 26,
      c: 15,
      f: 8,
      food: 'Shrimp Ceviche Cup: 100g Cooked Shrimp in tomato-lime-onion broth + 1/3 Hass Avocado + 10g Light Popcorn (Canguil).',
      tags: ['seafood', 'quick']
    },
    {
      p: 26,
      c: 13,
      f: 12,
      food: 'Iced Soy-Protein Latte (200ml Unsweetened Soy Milk + 20g Pea/Soy Protein) + 15g Raw Almonds + 1 Rice Cake.',
      tags: ['plant-forward', 'quick']
    }
  ],
  // Wed (2)
  [
    {
      p: 25,
      c: 15,
      f: 10,
      food: '180g Low-Fat Cottage Cheese (1%) topped with 60g Blueberries, cinnamon & 12g Chopped Walnuts.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 29,
      c: 12,
      f: 10,
      food: '100g Smoked Salmon Cucumber Rolls with 80g Cottage Cheese (1%), dill, 1 tsp Olive Oil & 1 Rice Cake.',
      tags: ['seafood']
    },
    {
      p: 24,
      c: 16,
      f: 9,
      food: 'Cevichocho Fit: 150g Peeled Lupini Beans (Chochos) with tomato, red onion, lime, cilantro & 1 tsp Olive Oil.',
      tags: ['plant-forward', 'quick']
    }
  ],
  // Thu (3)
  [
    {
      p: 28,
      c: 12,
      f: 10,
      food: '85g Grilled Chicken Breast Strips + 1/3 Hass Avocado + 80g Carrot & Celery Sticks.',
      tags: ['poultry']
    },
    {
      p: 25,
      c: 16,
      f: 10,
      food: '200g Nonfat Skyr with 10g Chia Seeds, 40g Raspberries & 12g Almond Butter.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 25,
      c: 14,
      f: 11,
      food: '90g Crispy Baked Tofu Cubes + 140g Shelled Edamame tossed with tamari, lime & bell pepper strips.',
      tags: ['plant-forward']
    }
  ],
  // Fri (4)
  [
    {
      p: 30,
      c: 16,
      f: 8,
      food: 'Casein Pudding: 150g Cottage Cheese (1%) + 10g Micellar Casein + 60g Blueberries + 10g Almonds & 5g Chia.',
      tags: ['dairy-eggs', 'high-protein', 'quick']
    },
    {
      p: 28,
      c: 14,
      f: 11,
      food: '110g Garlic-Lime Cooked Shrimp + 1/2 Hass Avocado + 1 Rice Cake.',
      tags: ['seafood', 'quick']
    },
    {
      p: 25,
      c: 15,
      f: 9,
      food: '90g Herb-Seared Seitan Strips + 1/3 Hass Avocado + 1 Rice Cake & Dijon mustard.',
      tags: ['plant-forward']
    }
  ],
  // Sat (5)
  [
    {
      p: 27,
      c: 11,
      f: 12,
      food: '70g Grilled Lean Sirloin (Lomo Fino) Bites + 1 Hard-Boiled Egg + 1/2 Green Apple.',
      tags: ['beef', 'dairy-eggs']
    },
    {
      p: 26,
      c: 13,
      f: 11,
      food: '120g Albacore Tuna Tartare with cucumber, 1/3 Hass Avocado, 5g Sesame Seeds & 1 Rice Cake.',
      tags: ['seafood']
    },
    {
      p: 26,
      c: 14,
      f: 11,
      food: 'Matcha-Pea Shake: 22g Pea Protein + 1 tsp Matcha + 150ml Unsweetened Soy Milk + 80g Blueberries + 15g Almonds.',
      tags: ['plant-forward', 'quick']
    }
  ],
  // Sun (6)
  [
    {
      p: 29,
      c: 14,
      f: 9,
      food: '170g Greek Yogurt (0%) + 10g Whey Isolate + 40g Raspberries + 15g Roasted Almonds/Pistachios.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 30,
      c: 13,
      f: 10,
      food: '1 Poached Egg + 120g Egg Whites + 55g Smoked Salmon over arugula + 1.5 Rice Cakes.',
      tags: ['seafood', 'dairy-eggs']
    },
    {
      p: 27,
      c: 15,
      f: 11,
      food: '160g Shelled Edamame + 30g Spiced Seitan Strips with smoked paprika, lemon & 1/2 tsp Sesame Oil.',
      tags: ['plant-forward', 'quick']
    }
  ]
];

const M3_BASE_CHOICES_EN: readonly TriChoiceTuple[] = [
  // Mon (0)
  [
    {
      p: 47,
      c: 8,
      f: 17,
      food: '155g Rosemary Grilled Turkey Breast, Steamed Green Beans & Cherry Tomatoes (1 tbsp Olive Oil)',
      tags: ['poultry', 'high-protein']
    },
    {
      p: 41,
      c: 7,
      f: 22,
      food: '180g Lemon-Dill Baked Salmon, Roasted Zucchini & Bell Peppers',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 45,
      c: 24,
      f: 21,
      food: '160g Tamari-Ginger Seared Tempeh, 100g Edamame, Broccoli & Bok Choy',
      tags: ['plant-forward', 'high-protein']
    }
  ],
  // Tue (1)
  [
    {
      p: 46,
      c: 8,
      f: 18,
      food: '155g Lean Sirloin (Lomo Fino) Stir-Fry with bell peppers, mushrooms & 1 tsp Olive Oil',
      tags: ['beef', 'high-protein']
    },
    {
      p: 47,
      c: 9,
      f: 16,
      food: '190g Garlic Grilled Shrimp, Spinach & Tomato Salad with 1/2 Hass Avocado (1 tsp Olive Oil)',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 51,
      c: 21,
      f: 19,
      food: '150g Chimichurri Seitan Strips, 100g Edamame, Mixed Salad with 1/2 Hass Avocado',
      tags: ['plant-forward', 'high-protein']
    }
  ],
  // Wed (2)
  [
    {
      p: 48,
      c: 9,
      f: 19,
      food: '155g Balsamic-Herb Chicken Breast, Roasted Cauliflower & Carrots (1 tbsp Olive Oil)',
      tags: ['poultry', 'high-protein']
    },
    {
      p: 45,
      c: 9,
      f: 17,
      food: '190g Lemon-Caper Baked Corvina/Cod, Asparagus & 1/2 Hass Avocado (1 tsp Olive Oil)',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 42,
      c: 23,
      f: 15,
      food: '200g Crispy Baked Tofu, 150g Peeled Chochos (Lupini), Greens & Cucumber (1 tsp Olive Oil)',
      tags: ['plant-forward', 'high-protein']
    }
  ],
  // Thu (3)
  [
    {
      p: 44,
      c: 9,
      f: 19,
      food: '165g Ground Turkey (93/7) Picadillo with tomatoes, onions, olives & zucchini',
      tags: ['poultry', 'high-protein']
    },
    {
      p: 50,
      c: 10,
      f: 15,
      food: '180g Sesame-Seared Tuna Steak, 50g Edamame Slaw & 1/2 Hass Avocado',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 45,
      c: 24,
      f: 22,
      food: '150g Smoked Paprika Tempeh, 120g Edamame, Roasted Peppers & Kale (1 tsp Olive Oil)',
      tags: ['plant-forward', 'high-protein']
    }
  ],
  // Fri (4)
  [
    {
      p: 48,
      c: 10,
      f: 19,
      food: '155g Teriyaki Chicken Breast, Steamed Snap Peas & Carrots (1 tbsp Sesame-Olive Oil)',
      tags: ['poultry', 'high-protein']
    },
    {
      p: 51,
      c: 9,
      f: 20,
      food: '190g Citrus-Oregano Baked Tilapia, Grilled Asparagus & 1/2 Hass Avocado (1 tsp Olive Oil)',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 54,
      c: 19,
      f: 18,
      food: '160g Herb-Seared Seitan, 80g Edamame & 15g Hemp Seeds over Spinach-Tomato Salad',
      tags: ['plant-forward', 'high-protein']
    }
  ],
  // Sat (5)
  [
    {
      p: 47,
      c: 9,
      f: 21,
      food: '155g Fajita Lean Beef (Lomo Fino) with charred onions, bell peppers & 1/3 Hass Avocado',
      tags: ['beef', 'high-protein']
    },
    {
      p: 48,
      c: 13,
      f: 17,
      food: '195g Ecuadorian Shrimp Ceviche Bowl (tomato-citrus broth, red onion, 1/2 Avocado, 1 tsp Olive Oil)',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 42,
      c: 23,
      f: 19,
      food: '200g Grilled Tofu & 150g Chochos (Lupini) Bowl with red onion curtido & 1/3 Hass Avocado',
      tags: ['plant-forward', 'high-protein']
    }
  ],
  // Sun (6)
  [
    {
      p: 47,
      c: 9,
      f: 17,
      food: '155g Garlic-Mustard Roast Turkey Breast, Roasted Brussels Sprouts & 1 tbsp Olive Oil',
      tags: ['poultry', 'high-protein']
    },
    {
      p: 40,
      c: 7,
      f: 22,
      food: '175g Herb-Crusted Baked Salmon, Sautéed Spinach & Garlic Tomatoes',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 43,
      c: 22,
      f: 22,
      food: '150g Tempeh & Mushroom Ragù with 100g Edamame & Arugula Salad (1 tsp Olive Oil)',
      tags: ['plant-forward', 'high-protein']
    }
  ]
];

const M4_CHOICES_EN: readonly TriChoiceTuple[] = [
  // Mon (0)
  [
    {
      p: 31,
      c: 31,
      f: 6,
      food: '200g Greek Yogurt (0%) + 10g Whey Isolate + 100g Strawberries + 2 Rice Cakes + 10g Sliced Almonds.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 30,
      c: 30,
      f: 5,
      food: 'Egg-White Tuna Muffins (150g Egg Whites + 65g Tuna + 1 tsp Olive Oil) + 1 Medium Banana.',
      tags: ['seafood', 'dairy-eggs']
    },
    {
      p: 32,
      c: 32,
      f: 5,
      food: '33g Pea/Soy Protein Isolate blended with 150ml Unsweetened Soy Milk, 1 Medium Banana, cinnamon & 5g Chia.',
      tags: ['plant-forward', 'quick']
    }
  ],
  // Tue (1)
  [
    {
      p: 29,
      c: 31,
      f: 6,
      food: '30g Vanilla Casein Shake + 1 Green Apple + 1 Rice Cake + 10g Raw Almonds.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 33,
      c: 28,
      f: 6,
      food: '130g Cooked Shrimp & 100g Pineapple Ceviche Cup (1 tsp Olive Oil, lime) + 2 Rice Cakes.',
      tags: ['seafood', 'quick']
    },
    {
      p: 29,
      c: 32,
      f: 6,
      food: '110g Shelled Edamame + 18g Pea Protein Shake + 2 Rice Cakes + 10g Honey/Agave drizzle.',
      tags: ['plant-forward']
    }
  ],
  // Wed (2)
  [
    {
      p: 34,
      c: 33,
      f: 5,
      food: '100g Roasted Turkey Breast Wrap (1 Whole-Wheat Tortilla + Dijon mustard) + 1/2 Green Apple.',
      tags: ['poultry', 'quick']
    },
    {
      p: 31,
      c: 33,
      f: 4,
      food: '160g Nonfat Skyr + 15g Whey Isolate + 100g Blueberries + 10g Chia Seeds + 1 Rice Cake.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 32,
      c: 33,
      f: 5,
      food: 'Cold-Brew Pro-Oats Smoothie: 30g Chocolate Pea Protein + 35g Oats + 100g Strawberries + 100ml Soy Milk + espresso shot.',
      tags: ['plant-forward', 'quick']
    }
  ],
  // Thu (3)
  [
    {
      p: 33,
      c: 33,
      f: 5,
      food: '180g Cottage Cheese (1%) + 10g Whey Isolate + 150g Pineapple Chunks + 1 Rice Cake + 6g Almonds.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 30,
      c: 33,
      f: 7,
      food: '145g Canned Tuna with lime & 1 tsp Olive Oil on 3 Rice Cakes + 1/2 Green Apple.',
      tags: ['seafood', 'quick']
    },
    {
      p: 31,
      c: 33,
      f: 6,
      food: '30g Vanilla Plant Protein + 150ml Unsweetened Soy Milk + 1.5 Medjool Dates + 1/2 Banana + 5g Peanut Butter.',
      tags: ['plant-forward', 'quick']
    }
  ],
  // Fri (4)
  [
    {
      p: 31,
      c: 35,
      f: 5,
      food: 'Warm Post-Workout Pro-Oats: 30g Whey Isolate + 35g Quick Oats + 60g Blueberries + 6g Chia Seeds.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 31,
      c: 29,
      f: 6,
      food: '120g Egg-White Crepes filled with 150g Greek Yogurt (0%), 100g Strawberries, 1/2 Banana & 8g Almond Butter.',
      tags: ['dairy-eggs']
    },
    {
      p: 31,
      c: 33,
      f: 5,
      food: '130g Chochos (Lupini Beans) + 40g Mango + 2 Rice Cakes + 12g Pea Protein Iced Lemon Shake.',
      tags: ['plant-forward', 'quick']
    }
  ],
  // Sat (5)
  [
    {
      p: 32,
      c: 31,
      f: 6,
      food: '95g Grilled Chicken Breast + 150g Roasted Sweet Potato Wedges (1/2 tsp Olive Oil) & Dijon mustard.',
      tags: ['poultry']
    },
    {
      p: 29,
      c: 32,
      f: 6,
      food: '115g Smoked Salmon + 50g Cottage Cheese (1%) on 2.5 Rice Cakes with capers + 1/2 Green Apple.',
      tags: ['seafood', 'quick']
    },
    {
      p: 31,
      c: 32,
      f: 6,
      food: 'Tropical Plant Shake: 30g Soy/Pea Protein + 150ml Unsweetened Soy Milk + 180g Frozen Mango + 6g Chia Seeds.',
      tags: ['plant-forward', 'quick']
    }
  ],
  // Sun (6)
  [
    {
      p: 30,
      c: 33,
      f: 6,
      food: '30g Whey Isolate Shake + 1 slice Whole-Grain Toast with 1/2 Mashed Banana & 8g Almond Butter.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 32,
      c: 33,
      f: 5,
      food: '200g Greek Yogurt (0%) + 10g Whey Isolate + 130g Strawberries + 2 Rice Cakes + 5g Almonds.',
      tags: ['dairy-eggs', 'quick']
    },
    {
      p: 29,
      c: 31,
      f: 6,
      food: 'Coconut-Pineapple Shake: 30g Pea Protein + 250ml Coconut Water + 150g Frozen Pineapple + 10g Hemp Seeds.',
      tags: ['plant-forward', 'quick']
    }
  ]
];

const M5_CHOICES_EN: readonly TriChoiceTuple[] = [
  // Mon (0)
  [
    {
      p: 41,
      c: 14,
      f: 31,
      food: '105g Stuffed Turkey Breast Zucchini Boats (200g zucchini, bell pepper, 30g Queso Fresco, 1/4 Avocado, 1 tbsp + 1 tsp Olive Oil).',
      tags: ['poultry', 'high-protein']
    },
    {
      p: 40,
      c: 15,
      f: 29,
      food: '145g Garlic-Herb Baked Salmon, 150g Roasted Asparagus, 100g Sautéed Mushrooms & 1/2 Hass Avocado.',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 37,
      c: 14,
      f: 32,
      food: '150g Sesame Tofu + 60g Seitan Strips + 15g Hemp Seeds over 200g Zucchini Noodles & Asparagus (1 tbsp Sesame-Olive Oil).',
      tags: ['plant-forward']
    }
  ],
  // Tue (1)
  [
    {
      p: 39,
      c: 14,
      f: 30,
      food: '120g Grilled Lean Sirloin (Lomo Fino) Lettuce Tacos with sautéed mushrooms, pico de gallo, 1/2 Hass Avocado & 2 tsp Olive Oil.',
      tags: ['beef', 'high-protein']
    },
    {
      p: 38,
      c: 16,
      f: 32,
      food: '140g Lemon-Garlic Shrimp sautéed in 1.5 tbsp Olive Oil over 200g Zucchini Noodles & cherry tomatoes + 1/2 Hass Avocado.',
      tags: ['seafood']
    },
    {
      p: 36,
      c: 15,
      f: 32,
      food: '140g Grilled Tempeh & Kale Salad with roasted red peppers, 15g Pumpkin Seeds, 1/3 Hass Avocado & 2 tsp Olive Oil-Lemon Dressing.',
      tags: ['plant-forward']
    }
  ],
  // Wed (2) - Cheat Dinner
  [
    {
      p: 43,
      c: 80,
      f: 40,
      food: 'Gourmet Smash Burger: 130g Lean Beef Patty on Brioche Bun with 30g Cheddar, caramelized onions, special sauce & 150g Crispy Sweet Potato Fries.',
      tags: ['cheat', 'beef', 'high-protein']
    },
    {
      p: 42,
      c: 82,
      f: 36,
      food: 'Encebollado Completo: Large Bowl (110g Albacore Tuna + 150g Yuca) + 45g Chifles (plantain chips) + Side Shrimp Ceviche with 1/2 Hass Avocado.',
      tags: ['cheat', 'seafood', 'high-protein']
    },
    {
      p: 40,
      c: 82,
      f: 38,
      food: '3 Slices Wood-Fired Thin-Crust Margherita & Mushroom Pizza + Side Arugula-Edamame Salad (60g edamame, parmesan & 1 tsp olive oil).',
      tags: ['cheat', 'plant-forward', 'high-protein']
    }
  ],
  // Thu (3)
  [
    {
      p: 42,
      c: 11,
      f: 30,
      food: '105g Chicken Breast Caprese over 200g Zucchini Ribbons with fresh basil, tomatoes, 35g Light Mozzarella & 1.5 tbsp Olive Oil-Balsamic.',
      tags: ['poultry', 'high-protein']
    },
    {
      p: 42,
      c: 16,
      f: 30,
      food: '165g Herb-Baked Atlantic Cod/Corvina with 150g Roasted Brussels Sprouts, 1/2 Hass Avocado & 1.25 tbsp Olive Oil.',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 36,
      c: 15,
      f: 32,
      food: '180g Firm Tofu & 75g Edamame Stir-Fry with spinach, mushrooms, 25g Hemp Seeds & 1.5 tsp Sesame Oil.',
      tags: ['plant-forward']
    }
  ],
  // Fri (4)
  [
    {
      p: 40,
      c: 14,
      f: 32,
      food: '145g Herb Turkey Meatballs over 200g Roasted Zucchini/Spaghetti Squash with 60g sugar-free marinara & 1 tbsp Olive Oil.',
      tags: ['poultry', 'high-protein']
    },
    {
      p: 42,
      c: 14,
      f: 28,
      food: '145g Pan-Seared Lemon Tilapia over 150g Sautéed Spinach & Green Beans with 1/2 Hass Avocado & 1 tbsp Olive Oil.',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 38,
      c: 14,
      f: 30,
      food: '130g Seitan & Cremini Mushroom Skillet with 120g Roasted Cauliflower, 1/3 Hass Avocado & 1.5 tbsp Olive Oil.',
      tags: ['plant-forward']
    }
  ],
  // Sat (5) - Cheat Dinner
  [
    {
      p: 46,
      c: 70,
      f: 38,
      food: 'Quito Parrillada Social: 150g Grilled Lean Picanha & Chicken Skewer + 2 tbsp Chimichurri + 180g Garlic Potato + 1 Grilled Corn.',
      tags: ['cheat', 'beef', 'poultry', 'high-protein']
    },
    {
      p: 41,
      c: 82,
      f: 36,
      food: 'Sushi Night Out: 10pc Salmon-Avocado Maki Rolls + 4pc Tuna/Salmon Nigiri + 90g Edamame Salad + 1 tbsp Spicy Mayo.',
      tags: ['cheat', 'seafood', 'high-protein']
    },
    {
      p: 42,
      c: 81,
      f: 34,
      food: 'Artisan Pesto Pasta: 220g Cooked Fettuccine tossed with 2 tbsp Basil Pesto, 120g Crispy Seitan/Tofu & Sun-Dried Tomatoes.',
      tags: ['cheat', 'plant-forward', 'high-protein']
    }
  ],
  // Sun (6)
  [
    {
      p: 42,
      c: 16,
      f: 29,
      food: '115g Grilled Chicken Breast with 250g Garlic Cauliflower Mash & Steamed Broccoli + 1/2 Hass Avocado + 1 tbsp Olive Oil.',
      tags: ['poultry', 'high-protein']
    },
    {
      p: 40,
      c: 16,
      f: 31,
      food: 'Tuna-Avocado Stuffed Bell Peppers: 170g Tuna + 180g Bell Peppers + 1/2 Hass Avocado + 20g Queso Fresco + 1 tbsp Olive Oil.',
      tags: ['seafood', 'high-protein']
    },
    {
      p: 36,
      c: 16,
      f: 32,
      food: '120g Smoked Tempeh & 30g Hemp Seeds over 150g Sautéed Spinach & Zucchini with 1 tsp Olive Oil.',
      tags: ['plant-forward']
    }
  ]
];

type MacroDelta = { p: number; c: number; f: number };

function resolveM3MonthlyCarbSide(
  month: number,
  dayIndex: number,
  isChoice4: boolean
): { label: string; delta: MacroDelta } {
  const isEvenDay = dayIndex % 2 === 0;
  switch (month) {
    case 1:
      return isEvenDay
        ? {
            label: isChoice4 ? '125g Steamed White Rice' : '180g Steamed White Rice',
            delta: isChoice4 ? { p: 4, c: 35, f: 0.3 } : { p: 5, c: 51, f: 0.5 }
          }
        : {
            label: isChoice4 ? '170g Roasted Baby Potatoes' : '240g Roasted Baby Potatoes',
            delta: isChoice4 ? { p: 4, c: 35, f: 0.3 } : { p: 5, c: 51, f: 0.5 }
          };
    case 2:
      return {
        label: isChoice4
          ? '150g Cooked Andean Quinoa (light-oil prep)'
          : isEvenDay
            ? '210g Cooked Andean Quinoa (light-oil prep)'
            : '190g Herb Quinoa-Oat Pilaf (light-oil prep)',
        delta: isChoice4 ? { p: 7, c: 32, f: 1 } : { p: 9, c: 45, f: 2 }
      };
    case 3:
      return {
        label: isChoice4 ? '170g Roasted Sweet Potato Wedges' : '240g Roasted Sweet Potato Wedges',
        delta: isChoice4 ? { p: 3.5, c: 35, f: 0.3 } : { p: 5, c: 50, f: 0.4 }
      };
    case 4:
      return {
        label: isChoice4 ? '170g Steamed Brown Rice' : '240g Steamed Brown Rice',
        delta: isChoice4 ? { p: 4, c: 40, f: 1.4 } : { p: 5.5, c: 56, f: 2 }
      };
    case 5:
      return isEvenDay
        ? {
            label: isChoice4 ? '120g Whole-Wheat Pasta' : '170g Whole-Wheat Pasta',
            delta: isChoice4 ? { p: 7, c: 36, f: 1 } : { p: 10, c: 52, f: 1.6 }
          }
        : {
            label: isChoice4
              ? '130g Jasmine Rice + 1 tsp Olive Oil'
              : '180g Jasmine Rice + 1 tsp Olive Oil',
            delta: isChoice4 ? { p: 4, c: 36, f: 4.5 } : { p: 5, c: 51, f: 5 }
          };
    case 6:
    default:
      return isEvenDay
        ? {
            label: isChoice4 ? '140g Stewed Lentils (lean prep)' : '190g Stewed Lentils (lean prep)',
            delta: isChoice4 ? { p: 12, c: 29, f: -3.5 } : { p: 16, c: 39, f: -4 }
          }
        : {
            label: isChoice4
              ? '130g Seasoned Black Beans (lean prep)'
              : '175g Seasoned Black Beans (lean prep)',
            delta: isChoice4 ? { p: 12, c: 29, f: -3.5 } : { p: 16, c: 39, f: -4 }
          };
  }
}

function resolveMonthlyPhaseDeltaAndAccent(
  month: number,
  mealId: MealId,
  dayIndex: number,
  isCheat: boolean
): { delta: MacroDelta; accent: string } {
  const isRestDay = dayIndex === 2 || dayIndex === 6;
  switch (month) {
    case 1:
      return { delta: { p: 0, c: 0, f: 0 }, accent: '' };
    case 2:
      if (mealId === 'm1') {
        return {
          delta: { p: 0, c: 0, f: 0 },
          accent: 'with Andean goldenberries (uvillas) & toasted oats crunch'
        };
      }
      if (mealId === 'm2') {
        return isRestDay
          ? { delta: { p: 0, c: -3, f: 0 }, accent: 'rest-day light carb trim' }
          : { delta: { p: 0, c: 0, f: 0 }, accent: 'with fresh mint & lime' };
      }
      if (mealId === 'm4') {
        return { delta: { p: 0, c: 0, f: 0 }, accent: 'with cinnamon & toasted oat crumble' };
      }
      if (mealId === 'm5') {
        return isCheat
          ? { delta: { p: 0, c: 0, f: 0 }, accent: 'paired with sparkling water & lime' }
          : { delta: { p: 0, c: 0, f: 0 }, accent: 'seasoned with roasted rosemary & garlic' };
      }
      return { delta: { p: 0, c: 0, f: 0 }, accent: '' };
    case 3:
      if (mealId === 'm1') {
        return {
          delta: { p: 0, c: 0, f: 0 },
          accent: 'with turmeric-black pepper & ginger spice'
        };
      }
      if (mealId === 'm2') {
        return { delta: { p: 0, c: 0, f: 0 }, accent: 'with chili-lime & cilantro zest' };
      }
      if (mealId === 'm4') {
        return { delta: { p: 0, c: 0, f: 0 }, accent: 'with Ceylon cinnamon & ginger ice' };
      }
      if (mealId === 'm5') {
        return isCheat
          ? {
              delta: { p: 0, c: 0, f: 0 },
              accent: 'extra side greens & 500ml water before meal'
            }
          : {
              delta: { p: 2, c: -4, f: -3 },
              accent: 'extra fibrous steamed broccoli & asparagus (light oil)'
            };
      }
      return { delta: { p: 0, c: 0, f: 0 }, accent: '' };
    case 4:
      if (mealId === 'm1') {
        return {
          delta: { p: 0, c: 0, f: 0 },
          accent: 'with roasted garlic-cilantro & smoked paprika'
        };
      }
      if (mealId === 'm2') {
        return { delta: { p: 0, c: 0, f: 0 }, accent: 'with citrus-herb seasoning' };
      }
      if (mealId === 'm4') {
        return {
          delta: { p: 0, c: 10, f: 0 },
          accent: '+ 1/2 banana & 1 rice cake (strength carb fuel)'
        };
      }
      if (mealId === 'm5') {
        return isCheat
          ? { delta: { p: 0, c: 0, f: 0 }, accent: 'strength-phase post-training social meal' }
          : {
              delta: { p: 0, c: 0, f: 0 },
              accent: 'with smoked paprika & charred green beans'
            };
      }
      return { delta: { p: 0, c: 0, f: 0 }, accent: '' };
    case 5:
      if (mealId === 'm1') {
        return {
          delta: { p: 0, c: 0, f: 0 },
          accent: '+ 1 tsp chia & flaxseed endurance boost'
        };
      }
      if (mealId === 'm2') {
        return {
          delta: { p: 0, c: 0, f: 3 },
          accent: '+ 1 tsp extra-virgin olive oil & pumpkin seeds'
        };
      }
      if (mealId === 'm4') {
        return {
          delta: { p: 0, c: 0, f: 0 },
          accent: 'with sea salt & electrolyte citrus squeeze'
        };
      }
      if (mealId === 'm5') {
        return isCheat
          ? {
              delta: { p: 0, c: 0, f: 0 },
              accent: 'CrossFit endurance recovery meal + herbal tea'
            }
          : {
              delta: { p: 0, c: 0, f: 4 },
              accent: '+ 1 tsp extra-virgin olive oil & 6g crushed almonds'
            };
      }
      return { delta: { p: 0, c: 0, f: 0 }, accent: '' };
    case 6:
    default:
      if (mealId === 'm1') {
        return {
          delta: { p: 2, c: -3, f: -3 },
          accent: 'oil-free pan sear, leanest cut & extra herbs'
        };
      }
      if (mealId === 'm2') {
        return {
          delta: { p: 2, c: -2, f: -3 },
          accent: 'lean shred prep, zero added oil'
        };
      }
      if (mealId === 'm4') {
        return {
          delta: { p: 2, c: -4, f: -2 },
          accent: 'clean isolate prep, zero added sugar/fats'
        };
      }
      if (mealId === 'm5') {
        return isCheat
          ? {
              delta: { p: 2, c: -5, f: -4 },
              accent: 'controlled portion shred reward, light sauces'
            }
          : {
              delta: { p: 3, c: -2, f: -6 },
              accent: 'oil-free grill/steam prep + double greens'
            };
      }
      return { delta: { p: 0, c: 0, f: 0 }, accent: '' };
  }
}

function appendFoodAccent(baseFood: string, accent: string): string {
  if (!accent) return baseFood;
  const trimmed = baseFood.replace(/\.$/, '');
  return `${trimmed} · ${accent}.`;
}

function buildMealChoices(
  month: number,
  dayIndex: number,
  mealId: MealId,
  choice1: Omit<MealChoice, 'choiceIndex'>,
  extraSeeds: TriChoiceTuple
): [MealChoice, MealChoice, MealChoice, MealChoice] {
  const c1: MealChoice = { choiceIndex: 0, ...choice1 };
  const extras = extraSeeds.map((seed, idx) => {
    const choiceIndex = (idx + 1) as 1 | 2 | 3;
    if (mealId === 'm3') {
      const side = resolveM3MonthlyCarbSide(month, dayIndex, choiceIndex === 3);
      const p = Math.max(0, Math.round(seed.p + side.delta.p));
      const c = Math.max(0, Math.round(seed.c + side.delta.c));
      const f = Math.max(2, Math.round(seed.f + side.delta.f));
      const kcal = Math.round(4 * p + 4 * c + 9 * f);
      return {
        choiceIndex,
        kcal,
        p,
        c,
        f,
        food: `${seed.food} + ${side.label}.`,
        tags: [...seed.tags]
      } satisfies MealChoice;
    }

    const isCheat = Boolean(choice1.isCheat);
    const { delta, accent } = resolveMonthlyPhaseDeltaAndAccent(month, mealId, dayIndex, isCheat);
    const p = Math.max(0, Math.round(seed.p + delta.p));
    const c = Math.max(0, Math.round(seed.c + delta.c));
    const f = Math.max(2, Math.round(seed.f + delta.f));
    const kcal = Math.round(4 * p + 4 * c + 9 * f);
    return {
      choiceIndex,
      kcal,
      p,
      c,
      f,
      food: appendFoodAccent(seed.food, accent),
      tags: [...seed.tags],
      ...(isCheat ? { isCheat: true } : {})
    } satisfies MealChoice;
  });

  return [c1, extras[0], extras[1], extras[2]];
}

// --- DATABASE: 6 MONTH NUTRITION PLAN WITH MACRO BREAKDOWNS (BETTERME STYLE) ---
export function generateNutritionData(): NutritionMonth[] {
  const months: NutritionMonth[] = [];
  const monthlyThemes: MonthlyNutritionTheme[] = [
    { m: 1, name: 'Metabolism Reset', carb: 'Rice/Potato', mod: 'Focus on hitting 180g protein consistently.' },
    { m: 2, name: 'Lean Muscle Building', carb: 'Quinoa/Oats', mod: 'Slight carb reduction on rest days.' },
    { m: 3, name: 'Fat Burning Phase', carb: 'Sweet Potato', mod: 'Replacing heavy carbs with fibrous greens at night.' },
    { m: 4, name: 'Strength Fuel', carb: 'Brown Rice', mod: 'Higher carbs around workout times.' },
    { m: 5, name: 'CrossFit Endurance', carb: 'Pasta/Rice', mod: 'Increased healthy fats for sustained stamina.' },
    { m: 6, name: 'Peak Shred', carb: 'Lentils/Beans', mod: 'Strict macros, prioritizing leanest proteins.' }
  ];

  for (let m = 1; m <= 6; m++) {
    const days: NutritionDay[] = [];
    const monthData: NutritionMonth = { month: m, theme: monthlyThemes[m - 1], days };
    const carbSource = monthlyThemes[m - 1].carb;

    DAYS_OF_WEEK.forEach((dayName, index) => {
      const isCheatDay = index === 2 || index === 5;
      const meals: Meal[] = [];

      const m1Choices = buildMealChoices(
        m,
        index,
        'm1',
        {
          kcal: 450,
          p: 38,
          c: 42,
          f: 14,
          food:
            index % 2 === 0
              ? '4 Scrambled Egg Whites + 1 Whole Egg, 1/2 cup Oatmeal with berries & cinnamon.'
              : '"Desayuno Fit" at Muscle Food (Protein Pancakes or Egg White Arepa + black coffee).',
          tags: index % 2 === 0 ? ['signature', 'dairy-eggs'] : ['signature', 'dairy-eggs', 'quick']
        },
        M1_CHOICES_EN[index]
      );
      meals.push({
        id: 'm1',
        name: 'Meal 1: High-Protein Breakfast',
        time: '07:00 AM',
        kcal: m1Choices[0].kcal,
        p: m1Choices[0].p,
        c: m1Choices[0].c,
        f: m1Choices[0].f,
        food: m1Choices[0].food,
        tags: m1Choices[0].tags,
        choices: m1Choices
      });

      const m2Choices = buildMealChoices(
        m,
        index,
        'm2',
        {
          kcal: 250,
          p: 26,
          c: 12,
          f: 11,
          food:
            index < 3
              ? '150g Greek Yogurt (0% fat) with 15g raw Almonds.'
              : '1 Can of Tuna in water with cucumber slices, lime & olive oil drizzle.',
          tags: index < 3 ? ['signature', 'dairy-eggs', 'quick'] : ['signature', 'seafood', 'quick']
        },
        M2_CHOICES_EN[index]
      );
      meals.push({
        id: 'm2',
        name: 'Meal 2: Metabolic AM Snack',
        time: '10:30 AM',
        kcal: m2Choices[0].kcal,
        p: m2Choices[0].p,
        c: m2Choices[0].c,
        f: m2Choices[0].f,
        food: m2Choices[0].food,
        tags: m2Choices[0].tags,
        choices: m2Choices
      });

      const m3Choices = buildMealChoices(
        m,
        index,
        'm3',
        {
          kcal: 650,
          p: 52,
          c: 60,
          f: 22,
          food:
            index === 4 || index === 6
              ? `200g Grilled Lean Steak (Lomo Fino), 1 cup ${carbSource}, Large Green Salad with avocado.`
              : `200g Grilled Chicken Breast, 1 cup ${carbSource}, Steamed Broccoli & olive oil.`,
          tags:
            index === 4 || index === 6
              ? ['signature', 'beef', 'high-protein']
              : ['signature', 'poultry', 'high-protein']
        },
        M3_BASE_CHOICES_EN[index]
      );
      meals.push({
        id: 'm3',
        name: 'Meal 3: Power Lunch',
        time: '01:30 PM',
        kcal: m3Choices[0].kcal,
        p: m3Choices[0].p,
        c: m3Choices[0].c,
        f: m3Choices[0].f,
        food: m3Choices[0].food,
        tags: m3Choices[0].tags,
        choices: m3Choices
      });

      const m4Choices = buildMealChoices(
        m,
        index,
        'm4',
        {
          kcal: 300,
          p: 30,
          c: 32,
          f: 5,
          food: '"Batido de Proteína" (Muscle Food Whey Isolate) + 1 Green Apple or 2 Rice Cakes.',
          tags: ['signature', 'dairy-eggs', 'quick']
        },
        M4_CHOICES_EN[index]
      );
      meals.push({
        id: 'm4',
        name: 'Meal 4: Muscle Food Post-Workout',
        time: '04:30 PM',
        kcal: m4Choices[0].kcal,
        p: m4Choices[0].p,
        c: m4Choices[0].c,
        f: m4Choices[0].f,
        food: m4Choices[0].food,
        tags: m4Choices[0].tags,
        choices: m4Choices
      });

      if (isCheatDay) {
        const m5CheatChoices = buildMealChoices(
          m,
          index,
          'm5',
          {
            isCheat: true,
            kcal: 850,
            p: 38,
            c: 75,
            f: 38,
            food:
              index === 2
                ? 'Mid-Week Reward: Enjoy 1 guilt-free meal! (e.g., gourmet Burger, 3 slices of Pizza, or Encebollado). Stop when 80% full.'
                : 'Weekend Social Meal: Go out in Quito! (e.g., Sushi rolls, Pasta dish, or Ecuadorian grill). Drink 500ml water before eating.',
            tags: ['signature', 'cheat']
          },
          M5_CHOICES_EN[index]
        );
        meals.push({
          id: 'm5',
          name: 'Meal 5: LEPTIN RESET CHEAT MEAL',
          time: '08:00 PM',
          isCheat: true,
          kcal: m5CheatChoices[0].kcal,
          p: m5CheatChoices[0].p,
          c: m5CheatChoices[0].c,
          f: m5CheatChoices[0].f,
          food: m5CheatChoices[0].food,
          tags: m5CheatChoices[0].tags,
          choices: m5CheatChoices
        });
      } else {
        const m5Choices = buildMealChoices(
          m,
          index,
          'm5',
          {
            kcal: 550,
            p: 36,
            c: 14,
            f: 33,
            food:
              index % 2 !== 0
                ? '200g Baked Tilapia or Salmon, Roasted Asparagus, 1/2 Hass Avocado.'
                : '200g Chicken Breast Fajita strips sautéed with bell peppers, onions & guacamole (no tortillas).',
            tags: index % 2 !== 0 ? ['signature', 'seafood'] : ['signature', 'poultry']
          },
          M5_CHOICES_EN[index]
        );
        meals.push({
          id: 'm5',
          name: 'Meal 5: Lean Recovery Dinner',
          time: '08:00 PM',
          kcal: m5Choices[0].kcal,
          p: m5Choices[0].p,
          c: m5Choices[0].c,
          f: m5Choices[0].f,
          food: m5Choices[0].food,
          tags: m5Choices[0].tags,
          choices: m5Choices
        });
      }

      monthData.days.push({ dayName, meals });
    });
    months.push(monthData);
  }
  return months;
}

export const WORKOUT_PLAN = generateWorkoutData();
export const NUTRITION_PLAN = generateNutritionData();
export const TOTAL_WORKOUTS = WORKOUT_PLAN.data.reduce((total, week) => total + week.days.length, 0);

// --- DAILY COMPLETION METER & REWARD ENGINE ---
export type RewardLevelKey = 'rookie' | 'consistent' | 'iron-athlete' | 'elite' | 'legend';

export type RewardLevelDefinition = {
  key: RewardLevelKey;
  minPoints: number;
};

export const REWARD_LEVELS: readonly RewardLevelDefinition[] = [
  { key: 'rookie', minPoints: 0 },
  { key: 'consistent', minPoints: 150 },
  { key: 'iron-athlete', minPoints: 400 },
  { key: 'elite', minPoints: 800 },
  { key: 'legend', minPoints: 1500 }
] as const;

export type RewardLevelInfo = {
  key: RewardLevelKey;
  minPoints: number;
  nextKey: RewardLevelKey | null;
  nextMinPoints: number | null;
  pointsToNext: number;
  progressPercent: number;
};

export const DAILY_COMPLETION_XP = 100;
export const BADGE_UNLOCK_XP = 25;

export type RewardBadgeMeta = {
  id: RewardBadgeId;
  xpBonus: number;
};

export const REWARD_BADGE_META: readonly RewardBadgeMeta[] = VALID_REWARD_BADGE_IDS.map(id => ({
  id,
  xpBonus: BADGE_UNLOCK_XP
}));

export function getRewardLevel(points: number): RewardLevelInfo {
  const safePoints = Number.isFinite(points) ? Math.max(0, Math.floor(points)) : 0;
  let currentIdx = 0;
  for (let i = 0; i < REWARD_LEVELS.length; i += 1) {
    if (safePoints >= REWARD_LEVELS[i].minPoints) {
      currentIdx = i;
    }
  }
  const current = REWARD_LEVELS[currentIdx];
  const next = REWARD_LEVELS[currentIdx + 1] ?? null;
  if (!next) {
    return {
      key: current.key,
      minPoints: current.minPoints,
      nextKey: null,
      nextMinPoints: null,
      pointsToNext: 0,
      progressPercent: 100
    };
  }
  const span = Math.max(1, next.minPoints - current.minPoints);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((safePoints - current.minPoints) / span) * 100))
  );
  return {
    key: current.key,
    minPoints: current.minPoints,
    nextKey: next.key,
    nextMinPoints: next.minPoints,
    pointsToNext: Math.max(0, next.minPoints - safePoints),
    progressPercent
  };
}

export type DailyTaskPillarId = 'hydration' | 'habits' | 'meals' | 'workout';

export type DailyTaskPillar = {
  id: DailyTaskPillarId;
  completed: number;
  target: number;
  remaining: number;
  weightPercent: 25;
  percentContribution: number;
  isComplete: boolean;
  workoutDone?: boolean;
};

export type DailyCompletionInput = {
  progress: Pick<Progress, 'wellness' | 'loggedMeals' | 'completedWorkouts' | 'rewards'> &
    Partial<Pick<Progress, 'profile' | 'weightLogs'>>;
  selectedWeek: number;
  selectedDay: string;
  workoutDayIndex: number;
  totalWorkoutSets: number;
  completedWorkoutSets: number;
  todayDate: string;
};

export type DailyCompletionSummary = {
  percent: number;
  remainingPercent: number;
  completedPillars: number;
  totalPillars: 4;
  remainingPillars: number;
  isComplete: boolean;
  pillars: [DailyTaskPillar, DailyTaskPillar, DailyTaskPillar, DailyTaskPillar];
  canClaimDailyReward: boolean;
  alreadyClaimedToday: boolean;
};

const DAILY_MEAL_IDS: readonly MealId[] = ['m1', 'm2', 'm3', 'm4', 'm5'];

export function calculateDailyCompletion({
  progress,
  selectedWeek,
  selectedDay,
  workoutDayIndex,
  totalWorkoutSets,
  completedWorkoutSets,
  todayDate
}: DailyCompletionInput): DailyCompletionSummary {
  const activeWellness =
    progress.wellness.date === '' || progress.wellness.date === todayDate
      ? progress.wellness
      : emptyWellness(todayDate);

  const hydrationTarget =
    progress.profile || progress.weightLogs
      ? calculateDailyHydration({
          progress: {
            profile: progress.profile ?? emptyProfile(),
            weightLogs: progress.weightLogs ?? []
          }
        }).glasses
      : 8;
  const hydrationCompleted = Math.min(hydrationTarget, Math.max(0, activeWellness.waterGlasses));
  const hydrationPillar: DailyTaskPillar = {
    id: 'hydration',
    completed: hydrationCompleted,
    target: hydrationTarget,
    remaining: Math.max(0, hydrationTarget - hydrationCompleted),
    weightPercent: 25,
    percentContribution: (hydrationCompleted / hydrationTarget) * 25,
    isComplete: hydrationCompleted >= hydrationTarget
  };

  const habitsObj = activeWellness.habits;
  const habitsCompleted = [
    habitsObj.sleep,
    habitsObj.mobility,
    habitsObj.creatine,
    habitsObj.steps
  ].filter(Boolean).length;
  const habitsPillar: DailyTaskPillar = {
    id: 'habits',
    completed: habitsCompleted,
    target: 4,
    remaining: 4 - habitsCompleted,
    weightPercent: 25,
    percentContribution: (habitsCompleted / 4) * 25,
    isComplete: habitsCompleted >= 4
  };

  const loggedMealSet = new Set(progress.loggedMeals);
  const mealsCompleted = DAILY_MEAL_IDS.filter(mealId =>
    loggedMealSet.has(`${selectedWeek}-${selectedDay}-${mealId}`)
  ).length;
  const mealsPillar: DailyTaskPillar = {
    id: 'meals',
    completed: mealsCompleted,
    target: 5,
    remaining: 5 - mealsCompleted,
    weightPercent: 25,
    percentContribution: (mealsCompleted / 5) * 25,
    isComplete: mealsCompleted >= 5
  };

  const safeTotalSets = Math.max(0, Math.floor(totalWorkoutSets));
  const safeCompletedSets = Math.max(0, Math.floor(completedWorkoutSets));
  const workoutDone = progress.completedWorkouts.includes(`${selectedWeek}-${workoutDayIndex}`);
  let workoutCompleted = 0;
  let workoutRemaining = safeTotalSets;
  let workoutPercent = 0;
  if (workoutDone) {
    workoutPercent = 25;
    workoutCompleted = safeTotalSets;
    workoutRemaining = 0;
  } else if (safeTotalSets > 0) {
    workoutCompleted = Math.min(safeTotalSets, safeCompletedSets);
    workoutRemaining = Math.max(0, safeTotalSets - workoutCompleted);
    workoutPercent = Math.min(1, safeCompletedSets / safeTotalSets) * 25;
  }
  const workoutPillar: DailyTaskPillar = {
    id: 'workout',
    completed: workoutCompleted,
    target: safeTotalSets,
    remaining: workoutRemaining,
    weightPercent: 25,
    percentContribution: workoutPercent,
    isComplete: workoutDone || (safeTotalSets > 0 && workoutCompleted >= safeTotalSets),
    workoutDone
  };

  const pillars: [DailyTaskPillar, DailyTaskPillar, DailyTaskPillar, DailyTaskPillar] = [
    hydrationPillar,
    habitsPillar,
    mealsPillar,
    workoutPillar
  ];

  const completedPillars = pillars.filter(pillar => pillar.isComplete).length;
  const rawPercent = pillars.reduce((sum, pillar) => sum + pillar.percentContribution, 0);
  const percent =
    completedPillars === 4 ? 100 : Math.min(99, Math.max(0, Math.round(rawPercent)));
  const isComplete = percent === 100;
  const dateValid = isValidIsoDate(todayDate);
  const alreadyClaimedToday = dateValid && progress.rewards.claimedDates.includes(todayDate);
  const canClaimDailyReward = isComplete && dateValid && !alreadyClaimedToday;

  return {
    percent,
    remainingPercent: 100 - percent,
    completedPillars,
    totalPillars: 4,
    remainingPillars: 4 - completedPillars,
    isComplete,
    pillars,
    canClaimDailyReward,
    alreadyClaimedToday
  };
}

function previousIsoDate(isoDate: string): string | null {
  if (!isValidIsoDate(isoDate)) return null;
  const [year, month, day] = isoDate.split('-').map(Number);
  const prev = new Date(Date.UTC(year, month - 1, day - 1));
  const yyyy = String(prev.getUTCFullYear()).padStart(4, '0');
  const mm = String(prev.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(prev.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export type ClaimDailyRewardResult = {
  nextRewards: RewardState;
  pointsEarned: number;
  newlyUnlockedBadges: RewardBadgeId[];
  alreadyClaimed: boolean;
};

export function claimDailyCompletionReward(
  current: RewardState,
  completion: DailyCompletionSummary,
  todayDate: string
): ClaimDailyRewardResult {
  const alreadyClaimed = current.claimedDates.includes(todayDate);
  if (!isValidIsoDate(todayDate) || !completion.isComplete || alreadyClaimed) {
    return {
      nextRewards: current,
      pointsEarned: 0,
      newlyUnlockedBadges: [],
      alreadyClaimed
    };
  }

  const prevDate = previousIsoDate(todayDate);
  const continuesStreak = prevDate !== null && current.claimedDates.includes(prevDate);
  const nextStreak = Math.min(MAX_REWARD_STREAK, continuesStreak ? current.currentStreak + 1 : 1);
  const nextBestStreak = Math.min(MAX_REWARD_STREAK, Math.max(current.bestStreak, nextStreak));

  const existingBadges = new Set<RewardBadgeId>(current.unlockedBadges);
  const newlyUnlockedBadges: RewardBadgeId[] = [];
  const pillarMap = new Map(completion.pillars.map(p => [p.id, p]));

  const candidateBadges: Array<[RewardBadgeId, boolean]> = [
    ['first-day-complete', true],
    ['hydration-hero', Boolean(pillarMap.get('hydration')?.isComplete)],
    ['habit-master', Boolean(pillarMap.get('habits')?.isComplete)],
    ['macro-pro', Boolean(pillarMap.get('meals')?.isComplete)],
    ['iron-finisher', Boolean(pillarMap.get('workout')?.isComplete)],
    ['streak-3', nextStreak >= 3],
    ['streak-7', nextStreak >= 7]
  ];

  let rawPointsEarned = DAILY_COMPLETION_XP;
  for (const [badgeId, eligible] of candidateBadges) {
    if (eligible && !existingBadges.has(badgeId)) {
      existingBadges.add(badgeId);
      newlyUnlockedBadges.push(badgeId);
      rawPointsEarned += BADGE_UNLOCK_XP;
    }
  }

  if (!existingBadges.has('points-500') && current.points + rawPointsEarned >= 500) {
    existingBadges.add('points-500');
    newlyUnlockedBadges.push('points-500');
    rawPointsEarned += BADGE_UNLOCK_XP;
  }

  const nextPoints = Math.min(MAX_REWARD_POINTS, current.points + rawPointsEarned);
  const pointsEarned = Math.max(0, nextPoints - current.points);
  const nextClaimedDates = [...current.claimedDates, todayDate].slice(-MAX_REWARD_STREAK);
  const nextUnlockedBadges = VALID_REWARD_BADGE_IDS.filter(id => existingBadges.has(id));

  return {
    nextRewards: {
      points: nextPoints,
      claimedDates: nextClaimedDates,
      unlockedBadges: nextUnlockedBadges,
      currentStreak: nextStreak,
      bestStreak: nextBestStreak
    },
    pointsEarned,
    newlyUnlockedBadges,
    alreadyClaimed: false
  };
}

export type BodyProgressSummary = {
  startWeightKg: number | null;
  currentWeightKg: number | null;
  targetWeightKg: number | null;
  weightChangeKg: number | null;
  weightDirection: 'lose' | 'gain' | 'maintain' | null;
  weightGoalProgressPct: number | null;
  weightReductionPct: number | null;
  measurementEntriesCount: number;
  firstMeasurementDate: string | null;
  latestMeasurementDate: string | null;
  comparedSitesCount: number;
  totalCmChange: number | null;
  totalCmReduced: number | null;
  measurementReductionPct: number | null;
  waistChangeCm: number | null;
  waistReductionPct: number | null;
};

const TAPE_SITE_KEYS = ['waist', 'chest', 'arms', 'thighs'] as const;

export function calculateBodyProgressSummary(
  progress: Pick<Progress, 'profile' | 'weightLogs' | 'measurementLogs'>
): BodyProgressSummary {
  const sortedWeights = [...progress.weightLogs].sort((a, b) => a.week - b.week);
  const startWeightKg =
    progress.profile.startingWeight ??
    sortedWeights.find(entry => entry.week === 0)?.weight ??
    sortedWeights[0]?.weight ??
    null;
  const currentWeightKg =
    sortedWeights.at(-1)?.weight ?? progress.profile.startingWeight ?? null;
  const targetWeightKg = progress.profile.targetWeight;

  const weightChangeKg =
    startWeightKg !== null && currentWeightKg !== null
      ? Number((currentWeightKg - startWeightKg).toFixed(1))
      : null;

  let weightDirection: BodyProgressSummary['weightDirection'] = null;
  let weightGoalProgressPct: number | null = null;
  if (startWeightKg !== null && currentWeightKg !== null && targetWeightKg !== null) {
    const span = targetWeightKg - startWeightKg;
    if (Math.abs(span) < 0.05) {
      weightDirection = 'maintain';
      weightGoalProgressPct = Math.abs(currentWeightKg - targetWeightKg) < 0.05 ? 100 : 0;
    } else if (span < 0) {
      weightDirection = 'lose';
      const raw = ((startWeightKg - currentWeightKg) / (startWeightKg - targetWeightKg)) * 100;
      weightGoalProgressPct = Math.max(0, Math.min(100, Math.round(raw)));
    } else {
      weightDirection = 'gain';
      const raw = ((currentWeightKg - startWeightKg) / (targetWeightKg - startWeightKg)) * 100;
      weightGoalProgressPct = Math.max(0, Math.min(100, Math.round(raw)));
    }
  }

  const weightReductionPct =
    startWeightKg !== null && currentWeightKg !== null && startWeightKg > 0
      ? Number((((startWeightKg - currentWeightKg) / startWeightKg) * 100).toFixed(1))
      : null;

  const sortedMeasurements = [...(progress.measurementLogs ?? [])].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const measurementEntriesCount = sortedMeasurements.length;
  const firstMeasurement = sortedMeasurements[0] ?? null;
  const latestMeasurement = sortedMeasurements.at(-1) ?? null;

  let comparedSitesCount = 0;
  let firstSum = 0;
  let latestSum = 0;
  if (measurementEntriesCount >= 2 && firstMeasurement && latestMeasurement) {
    for (const key of TAPE_SITE_KEYS) {
      const a = firstMeasurement[key];
      const b = latestMeasurement[key];
      if (a !== null && b !== null && a > 0) {
        comparedSitesCount += 1;
        firstSum += a;
        latestSum += b;
      }
    }
  }

  const totalCmChange =
    comparedSitesCount > 0 ? Number((latestSum - firstSum).toFixed(1)) : null;
  const totalCmReduced =
    comparedSitesCount > 0 ? Number((firstSum - latestSum).toFixed(1)) : null;
  const measurementReductionPct =
    comparedSitesCount > 0 && firstSum > 0
      ? Number((((firstSum - latestSum) / firstSum) * 100).toFixed(1))
      : null;

  const waistChangeCm =
    measurementEntriesCount >= 2 &&
    firstMeasurement?.waist !== null &&
    firstMeasurement?.waist !== undefined &&
    latestMeasurement?.waist !== null &&
    latestMeasurement?.waist !== undefined
      ? Number((latestMeasurement.waist - firstMeasurement.waist).toFixed(1))
      : null;
  const waistReductionPct =
    waistChangeCm !== null && firstMeasurement?.waist && firstMeasurement.waist > 0
      ? Number((((firstMeasurement.waist - (latestMeasurement?.waist ?? firstMeasurement.waist)) / firstMeasurement.waist) * 100).toFixed(1))
      : null;

  return {
    startWeightKg,
    currentWeightKg,
    targetWeightKg,
    weightChangeKg,
    weightDirection,
    weightGoalProgressPct,
    weightReductionPct,
    measurementEntriesCount,
    firstMeasurementDate: firstMeasurement?.date ?? null,
    latestMeasurementDate: latestMeasurement?.date ?? null,
    comparedSitesCount,
    totalCmChange,
    totalCmReduced,
    measurementReductionPct,
    waistChangeCm,
    waistReductionPct
  };
}
