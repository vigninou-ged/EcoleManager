import { useState, useMemo } from "react";
import { ArrowLeft, BookOpen, Users, BarChart3, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import DashboardLayout from "@/components/DashboardLayout";
import TeacherClassCard from "@/components/teacher/TeacherClassCard";
import ClassGradeTable from "@/components/teacher/ClassGradeTable";
import EvalStatsCards from "@/components/teacher/EvalStatsCards";
import GradeDistributionChart from "@/components/teacher/GradeDistributionChart";
import { useTenantData } from "@/hooks/useTenantData";
import { useAuth } from "@/contexts/AuthContext";
import { useCreateEvaluation, useCreateAbsence } from "@/hooks/useApi";
import { toast } from "sonner";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { students, teachers, subjects, evaluations, classes } = useTenantData();
  const createEval = useCreateEvaluation();
  const createAbsence = useCreateAbsence();

  // Identify the connected teacher (match by user email or fallback to first teacher)
  const currentTeacher = useMemo(() => {
    if (user?.email) {
      const match = teachers.find(t => t.email === user.email);
      if (match) return match;
    }
    // Fallback: first teacher in tenant data
    return teachers[0] || null;
  }, [user, teachers]);

  const teacherSubject = currentTeacher?.subject || "";
  const teacherClasses = currentTeacher?.classes || [];

  // Find the subject object for this teacher
  const teacherSubjectObj = useMemo(
    () => subjects.find(s => s.name === teacherSubject),
    [subjects, teacherSubject]
  );

  // State
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [termFilter, setTermFilter] = useState("all");

  // Absence dialog
  const [absenceDialogOpen, setAbsenceDialogOpen] = useState(false);
  const [absenceStudent, setAbsenceStudent] = useState("");
  const [absenceDate, setAbsenceDate] = useState("");
  const [absenceReason, setAbsenceReason] = useState("");

  // Students of selected class (restricted to teacher's classes)
  const classStudents = useMemo(() => {
    if (!selectedClass) return [];
    return students.filter(s => s.class === selectedClass);
  }, [selectedClass, students]);

  // Evaluations for this teacher's subject + selected class
  const classEvaluations = useMemo(() => {
    if (!selectedClass || !teacherSubjectObj) return [];
    const classStudentIds = classStudents.map(s => s.id);
    let evals = evaluations.filter(
      e => classStudentIds.includes(e.student_id) && e.subject_id === teacherSubjectObj.id
    );
    if (termFilter !== "all") {
      evals = evals.filter(e => e.term === parseInt(termFilter));
    }
    return evals;
  }, [selectedClass, teacherSubjectObj, classStudents, evaluations, termFilter]);

  // Stats data
  const allGrades = useMemo(() => classEvaluations.map(e => e.grade), [classEvaluations]);

  const studentNamesMap = useMemo(() => {
    const map = new Map<string, string>();
    classStudents.forEach(s => map.set(s.id, s.name));
    return map;
  }, [classStudents]);

  const studentGradesMap = useMemo(() => {
    const map = new Map<string, number[]>();
    classStudents.forEach(s => map.set(s.id, []));
    classEvaluations.forEach(e => {
      map.get(e.student_id)?.push(e.grade);
    });
    return map;
  }, [classStudents, classEvaluations]);

  // Class student counts
  const classCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    teacherClasses.forEach(c => {
      counts[c] = students.filter(s => s.class === c).length;
    });
    return counts;
  }, [teacherClasses, students]);

  const handleAddGrade = (studentId: string, grade: number, type: "interrogation" | "devoir" | "examen", date: string, term: 1 | 2 | 3) => {
    if (!teacherSubjectObj) {
      toast.error("Matière non trouvée");
      return;
    }
    // Map "examen" to "devoir" for API compatibility (backend supports interrogation/devoir)
    const apiType = type === "examen" ? "devoir" : type;
    createEval.mutate({
      student_id: studentId,
      subject_id: teacherSubjectObj.id,
      grade,
      date,
      type: apiType as "interrogation" | "devoir",
      term,
    });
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

  if (!currentTeacher) {
    return (
      <DashboardLayout role="enseignant">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Aucun profil enseignant trouvé.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="enseignant">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            {selectedClass ? (
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={() => setSelectedClass(null)}>
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <div>
                  <h1 className="page-header">{selectedClass}</h1>
                  <p className="page-subtitle">{teacherSubject} — {currentTeacher.name}</p>
                </div>
              </div>
            ) : (
              <div>
                <h1 className="page-header">Dashboard Enseignant</h1>
                <p className="page-subtitle">
                  {currentTeacher.name} — {teacherSubject} — {teacherClasses.length} classe{teacherClasses.length > 1 ? "s" : ""}
                </p>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            {selectedClass && (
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
                          {classStudents.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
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
            )}
          </div>
        </div>

        {/* ─── CLASS LIST VIEW ─── */}
        {!selectedClass && (
          <div className="space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="glass-card p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{teacherClasses.length}</p>
                  <p className="text-sm text-muted-foreground">Classes attribuées</p>
                </div>
              </div>
              <div className="glass-card p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {Object.values(classCounts).reduce((s, c) => s + c, 0)}
                  </p>
                  <p className="text-sm text-muted-foreground">Élèves total</p>
                </div>
              </div>
              <div className="glass-card p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{teacherSubject}</p>
                  <p className="text-sm text-muted-foreground">Matière enseignée</p>
                </div>
              </div>
            </div>

            {/* Class cards */}
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-3">Mes classes</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teacherClasses.map(c => (
                  <TeacherClassCard
                    key={c}
                    className={c}
                    studentCount={classCounts[c] || 0}
                    subjectName={teacherSubject}
                    onClick={() => setSelectedClass(c)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ─── CLASS DETAIL VIEW ─── */}
        {selectedClass && (
          <div className="space-y-6">
            {/* Term filter */}
            <div className="flex gap-2">
              <Select value={termFilter} onValueChange={setTermFilter}>
                <SelectTrigger className="w-40"><SelectValue placeholder="Trimestre" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les trimestres</SelectItem>
                  <SelectItem value="1">Trimestre 1</SelectItem>
                  <SelectItem value="2">Trimestre 2</SelectItem>
                  <SelectItem value="3">Trimestre 3</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Grade table */}
            <div className="glass-card p-6">
              <ClassGradeTable
                students={classStudents.map(s => ({ id: s.id, name: s.name }))}
                evaluations={classEvaluations}
                subjectId={teacherSubjectObj?.id || ""}
                subjectName={teacherSubject}
                onAddGrade={handleAddGrade}
                isPending={createEval.isPending}
              />
            </div>

            {/* Statistics */}
            <div className="glass-card p-6">
              <EvalStatsCards
                grades={allGrades}
                studentNames={studentNamesMap}
                studentGrades={studentGradesMap}
              />
            </div>

            {/* Grade distribution chart */}
            <div className="glass-card p-6">
              <GradeDistributionChart grades={allGrades} />
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
