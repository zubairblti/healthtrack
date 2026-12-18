import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { currentUser } from "@/lib/auth/session";
import { healthAnalytics } from "@/lib/analytics";
import { database } from "@/lib/db";
import { privateHeaders, privatePdf } from "@/lib/private-response";
import { plannedVsConsumed } from "@/lib/nutrition/planned-comparison";

const titles = {
  progress: "Health progress",
  nutrition: "Nutrition summary",
  laboratory: "Verified laboratory results",
  lifestyle: "Fitness and lifestyle",
  daily: "Daily nutrition",
  weekly: "Weekly nutrition",
  monthly: "Monthly nutrition",
  planned: "Planned versus consumed nutrition",
} as const;

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const user = await currentUser();
  const headers = privateHeaders;
  if (!user) return new Response(null, { status: 401, headers });
  const { kind } = await params;
  if (!Object.hasOwn(titles, kind)) return new Response(null, { status: 404, headers });

  const title = titles[kind as keyof typeof titles];
  const pdf = new jsPDF({ orientation: "landscape" });
  pdf.text(title, 14, 18);
  pdf.setFontSize(10);
  pdf.text("Last 30 days (UTC) | Personal record summary", 14, 26);
  let columns: string[];
  let rows: string[][];
  if (kind === "planned") {
    const plan = await database().dietPlan.findFirst({ where: { userId: user.id, status: "ACTIVE" }, orderBy: { createdAt: "desc" }, select: { id: true, title: true } });
    const comparison = plan ? await plannedVsConsumed(user.id, plan.id) : null;
    columns = ["Nutrient", "Planned", "Consumed", "Adherence"];
    rows = comparison?.nutrients.map((item) => [item.code, item.planned.toFixed(1), item.consumed.toFixed(1), item.adherence == null ? "-" : `${Math.round(item.adherence * 100)}%`]) ?? [];
  } else if (kind === "laboratory") {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - 29);
    const results = await database().labTestResult.findMany({
      where: { report: { userId: user.id }, status: "VERIFIED", reportDate: { gte: since, lte: new Date() } },
      orderBy: [{ reportDate: "desc" }, { id: "asc" }],
      select: { reportDate: true, name: true, numericValue: true, qualitativeValue: true, unit: true, referenceText: true, lowerLimit: true, upperLimit: true },
    });
    columns = ["Date", "Test", "Result", "Unit", "Report reference"];
    rows = results.map((result) => [
      result.reportDate.toISOString().slice(0, 10), result.name,
      result.numericValue?.toString() ?? result.qualitativeValue ?? "-", result.unit ?? "-",
      result.referenceText ?? (result.lowerLimit || result.upperLimit ? `${result.lowerLimit ?? "-"} to ${result.upperLimit ?? "-"}` : "-"),
    ]);
  } else {
    const points = await healthAnalytics(user.id, kind === "daily" ? "day" : kind === "weekly" ? "week" : "month");
    const value = (amount: number | null | undefined) => amount == null ? "-" : amount.toFixed(1);
    if (kind === "progress") {
      columns = ["Date", "Weight (kg)", "Waist (cm)", "Hip (cm)", "Body fat (%)"];
      rows = points.filter((point) => point.weightKg !== null || Object.values(point.measurements).some((amount) => amount !== null))
        .map((point) => [point.date, value(point.weightKg), value(point.measurements.waistCm), value(point.measurements.hipCm), value(point.measurements.bodyFatPercent)]);
    } else if (kind === "nutrition" || kind === "daily" || kind === "weekly" || kind === "monthly") {
      columns = ["Date", "Energy (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)", "Recorded gaps"];
      rows = points.filter((point) => Object.keys(point.nutrients).length)
        .map((point) => [point.date, value(point.nutrients.energy), value(point.nutrients.protein), value(point.nutrients.carbohydrate), value(point.nutrients.fat), point.missingNutrients.join(", ") || "-"]);
    } else {
      columns = ["Date", "Water (mL)", "Sleep (hours)", "Workout sessions"];
      rows = points.filter((point) => point.waterMl || point.sleepHours !== null || point.workouts)
        .map((point) => [point.date, point.waterMl ? String(point.waterMl) : "-", value(point.sleepHours), String(point.workouts)]);
    }
  }

  if (rows.length) autoTable(pdf, { startY: 32, head: [columns], body: rows });
  else pdf.text("No records found for this period.", 14, 36);
  return privatePdf(pdf.output("arraybuffer"), `healthtrack-${kind}.pdf`);
}
