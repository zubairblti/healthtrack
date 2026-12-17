import "server-only";

import { createHash } from "node:crypto";
import { database } from "@/lib/db";
import { calculationVersion } from "@/lib/health/calculations";
import { profileEstimates } from "@/lib/health/profile-estimates";
import { adultMicronutrients, nutritionRuleVersion } from "./adult-rules";

const macroReference = "https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary_Guidelines_for_Americans_2020-2025.pdf#page=146";

export function eligibleNutritionTargets(report: Awaited<ReturnType<typeof profileEstimates>>) {
  const { inputs, estimates, preferences } = report;
  if (inputs.age === null || (inputs.sex !== "female" && inputs.sex !== "male") ||
    estimates.targetKcal === null || !estimates.macros) return null;

  const macros = [
    { code: "energy", target: estimates.targetKcal, limit: null, source: "https://pubmed.ncbi.nlm.nih.gov/2305711/" },
    { code: "protein", target: estimates.macros.proteinG, limit: null, source: macroReference },
    { code: "carbohydrate", target: estimates.macros.carbohydrateG, limit: null, source: macroReference },
    { code: "fat", target: estimates.macros.fatG, limit: null, source: macroReference },
    { code: "fiber", target: estimates.macros.fiberG, limit: null, source: macroReference },
  ];
  return [...macros, ...adultMicronutrients(inputs.age, inputs.sex, preferences?.dietPattern ?? null)];
}

export async function saveNutritionTargets(userId: string) {
  const report = await profileEstimates(userId);
  const entries = eligibleNutritionTargets(report);
  if (!entries) return false;

  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: report.preferences?.timeZone ?? "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts();
  const calendar = Object.fromEntries(formatted.map(({ type, value }) => [type, value]));
  const day = new Date(`${calendar.year}-${calendar.month}-${calendar.day}T00:00:00.000Z`);
  const assumptions = { inputs: report.inputs, dietPattern: report.preferences?.dietPattern ?? null };
  const fingerprint = createHash("sha256").update(JSON.stringify(assumptions)).digest("hex");
  const prisma = database();

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM User WHERE id = ${userId} FOR UPDATE`;
    const previous = await tx.nutritionTarget.findFirst({
      where: { userId, effectiveDate: day, calculationVersion, ruleVersion: nutritionRuleVersion },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { assumptions: true },
    });
    const metadata = previous?.assumptions;
    if (metadata && typeof metadata === "object" && !Array.isArray(metadata) && metadata.fingerprint === fingerprint) return true;

    const nutrients = await tx.nutrient.findMany({
      where: { code: { in: entries.map(({ code }) => code) } },
      select: { id: true, code: true },
    });
    const known = new Map(nutrients.map((nutrient) => [nutrient.code, nutrient.id]));
    const amounts = entries.map((entry) => {
      const nutrientId = known.get(entry.code);
      if (!nutrientId) throw new Error("Required nutrient definition is unavailable");
      return { nutrientId, target: entry.target.toFixed(5), upperLimit: entry.limit, reference: entry.source };
    });
    await tx.nutritionTarget.create({
      data: {
        userId, effectiveDate: day, calculationVersion, ruleVersion: nutritionRuleVersion,
        assumptions: { ...assumptions, fingerprint }, amounts: { createMany: { data: amounts } },
      },
    });
    return true;
  });
}
