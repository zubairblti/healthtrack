export const medicalNutritionRuleVersion = "medical-nutrition-guidance-1";

type VerifiedResult = { code: string; value: number | null; unit: string | null; reportDate: string };
export type NutritionGuidance = { ruleId: string; version: string; marker: string; explanation: string; reference: string; limitation: string };

const rules = [
  { id: "verified-hemoglobin-follow-up", markers: ["hemoglobin"], units: ["g/dL", "g/l"], explanation: "Review iron-, folate- and vitamin-B12-containing foods when appropriate and discuss the result with a qualified clinician.", reference: "https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/" },
  { id: "verified-iron-follow-up", markers: ["iron", "serum-iron", "ferritin"], units: ["ug/dL", "µg/dL", "ng/mL"], explanation: "Review the recorded dietary pattern and iron-containing foods only as general nutrition context; discuss interpretation with a qualified clinician.", reference: "https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/" },
  { id: "verified-b12-follow-up", markers: ["vitamin-b12", "b12"], units: ["pg/mL", "pmol/L"], explanation: "Review vitamin-B12 food sources where compatible with the user’s diet and seek professional interpretation of the laboratory result.", reference: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/" },
  { id: "verified-folate-follow-up", markers: ["folate"], units: ["ng/mL", "nmol/L"], explanation: "Review folate-containing foods where appropriate and seek professional interpretation of the laboratory result.", reference: "https://ods.od.nih.gov/factsheets/Folate-HealthProfessional/" },
  { id: "verified-vitamin-d-follow-up", markers: ["vitamin-d", "25-oh-vitamin-d"], units: ["ng/mL", "nmol/L"], explanation: "Review vitamin-D food sources as general nutrition context and seek professional interpretation before any treatment decision.", reference: "https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/" },
] as const;

export function medicalNutritionGuidance(results: VerifiedResult[]): NutritionGuidance[] {
  return results.flatMap((result) => {
    if (result.value == null || !result.unit) return [];
    const code = result.code.toLowerCase();
    const unit = result.unit.toLowerCase();
    const rule = rules.find((candidate) => candidate.markers.some((marker) => marker === code) && candidate.units.some((allowed) => allowed.toLowerCase() === unit));
    return rule ? [{ ruleId: rule.id, version: medicalNutritionRuleVersion, marker: result.code, explanation: rule.explanation, reference: rule.reference, limitation: "This is general nutrition guidance, not a diagnosis, treatment, supplement prescription or clinical target." }] : [];
  });
}
