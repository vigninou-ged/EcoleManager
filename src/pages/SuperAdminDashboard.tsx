import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Building2, Users, GraduationCap, CreditCard, TrendingUp, AlertTriangle,
  Search, Eye, BarChart3
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts";
import { useSchool, type School } from "@/contexts/SchoolContext";

// Mock data — all schools overview
const schoolsData = [
  {
    id: "sch1", name: "Lycée Excellence", code: "LYC-EXC", city: "Dakar",
    students: 1247, teachers: 58, classes: 24, successRate: 82.3, avgGrade: 12.8,
    collectionRate: 78, overduePayments: 45, status: "active" as const,
  },
  {
    id: "sch2", name: "Collège Mariama Bâ", code: "COL-MBA", city: "Thiès",
    students: 865, teachers: 42, classes: 18, successRate: 76.1, avgGrade: 11.9,
    collectionRate: 65, overduePayments: 72, status: "active" as const,
  },
  {
    id: "sch3", name: "École Primaire Liberté", code: "EPR-LIB", city: "Saint-Louis",
    students: 534, teachers: 28, classes: 12, successRate: 89.5, avgGrade: 14.1,
    collectionRate: 92, overduePayments: 8, status: "active" as const,
  },
  {
    id: "sch4", name: "Lycée Blaise Diagne", code: "LYC-BLD", city: "Dakar",
    students: 1580, teachers: 72, classes: 30, successRate: 71.8, avgGrade: 11.2,
    collectionRate: 58, overduePayments: 120, status: "active" as const,
  },
  {
    id: "sch5", name: "CEM Aline Sitoé", code: "CEM-ALS", city: "Ziguinchor",
    students: 420, teachers: 22, classes: 10, successRate: 85.2, avgGrade: 13.5,
    collectionRate: 88, overduePayments: 15, status: "active" as const,
  },
];

const globalKPIs = {
  totalSchools: schoolsData.length,
  totalStudents: schoolsData.reduce((s, d) => s + d.students, 0),
  totalTeachers: schoolsData.reduce((s, d) => s + d.teachers, 0),
  avgSuccessRate: +(schoolsData.reduce((s, d) => s + d.successRate, 0) / schoolsData.length).toFixed(1),
  avgCollectionRate: +(schoolsData.reduce((s, d) => s + d.collectionRate, 0) / schoolsData.length).toFixed(1),
  totalOverdue: schoolsData.reduce((s, d) => s + d.overduePayments, 0),
};

const cityDistribution = [
  { name: "Dakar", value: 2, color: "hsl(var(--primary))" },
  { name: "Thiès", value: 1, color: "hsl(var(--chart-2))" },
  { name: "Saint-Louis", value: 1, color: "hsl(var(--chart-3))" },
  { name: "Ziguinchor", value: 1, color: "hsl(var(--chart-4))" },
];

const monthlyEnrollment = [
  { month: "Oct", students: 4200 },
  { month: "Nov", students: 4350 },
  { month: "Déc", students: 4400 },
  { month: "Jan", students: 4520 },
  { month: "Fév", students: 4580 },
  { month: "Mar", students: 4646 },
];

const successComparison = schoolsData.map(s => ({
  name: s.code,
  successRate: s.successRate,
  avgGrade: s.avgGrade,
}));

export default function SuperAdminDashboard() {
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const { setCurrentSchool } = useSchool();

  const cities = [...new Set(schoolsData.map(s => s.city))];
  const filtered = schoolsData.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) || s.code.toLowerCase().includes(search.toLowerCase());
    const matchCity = cityFilter === "all" || s.city === cityFilter;
    return matchSearch && matchCity;
  });

  const handleViewSchool = (school: typeof schoolsData[0]) => {
    const s: School = { id: school.id, name: school.name, code: school.code, city: school.city, directorName: "", directorTitle: "", contactEmail: "", contactPhone: "" };
    setCurrentSchool(s);
  };

  return (
    <DashboardLayout role="superadmin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Super Administration</h1>
          <p className="text-muted-foreground text-sm">Vue globale sur tous les établissements</p>
        </div>

        {/* Global KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: "Établissements", value: globalKPIs.totalSchools, icon: Building2, color: "text-primary" },
            { label: "Élèves total", value: globalKPIs.totalStudents.toLocaleString("fr-FR"), icon: Users, color: "text-chart-2" },
            { label: "Enseignants", value: globalKPIs.totalTeachers, icon: GraduationCap, color: "text-chart-3" },
            { label: "Réussite moy.", value: `${globalKPIs.avgSuccessRate}%`, icon: TrendingUp, color: "text-chart-4" },
            { label: "Recouvrement", value: `${globalKPIs.avgCollectionRate}%`, icon: CreditCard, color: "text-chart-5" },
            { label: "Impayés", value: globalKPIs.totalOverdue, icon: AlertTriangle, color: "text-destructive" },
          ].map((kpi, i) => (
            <Card key={i}>
              <CardContent className="p-4 text-center">
                <kpi.icon className={`w-5 h-5 mx-auto mb-1.5 ${kpi.color}`} />
                <p className="text-lg font-bold text-foreground">{kpi.value}</p>
                <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-base">Comparaison des établissements</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={successComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="successRate" fill="hsl(var(--primary))" name="Réussite %" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="avgGrade" fill="hsl(var(--chart-3))" name="Moy. /20" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Répartition géographique</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={cityDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name} (${value})`}>
                    {cityDistribution.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Évolution des effectifs</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={monthlyEnrollment}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip />
                <Line type="monotone" dataKey="students" stroke="hsl(var(--primary))" strokeWidth={2} name="Élèves" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Schools Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <CardTitle className="text-base">Tous les établissements</CardTitle>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Rechercher..." className="pl-8 w-48" value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <Select value={cityFilter} onValueChange={setCityFilter}>
                  <SelectTrigger className="w-36"><SelectValue placeholder="Ville" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes villes</SelectItem>
                    {cities.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Établissement</TableHead>
                  <TableHead>Ville</TableHead>
                  <TableHead className="text-center">Élèves</TableHead>
                  <TableHead className="text-center">Enseignants</TableHead>
                  <TableHead className="text-center">Réussite</TableHead>
                  <TableHead className="text-center">Recouvrement</TableHead>
                  <TableHead className="text-center">Impayés</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(s => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{s.name}</p>
                        <p className="text-xs text-muted-foreground">{s.code}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{s.city}</TableCell>
                    <TableCell className="text-center font-medium">{s.students}</TableCell>
                    <TableCell className="text-center">{s.teachers}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant={s.successRate >= 80 ? "default" : s.successRate >= 70 ? "secondary" : "destructive"}>
                        {s.successRate}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={s.collectionRate >= 80 ? "default" : s.collectionRate >= 60 ? "secondary" : "destructive"}>
                        {s.collectionRate}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center text-sm">{s.overduePayments}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">Actif</Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => handleViewSchool(s)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
