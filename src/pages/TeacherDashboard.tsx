import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Eye, Plus, Search, AlertTriangle, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import DashboardLayout from "@/components/DashboardLayout";
import { students, classes, subjects, absences, evaluations } from "@/data/mockData";
import { useCreateEvaluation, useCreateAbsence } from "@/hooks/useApi";
import {
  computeSubjectAverages,
  computeGeneralAverage,
  generateEvalReport,
  type SubjectWithCoef,
} from "@/lib/academicEngine";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { toast } from "sonner";

export default function TeacherDashboard() {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [termFilter, setTermFilter] = useState("all");

  // Grade dialog state
  const [gradeDialogOpen, setGradeDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [gradeSubject, setGradeSubject] = useState("");
  const [gradeValue, setGradeValue] = useState("");
  const [gradeTerm, setGradeTerm] = useState("");
  const [gradeType, setGradeType] = useState<"interrogation" | "devoir">("interrogation");
  const [gradeDate, setGradeDate] = useState("");

  // Absence dialog state
  const [absenceDialogOpen, setAbsenceDialogOpen] = useState(false);
  const [absenceStudent, setAbsenceStudent] = useState("");
  const [absenceDate, setAbsenceDate] = useState("");
  const [absenceReason, setAbsenceReason] = useState("");

  // Report state
  const [reportSubject, setReportSubject] = useState(subjects[0]?.id || "");
  const [reportTerm, setReportTerm] = useState("1");
  const [reportType, setReportType] = useState<"interrogation" | "devoir">("interrogation");

  const createEval = useCreateEvaluation();
  const createAbsence = useCreateAbsence();

  const subjectsWithCoef: SubjectWithCoef[] = subjects.map(s => ({
    id: s.id, name: s.name, coefficient: s.coefficient,
  }));

  const term = termFilter !== "all" ? parseInt(termFilter) : undefined;

  const filteredStudents = students.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
    const matchClass = classFilter === "all" || s.class === classFilter;
    return matchSearch && matchClass;
  });

  const getAvg = (sid: string) =>
    computeGeneralAverage(computeSubjectAverages(evaluations as any, subjectsWithCoef, sid, term));

  // Eval report
  const report = useMemo(() => {
    const sub = subjects.find(s => s.id === reportSubject);
    if (!sub) return null;
    return generateEvalReport(evaluations as any, sub.name, sub.id, classFilter || "all", parseInt(reportTerm), reportType);
  }, [reportSubject, reportTerm, reportType, classFilter]);

  const handleAddGrade = () => {
    const val = parseFloat(gradeValue);
    if (!selectedStudent || !gradeSubject || !gradeTerm || !gradeDate) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    if (isNaN(val) || val < 0 || val > 20) {
      toast.error("La note doit être entre 0 et 20");
      return;
    }
    createEval.mutate(
      { student_id: selectedStudent, subject_id: gradeSubject, grade: val, date: gradeDate, type: gradeType, term: parseInt(gradeTerm) as 1 | 2 | 3 },
      { onSuccess: () => { setGradeDialogOpen(false); setGradeValue(""); setGradeDate(""); } }
    );
  };

  const handleAddAbsence = () => {
    if (!absenceStudent || !absenceDate) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }
    createAbsence.mutate(
      { student_id: absenceStudent, date: absenceDate, reason: absenceReason },
      { onSuccess: () => { setAbsenceDialogOpen(false); setAbsenceDate(""); setAbsenceReason(""); } }
    );
  };

  return (
    <DashboardLayout role="enseignant">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-header">Dashboard Enseignant</h1>
            <p className="page-subtitle">Gestion des élèves, notes et rapports</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={gradeDialogOpen} onOpenChange={setGradeDialogOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="w-4 h-4 mr-2" />Saisir une note</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Saisir une évaluation</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <Label>Type</Label>
                    <Select value={gradeType} onValueChange={v => setGradeType(v as any)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="interrogation">Interrogation</SelectItem>
                        <SelectItem value="devoir">Devoir</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Élève</Label>
                    <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                      <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                      <SelectContent>
                        {students.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Matière</Label>
                    <Select value={gradeSubject} onValueChange={setGradeSubject}>
                      <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                      <SelectContent>
                        {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Note (0-20)</Label>
                    <Input type="number" min={0} max={20} step={0.5} value={gradeValue} onChange={e => setGradeValue(e.target.value)} />
                  </div>
                  <div>
                    <Label>Date</Label>
                    <Input type="date" value={gradeDate} onChange={e => setGradeDate(e.target.value)} />
                  </div>
                  <div>
                    <Label>Trimestre</Label>
                    <Select value={gradeTerm} onValueChange={setGradeTerm}>
                      <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Trimestre 1</SelectItem>
                        <SelectItem value="2">Trimestre 2</SelectItem>
                        <SelectItem value="3">Trimestre 3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleAddGrade} className="w-full" disabled={createEval.isPending}>Enregistrer</Button>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={absenceDialogOpen} onOpenChange={setAbsenceDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline"><AlertTriangle className="w-4 h-4 mr-2" />Marquer absence</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Marquer une absence</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <Label>Élève</Label>
                    <Select value={absenceStudent} onValueChange={setAbsenceStudent}>
                      <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                      <SelectContent>
                        {students.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Date</Label>
                    <Input type="date" value={absenceDate} onChange={e => setAbsenceDate(e.target.value)} />
                  </div>
                  <div>
                    <Label>Motif</Label>
                    <Textarea value={absenceReason} onChange={e => setAbsenceReason(e.target.value)} placeholder="Motif de l'absence..." />
                  </div>
                  <Button onClick={handleAddAbsence} className="w-full" disabled={createAbsence.isPending}>Enregistrer</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Filters */}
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
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Trimestre" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="1">Trimestre 1</SelectItem>
              <SelectItem value="2">Trimestre 2</SelectItem>
              <SelectItem value="3">Trimestre 3</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Students table */}
        <div className="glass-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Nom</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Classe</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Moyenne pondérée</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Absences</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucun élève trouvé</td></tr>
                ) : (
                  filteredStudents.map(s => {
                    const avg = getAvg(s.id);
                    const absCount = absences.filter(a => a.studentId === s.id).length;
                    return (
                      <tr key={s.id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                        <td className="py-3 px-2 font-medium text-foreground">{s.name}</td>
                        <td className="py-3 px-2">
                          <span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs font-medium">{s.class}</span>
                        </td>
                        <td className="py-3 px-2 font-medium text-foreground">{avg}/20</td>
                        <td className="py-3 px-2 text-muted-foreground">{absCount}</td>
                        <td className="py-3 px-2">
                          <div className="flex gap-1">
                            <Link to={`/student/${s.id}`}>
                              <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
                            </Link>
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedStudent(s.id); setGradeDialogOpen(true); }}>
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Evaluation Report */}
        <div className="glass-card p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <BarChart3 className="w-4 h-4" /> Rapport d'évaluation
            </h3>
            <div className="flex gap-2 flex-wrap">
              <Select value={reportSubject} onValueChange={setReportSubject}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={reportType} onValueChange={v => setReportType(v as any)}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="interrogation">Interrogation</SelectItem>
                  <SelectItem value="devoir">Devoir</SelectItem>
                </SelectContent>
              </Select>
              <Select value={reportTerm} onValueChange={setReportTerm}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">T1</SelectItem>
                  <SelectItem value="2">T2</SelectItem>
                  <SelectItem value="3">T3</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {report && report.total_evaluations > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground">Moyenne classe</p>
                  <p className="text-lg font-bold text-foreground">{report.moyenne_classe}/20</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground">Meilleure note</p>
                  <p className="text-lg font-bold text-foreground">{report.meilleure_note}/20</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground">Plus faible</p>
                  <p className="text-lg font-bold text-foreground">{report.plus_faible_note}/20</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground">Total évaluations</p>
                  <p className="text-lg font-bold text-foreground">{report.total_evaluations}</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={report.distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="range" stroke="hsl(var(--muted-foreground))" />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" name="Élèves" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">Aucune évaluation pour ces critères</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
