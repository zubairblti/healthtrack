import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const url = new URL(process.env.DATABASE_URL ?? "");
if (url.protocol !== "mysql:" || !url.username || !url.password || url.pathname.length < 2) {
  throw new Error("Set DATABASE_URL to an authenticated MariaDB database before seeding");
}

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    connectionLimit: 2,
    connectTimeout: 5000,
  }),
});

const nutrients = [
  ["energy", "Energy", "kcal"],
  ["protein", "Protein", "g"], ["carbohydrate", "Carbohydrates", "g"],
  ["fat", "Total fat", "g"], ["saturated-fat", "Saturated fat", "g"],
  ["unsaturated-fat", "Unsaturated fat", "g"], ["trans-fat", "Trans fat", "g"],
  ["fiber", "Fiber", "g"], ["sugar", "Total sugar", "g"], ["added-sugar", "Added sugar", "g"],
  ["cholesterol", "Cholesterol", "mg"],
  ["vitamin-a", "Vitamin A", "mcg RAE"], ["vitamin-b1", "Thiamin", "mg"],
  ["vitamin-b2", "Riboflavin", "mg"], ["vitamin-b3", "Niacin", "mg NE"],
  ["vitamin-b5", "Pantothenic acid", "mg"], ["vitamin-b6", "Vitamin B6", "mg"],
  ["vitamin-b7", "Biotin", "mcg"], ["vitamin-b9", "Folate", "mcg DFE"],
  ["vitamin-b12", "Vitamin B12", "mcg"], ["vitamin-c", "Vitamin C", "mg"],
  ["vitamin-d", "Vitamin D", "mcg"], ["vitamin-e", "Vitamin E", "mg"],
  ["vitamin-k", "Vitamin K", "mcg"],
  ["iron", "Iron", "mg"], ["calcium", "Calcium", "mg"],
  ["magnesium", "Magnesium", "mg"], ["zinc", "Zinc", "mg"],
  ["potassium", "Potassium", "mg"], ["sodium", "Sodium", "mg"],
  ["phosphorus", "Phosphorus", "mg"], ["selenium", "Selenium", "mcg"],
  ["copper", "Copper", "mg"], ["manganese", "Manganese", "mg"],
  ["iodine", "Iodine", "mcg"], ["omega-3", "Omega-3", "g"],
  ["omega-6", "Omega-6", "g"], ["choline", "Choline", "mg"], ["water", "Water", "g"],
];

const categories = [
  ["grains", "Grains"], ["legumes", "Legumes"], ["vegetables", "Vegetables"],
  ["fruit", "Fruit"], ["dairy", "Dairy"], ["eggs", "Eggs"], ["meat", "Meat"],
  ["seafood", "Seafood"], ["nuts-and-seeds", "Nuts and seeds"], ["oils", "Oils"],
  ["beverages", "Beverages"], ["prepared-dishes", "Prepared dishes"],
];

const exercises = [
  ["walk", "Walking", "Walking"], ["jog", "Jogging", "Running"],
  ["cycling", "Cycling", "Cycling"], ["bodyweight-squat", "Bodyweight squat", "Legs"],
  ["push-up", "Push-up", "Chest"], ["plank", "Plank", "Core"],
  ["dumbbell-row", "Dumbbell row", "Back"], ["dumbbell-curl", "Dumbbell curl", "Biceps"],
  ["overhead-press", "Overhead press", "Shoulders"], ["bench-dip", "Bench dip", "Triceps"],
  ["hamstring-stretch", "Hamstring stretch", "Stretching"],
];

