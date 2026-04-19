import type { Evaluation } from "@/lib/academicEngine";
import type { Subject, Absence } from "@/data/mockData";

interface EvaluationsTableProps {
  evaluations: Evaluation[];
  subjects: Subject[];
}

export function EvaluationsTable({ evaluations, subjects }: EvaluationsTableProps) {
  return (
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
            {evaluations.length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucune évaluation</td></tr>
            ) : (
              evaluations.map(e => (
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
  );
}

interface AbsencesTableProps {
  absences: Absence[];
}

export function AbsencesTable({ absences }: AbsencesTableProps) {
  return (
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
            {absences.length === 0 ? (
              <tr><td colSpan={2} className="py-8 text-center text-muted-foreground">Aucune absence</td></tr>
            ) : (
              absences.map(a => (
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
  );
}
