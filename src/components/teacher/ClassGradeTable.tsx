import { useState } from "react";
import { Plus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import type { Evaluation } from "@/lib/academicEngine";

interface StudentRow {
  id: string;
  name: string;
}

interface ClassGradeTableProps {
  students: StudentRow[];
  evaluations: Evaluation[];
  subjectId: string;
  subjectName: string;
  onAddGrade: (studentId: string, grade: number, type: "interrogation" | "devoir" | "examen", date: string, term: 1 | 2 | 3) => void;
  isPending?: boolean;
}

export default function ClassGradeTable({ students, evaluations, subjectId, subjectName, onAddGrade, isPending }: ClassGradeTableProps) {
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const [newGrade, setNewGrade] = useState("");
  const [newType, setNewType] = useState<"interrogation" | "devoir" | "examen">("interrogation");
  const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0]);
  const [newTerm, setNewTerm] = useState<"1" | "2" | "3">("1");

  // Bulk add mode
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkGrades, setBulkGrades] = useState<Record<string, string>>({});
  const [bulkType, setBulkType] = useState<"interrogation" | "devoir" | "examen">("interrogation");
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().split("T")[0]);
  const [bulkTerm, setBulkTerm] = useState<"1" | "2" | "3">("1");

  const handleSingleAdd = (studentId: string) => {
    const val = parseFloat(newGrade);
    if (isNaN(val) || val < 0 || val > 20) {
      toast.error("La note doit être entre 0 et 20");
      return;
    }
    onAddGrade(studentId, val, newType, newDate, parseInt(newTerm) as 1 | 2 | 3);
    setAddingFor(null);
    setNewGrade("");
  };

  const handleBulkSave = () => {
    const entries = Object.entries(bulkGrades).filter(([, v]) => v.trim() !== "");
    if (entries.length === 0) {
      toast.error("Aucune note saisie");
      return;
    }
    for (const [sid, val] of entries) {
      const num = parseFloat(val);
      if (isNaN(num) || num < 0 || num > 20) {
        const name = students.find(s => s.id === sid)?.name || sid;
        toast.error(`Note invalide pour ${name}`);
        return;
      }
    }
    for (const [sid, val] of entries) {
      onAddGrade(sid, parseFloat(val), bulkType, bulkDate, parseInt(bulkTerm) as 1 | 2 | 3);
    }
    setBulkGrades({});
    setBulkMode(false);
    toast.success(`${entries.length} notes enregistrées`);
  };

  const getStudentEvals = (studentId: string) =>
    evaluations.filter(e => e.student_id === studentId && e.subject_id === subjectId);

  const getAverage = (studentId: string) => {
    const evals = getStudentEvals(studentId);
    if (evals.length === 0) return "—";
    const avg = evals.reduce((s, e) => s + e.grade, 0) / evals.length;
    return (Math.round(avg * 100) / 100).toString();
  };

  const typeLabel = (t: string) => {
    if (t === "interrogation") return "Interro";
    if (t === "devoir") return "Devoir";
    return "Examen";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-foreground">
          Notes — {subjectName}
        </h3>
        <Button
          variant={bulkMode ? "default" : "outline"}
          size="sm"
          onClick={() => setBulkMode(!bulkMode)}
        >
          {bulkMode ? "Annuler saisie groupée" : "Saisie groupée"}
        </Button>
      </div>

      {bulkMode && (
        <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-secondary/30 border border-border">
          <Select value={bulkType} onValueChange={v => setBulkType(v as typeof bulkType)}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="interrogation">Interrogation</SelectItem>
              <SelectItem value="devoir">Devoir</SelectItem>
              <SelectItem value="examen">Examen</SelectItem>
            </SelectContent>
          </Select>
          <Input type="date" value={bulkDate} onChange={e => setBulkDate(e.target.value)} className="w-40" />
          <Select value={bulkTerm} onValueChange={v => setBulkTerm(v as typeof bulkTerm)}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Trimestre 1</SelectItem>
              <SelectItem value="2">Trimestre 2</SelectItem>
              <SelectItem value="3">Trimestre 3</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleBulkSave} disabled={isPending} size="sm">
            <Save className="w-4 h-4 mr-1" /> Enregistrer tout
          </Button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-3 px-2 text-muted-foreground font-medium">Élève</th>
              <th className="text-left py-3 px-2 text-muted-foreground font-medium">Dernières notes</th>
              <th className="text-left py-3 px-2 text-muted-foreground font-medium">Moyenne</th>
              {bulkMode ? (
                <th className="text-left py-3 px-2 text-muted-foreground font-medium">Note</th>
              ) : (
                <th className="text-left py-3 px-2 text-muted-foreground font-medium">Action</th>
              )}
            </tr>
          </thead>
          <tbody>
            {students.map(s => {
              const evals = getStudentEvals(s.id);
              const avg = getAverage(s.id);
              const avgNum = parseFloat(avg);

              return (
                <tr key={s.id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                  <td className="py-3 px-2 font-medium text-foreground">{s.name}</td>
                  <td className="py-3 px-2">
                    <div className="flex flex-wrap gap-1">
                      {evals.slice(-5).map(e => (
                        <span
                          key={e.id}
                          className={`text-xs px-1.5 py-0.5 rounded ${
                            e.grade >= 10
                              ? "bg-green-500/10 text-green-700 dark:text-green-400"
                              : "bg-red-500/10 text-red-700 dark:text-red-400"
                          }`}
                          title={`${typeLabel(e.type)} — ${e.date}`}
                        >
                          {e.grade}/{20}
                        </span>
                      ))}
                      {evals.length === 0 && <span className="text-muted-foreground text-xs">—</span>}
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <span className={`font-semibold ${!isNaN(avgNum) && avgNum < 10 ? "text-red-600 dark:text-red-400" : "text-foreground"}`}>
                      {avg !== "—" ? `${avg}/20` : "—"}
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    {bulkMode ? (
                      <Input
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        placeholder="/ 20"
                        className="w-20 h-8 text-sm"
                        value={bulkGrades[s.id] || ""}
                        onChange={e => setBulkGrades(prev => ({ ...prev, [s.id]: e.target.value }))}
                      />
                    ) : addingFor === s.id ? (
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min={0}
                          max={20}
                          step={0.5}
                          placeholder="/ 20"
                          className="w-16 h-8 text-sm"
                          value={newGrade}
                          onChange={e => setNewGrade(e.target.value)}
                          autoFocus
                        />
                        <Select value={newType} onValueChange={v => setNewType(v as typeof newType)}>
                          <SelectTrigger className="w-24 h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="interrogation">Interro</SelectItem>
                            <SelectItem value="devoir">Devoir</SelectItem>
                            <SelectItem value="examen">Examen</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} className="w-32 h-8 text-xs" />
                        <Select value={newTerm} onValueChange={v => setNewTerm(v as typeof newTerm)}>
                          <SelectTrigger className="w-20 h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">T1</SelectItem>
                            <SelectItem value="2">T2</SelectItem>
                            <SelectItem value="3">T3</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button size="sm" className="h-8" onClick={() => handleSingleAdd(s.id)} disabled={isPending}>
                          <Save className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8" onClick={() => setAddingFor(null)}>✕</Button>
                      </div>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => { setAddingFor(s.id); setNewGrade(""); }}>
                        <Plus className="w-4 h-4" />
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
