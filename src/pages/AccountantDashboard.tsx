import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreditCard, TrendingUp, AlertTriangle, CheckCircle, DollarSign, FileText } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const mockPaymentStats = {
  totalExpected: 125000000,
  totalCollected: 87500000,
  totalRemaining: 37500000,
  overdueCount: 45,
  collectionRate: 70,
};

const monthlyData = [
  { month: "Oct", collected: 15000000, expected: 20000000 },
  { month: "Nov", collected: 18000000, expected: 20000000 },
  { month: "Déc", collected: 12000000, expected: 20000000 },
  { month: "Jan", collected: 16000000, expected: 20000000 },
  { month: "Fév", collected: 14500000, expected: 20000000 },
  { month: "Mar", collected: 12000000, expected: 25000000 },
];

const typeBreakdown = [
  { name: "Scolarité", value: 65, color: "hsl(var(--primary))" },
  { name: "Inscription", value: 15, color: "hsl(var(--chart-2))" },
  { name: "Transport", value: 12, color: "hsl(var(--chart-3))" },
  { name: "Cantine", value: 8, color: "hsl(var(--chart-4))" },
];

const recentTransactions = [
  { id: "1", student: "Aminata Diallo", class: "6ème A", type: "Scolarité", amount: 150000, date: "2025-03-05", status: "paid" as const },
  { id: "2", student: "Moussa Sow", class: "5ème B", type: "Transport", amount: 25000, date: "2025-03-04", status: "paid" as const },
  { id: "3", student: "Fatou Ndiaye", class: "4ème A", type: "Scolarité", amount: 75000, date: "2025-03-03", status: "partial" as const },
  { id: "4", student: "Ibrahim Bâ", class: "3ème A", type: "Cantine", amount: 0, date: "2025-03-01", status: "overdue" as const },
  { id: "5", student: "Awa Sy", class: "6ème B", type: "Inscription", amount: 50000, date: "2025-02-28", status: "paid" as const },
];

const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n) + " FCFA";

const statusBadge = (s: string) => {
  const map: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    paid: { label: "Payé", variant: "default" },
    partial: { label: "Partiel", variant: "secondary" },
    overdue: { label: "Impayé", variant: "destructive" },
    pending: { label: "En attente", variant: "outline" },
  };
  const { label, variant } = map[s] || map.pending;
  return <Badge variant={variant}>{label}</Badge>;
};

export default function AccountantDashboard() {
  const [period, setPeriod] = useState("2024-2025");

  return (
    <DashboardLayout role="accountant">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Tableau de bord — Comptabilité</h1>
            <p className="text-muted-foreground text-sm">Suivi financier de l'établissement</p>
          </div>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="2024-2025">2024-2025</SelectItem>
              <SelectItem value="2023-2024">2023-2024</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center"><DollarSign className="w-5 h-5 text-primary" /></div>
                <div>
                  <p className="text-xs text-muted-foreground">Total attendu</p>
                  <p className="text-lg font-bold text-foreground">{fmt(mockPaymentStats.totalExpected)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-chart-2/10 flex items-center justify-center"><CheckCircle className="w-5 h-5 text-chart-2" /></div>
                <div>
                  <p className="text-xs text-muted-foreground">Collecté</p>
                  <p className="text-lg font-bold text-foreground">{fmt(mockPaymentStats.totalCollected)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-chart-3/10 flex items-center justify-center"><TrendingUp className="w-5 h-5 text-chart-3" /></div>
                <div>
                  <p className="text-xs text-muted-foreground">Taux de recouvrement</p>
                  <p className="text-lg font-bold text-foreground">{mockPaymentStats.collectionRate}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center"><AlertTriangle className="w-5 h-5 text-destructive" /></div>
                <div>
                  <p className="text-xs text-muted-foreground">Impayés</p>
                  <p className="text-lg font-bold text-foreground">{mockPaymentStats.overdueCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-base">Recouvrements mensuels</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={v => `${(v / 1000000).toFixed(0)}M`} />
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Bar dataKey="expected" fill="hsl(var(--muted))" name="Attendu" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="collected" fill="hsl(var(--primary))" name="Collecté" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Répartition par type</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={typeBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name} ${value}%`}>
                    {typeBreakdown.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Recent transactions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Dernières transactions</CardTitle>
            <Button variant="outline" size="sm" className="gap-2"><FileText className="w-4 h-4" />Exporter</Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Élève</TableHead>
                  <TableHead>Classe</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentTransactions.map(t => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.student}</TableCell>
                    <TableCell>{t.class}</TableCell>
                    <TableCell>{t.type}</TableCell>
                    <TableCell>{fmt(t.amount)}</TableCell>
                    <TableCell>{t.date}</TableCell>
                    <TableCell>{statusBadge(t.status)}</TableCell>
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