const labGroups = {
  "Complete blood count": [
    ["hemoglobin", "Hemoglobin", "Hb", "Hgb"], ["rbc", "Red blood cell count", "RBC"],
    ["wbc", "White blood cell count", "WBC"], ["hematocrit", "Hematocrit", "HCT"],
    ["mcv", "Mean corpuscular volume", "MCV"], ["mch", "Mean corpuscular hemoglobin", "MCH"],
    ["mchc", "Mean corpuscular hemoglobin concentration", "MCHC"],
    ["rdw", "Red cell distribution width", "RDW"], ["platelets", "Platelet count", "PLT"],
    ["mpv", "Mean platelet volume", "MPV"], ["neutrophils", "Neutrophils"],
    ["lymphocytes", "Lymphocytes"], ["monocytes", "Monocytes"],
    ["eosinophils", "Eosinophils"], ["basophils", "Basophils"],
  ],
  "Iron studies": [
    ["serum-iron", "Serum iron"], ["ferritin", "Ferritin"],
    ["tibc", "Total iron-binding capacity", "TIBC"],
    ["uibc", "Unsaturated iron-binding capacity", "UIBC"],
    ["transferrin", "Transferrin"], ["transferrin-saturation", "Transferrin saturation", "TSAT"],
  ],
  Vitamins: [
    ["vitamin-d", "Vitamin D", "25-OH vitamin D"], ["vitamin-b12", "Vitamin B12"],
    ["folate", "Folate"], ["vitamin-a", "Vitamin A"], ["vitamin-c", "Vitamin C"], ["vitamin-e", "Vitamin E"],
  ],
  "Minerals and electrolytes": [
    ["calcium", "Calcium"], ["magnesium", "Magnesium"], ["zinc", "Zinc"],
    ["phosphorus", "Phosphorus"], ["sodium", "Sodium"], ["potassium", "Potassium"], ["chloride", "Chloride"],
  ],
  "Blood sugar": [["fasting-glucose", "Fasting blood glucose"], ["random-glucose", "Random blood glucose"], ["hba1c", "HbA1c"]],
  "Lipid profile": [
    ["total-cholesterol", "Total cholesterol"], ["hdl", "HDL cholesterol"],
    ["ldl", "LDL cholesterol"], ["triglycerides", "Triglycerides"], ["vldl", "VLDL cholesterol"],
  ],
  "Liver function": [
    ["alt", "Alanine aminotransferase", "ALT"], ["ast", "Aspartate aminotransferase", "AST"],
    ["alp", "Alkaline phosphatase", "ALP"], ["ggt", "Gamma-glutamyl transferase", "GGT"],
    ["bilirubin", "Bilirubin"], ["albumin", "Albumin"], ["total-protein", "Total protein"],
  ],
  "Kidney function": [
    ["creatinine", "Creatinine"], ["urea", "Urea"], ["bun", "Blood urea nitrogen", "BUN"],
    ["egfr", "Estimated glomerular filtration rate", "eGFR"], ["uric-acid", "Uric acid"],
  ],
  "Thyroid function": [
    ["tsh", "Thyroid-stimulating hormone", "TSH"], ["t3", "Total T3"],
    ["t4", "Total T4"], ["free-t3", "Free T3"], ["free-t4", "Free T4"],
  ],
  Other: [["crp", "C-reactive protein", "CRP"], ["esr", "Erythrocyte sedimentation rate", "ESR"]],
};

try {
  const operations = [
    ...nutrients.map(([code, name, unit]) =>
      prisma.nutrient.upsert({ where: { code }, create: { code, name, unit }, update: {} }),
    ),
    ...categories.map(([slug, name]) =>
      prisma.foodCategory.upsert({ where: { slug }, create: { slug, name }, update: {} }),
    ),
    ...exercises.map(([slug, name, category]) => {
      const id = `library-${slug}`;
      return prisma.exercise.upsert({ where: { id }, create: { id, name, category }, update: {} });
    }),
    ...Object.entries(labGroups).flatMap(([category, entries]) =>
      entries.map(([code, name, ...aliases]) =>
        prisma.labTestDefinition.upsert({
          where: { code },
          create: { code, name, category, aliases },
          update: {},
        }),
      ),
    ),
  ];
  await prisma.$transaction(operations, { timeout: 20_000 });
  console.log("HealthTrack catalog definitions seeded.");
} finally {
  await prisma.$disconnect();
}
