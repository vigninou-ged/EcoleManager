import { useState, useMemo } from "react";
import { Plus, Lock, Upload, FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import DashboardLayout from "@/components/DashboardLayout";
import { useEvaluations, useCreateEvaluation, useSubjects } from "@/hooks/useApi";
import { useEvaluationDocs, useUploadEvaluationDoc, useDeleteEvaluationDoc } from "@/hooks/useApi";
import { useTenantData } from "@/hooks/useTenantData";
import { isGradeLocked, getLockMessage, computeAverage } from "@/lib/academicEngine";
import { toast } from "sonner";

interface InterrogationsProps {
  evalType: "interrogation" | "devoir";
}

export default function EvaluationsPage({ evalType = "interrogation" }: InterrogationsProps) {
  const { students, classes, subjects: tenantSubjects } = useTenantData();
  const isInterro = evalType === "interrogation";
  const title = isInterro ? "Notes d'interrogation" : "Notes de devoir";

  const [classFilter, setClassFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [termFilter, setTermFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [docDialogOpen, setDocDialogOpen] = useState(false);
  const [selectedEvalId, setSelectedEvalId] = useState("");

  // Form state
  const [studentId, setStudentId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [gradeValue, setGradeValue] = useState("");
  const [dateValue, setDateValue] = useState("");
  const [termValue, setTermValue] = useState("");

  // Upload form state
  const [docFileName, setDocFileName] = useState("");
  const [docFileType, setDocFileType] = useState<"epreuve" | "correction">("epreuve");

  const { data: evaluations = [] } = useEvaluations({ type: evalType, subject_id: subjectFilter, term: termFilter });
  const { data: apiSubjects = [] } = useSubjects();
  const createEval = useCreateEvaluation();

  // Documents for selected evaluation
  const { data: evalDocs = [] } = useEvaluationDocs(selectedEvalId);
  const uploadDoc = useUploadEvaluationDoc();
  const deleteDoc = useDeleteEvaluationDoc();

  // Filter by class
  const classStudentIds = useMemo(() => {
    if (classFilter === "all") return students.map(s => s.id);
    return students.filter(s => s.class === classFilter).map(s => s.id);
  }, [classFilter, students]);

  const filtered = useMemo(() =>
    evaluations.filter(e => classStudentIds.includes(e.student_id)),
    [evaluations, classStudentIds]
  );

  // Group by student for averages
  const studentAverages = useMemo(() => {
    const map = new Map<string, number[]>();
    filtered.forEach(e => {
      if (!map.has(e.student_id)) map.set(e.student_id, []);
      map.get(e.student_id)!.push(e.grade);
    });
    return Array.from(map.entries()).map(([sid, grades]) => ({
      student_id: sid,
      student_name: students.find(s => s.id === sid)?.name || "—",
      moyenne: computeAverage(grades),
    }));
  }, [filtered, students]);

  const handleCreate = () => {
    const val = parseFloat(gradeValue);
    if (!studentId || !subjectId || !termValue || !dateValue) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    if (isNaN(val) || val < 0 || val > 20) {
      toast.error("La note doit être entre 0 et 20");
      return;
    }
    createEval.mutate(
      { student_id: studentId, subject_id: subjectId, grade: val, date: dateValue, type: evalType, term: parseInt(termValue) as 1 | 2 | 3 },
      { onSuccess: () => { setDialogOpen(false); setGradeValue(""); setDateValue(""); } }
    );
  };

  const handleUploadDoc = () => {
    if (!docFileName) {
      toast.error("Veuillez saisir un nom de fichier");
      return;
    }
    uploadDoc.mutate(
      { evaluation_id: selectedEvalId, file_name: docFileName, file_url: "#", file_type: docFileType },
      { onSuccess: () => { setDocFileName(""); toast.success("Document uploadé avec succès"); } }
    );
  };

  const openDocDialog = (evalId: string) => {
    setSelectedEvalId(evalId);
    setDocDialogOpen(true);
  };

  const getStudentName = (id: string) => students.find(s => s.id === id)?.name || "—";
  const getSubjectName = (id: string) => tenantSubjects.find(s => s.id === id)?.name || "—";

  return (
    <DashboardLayout role="enseignant">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-header">{title}</h1>
            <p className="page-subtitle">Saisie et consultation des {isInterro ? "interrogations" : "devoirs"}</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />{isInterro ? "Ajouter interrogation" : "Ajouter devoir"}</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{isInterro ? "Nouvelle interrogation" : "Nouveau devoir"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Classe</Label>
                  <Select value={classFilter} onValueChange={setClassFilter}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Toutes</SelectItem>
                      {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Matière</Label>
                  <Select value={subjectId} onValueChange={setSubjectId}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      {tenantSubjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Élève</Label>
                  <Select value={studentId} onValueChange={setStudentId}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      {students.filter(s => classFilter === "all" || s.class === classFilter).map(s =>
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Note (0-20)</Label>
                  <Input type="number" min={0} max={20} step={0.5} value={gradeValue} onChange={e => setGradeValue(e.target.value)} />
                </div>
                <div>
                  <Label>Date</Label>
                  <Input type="date" value={dateValue} onChange={e => setDateValue(e.target.value)} />
                </div>
                <div>
                  <Label>Trimestre</Label>
                  <Select value={termValue} onValueChange={setTermValue}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Trimestre 1</SelectItem>
                      <SelectItem value="2">Trimestre 2</SelectItem>
                      <SelectItem value="3">Trimestre 3</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleCreate} className="w-full" disabled={createEval.isPending}>Enregistrer</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Classe" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={subjectFilter} onValueChange={setSubjectFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Matière" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              {tenantSubjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Trimestre" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="1">Trimestre 1</SelectItem>
              <SelectItem value="2">Trimestre 2</SelectItem>
              <SelectItem value="3">Trimestre 3</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Evaluations table */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">{isInterro ? "Interrogations" : "Devoirs"}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Élève</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Matière</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Note</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Date</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Trimestre</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Statut</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Documents</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">Aucune évaluation</td></tr>
                ) : (
                  filtered.map(e => {
                    const locked = isGradeLocked(e.created_at);
                    return (
                      <tr key={e.id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                        <td className="py-3 px-2 font-medium text-foreground">{getStudentName(e.student_id)}</td>
                        <td className="py-3 px-2 text-muted-foreground">{getSubjectName(e.subject_id)}</td>
                        <td className="py-3 px-2 font-semibold text-foreground">{e.grade}/20</td>
                        <td className="py-3 px-2 text-muted-foreground">{e.date}</td>
                        <td className="py-3 px-2"><span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs">T{e.term}</span></td>
                        <td className="py-3 px-2">
                          {locked ? (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" title={getLockMessage()}>
                              <Lock className="w-3 h-3" /> Verrouillée
                            </span>
                          ) : (
                            <span className="text-xs text-green-600">Modifiable</span>
                          )}
                        </td>
                        <td className="py-3 px-2">
                          <Button variant="ghost" size="sm" onClick={() => openDocDialog(e.id)}>
                            <Upload className="w-3 h-3 mr-1" />
                            Documents
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Average summary */}
        {studentAverages.length > 0 && (
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Moyennes {isInterro ? "d'interrogation" : "de devoir"} par élève</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {studentAverages.map(sa => (
                <div key={sa.student_id} className="p-3 rounded-lg bg-secondary/50 flex justify-between items-center">
                  <span className="text-sm font-medium text-foreground">{sa.student_name}</span>
                  <span className="text-sm font-bold text-primary">{sa.moyenne}/20</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Document upload dialog */}
        <Dialog open={docDialogOpen} onOpenChange={setDocDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Documents de l'évaluation
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              {/* Existing documents */}
              {evalDocs.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Documents existants</Label>
                  {evalDocs.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-2 rounded-lg bg-secondary/50">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{doc.file_name}</p>
                          <p className="text-xs text-muted-foreground">
                            <Badge variant="outline" className="text-[10px] mr-1">
                              {doc.file_type === "epreuve" ? "Épreuve" : "Correction"}
                            </Badge>
                            par {doc.uploaded_by}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => deleteDoc.mutate(doc.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload new */}
              <div className="border-t border-border pt-4 space-y-3">
                <Label className="text-xs text-muted-foreground">Ajouter un document</Label>
                <div>
                  <Label>Type de document</Label>
                  <Select value={docFileType} onValueChange={(v) => setDocFileType(v as "epreuve" | "correction")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="epreuve">Épreuve</SelectItem>
                      <SelectItem value="correction">Correction</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Nom du fichier</Label>
                  <Input value={docFileName} onChange={e => setDocFileName(e.target.value)} placeholder="Ex: Devoir_Maths_T1.pdf" />
                </div>
                <Button onClick={handleUploadDoc} className="w-full" disabled={uploadDoc.isPending}>
                  <Upload className="w-4 h-4 mr-2" />
                  Uploader le document
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
