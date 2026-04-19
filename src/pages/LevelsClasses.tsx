import { useState } from "react";
import { Plus, Trash2, Users, GraduationCap, ChevronDown, ChevronRight } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLevels, useCreateLevel, useDeleteLevel, useClassRooms, useCreateClassRoom, useDeleteClassRoom } from "@/hooks/useAcademicApi";
import { useTenantData } from "@/hooks/useTenantData";

export default function LevelsClasses() {
  // 🔒 Données strictement filtrées par tenant (école courante)
  const { students, teachers } = useTenantData();
  const { data: levels = [] } = useLevels();
  const { data: classRooms = [] } = useClassRooms();
  const createLevel = useCreateLevel();
  const deleteLevel = useDeleteLevel();
  const createClass = useCreateClassRoom();
  const deleteClass = useDeleteClassRoom();

  const [expandedLevel, setExpandedLevel] = useState<string | null>(null);
  const [newLevelName, setNewLevelName] = useState("");
  const [levelDialogOpen, setLevelDialogOpen] = useState(false);
  const [classDialogOpen, setClassDialogOpen] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [selectedLevelId, setSelectedLevelId] = useState("");

  const handleCreateLevel = () => {
    if (!newLevelName) return;
    createLevel.mutate({ name: newLevelName, order: levels.length + 1 }, {
      onSuccess: () => { setLevelDialogOpen(false); setNewLevelName(""); },
    });
  };

  const handleCreateClass = () => {
    if (!newClassName || !selectedLevelId) return;
    createClass.mutate({ name: newClassName, level_id: selectedLevelId }, {
      onSuccess: () => { setClassDialogOpen(false); setNewClassName(""); setSelectedLevelId(""); },
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="page-header">Niveaux & Classes</h1>
            <p className="page-subtitle">Hiérarchie académique : Niveau → Classe → Élèves</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={levelDialogOpen} onOpenChange={setLevelDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline"><Plus className="w-4 h-4 mr-2" />Niveau</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Créer un niveau</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Nom du niveau</Label>
                    <Input placeholder="ex: 3ème" value={newLevelName} onChange={e => setNewLevelName(e.target.value)} />
                  </div>
                  <Button onClick={handleCreateLevel} disabled={!newLevelName} className="w-full">Créer</Button>
                </div>
              </DialogContent>
            </Dialog>
            <Dialog open={classDialogOpen} onOpenChange={setClassDialogOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="w-4 h-4 mr-2" />Classe</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Créer une classe</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Niveau</Label>
                    <Select value={selectedLevelId} onValueChange={setSelectedLevelId}>
                      <SelectTrigger><SelectValue placeholder="Choisir un niveau" /></SelectTrigger>
                      <SelectContent>
                        {levels.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Nom de la classe</Label>
                    <Input placeholder="ex: 6ème C" value={newClassName} onChange={e => setNewClassName(e.target.value)} />
                  </div>
                  <Button onClick={handleCreateClass} disabled={!newClassName || !selectedLevelId} className="w-full">Créer</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Levels + Classes tree */}
        <div className="space-y-3">
          {levels.map(level => {
            const levelClasses = classRooms.filter(c => c.level_id === level.id);
            const isExpanded = expandedLevel === level.id;
            const totalStudents = levelClasses.reduce((acc, c) => acc + c.student_ids.length, 0);

            return (
              <div key={level.id} className="glass-card overflow-hidden">
                <div
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-accent/50 transition-colors"
                  onClick={() => setExpandedLevel(isExpanded ? null : level.id)}
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                    <GraduationCap className="w-5 h-5 text-primary" />
                    <span className="font-semibold text-foreground">{level.name}</span>
                    <Badge variant="secondary">{levelClasses.length} classes</Badge>
                    <Badge variant="outline">{totalStudents} élèves</Badge>
                  </div>
                  <Button variant="ghost" size="icon" onClick={e => { e.stopPropagation(); deleteLevel.mutate(level.id); }}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>

                {isExpanded && (
                  <div className="border-t border-border px-4 pb-4">
                    {levelClasses.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-3">Aucune classe dans ce niveau</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3">
                        {levelClasses.map(cl => {
                          const classStudents = students.filter(s => cl.student_ids.includes(s.id));
                          const classTeachers = teachers.filter(t => cl.teacher_ids.includes(t.id));
                          return (
                            <div key={cl.id} className="border border-border rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <h4 className="font-medium text-foreground">{cl.name}</h4>
                                <Button variant="ghost" size="icon" onClick={() => deleteClass.mutate(cl.id)}>
                                  <Trash2 className="w-3 h-3 text-destructive" />
                                </Button>
                              </div>
                              <div className="space-y-2 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Élèves ({classStudents.length}) : </span>
                                  <span className="text-foreground">{classStudents.map(s => s.name).join(", ") || "—"}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Enseignants ({classTeachers.length}) : </span>
                                  <span className="text-foreground">{classTeachers.map(t => t.name).join(", ") || "—"}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}
