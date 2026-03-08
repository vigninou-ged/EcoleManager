import { useState } from "react";
import { CalendarDays, Check, Archive, Plus } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAcademicYears, useCreateAcademicYear, useActivateAcademicYear, useArchiveAcademicYear } from "@/hooks/useAcademicApi";
import type { SchoolType } from "@/api/types/academic";

export default function AcademicYears() {
  const { data: years = [], isLoading } = useAcademicYears();
  const createYear = useCreateAcademicYear();
  const activateYear = useActivateAcademicYear();
  const archiveYear = useArchiveAcademicYear();

  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [schoolType, setSchoolType] = useState<SchoolType>("privee");

  const handleCreate = () => {
    if (!label) return;
    createYear.mutate({ label, school_type: schoolType }, {
      onSuccess: () => { setOpen(false); setLabel(""); },
    });
  };

  const activeYear = years.find(y => y.is_active);

  return (
    <DashboardLayout role="admin">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-header">Années Scolaires</h1>
            <p className="page-subtitle">Gestion des années scolaires et du système académique</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Nouvelle année</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Créer une année scolaire</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Année scolaire</Label>
                  <Input placeholder="2026-2027" value={label} onChange={e => setLabel(e.target.value)} />
                </div>
                <div>
                  <Label>Type d'école</Label>
                  <Select value={schoolType} onValueChange={v => setSchoolType(v as SchoolType)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="privee">Privée (Trimestres)</SelectItem>
                      <SelectItem value="publique">Publique (Semestres)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {schoolType === "privee" ? "Système trimestriel (3 trimestres)" : "Système semestriel (2 semestres)"}
                  </p>
                </div>
                <Button onClick={handleCreate} disabled={!label || createYear.isPending} className="w-full">Créer</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Active year summary */}
        {activeYear && (
          <div className="glass-card p-6 border-l-4 border-l-primary">
            <div className="flex items-center gap-3 mb-2">
              <CalendarDays className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-foreground">Année active : {activeYear.label}</h2>
              <Badge variant="default">Active</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Type : {activeYear.school_type === "privee" ? "École privée" : "École publique"} • 
              Système : {activeYear.system === "trimestre" ? "Trimestres" : "Semestres"}
            </p>
          </div>
        )}

        {/* Years list */}
        {isLoading ? (
          <p className="text-muted-foreground">Chargement...</p>
        ) : (
          <div className="space-y-3">
            {years.map(year => (
              <div key={year.id} className="glass-card p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <CalendarDays className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{year.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {year.school_type === "privee" ? "Privée" : "Publique"} • {year.system === "trimestre" ? "Trimestres" : "Semestres"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {year.is_active && <Badge variant="default">Active</Badge>}
                  {year.archived && <Badge variant="secondary">Archivée</Badge>}
                  {!year.is_active && !year.archived && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => activateYear.mutate(year.id)} disabled={activateYear.isPending}>
                        <Check className="w-3 h-3 mr-1" />Activer
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => archiveYear.mutate(year.id)} disabled={archiveYear.isPending}>
                        <Archive className="w-3 h-3 mr-1" />Archiver
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
