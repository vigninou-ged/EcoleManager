import { useState } from "react";
import { BookOpen, Search, FileDown, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { subjects } from "@/data/mockData";

const mockResources = [
  { id: "lib1", title: "Cours de Mathématiques - Chapitre 1", description: "Introduction aux équations du premier degré", subject: "Mathématiques", author: "M. Leclerc", date: "2025-09-15" },
  { id: "lib2", title: "Exercices de Français - Conjugaison", description: "Exercices sur les temps de l'indicatif", subject: "Français", author: "Mme Dubois", date: "2025-09-20" },
  { id: "lib3", title: "Fiche de Sciences - Le corps humain", description: "Les principaux organes et leurs fonctions", subject: "Sciences", author: "M. Petit", date: "2025-10-01" },
];

export default function Library() {
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const filtered = mockResources.filter(r => {
    const matchSearch = r.title.toLowerCase().includes(search.toLowerCase());
    const matchSubject = subjectFilter === "all" || r.subject === subjectFilter;
    return matchSearch && matchSubject;
  });

  return (
    <DashboardLayout role="admin">
      <div className="space-y-8">
        <div>
          <h1 className="page-header">Bibliothèque</h1>
          <p className="page-subtitle">Ressources pédagogiques</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={subjectFilter} onValueChange={setSubjectFilter}>
            <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Matière" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              {subjects.map(s => <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.length === 0 ? (
            <div className="col-span-full py-12 text-center text-muted-foreground">Aucune ressource trouvée</div>
          ) : (
            filtered.map(r => (
              <div key={r.id} className="glass-card p-6 flex flex-col">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <BookOpen className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground text-sm mb-1">{r.title}</h3>
                <p className="text-xs text-muted-foreground mb-3 flex-1">{r.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{r.subject} • {r.author}</span>
                  <span>{r.date}</span>
                </div>
                <Button variant="outline" size="sm" className="mt-3 w-full">
                  <FileDown className="w-3 h-3 mr-1" /> Télécharger
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
