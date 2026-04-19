import { Trophy } from "lucide-react";

interface Props {
  moyenneGenerale: number;
  rank: number;
  totalStudents: number;
  status: string;
  absencesCount: number;
  evaluationsCount: number;
}

const statusColor = (s: string) => {
  switch (s) {
    case "ADMIS": return "text-green-600";
    case "AJOURNÉ": return "text-yellow-600";
    case "REFUSÉ": return "text-destructive";
    default: return "";
  }
};

export default function StudentSummaryCards({ moyenneGenerale, rank, totalStudents, status, absencesCount, evaluationsCount }: Props) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
      <div className="stat-card">
        <p className="text-sm text-muted-foreground">Moyenne générale</p>
        <p className="text-3xl font-bold text-foreground mt-1">{moyenneGenerale}/20</p>
      </div>
      <div className="stat-card">
        <p className="text-sm text-muted-foreground">Rang</p>
        <div className="flex items-center gap-2 mt-1">
          <Trophy className="w-5 h-5 text-yellow-500" />
          <p className="text-3xl font-bold text-foreground">{rank}/{totalStudents}</p>
        </div>
      </div>
      <div className="stat-card">
        <p className="text-sm text-muted-foreground">Statut</p>
        <p className={`text-xl font-bold mt-1 ${statusColor(status)}`}>{status}</p>
      </div>
      <div className="stat-card">
        <p className="text-sm text-muted-foreground">Absences</p>
        <p className="text-3xl font-bold text-foreground mt-1">{absencesCount}</p>
      </div>
      <div className="stat-card">
        <p className="text-sm text-muted-foreground">Évaluations</p>
        <p className="text-3xl font-bold text-foreground mt-1">{evaluationsCount}</p>
      </div>
    </div>
  );
}
