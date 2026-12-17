export const nutritionRuleVersion = "adult-dri-1";

type Sex = "female" | "male";

export function adultMicronutrients(age: number, sex: Sex, dietPattern: string | null) {
  const female = sex === "female";
  const plantBased = dietPattern === "vegan" || dietPattern === "vegetarian";
  const iron = female && age <= 50 ? 18 : 8;
  const magnesium = female ? [310, 320] : [400, 420];
  return [
    { code: "iron", target: plantBased ? iron * 1.8 : iron, limit: 45, source: "https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/" },
    { code: "calcium", target: age >= 71 || (female && age >= 51) ? 1200 : 1000, limit: age >= 51 ? 2000 : 2500, source: "https://ods.od.nih.gov/factsheets/Calcium-HealthProfessional/" },
    { code: "magnesium", target: magnesium[Number(age >= 31)], limit: null, source: "https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/" },
    { code: "zinc", target: female ? 8 : 11, limit: 40, source: "https://ods.od.nih.gov/factsheets/Zinc-HealthProfessional/" },
    { code: "vitamin-d", target: age >= 71 ? 20 : 15, limit: 100, source: "https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/" },
    { code: "vitamin-b12", target: 2.4, limit: null, source: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/" },
  ];
}
