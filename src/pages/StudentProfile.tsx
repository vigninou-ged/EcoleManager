import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, FileText, Trophy, Camera, Edit2, Save, CheckCircle, Clock, XCircle, AlertTriangle, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { students, absences, subjects, evaluations, getStudentAbsences } from "@/data/mockData";
import { useAuth } from "@/contexts/AuthContext";
import { getStudentCard, getKycLabel, type KycStatus } from "@/data/studentCardsData";
import PhotoUploadDialog from "@/components/student-cards/PhotoUploadDialog";
import { generateCardPdf, type SchoolInfo } from "@/components/student-cards/generateCardPdf";
import { useSchool } from "@/contexts/SchoolContext";
import StudentCardPreview from "@/components/student-cards/StudentCardPreview";
import { studentCards, type StudentCardRecord } from "@/data/studentCardsData";

import {
  computeSubjectAverages,
  computeGeneralAverage,
  computeRankings,
  getDeliberationStatus,
  type SubjectWithCoef,
} from "@/lib/academicEngine";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { toast } from "sonner";

export default function StudentProfile() {
  const { id: rawId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { currentSchool } = useSchool();
  const schoolInfo: SchoolInfo = {
    name: currentSchool?.name || "ÉcoleManager",
    directorName: currentSchool?.directorName || "",
    directorTitle: currentSchool?.directorTitle || "",
    contactEmail: currentSchool?.contactEmail || "",
    contactPhone: currentSchool?.contactPhone || "",
    logoUrl: currentSchool?.logoUrl,
    signatureUrl: currentSchool?.signatureUrl,
  };
  const [termFilter, setTermFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [editing, setEditing] = useState(false);
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [localCard, setLocalCard] = useState<StudentCardRecord | null>(null);

  const isOwnProfile = rawId === "me" && user?.role === "eleve";

  // Resolve "me" to the actual student ID for the logged-in élève
  const id = useMemo(() => {
    if (rawId === "me" && user?.role === "eleve") {
      const match = students.find(s => s.email === user.email);
      return match?.id || rawId;
    }
    return rawId;
  }, [rawId, user]);

  const student = students.find(s => s.id === id);

  // Init editable fields and card data
  useMemo(() => {
    if (student) {
      setEditName(student.name);
      setEditEmail(student.email);
      const card = studentCards.find(c => c.studentId === student.id);
      if (card) setLocalCard({ ...card });
    }
  }, [student?.id]);

  const subjectsWithCoef: SubjectWithCoef[] = subjects.map(s => ({
    id: s.id, name: s.name, coefficient: s.coefficient,
  }));

  const term = termFilter !== "all" ? parseInt(termFilter) : undefined;
  const studentAbsences = student ? getStudentAbsences(student.id) : [];

  // Academic calculations
  const subjectAvgs = useMemo(
    () => student ? computeSubjectAverages(evaluations as any, subjectsWithCoef, student.id, term) : [],
    [student?.id, term]
  );
  const moyenneGenerale = computeGeneralAverage(subjectAvgs);
  const { status } = getDeliberationStatus(moyenneGenerale);

  // Ranking in class
  const classStudents = student ? students.filter(s => s.class === student.class) : [];
  const classAverages = classStudents.map(s => ({
    student_id: s.id,
    moyenne: computeGeneralAverage(computeSubjectAverages(evaluations as any, subjectsWithCoef, s.id, term)),
  }));
  const rankings = computeRankings(classAverages);
  const rank = student ? (rankings.find(r => r.student_id === student.id)?.rank || 0) : 0;

  // Charts: evolution by term
  const termEvolution = student ? [1, 2, 3].map(t => {
    const avgs = computeSubjectAverages(evaluations as any, subjectsWithCoef, student.id, t);
    const moy = computeGeneralAverage(avgs);
    return { trimestre: `T${t}`, moyenne: moy || null };
  }).filter(t => t.moyenne !== null && t.moyenne > 0) : [];

  // Performance by subject
  const subjectPerformance = subjectAvgs.map(sa => ({
    subject: sa.subject_name,
    interro: sa.moyenne_interrogation,
    devoir: sa.moyenne_devoir,
    moyenne: sa.moyenne_matiere,
  }));

  // Absences by term
  const absencesByTerm = [
    { trimestre: "T1", absences: studentAbsences.filter(a => a.date < "2026-01-01").length },
    { trimestre: "T2", absences: studentAbsences.filter(a => a.date >= "2026-01-01" && a.date < "2026-04-01").length },
    { trimestre: "T3", absences: studentAbsences.filter(a => a.date >= "2026-04-01").length },
  ];

  // Filter evaluations for table
  const studentEvals = student ? evaluations.filter(e => {
    if (e.student_id !== student.id) return false;
    if (termFilter !== "all" && e.term !== parseInt(termFilter)) return false;
    if (subjectFilter !== "all" && e.subject_id !== subjectFilter) return false;
    return true;
  }) : [];

  if (!student) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>Élève non trouvé</p>
          <Link to="/admin"><Button variant="outline" className="mt-4">Retour</Button></Link>
        </div>
      </DashboardLayout>
    );
  }

  const statusColor = (s: string) => {
    switch (s) {
      case "ADMIS": return "text-green-600";
      case "AJOURNÉ": return "text-yellow-600";
      case "REFUSÉ": return "text-destructive";
      default: return "";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/admin">
              <Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4" /></Button>
            </Link>
            <div>
              <h1 className="page-header">{student.name}</h1>
              <p className="page-subtitle">{student.class} • Parent : {student.parentName}</p>
            </div>
          </div>
          <Link to={`/report/${student.id}`}>
            <Button variant="outline">
              <FileText className="w-4 h-4 mr-2" /> Bulletin
            </Button>
          </Link>
        </div>

        {/* Editable Profile Section (visible to student on own profile) */}
        {isOwnProfile && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Mon profil</CardTitle>
                {!editing ? (
                  <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                    <Edit2 className="w-4 h-4 mr-2" /> Modifier
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => {
                    setEditing(false);
                    toast.success("Informations mises à jour (simulation)");
                  }}>
                    <Save className="w-4 h-4 mr-2" /> Enregistrer
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row gap-6">
                {/* Photo + KYC */}
                <div className="flex flex-col items-center gap-3">
                  <div
                    className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
                    onClick={() => setPhotoDialogOpen(true)}
                  >
                    {localCard?.photo ? (
                      <img src={localCard.photo} alt="Photo" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-8 h-8 text-muted-foreground" />
                    )}
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setPhotoDialogOpen(true)} className="gap-1.5">
                    <Camera className="w-3.5 h-3.5" />
                    {localCard?.photo ? "Changer la photo" : "Ajouter une photo"}
                  </Button>
                  {/* KYC Status */}
                  {localCard && (
                    <Badge
                      variant={
                        localCard.kycStatus === "verified" ? "default" :
                        localCard.kycStatus === "pending" ? "secondary" :
                        localCard.kycStatus === "rejected" ? "destructive" : "outline"
                      }
                      className="gap-1"
                    >
                      {localCard.kycStatus === "verified" && <CheckCircle className="w-3 h-3" />}
                      {localCard.kycStatus === "pending" && <Clock className="w-3 h-3" />}
                      {localCard.kycStatus === "rejected" && <XCircle className="w-3 h-3" />}
                      {localCard.kycStatus === "none" && <AlertTriangle className="w-3 h-3" />}
                      KYC : {getKycLabel(localCard.kycStatus)}
                    </Badge>
                  )}
                </div>

                {/* Info fields */}
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-muted-foreground font-medium mb-1 block">Nom complet</label>
                    {editing ? (
                      <Input value={editName} onChange={e => setEditName(e.target.value)} />
                    ) : (
                      <p className="text-sm font-medium text-foreground">{editName}</p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground font-medium mb-1 block">Email</label>
                    {editing ? (
                      <Input value={editEmail} onChange={e => setEditEmail(e.target.value)} />
                    ) : (
                      <p className="text-sm font-medium text-foreground">{editEmail}</p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground font-medium mb-1 block">Classe</label>
                    <p className="text-sm font-medium text-foreground">{student.class}</p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground font-medium mb-1 block">N° Étudiant</label>
                    <p className="text-sm font-medium text-foreground font-mono">{localCard?.studentNumber || "—"}</p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground font-medium mb-1 block">Date de naissance</label>
                    <p className="text-sm font-medium text-foreground">
                      {localCard?.dateOfBirth ? new Date(localCard.dateOfBirth).toLocaleDateString("fr-FR") : "—"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground font-medium mb-1 block">Parent</label>
                    <p className="text-sm font-medium text-foreground">{student.parentName}</p>
                  </div>
                </div>

                {/* Card preview if active */}
                {localCard && (localCard.cardStatus === "active" || localCard.cardStatus === "reissued") && (
                  <div className="flex flex-col items-center gap-3">
                    <p className="text-xs text-muted-foreground font-medium">Ma carte</p>
                    <div className="transform scale-75 origin-top">
                      <StudentCardPreview student={student} card={localCard} />
                    </div>
                    <Button
                      size="sm"
                      className="gap-2"
                      onClick={() => {
                        generateCardPdf(student, localCard, schoolInfo);
                        toast.success("Carte téléchargée en PDF");
                      }}
                    >
                      <CreditCard className="w-4 h-4" /> Télécharger ma carte
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Summary with academic data */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Moyenne générale</p>
            <p className="text-3xl font-bold text-foreground mt-1">{moyenneGenerale}/20</p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Rang</p>
            <div className="flex items-center gap-2 mt-1">
              <Trophy className="w-5 h-5 text-yellow-500" />
              <p className="text-3xl font-bold text-foreground">{rank}/{classStudents.length}</p>
            </div>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Statut</p>
            <p className={`text-xl font-bold mt-1 ${statusColor(status)}`}>{status}</p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Absences</p>
            <p className="text-3xl font-bold text-foreground mt-1">{studentAbsences.length}</p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Évaluations</p>
            <p className="text-3xl font-bold text-foreground mt-1">{evaluations.filter(e => e.student_id === student.id).length}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Trimestre" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="1">Trimestre 1</SelectItem>
              <SelectItem value="2">Trimestre 2</SelectItem>
              <SelectItem value="3">Trimestre 3</SelectItem>
            </SelectContent>
          </Select>
          <Select value={subjectFilter} onValueChange={setSubjectFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Matière" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Subject averages table */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Moyennes par matière</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Matière</th>
                  <th className="text-center py-3 px-2 text-muted-foreground font-medium">Coef.</th>
                  <th className="text-center py-3 px-2 text-muted-foreground font-medium">Moy. Interro</th>
                  <th className="text-center py-3 px-2 text-muted-foreground font-medium">Moy. Devoir</th>
                  <th className="text-center py-3 px-2 text-muted-foreground font-medium">Moy. Matière</th>
                </tr>
              </thead>
              <tbody>
                {subjectAvgs.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucune note</td></tr>
                ) : (
                  subjectAvgs.map(sa => (
                    <tr key={sa.subject_id} className="border-b border-border/50">
                      <td className="py-3 px-2 text-foreground font-medium">{sa.subject_name}</td>
                      <td className="py-3 px-2 text-center"><span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs">×{sa.coefficient}</span></td>
                      <td className="py-3 px-2 text-center text-foreground">{sa.moyenne_interrogation}/20</td>
                      <td className="py-3 px-2 text-center text-foreground">{sa.moyenne_devoir}/20</td>
                      <td className="py-3 px-2 text-center font-semibold text-primary">{sa.moyenne_matiere}/20</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Évolution des moyennes</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={termEvolution}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="trimestre" stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Line type="monotone" dataKey="moyenne" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Performance par matière</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={subjectPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="subject" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Bar dataKey="interro" fill="hsl(var(--chart-1))" name="Interro" radius={[2, 2, 0, 0]} />
                <Bar dataKey="devoir" fill="hsl(var(--chart-2))" name="Devoir" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Absences par trimestre</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={absencesByTerm}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="trimestre" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Bar dataKey="absences" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Evaluations detail table */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Détail des évaluations</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Matière</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Type</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Note</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Date</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Trimestre</th>
                </tr>
              </thead>
              <tbody>
                {studentEvals.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucune évaluation</td></tr>
                ) : (
                  studentEvals.map(e => (
                    <tr key={e.id} className="border-b border-border/50">
                      <td className="py-3 px-2 text-foreground">{subjects.find(s => s.id === e.subject_id)?.name}</td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-1 rounded-md text-xs font-medium ${e.type === "interrogation" ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" : "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"}`}>
                          {e.type === "interrogation" ? "Interro" : "Devoir"}
                        </span>
                      </td>
                      <td className="py-3 px-2 font-semibold text-foreground">{e.grade}/20</td>
                      <td className="py-3 px-2 text-muted-foreground">{e.date}</td>
                      <td className="py-3 px-2"><span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs">T{e.term}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Absences */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Absences</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Date</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Motif</th>
                </tr>
              </thead>
              <tbody>
                {studentAbsences.length === 0 ? (
                  <tr><td colSpan={2} className="py-8 text-center text-muted-foreground">Aucune absence</td></tr>
                ) : (
                  studentAbsences.map(a => (
                    <tr key={a.id} className="border-b border-border/50">
                      <td className="py-3 px-2 text-foreground">{a.date}</td>
                      <td className="py-3 px-2 text-muted-foreground">{a.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Photo Upload Dialog for KYC */}
      {isOwnProfile && student && (
        <PhotoUploadDialog
          open={photoDialogOpen}
          onOpenChange={setPhotoDialogOpen}
          studentName={student.name}
          onPhotoValidated={(photoUrl, kycPassed) => {
            setLocalCard(prev => prev ? {
              ...prev,
              photo: photoUrl,
              kycStatus: kycPassed ? "verified" as KycStatus : "pending" as KycStatus,
            } : prev);
            toast.success(kycPassed ? "Photo validée — KYC vérifié ✓" : "Photo soumise — en attente de validation");
          }}
        />
      )}
    </DashboardLayout>
  );
}
