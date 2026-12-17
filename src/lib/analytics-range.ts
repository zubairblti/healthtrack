export type AnalyticsPeriod = "day" | "week" | "month";

const daysFor: Record<AnalyticsPeriod, number> = { day: 1, week: 7, month: 30 };
const startOfDay = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

export function analyticsRange(period: AnalyticsPeriod, ending: Date) {
  const days = daysFor[period];
  if (!days) throw new Error("Unsupported analytics period");
  const end = startOfDay(ending);
  return { start: new Date(end.getTime() - (days - 1) * 86_400_000), end, days };
}
