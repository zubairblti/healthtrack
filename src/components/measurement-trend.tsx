"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export function MeasurementTrend({ points, unit, target }: { points: { date: string; value: number }[]; unit: string; target?: number }) {
  return (
    <ChartContainer config={{ value: { label: unit, color: "#08765f" } }} className="h-56 w-full">
      <LineChart accessibilityLayer data={points} margin={{ top: 12, right: 12, bottom: 6, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={30} />
        <YAxis width={46} domain={["auto", "auto"]} />
        <ChartTooltip content={<ChartTooltipContent />} />
        {target !== undefined && <ReferenceLine y={target} ifOverflow="extendDomain" stroke="#a05f16" strokeDasharray="4 4" label="Target" />}
        <Line dataKey="value" type="linear" stroke="var(--color-value)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
      </LineChart>
    </ChartContainer>
  );
}
