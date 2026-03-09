import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { useTenantData } from "@/hooks/useTenantData";

export default function Grades() {
  const { grades, students, subjects } = useTenantData();
  const [search, setSearch] = useState("");
  const [termFilter, setTermFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const getSubjectName = (subjectId: string) => subjects.find(s => s.id === subjectId)?.name || "Inconnu";

  const filtered = grades.filter(g => {
    const student = students.find(s => s.id === g.studentId);
    const matchSearch = !search || (student?.name.toLowerCase().includes(search.toLowerCase()));
    const matchTerm = termFilter === "all" || g.term === parseInt(termFilter);
    const matchSubject = subjectFilter === "all" || g.subjectId === subjectFilter;
    return matchSearch && matchTerm && matchSubject;
  });

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="page-header">Notes</h1>
          <p className="page-subtitle">Toutes les notes saisies</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Rechercher élève..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Trimestre" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="1">T1</SelectItem>
              <SelectItem value="2">T2</SelectItem>
              <SelectItem value="3">T3</SelectItem>
            </SelectContent>
          </Select>
          <Select value={subjectFilter} onValueChange={setSubjectFilter}>
            <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Matière" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="glass-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Élève</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Matière</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Note</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Trimestre</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucune note</td></tr>
                ) : (
                  filtered.map(g => (
                    <tr key={g.id} className="border-b border-border/50">
                      <td className="py-3 px-2 font-medium text-foreground">{students.find(s => s.id === g.studentId)?.name}</td>
                      <td className="py-3 px-2 text-muted-foreground">{getSubjectName(g.subjectId)}</td>
                      <td className="py-3 px-2 font-semibold text-foreground">{g.grade}/20</td>
                      <td className="py-3 px-2"><span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs">T{g.term}</span></td>
                      <td className="py-3 px-2 text-muted-foreground">{g.createdAt}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
