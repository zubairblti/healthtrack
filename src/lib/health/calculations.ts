export const calculationVersion = "adult-health-1";

const activityFactors = {
  sedentary: 1.4,
  light: 1.55,
  moderate: 1.7,
  very: 1.9,
  extreme: 2.2,
} as const;

type Sex = "female" | "male";

export function ageInYears(birth: Date, date: Date) {
  return date.getUTCFullYear() - birth.getUTCFullYear()
    - Number(date.toISOString().slice(5, 10) < birth.toISOString().slice(5, 10));
}

export function bodyMassIndex(weightKg: number, heightCm: number) {
  return weightKg / (heightCm / 100) ** 2;
}

export function adultBmiCategory(bmi: number) {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Healthy weight";
  if (bmi < 30) return "Overweight";
  return "Obesity range";
}

export function restingEnergy(weightKg: number, heightCm: number, age: number, sex: Sex) {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
}

export function estimatedMaintenance(restingKcal: number, activityFactor: number) {
  return restingKcal * activityFactor;
}

export function dailyMacronutrients(energyKcal: number) {
  return {
    proteinG: energyKcal * 0.20 / 4,
    carbohydrateG: energyKcal * 0.50 / 4,
    fatG: energyKcal * 0.30 / 9,
    fiberG: energyKcal * 14 / 1000,
  };
}

export function waistToHeight(waistCm: number, heightCm: number) {
  return waistCm / heightCm;
}

export function relativeFatMass(heightCm: number, waistCm: number, sex: Sex) {
  const estimate = 64 - 20 * heightCm / waistCm + (sex === "female" ? 12 : 0);
  return estimate > 0 && estimate < 100 ? estimate : null;
}

type HealthInputs = {
  age: number | null;
  weightKg: number | null;
  heightCm: number | null;
  waistCm: number | null;
  sex: string | null;
  activity: string | null;
  pregnancyStatus: string | null;
  restrictionsRecorded: boolean;
  goals: readonly string[];
};

export function estimateAdultHealth(input: HealthInputs) {
  const notes: string[] = [];
  const eligible = input.age !== null && input.age >= 20 && input.pregnancyStatus === "not-applicable";
  const weight = input.weightKg;
  const height = input.heightCm;
  const bmi = eligible && weight && height ? bodyMassIndex(weight, height) : null;
  const ratio = eligible && height && input.waistCm ? waistToHeight(input.waistCm, height) : null;
  if (!eligible) notes.push("Adult estimates require a recorded age of 20 or older and confirmation that pregnancy and breastfeeding do not apply.");
  if (eligible && (!weight || !height)) notes.push("Record your height and weight to see BMI and energy estimates.");

  const sex = input.sex === "male" || input.sex === "female" ? input.sex : null;
  const supportedEnergy = eligible && input.age !== null && input.age <= 78 && sex !== null;
  const calculationAllowed = supportedEnergy && !input.restrictionsRecorded;
  if (eligible && !supportedEnergy) notes.push("The resting-energy equation is limited to ages 20–78 with an applicable sex input.");
  if (input.restrictionsRecorded) notes.push("HealthTrack withholds food and hydration estimates when the profile has medical conditions, medications or clinician restrictions.");

  const resting = calculationAllowed && weight && height && input.age !== null && sex
    ? restingEnergy(weight, height, input.age, sex)
    : null;
  const activity = Object.prototype.hasOwnProperty.call(activityFactors, input.activity ?? "")
    ? activityFactors[input.activity as keyof typeof activityFactors]
    : null;
  if (resting !== null && activity === null) notes.push("Select an activity level for a daily energy estimate.");

  const maintenance = resting !== null && resting > 0 && activity !== null ? estimatedMaintenance(resting, activity) : null;
  const loss = input.goals.includes("weight_loss") || input.goals.includes("fat_loss");
  const gain = input.goals.includes("weight_gain");
  const maintain = input.goals.includes("maintenance");
  const conflict = Number(loss) + Number(gain) + Number(maintain) > 1;
  if (conflict) notes.push("Conflicting weight goals leave the energy estimate at maintenance.");

  let adjustment = 0;
  if (maintenance !== null && bmi !== null && bmi >= 18.5 && !conflict) {
    const maximumChange = Math.min(maintenance * 0.1, 300);
    if (gain) adjustment = maximumChange;
    if (loss && bmi >= 25 && resting !== null) {
      adjustment = -Math.max(0, Math.min(maximumChange, maintenance - Math.max(resting, 1500)));
    }
  }
  if (loss && !conflict && adjustment === 0) notes.push("This profile does not qualify for an automatic calorie deficit.");

  const energy = maintenance !== null && bmi !== null && bmi >= 18.5 ? maintenance + adjustment : null;
  if (bmi !== null && bmi < 18.5) notes.push("Automatic nutrition targets are withheld below the adult BMI reference range.");
  return {
    bmi,
    bmiCategory: bmi === null ? null : adultBmiCategory(bmi),
    waistHeightRatio: ratio,
    bodyFatEstimate: calculationAllowed && height && input.waistCm && sex ? relativeFatMass(height, input.waistCm, sex) : null,
    restingKcal: resting !== null && resting > 0 ? resting : null,
    activityFactor: activity,
    maintenanceKcal: maintenance,
    targetKcal: energy,
    calorieDeficit: energy === null ? null : Math.max(0, -adjustment),
    calorieSurplus: energy === null ? null : Math.max(0, adjustment),
    macros: energy !== null ? dailyMacronutrients(energy) : null,
    totalWaterMl: calculationAllowed && sex ? (sex === "male" ? 3700 : 2700) : null,
    notes,
  };
}

export function measuredChange(values: readonly number[]) {
  return values.length < 2 ? null : values[values.length - 1] - values[0];
}
