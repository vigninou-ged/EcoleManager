import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, GraduationCap, TrendingUp, AlertTriangle, BookOpen, Award } from "lucide-react";
import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, RadarChart, PolarGrid, PolarAngleAxis, Radar, Legend,
} from "recharts";

const kpis = {
  totalStudents: 1247,
  totalTeachers: 58,
  successRate: 82.3,
  avgAbsence: 4.2,
  avgGrade: 12.8,
  topClass: "3ème A",
};

const classPerformance = [
  { class: "6ème A", avg: 13.2, success: 88 },
  { class: "6ème B", avg: 11.8, success: 75 },
  { class: "5ème A", avg: 14.1, success: 92 },
  { class: "5ème B", avg: 12.5, success: 80 },
  { class: "4ème A", avg: 11.2, success: 70 },
  { class: "3ème A", avg: 14.8, success: 95 },
  { class: "3ème B", avg: 12.0, success: 78 },
];

const termTrend = [
  { term: "Trim. 1", avg: 11.5, successRate: 72 },
  { term: "Trim. 2", avg: 12.8, successRate: 80 },
  { term: "Trim. 3", avg: 13.4, successRate: 85 },
];

const subjectRadar = [
  { subject: "Maths", avg: 12.5 },
  { subject: "Français", avg: 13.8 },
  { subject: "Physique", avg: 11.2 },
  { subject: "SVT", avg: 14.1 },
  { subject: "Histoire", avg: 13.0 },
  { subject: "Anglais", avg: 12.8 },
];

const alerts = [
  { id: "1", type: "warning", message: "45 paiements en retard ce mois-ci" },
  { id: "2", type: "info", message: "Délibérations du Trim. 2 en attente de validation" },
  { id: "3", type: "danger", message: "Taux d'absence élevé en 4ème A (8.5%)" },
];

export default function DirectorDashboard() {
  const [year, setYear] = useState("2024-2025");

  return (
    <DashboardLayout role="directeur">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Tableau de bord — Direction</h1>
            <p className="text-muted-foreground text-sm">Vue d'ensemble de l'établissement</p>
          </div>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="2024-2025">2024-2025</SelectItem>
              <SelectItem value="2023-2024">2023-2024</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {[
            { label: "Élèves", value: kpis.totalStudents, icon: Users, color: "primary" },
            { label: "Enseignants", value: kpis.totalTeachers, icon: BookOpen, color: "chart-2" },
            { label: "Taux de réussite", value: `${kpis.successRate}%`, icon: TrendingUp, color: "chart-3" },
            { label: "Moy. absences", value: `${kpis.avgAbsence}/élève`, icon: AlertTriangle, color: "destructive" },
            { label: "Moy. générale", value: `${kpis.avgGrade}/20`, icon: GraduationCap, color: "chart-4" },
            { label: "Meilleure classe", value: kpis.topClass, icon: Award, color: "chart-5" },
          ].map((kpi, i) => (
            <Card key={i}>
              <CardContent className="p-4 text-center">
                <kpi.icon className={`w-5 h-5 mx-auto mb-2 text-${kpi.color}`} />
                <p className="text-lg font-bold text-foreground">{kpi.value}</p>
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Alerts */}
        <Card>
          <CardHeader><CardTitle className="text-base">Alertes & Actions</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {alerts.map(a => (
              <div key={a.id} className="flex items-center gap-3 p-3 rounded-lg bg-accent/50">
                <Badge variant={a.type === "danger" ? "destructive" : a.type === "warning" ? "secondary" : "outline"}>
                  {a.type === "danger" ? "Urgent" : a.type === "warning" ? "Attention" : "Info"}
                </Badge>
                <span className="text-sm text-foreground">{a.message}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Performance par classe</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={classPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="class" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="avg" fill="hsl(var(--primary))" name="Moyenne" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Évolution trimestrielle</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={termTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="term" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="avg" stroke="hsl(var(--primary))" name="Moyenne" strokeWidth={2} />
                  <Line type="monotone" dataKey="successRate" stroke="hsl(var(--chart-2))" name="Réussite %" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Radar */}
        <Card>
          <CardHeader><CardTitle className="text-base">Moyennes par matière</CardTitle></CardHeader>
          <CardContent className="flex justify-center">
            <ResponsiveContainer width="100%" height={320}>
              <RadarChart data={subjectRadar}>
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis dataKey="subject" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Radar name="Moyenne" dataKey="avg" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
