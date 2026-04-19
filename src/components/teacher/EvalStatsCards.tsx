import { TrendingUp, TrendingDown, Target, Award, AlertTriangle, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface EvalStatsProps {
  grades: number[];
  studentNames?: Map<string, string>; // student_id -> name
  studentGrades?: Map<string, number[]>; // student_id -> grades[]
}

export default function EvalStatsCards({ grades, studentNames, studentGrades }: EvalStatsProps) {
  if (grades.length === 0) return null;

  const above10 = grades.filter(g => g >= 10).length;
  const below10 = grades.filter(g => g < 10).length;
  const highest = Math.max(...grades);
  const lowest = Math.min(...grades);
  const average = Math.round((grades.reduce((s, g) => s + g, 0) / grades.length) * 100) / 100;
  const successRate = Math.round((above10 / grades.length) * 100);

  // Find student with lowest average
  let weakestStudent = "—";
  if (studentNames && studentGrades) {
    let lowestAvg = Infinity;
    studentGrades.forEach((sg, sid) => {
      if (sg.length === 0) return;
      const avg = sg.reduce((s, g) => s + g, 0) / sg.length;
      if (avg < lowestAvg) {
        lowestAvg = avg;
        weakestStudent = studentNames.get(sid) || "—";
      }
    });
  }

  const stats = [
    {
      label: "Note la plus élevée",
      value: `${highest}/20`,
      icon: TrendingUp,
      color: "text-green-600 dark:text-green-400",
      bg: "bg-green-500/10",
    },
    {
      label: "Note la plus faible",
      value: `${lowest}/20`,
      icon: TrendingDown,
      color: "text-red-600 dark:text-red-400",
      bg: "bg-red-500/10",
    },
    {
      label: "Moyenne classe",
      value: `${average}/20`,
      icon: Target,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Taux de réussite",
      value: `${successRate}%`,
      icon: Award,
      color: successRate >= 50 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400",
      bg: successRate >= 50 ? "bg-green-500/10" : "bg-red-500/10",
    },
    {
      label: "Notes ≥ 10",
      value: `${above10}`,
      icon: Users,
      color: "text-green-600 dark:text-green-400",
      bg: "bg-green-500/10",
    },
    {
      label: "Notes < 10",
      value: `${below10}`,
      icon: AlertTriangle,
      color: "text-red-600 dark:text-red-400",
      bg: "bg-red-500/10",
    },
  ];

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-foreground text-base">📊 Statistiques de la classe</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((s) => (
          <Card key={s.label} className="border-border/50">
            <CardContent className="p-4 text-center">
              <div className={`h-10 w-10 rounded-lg ${s.bg} flex items-center justify-center mx-auto mb-2`}>
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-[11px] text-muted-foreground mt-1 leading-tight">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      {weakestStudent !== "—" && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm">
          <span className="text-muted-foreground">Élève avec la moyenne la plus faible :</span>{" "}
          <span className="font-semibold text-foreground">{weakestStudent}</span>
        </div>
      )}
    </div>
  );
}
