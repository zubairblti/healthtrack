type LabResult = { definitionId: string | null; name: string; status: string; numericValue: unknown; unit: string | null; reportDate: Date };

export function labSeriesId(result: Pick<LabResult, "definitionId" | "name">) {
  return result.definitionId ?? result.name.trim().toLowerCase();
}

export function groupLabSeries<T extends LabResult>(results: T[]) {
  return new Map(results.map((result) => [labSeriesId(result), result.definitionId ?? result.name]));
}

export function verifiedNumericSeries<T extends LabResult>(results: T[], series: string, unit?: string) {
  return results
    .filter((result) => labSeriesId(result) === series && result.status === "VERIFIED" && result.numericValue !== null && result.unit && (!unit || result.unit === unit))
    .toReversed()
    .map((result) => ({ date: result.reportDate.toISOString().slice(0, 10), value: Number(result.numericValue), unit: result.unit as string }));
}
