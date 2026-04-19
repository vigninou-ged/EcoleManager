import { useState } from "react";
import { Link } from "react-router-dom";
import { Users, Plus, Search, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { useTenantData } from "@/hooks/useTenantData";
import { useTenant } from "@/contexts/TenantContext";
import { useAuth } from "@/contexts/AuthContext";

export default function Students() {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  
  // 🔒 Données filtrées par tenant (école courante uniquement)
  const { students, classes, absences, getStudentAverage } = useTenantData();
  const { withTenantProtection } = useTenant();
  const { user } = useAuth();
  const isTeacher = user?.role === "enseignant";

  const filtered = students.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
    const matchClass = classFilter === "all" || s.class === classFilter;
    return matchSearch && matchClass;
  });

  // Fonction renderComponent avec protection tenant
  const StudentsContent = withTenantProtection(() => (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-header">Élèves</h1>
            <p className="page-subtitle">Gestion complète des élèves</p>
          </div>
          {!isTeacher && <Button><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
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
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Nom</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Classe</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Parent</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Moyenne</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Absences</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">Aucun élève trouvé</td></tr>
                ) : (
                  filtered.map(s => (
                    <tr key={s.id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                      <td className="py-3 px-2 font-medium text-foreground">{s.name}</td>
                      <td className="py-3 px-2"><span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs font-medium">{s.class}</span></td>
                      <td className="py-3 px-2 text-muted-foreground">{s.parentName}</td>
                      <td className="py-3 px-2 font-medium text-foreground">{getStudentAverage(s.id)}/20</td>
                      <td className="py-3 px-2 text-muted-foreground">{absences.filter(a => a.studentId === s.id).length}</td>
                      <td className="py-3 px-2">
                        <Link to={`/students/${s.id}`}>
                          <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  ));

  return <StudentsContent />;
}
