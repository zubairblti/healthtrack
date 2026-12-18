import { MeasurementTrend } from "@/components/measurement-trend";

export function WeightTrend({ history }: { history: { measuredAt: Date; weightKg: number }[] }) {
  return <MeasurementTrend unit="kg" points={history.map(({ measuredAt, weightKg }) => ({
    date: measuredAt.toISOString().slice(0, 10),
    value: weightKg,
  }))} />;
}
