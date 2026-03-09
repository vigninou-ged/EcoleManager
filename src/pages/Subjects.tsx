import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import DashboardLayout from "@/components/DashboardLayout";
import { useSubjects, useCreateSubject, useUpdateSubject, useDeleteSubject, useTeachers } from "@/hooks/useApi";
import { useTenantData } from "@/hooks/useTenantData";
import { toast } from "sonner";

export default function Subjects() {
  const { teachers: tenantTeachers, classes: tenantClasses } = useTenantData();
  const { data: subjects = [] } = useSubjects();
  const createSubject = useCreateSubject();
  const updateSubject = useUpdateSubject();
  const deleteSubject = useDeleteSubject();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [coefficient, setCoefficient] = useState("1");
  const [teacherId, setTeacherId] = useState("");
  const [className, setClassName] = useState("");

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCoefficient("1");
    setTeacherId("");
    setClassName("");
  };

  const openEdit = (s: typeof subjects[0]) => {
    setEditingId(s.id);
    setName(s.name);
    setCoefficient(String(s.coefficient));
    setTeacherId(s.teacher_id);
    setClassName(s.class_name);
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!name || !coefficient || !teacherId || !className) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    const data = { name, coefficient: parseInt(coefficient), teacher_id: teacherId, class_name: className };
    if (editingId) {
      updateSubject.mutate({ id: editingId, data }, { onSuccess: () => { setDialogOpen(false); resetForm(); } });
    } else {
      createSubject.mutate(data, { onSuccess: () => { setDialogOpen(false); resetForm(); } });
    }
  };

  const getTeacherName = (id: string) => tenantTeachers.find(t => t.id === id)?.name || "—";

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-header">Matières</h1>
            <p className="page-subtitle">Gestion des matières avec coefficients</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) resetForm(); }}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Ajouter matière</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingId ? "Modifier la matière" : "Ajouter une matière"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Nom</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="Mathématiques" />
                </div>
                <div>
                  <Label>Coefficient</Label>
                  <Input type="number" min={1} max={10} value={coefficient} onChange={e => setCoefficient(e.target.value)} />
                </div>
                <div>
                  <Label>Enseignant</Label>
                  <Select value={teacherId} onValueChange={setTeacherId}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      {tenantTeachers.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Classe</Label>
                  <Select value={className} onValueChange={setClassName}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      {tenantClasses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleSave} className="w-full" disabled={createSubject.isPending || updateSubject.isPending}>
                  {editingId ? "Modifier" : "Ajouter"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="glass-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Matière</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Coefficient</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Enseignant</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Classe</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucune matière</td></tr>
                ) : (
                  subjects.map(s => (
                    <tr key={s.id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-primary">{s.name[0]}</span>
                          </div>
                          <span className="font-medium text-foreground">{s.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs font-semibold">×{s.coefficient}</span>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground">{getTeacherName(s.teacher_id)}</td>
                      <td className="py-3 px-2 text-muted-foreground">{s.class_name}</td>
                      <td className="py-3 px-2">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => deleteSubject.mutate(s.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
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
  );
}
