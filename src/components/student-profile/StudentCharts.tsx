import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface TermEvolutionPoint {
  trimestre: string;
  moyenne: number | null;
}

interface SubjectPerformancePoint {
  subject: string;
  interro: number;
  devoir: number;
  moyenne: number;
}

interface AbsencesByTermPoint {
  trimestre: string;
  absences: number;
}

interface Props {
  termEvolution: TermEvolutionPoint[];
  subjectPerformance: SubjectPerformancePoint[];
  absencesByTerm: AbsencesByTermPoint[];
}

export default function StudentCharts({ termEvolution, subjectPerformance, absencesByTerm }: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="glass-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Évolution des moyennes</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={termEvolution}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="trimestre" stroke="hsl(var(--muted-foreground))" />
            <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
            <Tooltip />
            <Line type="monotone" dataKey="moyenne" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))" }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="glass-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Performance par matière</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={subjectPerformance}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="subject" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
            <Tooltip />
            <Bar dataKey="interro" fill="hsl(var(--chart-1))" name="Interro" radius={[2, 2, 0, 0]} />
            <Bar dataKey="devoir" fill="hsl(var(--chart-2))" name="Devoir" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="glass-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Absences par trimestre</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={absencesByTerm}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="trimestre" stroke="hsl(var(--muted-foreground))" />
            <YAxis stroke="hsl(var(--muted-foreground))" />
            <Tooltip />
            <Bar dataKey="absences" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
