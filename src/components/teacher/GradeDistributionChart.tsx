import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface GradeDistributionChartProps {
  grades: number[];
}

const RANGES = [
  { label: "0–4", min: 0, max: 4 },
  { label: "4–8", min: 4, max: 8 },
  { label: "8–10", min: 8, max: 10 },
  { label: "10–12", min: 10, max: 12 },
  { label: "12–14", min: 12, max: 14 },
  { label: "14–16", min: 14, max: 16 },
  { label: "16–20", min: 16, max: 20 },
];

export default function GradeDistributionChart({ grades }: GradeDistributionChartProps) {
  const data = useMemo(() => {
    return RANGES.map(({ label, min, max }) => ({
      range: label,
      count: grades.filter(g =>
        max === 20 ? g >= min && g <= max : g >= min && g < max
      ).length,
      isPass: min >= 10,
    }));
  }, [grades]);

  if (grades.length === 0) return null;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">📊 Distribution des notes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
              <XAxis
                dataKey="range"
                tick={{ fontSize: 12 }}
                className="fill-muted-foreground"
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12 }}
                className="fill-muted-foreground"
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid hsl(var(--border))",
                  backgroundColor: "hsl(var(--background))",
                  color: "hsl(var(--foreground))",
                  fontSize: "12px",
                }}
                formatter={(value: number) => [`${value} élève${value > 1 ? "s" : ""}`, "Effectif"]}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={48}>
                {data.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={entry.isPass ? "hsl(var(--primary))" : "hsl(var(--destructive))"}
                    fillOpacity={0.8}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center justify-center gap-6 mt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-destructive/80" />
            <span>&lt; 10</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-primary/80" />
            <span>≥ 10</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
