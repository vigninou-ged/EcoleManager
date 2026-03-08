import { useState, useMemo } from "react";
import { Megaphone, Plus, Filter, Calendar, Users as UsersIcon, GraduationCap, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import DashboardLayout from "@/components/DashboardLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { announcementsApi } from "@/api/announcementsApi";
import type { Announcement, UserRole } from "@/api/types";
import { toast } from "sonner";

type AnnouncementCategory = "reunion" | "vacances" | "examen" | "evenement" | "general";

const CATEGORY_CONFIG: Record<AnnouncementCategory, { label: string; icon: React.ElementType; color: string }> = {
  reunion: { label: "Réunion parents", icon: UsersIcon, color: "bg-primary/10 text-primary" },
  vacances: { label: "Vacances", icon: Calendar, color: "bg-green-500/10 text-green-600" },
  examen: { label: "Examen", icon: BookOpen, color: "bg-warning/10 text-warning" },
  evenement: { label: "Événement", icon: GraduationCap, color: "bg-violet-500/10 text-violet-600" },
  general: { label: "Général", icon: Megaphone, color: "bg-secondary text-secondary-foreground" },
};

const ROLE_LABELS: Record<UserRole, string> = {
  directeur: "Directeur",
  censeur: "Censeur",
  secretaire: "Secrétaire",
  comptable: "Comptable",
  enseignant: "Enseignants",
  parent: "Parents",
  eleve: "Élèves",
  superadmin: "Super Admin",
};

const extendedMockAnnouncements: (Announcement & { category: AnnouncementCategory })[] = [
  {
    id: "ann1", title: "Rentrée scolaire 2025-2026",
    content: "La rentrée scolaire est prévue le 1er septembre 2025. Tous les élèves sont attendus à 8h00. Les listes de fournitures sont disponibles au secrétariat.",
    author_id: "u1", author_name: "Directeur", created_at: "2025-08-25",
    target_roles: ["directeur", "enseignant", "parent", "eleve"], category: "general",
  },
  {
    id: "ann2", title: "Conseil de classe T1",
    content: "Les conseils de classe du premier trimestre auront lieu du 15 au 20 décembre 2025. Les délégués de parents sont invités à y participer.",
    author_id: "u1", author_name: "Directeur", created_at: "2025-12-01",
    target_roles: ["directeur", "enseignant", "parent"], category: "reunion",
  },
  {
    id: "ann3", title: "Journée portes ouvertes",
    content: "Journée portes ouvertes le samedi 15 mars 2026 de 9h à 16h. Venez découvrir nos installations et rencontrer l'équipe pédagogique.",
    author_id: "u1", author_name: "Directeur", created_at: "2026-02-15",
    target_roles: ["directeur", "enseignant", "parent", "eleve"], category: "evenement",
  },
  {
    id: "ann4", title: "Vacances de Noël",
    content: "Les vacances de Noël auront lieu du 20 décembre 2025 au 5 janvier 2026. Nous souhaitons de bonnes fêtes à tous !",
    author_id: "u1", author_name: "Directeur", created_at: "2025-12-10",
    target_roles: ["directeur", "enseignant", "parent", "eleve"], category: "vacances",
  },
  {
    id: "ann5", title: "Examens du T1",
    content: "Les examens de fin de trimestre 1 se dérouleront du 10 au 15 décembre 2025. Les horaires seront communiqués par les enseignants.",
    author_id: "u1", author_name: "Directeur", created_at: "2025-11-25",
    target_roles: ["enseignant", "eleve", "parent"], category: "examen",
  },
  {
    id: "ann6", title: "Réunion parents-professeurs",
    content: "Une réunion parents-professeurs aura lieu le 20 janvier 2026 à 17h30 dans la salle polyvalente.",
    author_id: "u1", author_name: "Directeur", created_at: "2026-01-10",
    target_roles: ["enseignant", "parent"], category: "reunion",
  },
  {
    id: "ann7", title: "Tournoi sportif inter-classes",
    content: "Le tournoi sportif inter-classes aura lieu le 25 février 2026. Les inscriptions sont ouvertes auprès du professeur d'EPS.",
    author_id: "t1", author_name: "M. Leclerc", created_at: "2026-02-01",
    target_roles: ["eleve", "enseignant"], category: "evenement",
  },
];

export default function Announcements() {
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState<AnnouncementCategory>("general");
  const [newTargetRoles, setNewTargetRoles] = useState<UserRole[]>(["directeur", "enseignant", "parent", "eleve"]);

  const queryClient = useQueryClient();

  const filtered = useMemo(() => {
    let result = extendedMockAnnouncements;
    if (categoryFilter !== "all") result = result.filter(a => a.category === categoryFilter);
    if (roleFilter !== "all") result = result.filter(a => a.target_roles.includes(roleFilter as UserRole));
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(a => a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q));
    }
    return result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [categoryFilter, roleFilter, search]);

  const toggleRole = (role: UserRole) => {
    setNewTargetRoles(prev =>
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    );
  };

  const handleCreate = () => {
    if (!newTitle || !newContent) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    toast.success("Annonce créée avec succès");
    setCreateOpen(false);
    setNewTitle(""); setNewContent("");
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    extendedMockAnnouncements.forEach(a => {
      counts[a.category] = (counts[a.category] || 0) + 1;
    });
    return counts;
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-header flex items-center gap-2">
              <Megaphone className="w-6 h-6" />
              Annonces
            </h1>
            <p className="page-subtitle">Communiqués et informations de l'école</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" /> Nouvelle annonce</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Créer une annonce</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Titre</Label>
                  <Input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Titre de l'annonce" />
                </div>
                <div>
                  <Label>Contenu</Label>
                  <Textarea value={newContent} onChange={e => setNewContent(e.target.value)} placeholder="Contenu de l'annonce..." rows={4} />
                </div>
                <div>
                  <Label>Catégorie</Label>
                  <Select value={newCategory} onValueChange={(v) => setNewCategory(v as AnnouncementCategory)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
                        <SelectItem key={key} value={key}>{config.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="mb-2 block">Visible par</Label>
                  <div className="flex flex-wrap gap-3">
                    {(["directeur", "enseignant", "parent", "eleve"] as UserRole[]).map(role => (
                      <label key={role} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={newTargetRoles.includes(role)}
                          onCheckedChange={() => toggleRole(role)}
                        />
                        {ROLE_LABELS[role]}
                      </label>
                    ))}
                  </div>
                </div>
                <Button onClick={handleCreate} className="w-full" disabled={!newTitle || !newContent}>
                  Publier l'annonce
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Category badges */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategoryFilter("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${categoryFilter === "all" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}
          >
            Toutes ({extendedMockAnnouncements.length})
          </button>
          {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
            <button
              key={key}
              onClick={() => setCategoryFilter(key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${categoryFilter === key ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}
            >
              {config.label} ({categoryCounts[key] || 0})
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <Input className="w-60" placeholder="Rechercher une annonce..." value={search} onChange={e => setSearch(e.target.value)} />
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-40">
              <Filter className="w-3.5 h-3.5 mr-1" />
              <SelectValue placeholder="Public cible" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les publics</SelectItem>
              <SelectItem value="directeur">Directeur</SelectItem>
              <SelectItem value="enseignant">Enseignants</SelectItem>
              <SelectItem value="parent">Parents</SelectItem>
              <SelectItem value="eleve">Élèves</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Announcements list */}
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Megaphone className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Aucune annonce trouvée</p>
            </div>
          ) : (
            filtered.map(a => {
              const catConfig = CATEGORY_CONFIG[a.category];
              const CatIcon = catConfig.icon;
              return (
                <div key={a.id} className="glass-card p-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${catConfig.color}`}>
                      <CatIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold text-foreground">{a.title}</h3>
                        <Badge variant="outline" className={`text-[10px] px-1.5 ${catConfig.color}`}>
                          {catConfig.label}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{a.content}</p>
                      <div className="flex items-center gap-3 mt-3 flex-wrap">
                        <span className="text-xs text-muted-foreground">{a.author_name}</span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleDateString("fr-FR")}</span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <div className="flex gap-1">
                          {a.target_roles.map(role => (
                            <Badge key={role} variant="secondary" className="text-[10px] px-1.5 py-0">
                              {ROLE_LABELS[role as UserRole] || role}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
