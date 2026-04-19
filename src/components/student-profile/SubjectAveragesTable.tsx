import type { SubjectAverage } from "@/lib/academicEngine";

interface Props {
  subjectAvgs: SubjectAverage[];
}

export default function SubjectAveragesTable({ subjectAvgs }: Props) {
  return (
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
  );
}
