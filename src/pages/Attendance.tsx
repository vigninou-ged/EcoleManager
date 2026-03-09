import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { useTenantData } from "@/hooks/useTenantData";

export default function Attendance() {
  const { absences, students, classes } = useTenantData();
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");

  const filtered = absences.filter(a => {
    const student = students.find(s => s.id === a.studentId);
    const matchSearch = !search || (student?.name.toLowerCase().includes(search.toLowerCase()));
    const matchClass = classFilter === "all" || student?.class === classFilter;
    return matchSearch && matchClass;
  });

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="page-header">Absences</h1>
          <p className="page-subtitle">Suivi des absences</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Rechercher élève..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="Classe" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="glass-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Élève</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Classe</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Date</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Motif</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">Aucune absence</td></tr>
                ) : (
                  filtered.map(a => {
                    const student = students.find(s => s.id === a.studentId);
                    return (
                      <tr key={a.id} className="border-b border-border/50">
                        <td className="py-3 px-2 font-medium text-foreground">{student?.name}</td>
                        <td className="py-3 px-2"><span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs font-medium">{student?.class}</span></td>
                        <td className="py-3 px-2 text-foreground">{a.date}</td>
                        <td className="py-3 px-2 text-muted-foreground">{a.reason}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
